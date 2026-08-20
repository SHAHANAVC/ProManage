import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Table, Form, InputGroup, Badge, Button, Spinner, Alert } from 'react-bootstrap';
import api from '../../api';

const SuperadminEditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [typeFilter, setTypeFilter] = useState('all');

  const months = [
    { name: "January", value: 0 },
    { name: "February", value: 1 },
    { name: "March", value: 2 },
    { name: "April", value: 3 },
    { name: "May", value: 4 },
    { name: "June", value: 5 },
    { name: "July", value: 6 },
    { name: "August", value: 7 },
    { name: "September", value: 8 },
    { name: "October", value: 9 },
    { name: "November", value: 10 },
    { name: "December", value: 11 }
  ];

  const years = [];
  const currentYear = new Date().getFullYear();
  for (let y = currentYear - 3; y <= currentYear; y++) {
    years.push(y);
  }

  useEffect(() => {
    fetchLogs();
  }, []);

  useEffect(() => {
    filterLogs();
  }, [logs, searchTerm, selectedMonth, selectedYear, typeFilter]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/staff/audit-logs');
      if (response.data.success) {
        setLogs(response.data.logs || []);
        setError('');
      } else {
        setError('Failed to load edit logs');
      }
    } catch (err) {
      console.error('Error fetching logs:', err);
      setError(err.response?.data?.message || 'Failed to fetch edit logs. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const filterLogs = () => {
    let filtered = logs;

    // Filter by type
    if (typeFilter !== 'all') {
      filtered = filtered.filter(log => log.type === typeFilter);
    }

    // Filter by Month & Year
    filtered = filtered.filter(log => {
      const d = new Date(log.timestamp);
      return d.getMonth() === Number(selectedMonth) && d.getFullYear() === Number(selectedYear);
    });

    // Filter by Search Term (Editor or Target name)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(log => 
        log.targetName?.toLowerCase().includes(term) ||
        log.editedBy?.toLowerCase().includes(term) ||
        log.editedByEmail?.toLowerCase().includes(term) ||
        log.targetId?.toString().toLowerCase().includes(term)
      );
    }

    setFilteredLogs(filtered);
  };

  const formatChanges = (changes) => {
    if (!changes || Object.keys(changes).length === 0) return <em>No detailed changes logged</em>;

    return (
      <div className="d-flex flex-column gap-1">
        {Object.entries(changes).map(([field, diff]) => {
          if (field === 'editHistory' || field === 'history') return null;
          
          let fromVal = diff.from;
          let toVal = diff.to;

          if (typeof fromVal === 'object') fromVal = JSON.stringify(fromVal);
          if (typeof toVal === 'object') toVal = JSON.stringify(toVal);

          return (
            <div key={field} className="small d-flex flex-wrap gap-1 align-items-center mb-1">
              <Badge bg="secondary" className="text-capitalize">{field}</Badge>
              <span className="text-danger text-decoration-line-through">{fromVal !== null && fromVal !== undefined ? String(fromVal) : 'empty'}</span>
              <i className="bi bi-arrow-right text-success"></i>
              <span className="text-success fw-bold">{toVal !== null && toVal !== undefined ? String(toVal) : 'empty'}</span>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Container fluid className="px-1 px-sm-2 px-md-3 py-2">
      <Row className="mb-3">
        <Col>
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
              <div className="text-center text-sm-start">
                <h2 className="text-white mb-1 fs-5 fs-sm-4 fs-md-3">Edit History Logs</h2>
                <p className="text-light mb-0 d-none d-md-block small">View all modifications made to staff, student, task, and payment records</p>
              </div>
            <Button variant="outline-light" size="sm" onClick={fetchLogs} disabled={loading} className="d-flex align-items-center gap-2">
              {loading ? <Spinner animation="border" size="sm" /> : <i className="bi bi-arrow-clockwise"></i>}
              Refresh Logs
            </Button>
          </div>
        </Col>
      </Row>

      {error && (
        <Row className="mb-3">
          <Col>
            <Alert variant="danger" className="py-2">{error}</Alert>
          </Col>
        </Row>
      )}

      {/* Filter Options */}
      <Card className="bg-dark text-white border-secondary mb-4">
        <Card.Body className="p-3">
          <Row className="g-2 g-md-3">
            <Col xs={12} md={4}>
              <Form.Group>
                <Form.Label className="small text-muted">Search Logs</Form.Label>
                <InputGroup size="sm">
                  <InputGroup.Text className="bg-dark text-white border-secondary">
                    <i className="bi bi-search"></i>
                  </InputGroup.Text>
                  <Form.Control
                    type="text"
                    placeholder="Search by editor, target..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-dark text-white border-secondary"
                  />
                </InputGroup>
              </Form.Group>
            </Col>
            <Col xs={6} sm={4} md={2}>
              <Form.Group>
                <Form.Label className="small text-muted">Month</Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="bg-dark text-white border-secondary"
                >
                  {months.map(m => (
                    <option key={m.value} value={m.value}>{m.name}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col xs={6} sm={4} md={2}>
              <Form.Group>
                <Form.Label className="small text-muted">Year</Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="bg-dark text-white border-secondary"
                >
                  {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col xs={12} sm={4} md={4}>
              <Form.Group>
                <Form.Label className="small text-muted">Log Type</Form.Label>
                <Form.Select
                  size="sm"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="bg-dark text-white border-secondary"
                >
                  <option value="all">All Logs (Staff, Students, Tasks & Payments)</option>
                  <option value="staff">Staff Edits Only</option>
                  <option value="student">Student Edits Only</option>
                  <option value="task">Task Edits Only</option>
                  <option value="payment">Payment Edits Only</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Logs Table */}
      <Card className="bg-dark text-white border-secondary">
        <Card.Header className="border-secondary py-2 d-flex justify-content-between align-items-center">
          <h5 className="mb-0 fs-6">Audit Trail List</h5>
          <Badge bg="info">{filteredLogs.length} events found</Badge>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover variant="dark" className="mb-0 small text-center align-middle">
              <thead>
                <tr>
                  <th className="border-secondary py-2 small">Date & Time</th>
                  <th className="border-secondary py-2 small">Type</th>
                  <th className="border-secondary py-2 small">Target Subject</th>
                  <th className="border-secondary py-2 small">Edited By</th>
                  <th className="border-secondary py-2 small text-start">Changes Summary</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="py-5">
                      <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                      Loading activity logs...
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-5 text-muted">
                      <i className="bi bi-info-circle display-6 mb-2 d-block"></i>
                      No edit logs captured in this month.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log, idx) => (
                    <tr key={log.id || idx} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                      <td className="py-3">
                        <span className="fw-semibold">{new Date(log.timestamp).toLocaleString("en-IN")}</span>
                      </td>
                      <td className="py-3">
                        <Badge 
                          bg={
                            log.type === "staff" ? "info" : 
                            log.type === "task" ? "primary" : 
                            log.type === "payment" ? "success" : "warning"
                          } 
                          className="text-capitalize"
                        >
                          {log.type}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <strong className="text-light">{log.targetName}</strong>
                        {log.targetId && !/^[0-9a-fA-F]{24}$/.test(String(log.targetId)) && (
                          <small className="d-block text-muted">{log.targetId}</small>
                        )}
                      </td>
                      <td className="py-3">
                        <span>{log.editedBy}</span>
                        {log.editedByEmail && log.editedByEmail.toLowerCase() !== log.editedBy.toLowerCase() && (
                          <small className="d-block text-muted">{log.editedByEmail}</small>
                        )}
                      </td>
                      <td className="py-3 text-start">
                        {formatChanges(log.changes)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default SuperadminEditLogs;
