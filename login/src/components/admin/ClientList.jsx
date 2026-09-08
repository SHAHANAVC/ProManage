import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Badge, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api, { fetcher } from '../../api';
import useSWR from 'swr';
import { useAuth } from '../../context/AuthContext';
import PaginationBar from '../common/PaginationBar';

const ClientList = () => {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const isTeamLead = auth.user?.role === 'teamlead';
  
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
    email: '',
    gstNumber: '',
    billingType: 'one_time',
    monthlyAmount: '',
    billingCycleDay: 1,
    companyAddress: '',
    status: 'Ongoing',
    assignedTo: [],
    projectCost: 0
  });

  // Payment State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentClient, setPaymentClient] = useState(null);
  const [paymentData, setPaymentData] = useState({
    paidAmount: '',
    paymentMethod: 'cash',
    gpayAccount: 'tsib',
    otherAccount: '',
    discount: '',
    discountReason: '',
    remarks: ''
  });
  const [submittingPayment, setSubmittingPayment] = useState(false);

  // View Details Modal State
  const [showViewModal, setShowViewModal] = useState(false);
  const [viewClient, setViewClient] = useState(null);

  const handleShowViewModal = (client) => {
    setViewClient(client);
    setShowViewModal(true);
  };

  // Assign Staff Modal State
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignClient, setAssignClient] = useState(null);
  const [selectedStaffIds, setSelectedStaffIds] = useState([]);
  const [staffSearchTerm, setStaffSearchTerm] = useState('');

  const handleShowAssignModal = (client) => {
    setAssignClient(client);
    let assignedArray = [];
    if (client.assignedTo) {
      if (Array.isArray(client.assignedTo)) {
        assignedArray = client.assignedTo.map(s => typeof s === 'object' ? s._id : s);
      } else if (typeof client.assignedTo === 'object') {
        assignedArray = [client.assignedTo._id];
      } else {
        assignedArray = [client.assignedTo];
      }
    }
    setSelectedStaffIds(assignedArray);
    setStaffSearchTerm('');
    setShowAssignModal(true);
  };

  const handleSaveAssignment = async () => {
    if (!assignClient) return;
    try {
      await api.put(`/clients/${assignClient._id}`, {
        assignedTo: selectedStaffIds
      });
      alert('Staff assignments saved successfully!');
      setShowAssignModal(false);
      fetchClients();
    } catch (error) {
      console.error('Error updating staff assignments:', error);
      alert('Failed to update staff assignments');
    }
  };

  const fetchClients = () => mutateClients();

  const handleShowModal = (client = null) => {
    if (client) {
      setIsEditing(true);
      const isStandardType = ['Digital Marketing Service', 'Software', 'SEO', 'App Development'].includes(client.type);
      
      let assignedArray = [];
      if (client.assignedTo) {
        if (Array.isArray(client.assignedTo)) {
          assignedArray = client.assignedTo.map(s => typeof s === 'object' ? s._id : s);
        } else if (typeof client.assignedTo === 'object') {
          assignedArray = [client.assignedTo._id];
        } else {
          assignedArray = [client.assignedTo];
        }
      }

      setFormData({
        _id: client._id,
        clientName: client.clientName,
        projectName: client.projectName,
        type: isStandardType ? client.type : 'Other',
        customType: isStandardType ? '' : client.type,
        joiningDate: new Date(client.joiningDate).toISOString().split('T')[0],
        expectedCompletionDate: client.expectedCompletionDate ? new Date(client.expectedCompletionDate).toISOString().split('T')[0] : '',
        phoneNumber: client.phoneNumber,
        email: client.email || '',
        gstNumber: client.gstNumber || '',
        billingType: client.billingType || 'one_time',
        monthlyAmount: client.monthlyAmount || '',
        billingCycleDay: client.billingCycleDay || 1,
        companyAddress: client.companyAddress || '',
        status: client.status,
        assignedTo: assignedArray,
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
        email: '',
        gstNumber: '',
        billingType: 'one_time',
        monthlyAmount: '',
        billingCycleDay: 1,
        companyAddress: '',
        status: 'Ongoing',
        assignedTo: [],
        projectCost: 0
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleSave = async () => {
    if (!formData.clientName?.trim()) {
      alert('Client Name is required');
      return;
    }
    if (!formData.projectName?.trim()) {
      alert('Project Name is required');
      return;
    }
    if (!formData.phoneNumber?.trim()) {
      alert('Phone Number is required');
      return;
    }
    if (!/^\d{10}$/.test(formData.phoneNumber.trim())) {
      alert('Please enter a valid 10-digit phone number');
      return;
    }

    try {
      const payload = {
        clientName: formData.clientName,
        projectName: formData.projectName,
        type: formData.type === 'Other' ? formData.customType : formData.type,
        joiningDate: formData.joiningDate,
        expectedCompletionDate: formData.expectedCompletionDate || null,
        phoneNumber: formData.phoneNumber,
        email: formData.email ? formData.email.trim() : '',
        gstNumber: formData.gstNumber ? formData.gstNumber.trim().toUpperCase() : '',
        billingType: formData.billingType || 'one_time',
        monthlyAmount: formData.billingType === 'monthly' ? (Number(formData.monthlyAmount) || Number(formData.projectCost) || 0) : 0,
        billingCycleDay: Number(formData.billingCycleDay) || 1,
        companyAddress: formData.companyAddress,
        status: formData.status,
        assignedTo: formData.assignedTo || null,
        projectCost: formData.billingType === 'monthly' ? (Number(formData.monthlyAmount) || 0) : Number(formData.projectCost || 0)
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
    setPaymentData({ paidAmount: '', paymentMethod: 'cash', gpayAccount: 'tsib', otherAccount: '', discount: '', discountReason: '', remarks: '' });
    setShowPaymentModal(true);
  };

  const handleRecordPayment = async () => {
    if (submittingPayment) return;

    if (!paymentData.paidAmount) {
      alert("Amount is required");
      return;
    }

    if (paymentData.paymentMethod === 'gpay' && paymentData.gpayAccount === 'other' && !paymentData.otherAccount.trim()) {
      alert("Please specify the account name for 'Other' payment");
      return;
    }
    
    // Retrieve logged-in user from userData
    const storedUserData = JSON.parse(
      localStorage.getItem("userData") ||
      localStorage.getItem("adminData") ||
      localStorage.getItem("superadminData") ||
      "{}"
    );

    try {
      setSubmittingPayment(true);
      const payload = {
        category: 'client',
        id: paymentClient._id,
        paidAmount: Number(paymentData.paidAmount),
        paymentMethod: paymentData.paymentMethod,
        gpayAccount: paymentData.paymentMethod === 'gpay' ? paymentData.gpayAccount : '',
        otherAccount: paymentData.paymentMethod === 'gpay' && paymentData.gpayAccount === 'other' ? paymentData.otherAccount.trim() : '',
        discount: paymentData.discount ? Number(paymentData.discount) : 0,
        discountReason: paymentData.discountReason,
        remarks: paymentData.remarks,
        staffname: storedUserData.name || 'Staff',
        staffemail: storedUserData.email || ''
      };

      await api.post('/payment', payload);
      alert('Payment recorded successfully');
      setShowPaymentModal(false);
      fetchClients();
    } catch (error) {
      console.error('Error recording payment:', error);
      alert(error.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmittingPayment(false);
    }
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const filteredClients = clients.filter(client => {
    const searchMatch = 
      client.clientName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      client.projectName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.phoneNumber?.includes(searchTerm);
    const statusMatch = statusFilter === 'All' || client.status === statusFilter;
    const typeMatch = typeFilter === 'All' || client.type === typeFilter;
    return searchMatch && statusMatch && typeMatch;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, typeFilter]);

  const totalItems = filteredClients.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedClients = filteredClients.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <Container fluid className="py-3">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="text-white">Client Management</h2>
        {!isTeamLead && (
          <Button variant="primary" onClick={() => handleShowModal()}>
            <i className="bi bi-plus-circle me-2"></i>Register Client
          </Button>
        )}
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
        <Card.Body className="p-2 p-md-3">
          {/* Desktop Table View */}
          <div className="table-responsive d-none d-md-block">
            <Table hover variant="dark" className="align-middle">
              <thead>
                <tr>
                  <th>Client Name</th>
                  <th>Project</th>
                  <th>Type</th>
                  <th>Joining Date</th>
                  <th>Assigned To</th>
                  {!isTeamLead && <th>Cost / Amount</th>}
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedClients.map(client => (
                  <tr key={client._id}>
                    <td style={{maxWidth: '180px'}}>
                      <div className="fw-bold text-capitalize text-truncate" title={client.clientName || ""}>{client.clientName}</div>
                      <small className="text-muted d-block text-truncate" title={client.phoneNumber || ""}>{client.phoneNumber}</small>
                    </td>
                    <td style={{maxWidth: '200px'}}>
                      <div className="text-capitalize text-truncate" title={client.projectName || ""}>{client.projectName}</div>
                    </td>
                    <td className="text-capitalize">{client.type}</td>
                    <td>{new Date(client.joiningDate).toLocaleDateString()}</td>
                    <td className="text-capitalize">
                      {Array.isArray(client.assignedTo) && client.assignedTo.length > 0 ? (
                        client.assignedTo.map((staff, idx) => (
                          <Badge key={idx} bg="info" className="me-1 mb-1 text-capitalize">
                            {typeof staff === 'object' ? staff.name : staff}
                          </Badge>
                        ))
                      ) : client.assignedTo?.name ? (
                        <Badge bg="info" className="text-capitalize">{client.assignedTo.name}</Badge>
                      ) : (
                        <span className="text-muted">Unassigned</span>
                      )}
                    </td>
                    {!isTeamLead && <td>₹{client.projectCost || 0}</td>}
                    <td>{getStatusBadge(client.status)}</td>
                    <td>
                      <Button variant="outline-warning" size="sm" className="me-2" title="Assign Staff Members" onClick={() => handleShowAssignModal(client)}>
                        <i className="bi bi-person-plus-fill"></i>
                      </Button>
                      <Button variant="outline-primary" size="sm" className="me-2" title="View Details" onClick={() => handleShowViewModal(client)}>
                        <i className="bi bi-eye"></i>
                      </Button>
                      {!isTeamLead && (
                        <>
                          <Button variant="outline-success" size="sm" className="me-2" title="Record Payment" onClick={() => handleShowPaymentModal(client)}>
                            <i className="bi bi-cash-coin"></i>
                          </Button>
                          <Button variant="outline-info" size="sm" className="me-2" title="Edit Client" onClick={() => handleShowModal(client)}>
                            <i className="bi bi-pencil"></i>
                          </Button>
                          <Button variant="outline-danger" size="sm" title="Delete Client" onClick={() => handleDelete(client._id)}>
                            <i className="bi bi-trash"></i>
                          </Button>
                        </>
                      )}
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

          {/* Mobile Card Grid View */}
          <div className="d-block d-md-none">
            {paginatedClients.map(client => (
              <Card key={client._id} className="bg-dark text-white border-secondary mb-3 shadow-sm">
                <Card.Body className="p-3">
                  {/* Card Header: Client Name + Status */}
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <div className="flex-grow-1 min-w-0 me-2">
                      <h6 className="fw-bold mb-0 text-capitalize text-white fs-6 text-wrap-break">{client.clientName}</h6>
                      <small className="text-muted"><i className="bi bi-telephone me-1"></i>{client.phoneNumber}</small>
                    </div>
                    <div className="flex-shrink-0 align-self-start">
                      {getStatusBadge(client.status)}
                    </div>
                  </div>

                  {/* Project Name + Type */}
                  <div className="p-2 mb-3 rounded bg-secondary bg-opacity-25 border border-secondary border-opacity-50">
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <span className="fw-semibold text-info text-capitalize small flex-grow-1 min-w-0 text-wrap-break">{client.projectName}</span>
                      <Badge bg="outline-light" className="border border-info text-info small flex-shrink-0 align-self-start" style={{ fontSize: '0.7rem' }}>
                        {client.type}
                      </Badge>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <Row className="g-2 mb-3 small">
                    <Col xs={6}>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>Joining Date</div>
                      <div className="fw-medium text-light">{new Date(client.joiningDate).toLocaleDateString()}</div>
                    </Col>
                    {!isTeamLead && (
                      <Col xs={6}>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>Project Cost</div>
                        <div className="fw-semibold text-success">₹{client.projectCost || 0}</div>
                      </Col>
                    )}
                    <Col xs={12}>
                      <div className="text-muted mb-1" style={{ fontSize: '0.75rem' }}>Assigned To</div>
                      <div>
                        {Array.isArray(client.assignedTo) && client.assignedTo.length > 0 ? (
                          client.assignedTo.map((staff, idx) => (
                            <Badge key={idx} bg="info" className="me-1 mb-1 text-capitalize">
                              {typeof staff === 'object' ? staff.name : staff}
                            </Badge>
                          ))
                        ) : client.assignedTo?.name ? (
                          <Badge bg="info" className="text-capitalize">{client.assignedTo.name}</Badge>
                        ) : (
                          <span className="text-muted small fst-italic">Unassigned</span>
                        )}
                      </div>
                    </Col>
                  </Row>

                  {/* Action Buttons */}
                  <div className="pt-2 border-top border-secondary">
                    <div className="d-flex flex-wrap align-items-center gap-1">
                      <Button variant="outline-warning" size="sm" className="flex-grow-1 py-1 px-2 text-nowrap" style={{ fontSize: '0.78rem' }} title="Assign Staff" onClick={() => handleShowAssignModal(client)}>
                        <i className="bi bi-person-plus-fill me-1"></i>Assign
                      </Button>
                      <Button variant="outline-primary" size="sm" className="flex-grow-1 py-1 px-2 text-nowrap" style={{ fontSize: '0.78rem' }} title="View Details" onClick={() => handleShowViewModal(client)}>
                        <i className="bi bi-eye me-1"></i>View
                      </Button>
                      {!isTeamLead && (
                        <>
                          <Button variant="outline-success" size="sm" className="flex-grow-1 py-1 px-2 text-nowrap" style={{ fontSize: '0.78rem' }} title="Payment" onClick={() => handleShowPaymentModal(client)}>
                            <i className="bi bi-cash-coin me-1"></i>Pay
                          </Button>
                          <Button variant="outline-info" size="sm" className="py-1 px-2" title="Edit Client" onClick={() => handleShowModal(client)}>
                            <i className="bi bi-pencil"></i>
                          </Button>
                          <Button variant="outline-danger" size="sm" className="py-1 px-2" title="Delete Client" onClick={() => handleDelete(client._id)}>
                            <i className="bi bi-trash"></i>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </Card.Body>
              </Card>
            ))}

            {filteredClients.length === 0 && (
              <Card className="bg-dark text-white border-secondary text-center py-4">
                <Card.Body className="text-muted">
                  No clients found.
                </Card.Body>
              </Card>
            )}
          </div>

          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={(page) => setCurrentPage(page)}
            onItemsPerPageChange={(size) => {
              setItemsPerPage(size);
              setCurrentPage(1);
            }}
          />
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
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Phone Number *</Form.Label>
                  <Form.Control
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    className="bg-dark text-white border-secondary"
                    value={formData.phoneNumber}
                    onChange={(e) => {
                      const numericVal = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setFormData({ ...formData, phoneNumber: numericVal });
                    }}
                  />
                  {formData.phoneNumber && formData.phoneNumber.length < 10 && (
                    <Form.Text className="text-warning small">
                      {10 - formData.phoneNumber.length} digits remaining
                    </Form.Text>
                  )}
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Client Email (Optional)</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="e.g. client@company.com"
                    className="bg-dark text-white border-secondary"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>GST Number (Optional)</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. 32AAAAA0000A1Z5"
                    className="bg-dark text-white border-secondary"
                    value={formData.gstNumber}
                    onChange={(e) => setFormData({...formData, gstNumber: e.target.value.toUpperCase()})}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>Billing Model / Payment Plan</Form.Label>
                  <Form.Select
                    className="bg-dark text-white border-secondary"
                    value={formData.billingType}
                    onChange={(e) => setFormData({...formData, billingType: e.target.value})}
                  >
                    <option value="one_time">Fixed Project Cost (One-time)</option>
                    <option value="monthly">Monthly Retainer (Recurring e.g. ₹10,000/mo)</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>

            {formData.billingType === 'monthly' ? (
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Monthly Fee (₹ / month) *</Form.Label>
                    <Form.Control
                      type="number"
                      placeholder="e.g. 10000"
                      className="bg-dark text-white border-secondary"
                      value={formData.monthlyAmount}
                      onChange={(e) => setFormData({...formData, monthlyAmount: e.target.value})}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Billing Cycle (Day of Month: 1-31)</Form.Label>
                    <Form.Control
                      type="number"
                      min="1"
                      max="31"
                      placeholder="e.g. 1"
                      className="bg-dark text-white border-secondary"
                      value={formData.billingCycleDay}
                      onChange={(e) => {
                        let val = e.target.value.replace(/\D/g, '');
                        if (val && Number(val) > 31) val = '31';
                        setFormData({...formData, billingCycleDay: val});
                      }}
                    />
                  </Form.Group>
                </Col>
              </Row>
            ) : (
              <Row>
                <Col md={12}>
                  <Form.Group className="mb-3">
                    <Form.Label>Total Project Cost (₹)</Form.Label>
                    <Form.Control
                      type="number"
                      placeholder="e.g. 50000"
                      className="bg-dark text-white border-secondary"
                      value={formData.projectCost}
                      onChange={(e) => setFormData({...formData, projectCost: e.target.value})}
                    />
                  </Form.Group>
                </Col>
              </Row>
            )}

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

      {/* Dedicated Assign Staff Modal */}
      <Modal show={showAssignModal} onHide={() => setShowAssignModal(false)} size="lg" contentClassName="bg-dark text-white border-secondary">
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title className="d-flex align-items-center gap-2">
            <i className="bi bi-person-plus-fill text-warning fs-4"></i>
            <span>Assign Team Members to Client Project</span>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {assignClient && (
            <div className="p-3 mb-4 rounded border border-secondary" style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)' }}>
              <div className="d-flex justify-content-between align-items-center mb-1">
                <h5 className="mb-0 text-capitalize fw-bold text-info">{assignClient.projectName}</h5>
                <Badge bg="primary">{assignClient.type}</Badge>
              </div>
              <div className="small text-light opacity-75">
                <i className="bi bi-person me-1"></i>Client Name: <strong>{assignClient.clientName}</strong> ({assignClient.phoneNumber})
              </div>
            </div>
          )}

          <Form.Group className="mb-3">
            <InputGroup>
              <InputGroup.Text className="bg-dark text-light border-secondary">
                <i className="bi bi-search"></i>
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Search staff member by name or role..."
                className="bg-dark text-white border-secondary"
                value={staffSearchTerm}
                onChange={(e) => setStaffSearchTerm(e.target.value)}
              />
            </InputGroup>
          </Form.Group>

          <div className="mb-2 d-flex justify-content-between align-items-center">
            <span className="small text-light opacity-75 fw-semibold">Select Staff Members:</span>
            <span className="badge bg-primary">{selectedStaffIds.length} Selected</span>
          </div>

          <div style={{ maxHeight: '320px', overflowY: 'auto' }} className="pe-1">
            <Row className="g-2">
              {staffList
                .filter(staff => 
                  staff.name?.toLowerCase().includes(staffSearchTerm.toLowerCase()) || 
                  staff.role?.toLowerCase().includes(staffSearchTerm.toLowerCase()) ||
                  staff.email?.toLowerCase().includes(staffSearchTerm.toLowerCase())
                )
                .map(staff => {
                  const isSelected = selectedStaffIds.includes(staff._id);
                  return (
                    <Col xs={12} sm={6} key={staff._id}>
                      <div
                        className={`p-3 rounded border d-flex align-items-center justify-content-between cursor-pointer transition-all ${
                          isSelected ? 'border-warning bg-warning bg-opacity-10' : 'border-secondary bg-dark'
                        }`}
                        style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                        onClick={() => {
                          setSelectedStaffIds(prev => 
                            prev.includes(staff._id) 
                              ? prev.filter(id => id !== staff._id) 
                              : [...prev, staff._id]
                          );
                        }}
                      >
                        <div className="d-flex align-items-center gap-2 overflow-hidden">
                          <div className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0" style={{ width: '36px', height: '36px', background: isSelected ? 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)' : 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)', color: 'white', fontWeight: 'bold' }}>
                            {staff.name ? staff.name.charAt(0).toUpperCase() : 'S'}
                          </div>
                          <div className="overflow-hidden">
                            <div className="fw-semibold text-truncate text-white small" style={{ lineHeight: 1.2 }}>{staff.name}</div>
                            <small className="text-muted text-truncate d-block" style={{ fontSize: '0.725rem' }}>{staff.role} • {staff.email}</small>
                          </div>
                        </div>
                        <Form.Check
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}} 
                          onClick={(e) => e.stopPropagation()}
                          style={{ transform: 'scale(1.2)' }}
                        />
                      </div>
                    </Col>
                  );
                })}
            </Row>
          </div>
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button variant="secondary" onClick={() => setShowAssignModal(false)}>
            Cancel
          </Button>
          <Button variant="warning" className="fw-bold px-4" onClick={handleSaveAssignment}>
            <i className="bi bi-check-circle me-1"></i> Save Staff Assignments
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
                      <option value="gpay">Google Pay / UPI</option>
                      <option value="bank">Bank Transfer</option>
                   </Form.Select>
                </Form.Group>
                {paymentData.paymentMethod === 'gpay' && (
                  <div className="p-3 rounded mb-3 border border-secondary" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <Form.Group className="mb-2">
                      <Form.Label className="small fw-bold">Receiving Account</Form.Label>
                      <Form.Select 
                        size="sm" 
                        className="bg-dark text-white border-secondary" 
                        value={paymentData.gpayAccount} 
                        onChange={e => setPaymentData({...paymentData, gpayAccount: e.target.value})}
                      >
                        <option value="tsib">TSIB (TryCode South Indian Bank)</option>
                        <option value="nsib">NSIB (Nexus South Indian Bank)</option>
                        <option value="other">Other Account (Specify)</option>
                      </Form.Select>
                    </Form.Group>
                    {paymentData.gpayAccount === 'other' && (
                      <Form.Group>
                        <Form.Label className="small fw-bold">Account Name / Details <span className="text-danger">*</span></Form.Label>
                        <Form.Control 
                          type="text" 
                          size="sm" 
                          className="bg-dark text-white border-secondary" 
                          placeholder="e.g., Federal Bank / Personal A/C" 
                          value={paymentData.otherAccount} 
                          onChange={e => setPaymentData({...paymentData, otherAccount: e.target.value})} 
                          required 
                        />
                      </Form.Group>
                    )}
                  </div>
                )}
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
            <Button variant="secondary" onClick={() => setShowPaymentModal(false)} disabled={submittingPayment}>Cancel</Button>
            <Button variant="success" onClick={handleRecordPayment} disabled={submittingPayment}>
              {submittingPayment ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Recording...
                </>
              ) : (
                "Record Payment"
              )}
            </Button>
         </Modal.Footer>
      </Modal>

      {/* View Details Modal */}
      <Modal show={showViewModal} onHide={() => setShowViewModal(false)} size="lg" centered contentClassName="bg-dark text-white border-secondary">
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title className="d-flex align-items-center gap-2 fs-5">
            <i className="bi bi-info-circle text-info"></i>
            <span>Client Details & Updates</span>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark">
          {viewClient && (
            <div>
              {/* Client Header Info */}
              <div className="p-3 mb-4 rounded bg-secondary bg-opacity-15 border border-secondary">
                <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
                  <div>
                    <h5 className="fw-bold text-white mb-1 text-capitalize">{viewClient.clientName}</h5>
                    <div className="text-info fw-semibold small text-capitalize"><i className="bi bi-folder2 me-1"></i>{viewClient.projectName}</div>
                  </div>
                  <div>
                    {getStatusBadge(viewClient.status)}
                  </div>
                </div>
              </div>

              {/* Personal & Project Details Grid */}
              <Row className="g-3 mb-4">
                <Col md={6}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>Project Type</small>
                    <span className="fw-semibold text-light text-capitalize">{viewClient.type}</span>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>Phone Number</small>
                    <span className="fw-semibold text-light">{viewClient.phoneNumber || 'N/A'}</span>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>Email</small>
                    <span className="fw-semibold text-light">{viewClient.email || 'Not provided'}</span>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>GST Number</small>
                    <span className="fw-semibold text-light">{viewClient.gstNumber || 'Not provided'}</span>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>Billing Plan</small>
                    <span className="fw-semibold text-warning">
                      {viewClient.billingType === 'monthly'
                        ? `Monthly Retainer (₹${viewClient.monthlyAmount || viewClient.projectCost || 0} / mo)`
                        : `Fixed Cost (₹${viewClient.projectCost || 0})`}
                    </span>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>Joining Date</small>
                    <span className="fw-semibold text-light">{viewClient.joiningDate ? new Date(viewClient.joiningDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                </Col>
                <Col md={6}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>Expected Completion</small>
                    <span className="fw-semibold text-light">{viewClient.expectedCompletionDate ? new Date(viewClient.expectedCompletionDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                </Col>
                <Col md={12}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block" style={{ fontSize: '0.75rem' }}>Company Address</small>
                    <span className="fw-semibold text-light">{viewClient.companyAddress || 'N/A'}</span>
                  </div>
                </Col>
                <Col md={12}>
                  <div className="p-2 rounded bg-dark border border-secondary">
                    <small className="text-muted d-block mb-1" style={{ fontSize: '0.75rem' }}>Assigned To</small>
                    <div>
                      {Array.isArray(viewClient.assignedTo) && viewClient.assignedTo.length > 0 ? (
                        viewClient.assignedTo.map((staff, idx) => (
                          <Badge key={idx} bg="info" className="me-1 mb-1 text-capitalize">
                            {typeof staff === 'object' ? staff.name : staff}
                          </Badge>
                        ))
                      ) : viewClient.assignedTo?.name ? (
                        <Badge bg="info" className="text-capitalize">{viewClient.assignedTo.name}</Badge>
                      ) : (
                        <span className="text-muted small fst-italic">Unassigned</span>
                      )}
                    </div>
                  </div>
                </Col>
              </Row>

              {/* Progress Notes & Staff Updates History */}
              <div>
                <h6 className="border-bottom border-secondary pb-2 mb-3 text-info fw-bold">
                  <i className="bi bi-clock-history me-1"></i> Staff Progress Updates & Notes
                </h6>
                {viewClient.notes && viewClient.notes.length > 0 ? (
                  <div style={{ maxHeight: '250px', overflowY: 'auto' }} className="pe-1">
                    {viewClient.notes.slice().reverse().map((n, index) => (
                      <div key={index} className="p-3 mb-2 rounded bg-secondary bg-opacity-25 border border-secondary">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <strong className="small text-info">
                            {n.addedBy?.name || 'Staff'}
                          </strong>
                          <small className="text-muted" style={{ fontSize: '0.725rem' }}>
                            {n.date ? new Date(n.date).toLocaleString() : ''}
                          </small>
                        </div>
                        <p className="mb-0 small text-light">{n.text}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-muted fst-italic py-2">No progress updates recorded yet.</div>
                )}
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button variant="secondary" onClick={() => setShowViewModal(false)}>Close</Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default ClientList;
