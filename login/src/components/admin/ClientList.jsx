import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Badge } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api, { fetcher } from '../../api';
import useSWR from 'swr';

const ClientList = () => {
  const navigate = useNavigate();
  const { data: clients, mutate: mutateClients } = useSWR('/clients', fetcher, { fallbackData: [] });
  const { data: staffData } = useSWR('/staff/all', fetcher);
  const staffList = staffData?.staff || staffData || [];

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  const [formData, setFormData] = useState({
    _id: '',
    clientName: '',
    projectName: '',
    type: 'Digital Marketing Service',
    customType: '',
    joiningDate: '',
    expectedCompletionDate: '',
    phoneNumber: '',
    companyAddress: '',
    status: 'Ongoing',
    assignedTo: ''
  });

  // Payment State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentClient, setPaymentClient] = useState(null);
  const [paymentData, setPaymentData] = useState({
    paidAmount: '',
    paymentMethod: 'cash',
    discount: '',
    discountReason: '',
    remarks: ''
  });

  const fetchClients = () => mutateClients();

  const handleShowModal = (client = null) => {
    if (client) {
      setIsEditing(true);
      const isStandardType = ['Digital Marketing Service', 'Software', 'SEO', 'App Development'].includes(client.type);
      
      setFormData({
        _id: client._id,
        clientName: client.clientName,
        projectName: client.projectName,
        type: isStandardType ? client.type : 'Other',
        customType: isStandardType ? '' : client.type,
        joiningDate: new Date(client.joiningDate).toISOString().split('T')[0],
        expectedCompletionDate: client.expectedCompletionDate ? new Date(client.expectedCompletionDate).toISOString().split('T')[0] : '',
        phoneNumber: client.phoneNumber,
        companyAddress: client.companyAddress || '',
        status: client.status,
        assignedTo: client.assignedTo?._id || '',
        projectCost: client.projectCost || 0
      });
    } else {
      setIsEditing(false);
      setFormData({
        _id: '',
        clientName: '',
        projectName: '',
        type: 'Digital Marketing Service',
        customType: '',
        joiningDate: new Date().toISOString().split('T')[0],
        expectedCompletionDate: '',
        phoneNumber: '',
        companyAddress: '',
        status: 'Ongoing',
        assignedTo: '',
        projectCost: 0
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleSave = async () => {
    try {
      const payload = {
        clientName: formData.clientName,
        projectName: formData.projectName,
        type: formData.type === 'Other' ? formData.customType : formData.type,
        joiningDate: formData.joiningDate,
        expectedCompletionDate: formData.expectedCompletionDate || null,
        phoneNumber: formData.phoneNumber,
        companyAddress: formData.companyAddress,
        status: formData.status,
        assignedTo: formData.assignedTo || null,
        projectCost: formData.projectCost
      };

      if (isEditing) {
        await api.put(`/clients/${formData._id}`, payload);
        alert('Client updated successfully');
      } else {
        await api.post('/clients', payload);
        alert('Client added successfully');
      }
      handleCloseModal();
      fetchClients();
    } catch (error) {
      console.error('Error saving client:', error);
      alert('Failed to save client');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this client?')) {
      try {
        await api.delete(`/clients/${id}`);
        fetchClients();
      } catch (error) {
        console.error('Error deleting client:', error);
        alert('Failed to delete client');
      }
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

  const handleShowPaymentModal = (client) => {
    setPaymentClient(client);
    setPaymentData({ paidAmount: '', paymentMethod: 'cash', discount: '', discountReason: '', remarks: '' });
    setShowPaymentModal(true);
  };

  const handleRecordPayment = async () => {
    if (!paymentData.paidAmount) {
      alert("Amount is required");
      return;
    }
    
    const staffData = JSON.parse(localStorage.getItem("adminData") || localStorage.getItem("superadminData") || "{}");

    try {
      const payload = {
        category: 'client',
        id: paymentClient._id,
        paidAmount: Number(paymentData.paidAmount),
        paymentMethod: paymentData.paymentMethod,
        discount: paymentData.discount ? Number(paymentData.discount) : 0,
        discountReason: paymentData.discountReason,
        remarks: paymentData.remarks,
        staffname: staffData.name || 'Admin',
        staffemail: staffData.email || 'admin@nexus.com'
      };

      await api.post('/payment', payload);
      alert('Payment recorded successfully');
      setShowPaymentModal(false);
      fetchClients();
    } catch (error) {
      console.error('Error recording payment:', error);
      alert('Failed to record payment');
    }
  };

  const filteredClients = clients.filter(client => {
    const searchMatch = 
      client.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      client.projectName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.phoneNumber?.includes(searchTerm);
    const statusMatch = statusFilter === 'All' || client.status === statusFilter;
    const typeMatch = typeFilter === 'All' || client.type === typeFilter;
    return searchMatch && statusMatch && typeMatch;
  });

  return (
    <Container fluid className="py-3">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="text-white">Client Management</h2>
        <Button variant="primary" onClick={() => handleShowModal()}>
          <i className="bi bi-plus-circle me-2"></i>Register Client
        </Button>
      </div>

      <Card className="bg-dark text-white border-secondary mb-3">
        <Card.Body>
          <Row>
            <Col md={6} lg={4} className="mb-2 mb-lg-0">
              <InputGroup>
                <InputGroup.Text className="bg-secondary text-white border-secondary"><i className="bi bi-search"></i></InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Search clients..."
                  className="bg-dark text-white border-secondary"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={3} lg={4} className="mb-2 mb-md-0">
              <Form.Select 
                className="bg-dark text-white border-secondary"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="All">All Types</option>
                <option value="Digital Marketing Service">Digital Marketing</option>
                <option value="Software">Software</option>
                <option value="SEO">SEO</option>
                <option value="App Development">App Development</option>
              </Form.Select>
            </Col>
            <Col md={3} lg={4}>
              <Form.Select 
                className="bg-dark text-white border-secondary"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
                <option value="Paused">Paused</option>
                <option value="Dropped">Dropped</option>
              </Form.Select>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <Card className="bg-dark text-white border-secondary">
        <Card.Body>
          <div className="table-responsive">
            <Table hover variant="dark" className="align-middle">
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Project</th>
                  <th>Type</th>
                  <th>Joining Date</th>
                  <th>Assigned To</th>
                  <th>Cost / Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredClients.map(client => (
                  <tr key={client._id}>
                    <td>
                      <div className="fw-bold text-capitalize">{client.clientName}</div>
                      <small className="text-muted">{client.phoneNumber}</small>
                    </td>
                    <td className="text-capitalize">{client.projectName}</td>
                    <td className="text-capitalize">{client.type}</td>
                    <td>{new Date(client.joiningDate).toLocaleDateString()}</td>
                    <td className="text-capitalize">{client.assignedTo ? client.assignedTo.name : <span className="text-muted">Unassigned</span>}</td>
                    <td>₹{client.projectCost || 0}</td>
                    <td>{getStatusBadge(client.status)}</td>
                    <td>
                      <Button variant="outline-success" size="sm" className="me-2" onClick={() => handleShowPaymentModal(client)}>
                        <i className="bi bi-cash-coin"></i>
                      </Button>
                      <Button variant="outline-primary" size="sm" className="me-2" onClick={() => navigate('/client-details', { state: { client } })}>
                        <i className="bi bi-eye"></i>
                      </Button>
                      <Button variant="outline-info" size="sm" className="me-2" onClick={() => handleShowModal(client)}>
                        <i className="bi bi-pencil"></i>
                      </Button>
                      <Button variant="outline-danger" size="sm" onClick={() => handleDelete(client._id)}>
                        <i className="bi bi-trash"></i>
                      </Button>
                    </td>
                  </tr>
                ))}
                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center py-4 text-muted">
                      No clients found.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      {/* Client Form Modal */}
      <Modal show={showModal} onHide={handleCloseModal} size="lg" contentClassName="bg-dark text-white border-secondary">
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title>{isEditing ? 'Edit Client' : 'Register New Client'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Client Name</Form.Label>
                  <Form.Control
                    type="text"
                    className="bg-dark text-white border-secondary"
                    value={formData.clientName}
                    onChange={(e) => setFormData({...formData, clientName: e.target.value})}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Project Name</Form.Label>
                  <Form.Control
                    type="text"
                    className="bg-dark text-white border-secondary"
                    value={formData.projectName}
                    onChange={(e) => setFormData({...formData, projectName: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Project Type</Form.Label>
                  <Form.Select
                    className="bg-dark text-white border-secondary"
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value})}
                  >
                    <option value="Digital Marketing Service">Digital Marketing Service</option>
                    <option value="Software">Software</option>
                    <option value="SEO">SEO</option>
                    <option value="App Development">App Development</option>
                    <option value="Other">Other (Specify manually)</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              {formData.type === 'Other' && (
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Specify Type</Form.Label>
                    <Form.Control
                      type="text"
                      className="bg-dark text-white border-secondary"
                      value={formData.customType}
                      onChange={(e) => setFormData({...formData, customType: e.target.value})}
                      placeholder="Enter project type"
                    />
                  </Form.Group>
                </Col>
              )}
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Joining Date</Form.Label>
                  <Form.Control
                    type="date"
                    className="bg-dark text-white border-secondary"
                    value={formData.joiningDate}
                    onChange={(e) => setFormData({...formData, joiningDate: e.target.value})}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Expected Completion Date (Optional)</Form.Label>
                  <Form.Control
                    type="date"
                    className="bg-dark text-white border-secondary"
                    value={formData.expectedCompletionDate}
                    onChange={(e) => setFormData({...formData, expectedCompletionDate: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Phone Number</Form.Label>
                  <Form.Control
                    type="text"
                    className="bg-dark text-white border-secondary"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Assign To Staff / Admin</Form.Label>
                  <Form.Select
                    className="bg-dark text-white border-secondary"
                    value={formData.assignedTo}
                    onChange={(e) => setFormData({...formData, assignedTo: e.target.value})}
                  >
                    <option value="">-- Unassigned --</option>
                    {staffList.map(staff => (
                      <option key={staff._id} value={staff._id}>
                        {staff.name} ({staff.role})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group className="mb-3">
                  <Form.Label>Agreed Amount / Cost (₹)</Form.Label>
                  <Form.Control
                    type="number"
                    className="bg-dark text-white border-secondary"
                    value={formData.projectCost}
                    onChange={(e) => setFormData({...formData, projectCost: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={12}>
                <Form.Group className="mb-3">
                  <Form.Label>Company Address (Optional)</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    className="bg-dark text-white border-secondary"
                    value={formData.companyAddress}
                    onChange={(e) => setFormData({...formData, companyAddress: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>

            {isEditing && (
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Status</Form.Label>
                    <Form.Select
                      className="bg-dark text-white border-secondary"
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value})}
                    >
                      <option value="Ongoing">Ongoing</option>
                      <option value="Paused">Paused</option>
                      <option value="Dropped">Dropped</option>
                      <option value="Rejoined">Rejoined</option>
                      <option value="Completed">Completed</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>
            )}

          </Form>
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button variant="secondary" onClick={handleCloseModal}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave}>
            {isEditing ? 'Update Client' : 'Register Client'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Payment Modal */}
      <Modal show={showPaymentModal} onHide={() => setShowPaymentModal(false)} contentClassName="bg-dark text-white border-secondary">
         <Modal.Header closeButton closeVariant="white" className="border-secondary">
            <Modal.Title>Record Payment for {paymentClient?.clientName}</Modal.Title>
         </Modal.Header>
         <Modal.Body>
            <Form>
               <Form.Group className="mb-3">
                  <Form.Label>Paid Amount (₹)</Form.Label>
                  <Form.Control type="number" className="bg-dark text-white border-secondary" value={paymentData.paidAmount} onChange={e => setPaymentData({...paymentData, paidAmount: e.target.value})} />
               </Form.Group>
               <Form.Group className="mb-3">
                  <Form.Label>Payment Method</Form.Label>
                  <Form.Select className="bg-dark text-white border-secondary" value={paymentData.paymentMethod} onChange={e => setPaymentData({...paymentData, paymentMethod: e.target.value})}>
                     <option value="cash">Cash</option>
                     <option value="gpay">Google Pay</option>
                     <option value="bank">Bank Transfer</option>
                  </Form.Select>
               </Form.Group>
               <Row>
                  <Col md={6}>
                     <Form.Group className="mb-3">
                        <Form.Label>Discount (Optional)</Form.Label>
                        <Form.Control type="number" className="bg-dark text-white border-secondary" value={paymentData.discount} onChange={e => setPaymentData({...paymentData, discount: e.target.value})} />
                     </Form.Group>
                  </Col>
                  <Col md={6}>
                     <Form.Group className="mb-3">
                        <Form.Label>Discount Reason</Form.Label>
                        <Form.Control type="text" className="bg-dark text-white border-secondary" value={paymentData.discountReason} onChange={e => setPaymentData({...paymentData, discountReason: e.target.value})} disabled={!paymentData.discount} />
                     </Form.Group>
                  </Col>
               </Row>
               <Form.Group className="mb-3">
                  <Form.Label>Remarks (Optional)</Form.Label>
                  <Form.Control as="textarea" rows={2} className="bg-dark text-white border-secondary" value={paymentData.remarks} onChange={e => setPaymentData({...paymentData, remarks: e.target.value})} />
               </Form.Group>
            </Form>
         </Modal.Body>
         <Modal.Footer className="border-secondary">
            <Button variant="secondary" onClick={() => setShowPaymentModal(false)}>Cancel</Button>
            <Button variant="success" onClick={handleRecordPayment}>Record Payment</Button>
         </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default ClientList;
