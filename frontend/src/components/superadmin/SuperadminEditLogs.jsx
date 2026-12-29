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
  const creditLogs = (response.data.logs || []).filter(
    log => log.type === "credit"
  );

  console.log("CREDIT AUDIT LOGS:", creditLogs);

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
      if (typeFilter === 'student-deletions') {
        filtered = filtered.filter(log => log.type === 'student' && log.action === 'delete');
      } else {
        filtered = filtered.filter(log => log.type === typeFilter);
      }
    }

    // Filter by Month & Year
   filtered = filtered.filter(log => {
  if (!log.timestamp) return false;

  const d = new Date(log.timestamp);

  if (Number.isNaN(d.getTime())) return false;

  return (
    d.getMonth() === Number(selectedMonth) &&
    d.getFullYear() === Number(selectedYear)
  );
});

    // Filter by Search Term (Editor or Target name)
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(log => 
        log.targetName?.toLowerCase().includes(term) ||
        log.editedBy?.toLowerCase().includes(term) ||
        log.editedByEmail?.toLowerCase().includes(term) ||
        log.targetId?.toString().toLowerCase().includes(term) ||
        log.reason?.toLowerCase().includes(term)
      );
    }

    setFilteredLogs(filtered);
  };
 


const formatCreditDeletion = (changes) => {
  const credit = changes?.creditRecord;
  if (!credit) return null;

  const formatAmount = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const from = credit.from || {};
  const to = credit.to || {};

  const fields = [
    {
      label: "Borrowed Amount",
      oldValue: formatAmount(from.borrowedAmount),
      newValue: formatAmount(to.borrowedAmount),
    },
    {
      label: "Total Repaid",
      oldValue: formatAmount(from.totalRepaid),
      newValue: formatAmount(to.totalRepaid),
    },
    {
      label: "Balance",
      oldValue: formatAmount(from.balance),
      newValue: formatAmount(to.balance),
    },
    {
      label: "Status",
      oldValue: changes.status?.oldValue || "-",
      newValue: changes.status?.newValue || "-",
    },
    {
      label: "Deleted Amount",
      oldValue: formatAmount(changes.deletedAmount?.oldValue),
      newValue: formatAmount(changes.deletedAmount?.newValue),
    },
    {
      label: "Category",
      oldValue: changes.category?.oldValue || "-",
      newValue: changes.category?.newValue || "-",
    },
    {
      label: "Company",
      oldValue: changes.company?.oldValue || "-",
      newValue: changes.company?.newValue || "-",
    },
  ];

  return (
    <div className="mt-2 d-flex flex-column gap-1">
      {fields.map((field) => (
        <div
          key={field.label}
          className="d-flex flex-wrap justify-content-between gap-2 small"
        >
          <span className="text-secondary">{field.label}</span>
          <span className="text-end">
            <span className="text-danger text-decoration-line-through">
              {field.oldValue}
            </span>
            <i className="bi bi-arrow-right text-success mx-2"></i>
            <strong className="text-light">{field.newValue}</strong>
          </span>
        </div>
      ))}
    </div>
  );
};


  const formatChanges = (changes) => {
    if (!changes || Object.keys(changes).length === 0) return <em className="text-secondary small">No detailed changes logged</em>;

    const isEmptyVal = (val) => {
      return val === null || val === undefined || (typeof val === 'string' && val.trim() === '');
    };

    const validEntries = Object.entries(changes).filter(([field, diff]) => {
      if (
  field === 'creditRecord' &&
  changes?.creditRecord &&
  !changes.creditRecord.from &&
  !changes.creditRecord.to
) {
  return false;
}
      if (field === 'editHistory' || field === 'history' || field === '_id' || field === '__v' || field === 'updatedAt') return false;
     const fromVal = diff?.from ?? diff?.oldValue;
const toVal = diff?.to ?? diff?.newValue;
      // Filter out redundant empty -> empty entries (e.g. null -> "", undefined -> "")
      if (isEmptyVal(fromVal) && isEmptyVal(toVal)) return false;
      return true;
    });

    if (validEntries.length === 0) {
      return <em className="text-secondary small">No detailed changes logged</em>;
    }

    const formatVal = (val) => {
      if (isEmptyVal(val)) return <span className="opacity-50">empty</span>;
      if (typeof val === 'object') {
        if (Array.isArray(val)) {
          if (val.length === 0) return '[]';
          const items = val.map(item => {
            if (typeof item === 'object' && item !== null) {
              return item.name || item.title || item.code || 'Item';
            }
            return String(item);
          }).filter(Boolean);
          if (items.length > 0) return `[${items.join(', ')}]`;
          return `Array (${val.length} items)`;
        }
        // Object formatting
        const entries = Object.entries(val);
        if (entries.length <= 2) {
          return JSON.stringify(val);
        }
        return `{${entries.slice(0, 2).map(([k, v]) => `${k}: ${typeof v === 'object' ? '...' : v}`).join(', ')}...}`;
      }
      return String(val);
    };

    return (
      <div className="d-flex flex-column gap-1.5 py-1" style={{ maxWidth: '100%' }}>
        {validEntries.map(([field, diff]) => {
          const fromVal = diff?.from ?? diff?.oldValue;
          const toVal = diff?.to ?? diff?.newValue;

          return (
            <div key={field} className="small d-flex flex-wrap gap-1 align-items-center" style={{ lineHeight: '1.4' }}>
              <Badge bg="secondary" className="font-monospace text-capitalize py-1 px-1.5" style={{ fontSize: '0.68rem', opacity: 0.9 }}>
                {field}
              </Badge>
              <span className="text-danger text-decoration-line-through text-break font-monospace" style={{ fontSize: '0.75rem', maxWidth: '280px' }}>
                {formatVal(fromVal)}
              </span>
              <i className="bi bi-arrow-right text-success small mx-1"></i>
              <span className="text-success fw-bold text-break font-monospace" style={{ fontSize: '0.75rem', maxWidth: '280px' }}>
                {formatVal(toVal)}
              </span>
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
      <Card className="bg-dark text-white border-secondary mb-3">
        <Card.Body className="p-3">
          <Row className="g-2 g-md-3 align-items-center">
            {/* Search Input */}
            <Col xs={12} md={4}>
              <Form.Group>
                <Form.Label className="small text-secondary mb-1">Search Logs</Form.Label>
                <InputGroup size="sm">
                  <InputGroup.Text className="bg-dark text-secondary border-secondary">
                    <i className="bi bi-search"></i>
                  </InputGroup.Text>
                  <Form.Control
                    type="text"
                    placeholder="Search by editor, target..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-dark text-white border-secondary"
                    style={{ fontSize: '0.85rem' }}
                  />
                  {searchTerm && (
                    <Button 
                      variant="outline-secondary" 
                      onClick={() => setSearchTerm('')} 
                      className="border-secondary text-light"
                      title="Clear search"
                    >
                      <i className="bi bi-x-lg"></i>
                    </Button>
                  )}
                </InputGroup>
              </Form.Group>
            </Col>

            {/* Month Select */}
            <Col xs={6} sm={4} md={2}>
              <Form.Group>
                <Form.Label className="small text-secondary mb-1">Month</Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="bg-dark text-white border-secondary"
                  style={{ fontSize: '0.85rem' }}
                >
                  {months.map(m => (
                    <option key={m.value} value={m.value}>{m.name}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Year Select */}
            <Col xs={6} sm={4} md={2}>
              <Form.Group>
                <Form.Label className="small text-secondary mb-1">Year</Form.Label>
                <Form.Select
                  size="sm"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="bg-dark text-white border-secondary"
                  style={{ fontSize: '0.85rem' }}
                >
                  {years.map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Log Type Select */}
            <Col xs={12} sm={8} md={4}>
              <Form.Group>
                <Form.Label className="small text-secondary mb-1">Log Type</Form.Label>
                <Form.Select
                  size="sm"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="bg-dark text-white border-secondary"
                  style={{ fontSize: '0.85rem' }}
                >
                  <option value="all">All Logs (All Types)</option>
                  <option value="staff">Staff Edits</option>
                  <option value="student">Student Edits & Deletions</option>
                  <option value="student-deletions">Student Deletions Only</option>
                  <option value="task">Task Edits</option>
                  <option value="payment">Payment Edits</option>
                  <option value="expense">Expense Logs</option>
                  <option value="credit">Liability/credit</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Logs Table */}
      <Card className="bg-dark text-white border-secondary">
        <Card.Header className="border-secondary py-2.5 d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2">
            <h5 className="mb-0 fs-6 fw-bold">Audit Trail List</h5>
            <span className="text-secondary small">({months.find(m => m.value === Number(selectedMonth))?.name} {selectedYear})</span>
          </div>
          <Badge bg="info" pill className="px-2.5 py-1.5">{filteredLogs.length} events found</Badge>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover variant="dark" className="mb-0 small align-middle" style={{ minWidth: '920px' }}>
              <thead>
                <tr>
                  <th className="border-secondary py-2.5 small text-center" style={{ width: '175px', minWidth: '165px' }}>Date & Time</th>
                  <th className="border-secondary py-2.5 small text-center" style={{ width: '100px', minWidth: '90px' }}>Type</th>
                  <th className="border-secondary py-2.5 small text-start" style={{ width: '230px', minWidth: '190px' }}>Target Subject</th>
                  <th className="border-secondary py-2.5 small text-start" style={{ width: '190px', minWidth: '160px' }}>Edited By</th>
                  <th className="border-secondary py-2.5 small text-start" style={{ minWidth: '280px' }}>Changes Summary</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="py-5 text-center">
                      <Spinner animation="border" variant="primary" size="sm" className="me-2" />
                      Loading activity logs...
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-5 text-center text-muted">
                      <i className="bi bi-info-circle display-6 mb-2 d-block text-secondary"></i>
                      No edit logs captured in {months.find(m => m.value === Number(selectedMonth))?.name} {selectedYear}.
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log, idx) => (
                    <tr key={log.id || idx} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                      <td className="py-2.5 text-center text-nowrap" style={{ width: '175px' }}>
                        <span className="fw-semibold text-light">
                          {log.timestamp 
                            ? new Date(log.timestamp).toLocaleString("en-IN", {
                                day: "numeric",
                                month: "numeric",
                                year: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                                hour12: true,
                              }).toUpperCase()
                            : "-"}
                        </span>
                      </td>
                      <td className="py-2.5 text-center" style={{ width: '100px' }}>
                        <div className="d-flex flex-column align-items-center gap-1">
                          <Badge 
                            bg={
                              log.type === "staff" ? "info" : 
                              log.type === "task" ? "primary" : 
                              log.type === "payment" ? "success" : 
                              log.type === "credit"? "primary":
                              log.type === "expense" ? "danger" : "warning"
                            } 
                            className="text-capitalize px-2 py-0.5"
                            style={{ fontSize: '0.72rem' }}
                          >
                            {log.type}
                          </Badge>
                          {log.action === "delete" && (
                            <Badge bg="danger" className="text-uppercase px-1.5 py-0.5" style={{ fontSize: '0.62rem' }}>
                              <i className="bi bi-trash-fill me-1"></i>Deleted
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 text-start" style={{ width: '230px', maxWidth: '260px' }}>
                        <div className="fw-semibold text-light text-truncate" title={log.targetName}>
                          {log.action === "delete" ? (
                            <>
                              <span className="badge bg-danger bg-opacity-25 text-danger border border-danger border-opacity-50 me-1.5 px-1 py-0.5" style={{ fontSize: '0.65rem' }}>
                                DELETED
                              </span>
                              <span className="text-danger-emphasis text-decoration-line-through">
                                {log.targetName.replace(/^\[DELETED\]\s*/i, '')}
                              </span>
                            </>
                          ) : (
                            log.targetName
                          )}
                        </div>
                        {log.targetId && !/^[0-9a-fA-F]{24}$/.test(String(log.targetId)) && (
                          <small className="d-block text-secondary text-truncate" style={{ fontSize: '0.72rem' }} title={String(log.targetId)}>
                            ID: {log.targetId}
                          </small>
                        )}
                      </td>
                      <td className="py-2.5 text-start" style={{ width: '190px', maxWidth: '200px' }}>
                        <div className="d-flex align-items-center gap-1.5 flex-wrap">
                          <span className="fw-medium text-light text-truncate" title={log.editedBy}>
                            {log.editedBy}
                          </span>
                          {log.editedByRole && (
                            <Badge bg={log.editedByRole.toLowerCase() === 'superadmin' ? 'danger' : 'info'} className="text-capitalize" style={{ fontSize: '0.62rem' }}>
                              {log.editedByRole}
                            </Badge>
                          )}
                        </div>
                        {log.editedByEmail && log.editedByEmail.toLowerCase() !== log.editedBy?.toLowerCase() && (
                          <small className="d-block text-secondary text-truncate" style={{ fontSize: '0.72rem' }} title={log.editedByEmail}>
                            {log.editedByEmail}
                          </small>
                        )}
                      </td>
                      <td className="py-2.5 text-start" style={{ minWidth: '280px' }}>
                        {log.reason && (
                          <div 
                            className={`mb-2 p-2 rounded border border-opacity-50 text-white shadow-sm ${log.action === 'delete' ? 'border-danger' : 'border-warning'}`} 
                            style={{ background: log.action === 'delete' ? 'rgba(220, 53, 69, 0.18)' : 'rgba(245, 158, 11, 0.15)', fontSize: '0.8rem' }}
                          >
                            <div className={`d-flex align-items-center gap-1.5 fw-bold mb-1 ${log.action === 'delete' ? 'text-danger' : 'text-warning'}`} style={{ fontSize: '0.75rem', letterSpacing: '0.3px' }}>
                              <i className={`bi ${log.action === 'delete' ? 'bi-trash-fill' : 'bi-chat-square-text-fill'}`}></i>
                              <span>{log.action === 'delete' ? 'DELETION REASON:' : 'EDIT REMARK / REASON:'}</span>
                            </div>
                            <div className="text-light fw-medium ps-3" style={{ wordBreak: 'break-word', fontStyle: 'italic' }}>
                              "{log.reason}"
                            </div>
                          </div>
                        )}
                        {formatCreditDeletion(log.changes)}
                        {!(log.type === 'credit' && log.action === 'delete') &&
                          formatChanges(log.changes)}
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
