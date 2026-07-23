import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Badge, Modal, Form } from 'react-bootstrap';
import api from '../../api';

const AssignedClients = ({ userData }) => {
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');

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
    try {
      await api.put(`/clients/${selectedClient._id}`, { 
        status: newStatus,
        note: note.trim() ? note : undefined
      });
      alert('Client updated successfully');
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
                <Card.Header className="border-secondary d-flex justify-content-between align-items-center">
                  <h5 className="mb-0 text-truncate" style={{maxWidth: '70%'}}>{client.clientName}</h5>
                  {getStatusBadge(client.status)}
                </Card.Header>
                <Card.Body>
                  <p className="mb-2"><strong>Project:</strong> {client.projectName}</p>
                  <p className="mb-2"><strong>Type:</strong> {client.type}</p>
                  <p className="mb-2">
                    <strong>Deadline:</strong> {client.expectedCompletionDate ? new Date(client.expectedCompletionDate).toLocaleDateString() : 'N/A'}
                  </p>
                  
                  <div className="mt-3">
                    <Button variant="outline-info" size="sm" className="w-100" onClick={() => handleShowModal(client)}>
                      Update Status / Add Note
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))
        )}
      </Row>

      {/* Update Modal */}
      <Modal show={showStatusModal} onHide={handleCloseModal} contentClassName="bg-dark text-white border-secondary">
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title>Update Project Status</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedClient && (
            <Form>
              <h6 className="mb-3">Client: {selectedClient.clientName}</h6>
              <Form.Group className="mb-3">
                <Form.Label>Status</Form.Label>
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
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label>Add a Note / Progress Update (Optional)</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  className="bg-dark text-white border-secondary"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What was completed today?"
                />
              </Form.Group>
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
