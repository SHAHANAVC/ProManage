import React, { useState, useEffect, useMemo } from 'react';
import { Modal, Button, Row, Col, Form, Badge, Card, Spinner, ButtonGroup } from 'react-bootstrap';
import api from '../../api';
import { getTodayISTDateString, toISTDateInputString } from '../../utils/dateUtils';

const DailyStaffUpdatesModal = ({ show, onHide, staffList = [] }) => {
  const [selectedStaff, setSelectedStaff] = useState('');
  const [dateOption, setDateOption] = useState('today'); // Default to 'today'
  const [customDate, setCustomDate] = useState(getTodayISTDateString());
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grouped'); // 'grouped' (Grouped by Staff) or 'timeline'

  const [loading, setLoading] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [totalCount, setTotalCount] = useState(0);

  // Helper to get formatted date string for YYYY-MM-DD
  const getTargetDateString = () => {
    if (dateOption === 'all') {
      return 'all';
    } else if (dateOption === 'today') {
      return getTodayISTDateString();
    } else if (dateOption === 'yesterday') {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      return toISTDateInputString(yesterday);
    } else {
      return customDate || getTodayISTDateString();
    }
  };

  useEffect(() => {
    if (show) {
      fetchDailyUpdates();
    }
  }, [show, selectedStaff, dateOption, customDate]);

  const fetchDailyUpdates = async () => {
    try {
      setLoading(true);
      const targetDate = getTargetDateString();
      let url = `/staff/daily-updates?date=${targetDate}`;
      if (selectedStaff) {
        url += `&staffId=${selectedStaff}`;
      }

      const res = await api.get(url);
      if (res.data && res.data.success) {
        setUpdates(res.data.updates || []);
        setTotalCount(res.data.totalUpdates || 0);
      } else {
        setUpdates([]);
        setTotalCount(0);
      }
    } catch (error) {
      console.error('Error fetching daily staff updates:', error);
      setUpdates([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };
//   const handleResetFilters = () => {
//   setSelectedStaff('');
//   setDateOption('all');
//   setCustomDate('');
//   setCategoryFilter('all');
// };
const handleResetFilters = async () => {
  setSelectedStaff('');
  setDateOption('today');
  setCustomDate(getTodayISTDateString());
  setCategoryFilter('all');
  setViewMode('grouped');

  setLoading(true);

  try {
    const res = await api.get('/staff/daily-updates?date=${getTodayISTDateString()}');

    if (res.data && res.data.success) {
      setUpdates(res.data.updates || []);
      setTotalCount(res.data.totalUpdates || 0);
    } else {
      setUpdates([]);
      setTotalCount(0);
    }
  } catch (error) {
    console.error('Error refreshing daily staff updates:', error);
    setUpdates([]);
    setTotalCount(0);
  } finally {
    setLoading(false);
  }
};
  const formatDateTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return (
      date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }) +
      ' at ' +
      date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    );
  };

  const getCategoryBadge = (category) => {
    switch (category) {
      case 'task':
        return <Badge bg="primary"><i className="bi bi-list-task me-1"></i>Task Update</Badge>;
      case 'client_project':
        return <Badge bg="info" text="dark"><i className="bi bi-building me-1"></i>Client Project</Badge>;
      case 'academic_project':
        return <Badge bg="warning" text="dark"><i className="bi bi-folder2 me-1"></i>Project Update</Badge>;
      case 'internship':
        return <Badge bg="success"><i className="bi bi-mortarboard me-1"></i>Internship Update</Badge>;
      default:
        return <Badge bg="secondary"><i className="bi bi-journal-text me-1"></i>Update</Badge>;
    }
  };

  const filteredUpdates = useMemo(() => {
    return updates.filter(item => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [updates, categoryFilter]);

  // Group updates by Staff Member (Normalized Case-Insensitive)
  const groupedStaffUpdates = useMemo(() => {
    const groups = {};
    filteredUpdates.forEach((item) => {
      const rawName = (item.staffName || 'Staff Member').trim();
      const normalizedKey = rawName.toLowerCase();

      if (!groups[normalizedKey]) {
        // Use Title Case for display
        const displayName = rawName.replace(/(?:^|\s|-)\S/g, c => c.toUpperCase());
        groups[normalizedKey] = {
          staffName: displayName,
          staffEmail: item.staffEmail || '',
          tasks: [],
          projects: [],
          clients: [],
          other: []
        };
      }

      if (item.staffEmail && !groups[normalizedKey].staffEmail) {
        groups[normalizedKey].staffEmail = item.staffEmail;
      }

      if (item.category === 'task') {
        groups[normalizedKey].tasks.push(item);
      } else if (item.category === 'internship' || item.category === 'academic_project') {
        groups[normalizedKey].projects.push(item);
      } else if (item.category === 'client_project') {
        groups[normalizedKey].clients.push(item);
      } else {
        groups[normalizedKey].other.push(item);
      }
    });

    return Object.values(groups);
  }, [filteredUpdates]);

  return (
    <Modal show={show} onHide={onHide} size="xl" centered contentClassName="bg-dark text-white border-secondary">
      <Modal.Header closeButton closeVariant="white" className="border-secondary">
        <Modal.Title className="d-flex align-items-center gap-2 fs-5">
          <i className="bi bi-journal-check text-primary"></i>
          <span>Daily Staff Activity & Updates Feed</span>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-dark p-4">
        {/* Controls Bar */}
        <Card className="bg-secondary bg-opacity-15 border-secondary mb-4">
          <Card.Body className="py-3 px-2">
            <Row className="g-3 align-items-end">
              {/* Staff Selector */}
              <Col xs={12} sm={6} md={3} xl={2}>
                <Form.Group className="mb-0">
                  <Form.Label className="small text-light mb-1">
                    <i className="bi bi-person me-1"></i>Select Staff
                  </Form.Label>
                  <Form.Select
                    size="sm"
                    className="bg-dark text-white border-secondary"
                    value={selectedStaff}
                    onChange={(e) => setSelectedStaff(e.target.value)}
                  >
                    <option value="">All Staff Members</option>
                    {staffList.map((staff) => (
                      <option key={staff._id} value={staff._id}>
                        {staff.name}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Date Preset */}
              <Col xs={12} sm={7} md={8} xl={4}>
                <Form.Group className="mb-0">
                  <Form.Label className="small text-light mb-1">
                    <i className="bi bi-calendar-event me-1"></i>Date Range
                  </Form.Label>
                  <div className="d-flex gap-1 flex-wrap">
                    <Button
                      size="sm"
                      variant={dateOption === 'today' ? 'primary' : 'outline-secondary'}
                      onClick={() => setDateOption('today')}
                      className="px-2"
                    >
                      Today
                    </Button>
                    <Button
                      size="sm"
                      variant={dateOption === 'yesterday' ? 'primary' : 'outline-secondary'}
                      onClick={() => setDateOption('yesterday')}
                      className="px-2"
                    >
                      Yesterday
                    </Button>
                    <Button
                      size="sm"
                      variant={dateOption === 'all' ? 'primary' : 'outline-secondary'}
                      onClick={() => setDateOption('all')}
                      className="px-2"
                    >
                      All Time
                    </Button>
                    <Button
                      size="sm"
                      variant={dateOption === 'custom' ? 'primary' : 'outline-secondary'}
                      onClick={() => setDateOption('custom')}
                      className="px-2"
                    >
                      Custom
                    </Button>
                  </div>
                </Form.Group>
              </Col>

              {/* Custom Date Input (shown if Custom selected) */}
              {dateOption === 'custom' && (
                <Col xs={12} sm={6} md={4} xl={3}>
                  <Form.Group className="mb-0">
                    <Form.Label className="small text-light mb-1">
                      Pick Date
                    </Form.Label>
                    <Form.Control
                      type="date"
                      size="sm"
                      className="bg-dark text-white border-secondary"
                      value={customDate}
                      onChange={(e) => setCustomDate(e.target.value)}
                    />
                  </Form.Group>
                </Col>
              )}

              {/* Category Filter */}
              <Col xs={12} sm={6} md={dateOption === 'custom' ? 4 : 3} xl={2}>
                <Form.Group className="mb-0">
                  <Form.Label className="small text-light mb-1">
                    <i className="bi bi-funnel me-1"></i>Category
                  </Form.Label>
                  <Form.Select
                    size="sm"
                    className="bg-dark text-white border-secondary"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                  >
                    <option value="all">All Categories</option>
                    <option value="task">Task Progress</option>
                    <option value="internship">Internships</option>
                    <option value="academic_project">Academic Projects</option>
                    <option value="client_project">Client Projects</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              {/* Reset Button */}
              <Col xs={12} sm={6} md={2} xl={1}>
                <Button
                  variant="outline-warning"
                  size="sm"
                  className="w-100"
                    onClick={handleResetFilters}
                >
                  <i className="bi bi-arrow-counterclockwise me-1"></i>
                  
                </Button>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Updates Feed Header & View Mode Switcher */}
        <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <h6 className="text-white mb-0 fw-bold">
              <i className="bi bi-activity me-2 text-info"></i>
              Activity Feed ({getTargetDateString()})
            </h6>
            <Badge bg="info" className="px-3 py-1 fs-6">
              {filteredUpdates.length} Update(s) Posted
            </Badge>
          </div>

          <ButtonGroup size="sm">
            <Button
              variant={viewMode === 'grouped' ? 'info' : 'outline-secondary'}
              onClick={() => setViewMode('grouped')}
            >
              <i className="bi bi-person-workspace me-1"></i>Grouped by Staff
            </Button>
            <Button
              variant={viewMode === 'timeline' ? 'info' : 'outline-secondary'}
              onClick={() => setViewMode('timeline')}
            >
              <i className="bi bi-clock-history me-1"></i>Timeline Feed
            </Button>
          </ButtonGroup>
        </div>

        {/* Loading Spinner */}
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" className="mb-2" />
            <p className="text-light small">Fetching updates...</p>
          </div>
        ) : (
          <div style={{ maxHeight: '480px', overflowY: 'auto' }} className="pe-2">
            {filteredUpdates.length > 0 ? (
              viewMode === 'grouped' ? (
                /* GROUPED BY STAFF VIEW (Clean Dynamic Grid Layout) */
                groupedStaffUpdates.map((staffGroup) => {
                  const totalStaffUpdates =
                    staffGroup.tasks.length +
                    staffGroup.projects.length +
                    staffGroup.clients.length +
                    staffGroup.other.length;

                  const hasProjectsOrClients = staffGroup.projects.length > 0 || staffGroup.clients.length > 0;
                  const hasTasks = staffGroup.tasks.length > 0;

                  return (
                    <Card key={staffGroup.staffName} className="bg-dark border border-secondary mb-4 shadow-sm">
                      <Card.Header className="bg-secondary bg-opacity-25 border-secondary d-flex justify-content-between align-items-center flex-wrap py-2">
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-bold shadow-sm"
                            style={{ width: '38px', height: '38px', fontSize: '1.1rem' }}
                          >
                            {staffGroup.staffName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <h6 className="mb-0 text-white fw-bold">{staffGroup.staffName}</h6>
                            {staffGroup.staffEmail && (
                              <small className="text-muted">{staffGroup.staffEmail}</small>
                            )}
                          </div>
                        </div>
                        <Badge bg="info" className="px-3 py-2 fs-6 mt-1 mt-sm-0">
                          {totalStaffUpdates} Update(s)
                        </Badge>
                      </Card.Header>

                      <Card.Body className="p-3 text-white">
                        <Row className="g-3">
                          {/* Column 1: Task Progress Updates (Rendered ONLY if tasks exist) */}
                          {hasTasks && (
                            <Col xs={12} md={hasProjectsOrClients ? 6 : 12}>
                              <div className={`h-100 ${hasProjectsOrClients ? 'border-end-md border-secondary border-opacity-25 pe-md-3' : ''}`}>
                                <h6 className="text-primary small fw-bold mb-3 d-flex align-items-center justify-content-between border-bottom border-secondary border-opacity-25 pb-2">
                                  <span><i className="bi bi-list-task me-1"></i>Task Progress Updates</span>
                                  <Badge bg="primary">{staffGroup.tasks.length}</Badge>
                                </h6>

                                <div className="d-flex flex-column gap-3">
                                  {staffGroup.tasks.map((task) => (
                                    <div key={task.id} className="pb-2 border-bottom border-secondary border-opacity-25">
                                      <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                                        <strong className="text-info small">
                                          <i className="bi bi-dash text-primary me-1"></i>
                                          {task.title}
                                        </strong>
                                        <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                          <i className="bi bi-clock me-1 text-warning"></i>
                                          {formatDateTime(task.timestamp)}
                                        </small>
                                      </div>
                                      <p className="mb-1 text-light small ps-2" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                                        {task.message}
                                      </p>
                                      {task.status && (
                                        <Badge bg={task.status === 'Completed' ? 'success' : task.status === 'Ongoing' ? 'primary' : 'secondary'} className="ms-2" style={{ fontSize: '0.68rem' }}>
                                          {task.status}
                                        </Badge>
                                      )}
                                      {task.isEdited && (
                                        <Badge bg="secondary" className="ms-1" style={{ fontSize: '0.62rem' }}>
                                          Edited
                                        </Badge>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </Col>
                          )}

                          {/* Column 2: Student Projects, Internships & Client Notes (Rendered ONLY if projects/clients exist) */}
                          {hasProjectsOrClients && (
                            <Col xs={12} md={hasTasks ? 6 : 12}>
                              <div className="h-100 ps-md-2">
                                <h6 className="text-warning small fw-bold mb-3 d-flex align-items-center justify-content-between border-bottom border-secondary border-opacity-25 pb-2">
                                  <span><i className="bi bi-mortarboard-fill me-1"></i>Project & Internship Updates</span>
                                  <Badge bg="warning" text="dark">{staffGroup.projects.length + staffGroup.clients.length}</Badge>
                                </h6>

                                <div className="d-flex flex-column gap-3">
                                  {/* Projects & Internships */}
                                  {staffGroup.projects.map((proj) => (
                                    <div key={proj.id} className="pb-2 border-bottom border-secondary border-opacity-25">
                                      <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                                        <strong className="text-warning small">
                                          <i className="bi bi-dash text-warning me-1"></i>
                                          {proj.title}
                                        </strong>
                                        <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                          <i className="bi bi-clock me-1 text-warning"></i>
                                          {formatDateTime(proj.timestamp)}
                                        </small>
                                      </div>
                                      <p className="mb-1 text-light small ps-2" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>
                                        {proj.message}
                                      </p>
                                      <Badge bg="warning" text="dark" className="ms-2" style={{ fontSize: '0.68rem' }}>
                                        {proj.categoryLabel}
                                      </Badge>
                                      {proj.status && <Badge bg="secondary" className="ms-1" style={{ fontSize: '0.68rem' }}>{proj.status}</Badge>}
                                    </div>
                                  ))}

                                  {/* Client Projects */}
                                  {staffGroup.clients.map((client) => (
                                    <div key={client.id} className="pb-2 border-bottom border-secondary border-opacity-25">
                                      <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                                        <strong className="text-info small">
                                          <i className="bi bi-dash text-info me-1"></i>
                                          {client.title}
                                        </strong>
                                        <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                                          <i className="bi bi-clock me-1 text-warning"></i>
                                          {formatDateTime(client.timestamp)}
                                        </small>
                                      </div>
                                      <p className="mb-0 text-light small ps-2" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>
                                        {client.message}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </Col>
                          )}
                        </Row>
                      </Card.Body>
                    </Card>
                  );
                })
              ) : (
                /* CHRONOLOGICAL TIMELINE VIEW */
                filteredUpdates.map((item) => (
                  <Card key={item.id} className="bg-secondary bg-opacity-25 border-secondary mb-3 text-white">
                    <Card.Body className="p-3 text-white">
                      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          {getCategoryBadge(item.category)}
                          <Badge bg="dark" text="white" className="border border-secondary">
                            <i className="bi bi-person-circle me-1 text-info"></i>
                            {item.staffName}
                          </Badge>
                          {item.status && (
                            <Badge bg={item.status === 'Completed' ? 'success' : item.status === 'Ongoing' ? 'primary' : 'secondary'}>
                              {item.status}
                            </Badge>
                          )}
                          {item.isEdited && (
                            <Badge bg="secondary">
                              Edited
                            </Badge>
                          )}
                        </div>
                        <small className="text-light fw-semibold ms-auto">
                          <i className="bi bi-clock me-1 text-warning"></i>
                          {formatDateTime(item.timestamp)}
                        </small>
                      </div>

                      <h6 className="text-info fw-bold mb-1">{item.title}</h6>
                      <p className="mb-0 text-light" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.45' }}>
                        {item.message}
                      </p>
                    </Card.Body>
                  </Card>
                ))
              )
            ) : (
              <div className="text-center py-5 text-muted border border-secondary rounded">
                <i className="bi bi-chat-left-dots display-4 d-block mb-2 opacity-50"></i>
                <h5 className="text-light">No updates found for this selection</h5>
                <p className="small mb-0">Try changing the date or staff filter above.</p>
              </div>
            )}
          </div>
        )}
      </Modal.Body>
      <Modal.Footer className="border-secondary">
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default DailyStaffUpdatesModal;
