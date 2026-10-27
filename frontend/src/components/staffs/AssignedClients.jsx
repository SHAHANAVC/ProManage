import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Badge, Modal, Form } from 'react-bootstrap';
import api from '../../api';

const AssignedClients = ({ userData }) => {
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');

  const isAdmin = ['admin', 'superAdmin'].includes(userData?.role);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      const response = await api.get('/clients');
      setClients(response.data);
    } catch (error) {
      console.error('Error fetching assigned clients:', error);
    }
  };

  const handleShowModal = (client) => {
    setSelectedClient(client);
    setNewStatus(client.status);
    setNote('');
    setShowStatusModal(true);
  };

  const handleCloseModal = () => {
    setShowStatusModal(false);
    setSelectedClient(null);
  };

  const handleUpdate = async () => {
    if (!isAdmin && !note.trim()) {
      alert('Please enter a note / progress update before saving');
      return;
    }
    try {
      const payload = {
        note: note.trim() ? note : undefined
      };
      if (isAdmin) {
        payload.status = newStatus;
      }

      await api.put(`/clients/${selectedClient._id}`, payload);
      alert('Updated successfully!');
      handleCloseModal();
      fetchClients();
    } catch (error) {
      console.error('Error updating client:', error);
      alert('Failed to update client');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Ongoing': return <Badge bg="primary">Ongoing</Badge>;
      case 'Completed': return <Badge bg="success">Completed</Badge>;
      case 'Paused': return <Badge bg="warning" text="dark">Paused</Badge>;
      case 'Dropped': return <Badge bg="danger">Dropped</Badge>;
      case 'Rejoined': return <Badge bg="info">Rejoined</Badge>;
      default: return <Badge bg="secondary">{status}</Badge>;
    }
  };

  return (
    <Container fluid className="py-3">
      <h3 className="text-white mb-4">My Assigned Clients</h3>

      <Row>
        {clients.length === 0 ? (
          <Col>
            <div className="text-center py-5 text-muted">
              <i className="bi bi-folder2-open display-1"></i>
              <p className="mt-3">No clients assigned to you yet.</p>
            </div>
          </Col>
        ) : (
          clients.map(client => (
            <Col md={6} lg={4} key={client._id} className="mb-4">
              <Card className="bg-dark text-white border-secondary h-100 stats-card">
                <Card.Header className="border-secondary d-flex justify-content-between align-items-start gap-2">
                  <h5 className="mb-0 flex-grow-1 min-w-0 text-wrap-break" style={{ fontSize: '1rem' }}>{client.clientName}</h5>
                  <div className="flex-shrink-0 align-self-start">
                    {getStatusBadge(client.status)}
                  </div>
                </Card.Header>
                <Card.Body>
                  <p className="mb-2 text-wrap-break"><strong>Project:</strong> {client.projectName}</p>
                  <p className="mb-2 text-wrap-break"><strong>Type:</strong> {client.type}</p>
                  {client.email && (
                    <p className="mb-2 text-truncate" title={client.email}>
                      <strong>Email:</strong> <a href={`mailto:${client.email}`} className="text-info text-decoration-none">{client.email}</a>
                    </p>
                  )}
                  <p className="mb-2">
                    <strong>Deadline:</strong> {client.expectedCompletionDate ? new Date(client.expectedCompletionDate).toLocaleDateString() : 'N/A'}
                  </p>
                  {client.notes && client.notes.length > 0 && (
                    <small className="text-info d-block mb-2">
                      <i className="bi bi-chat-left-text me-1"></i> {client.notes.length} Progress Notes
                    </small>
                  )}

                  <div className="mt-3">
                    <Button variant="outline-info" size="sm" className="w-100" onClick={() => handleShowModal(client)}>
                      {isAdmin ? 'Update Status / Add Note' : 'Add Note & View History'}
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))
        )}
      </Row>

      {/* Update Modal */}
      <Modal show={showStatusModal} onHide={handleCloseModal} centered contentClassName="bg-dark text-white border-secondary">
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title>
            {isAdmin ? 'Update Project Status' : 'Add Progress Update & History'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedClient && (
            <Form>
              <h6 className="mb-2 text-white fw-bold">Client: {selectedClient.clientName}</h6>
              
              {/* Status Section */}
              <div className="mb-3">
                <Form.Label className="text-light">Current Status</Form.Label>
                {isAdmin ? (
                  <Form.Select
                    className="bg-dark text-white border-secondary"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                  >
                    <option value="Ongoing">Ongoing</option>
                    <option value="Paused">Paused</option>
                    <option value="Dropped">Dropped</option>
                    <option value="Rejoined">Rejoined</option>
                    <option value="Completed">Completed</option>
                  </Form.Select>
                ) : (
                  <div>
                    {getStatusBadge(selectedClient.status)}
                  </div>
                )}
              </div>

              {/* Note / Progress Update */}
              <Form.Group className="mb-4">
                <Form.Label className="text-light">Add a Note / Progress Update</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  className="bg-dark text-white border-secondary"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What was completed today?"
                />
              </Form.Group>

              {/* Status & Update History */}
              <div>
                <h6 className="border-bottom border-secondary pb-2 mb-2 text-info">
                  <i className="bi bi-clock-history me-1"></i> Update History
                </h6>
                {selectedClient.notes && selectedClient.notes.length > 0 ? (
                  <div style={{ maxHeight: '200px', overflowY: 'auto' }} className="pe-1">
                    {selectedClient.notes.slice().reverse().map((n, index) => (
                      <div key={index} className="p-2 mb-2 rounded bg-secondary bg-opacity-25 border border-secondary">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <strong className="small text-info">
                            {n.addedBy?.name || 'Staff'}
                          </strong>
                          <small className="text-muted" style={{ fontSize: '0.7rem' }}>
                            {n.date ? new Date(n.date).toLocaleString() : ''}
                          </small>
                        </div>
                        <p className="mb-0 small text-light">{n.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <small className="text-muted fst-italic">No progress notes recorded yet.</small>
                )}
              </div>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button variant="secondary" onClick={handleCloseModal}>Cancel</Button>
          <Button variant="primary" onClick={handleUpdate}>Save Update</Button>
        </Modal.Footer>
      </Modal>

    </Container>
  );
};

export default AssignedClients;
