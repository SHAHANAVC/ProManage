import React, { useState, useEffect, useMemo } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Badge, Spinner, OverlayTrigger, Tooltip, ProgressBar, Dropdown } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api, { fetcher } from '../../api';
import useSWR from 'swr';
import { useAuth } from '../../context/AuthContext';
import PaginationBar from '../common/PaginationBar';
import { getTodayISTDateString, toISTDateInputString } from '../../utils/dateUtils';
import { dispatchFinancialSync } from '../../utils/syncEvents';
import { useTheme } from '../../context/ThemeContext';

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

  const [paymentstatus,setpaymentstatus]=useState("");

  const payStatus=async()=>{
    if('Total Agreed Cost' === paidAmount){
      
    }
  }

  const { theme } = useTheme();
  const isLight = theme === 'light';
  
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
  const [viewClientPayments, setViewClientPayments] = useState([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  const fetchClientPayments = async (clientId) => {
    if (!clientId) return;
    setLoadingPayments(true);
    try {
      const res = await api.get(`/payment?clientId=${clientId}`);
      if (res.data?.success && Array.isArray(res.data.data)) {
        const clientFiltered = res.data.data.filter(
          (p) => (p.clientId?._id || p.clientId)?.toString() === clientId.toString()
        );
        setViewClientPayments(clientFiltered);
      } else {
        setViewClientPayments([]);
      }
    } catch (err) {
      console.error("Error fetching client payments:", err);
      setViewClientPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  };

  const handleShowViewModal = (client) => {
    setViewClient(client);
    setShowViewModal(true);
    setViewClientPayments([]);
    fetchClientPayments(client._id);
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
        joiningDate: client.joiningDate ? toISTDateInputString(client.joiningDate) : getTodayISTDateString(),
        expectedCompletionDate: client.expectedCompletionDate ? toISTDateInputString(client.expectedCompletionDate) : '',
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
        joiningDate: getTodayISTDateString(),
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

  const getClientAvatarColor = (name = '') => {
    const colors = [
      'linear-gradient(135deg, #6366f1, #4f46e5)',
      'linear-gradient(135deg, #3b82f6, #2563eb)',
      'linear-gradient(135deg, #10b981, #059669)',
      'linear-gradient(135deg, #f59e0b, #d97706)',
      'linear-gradient(135deg, #8b5cf6, #7c3aed)',
      'linear-gradient(135deg, #ec4899, #db2777)',
      'linear-gradient(135deg, #14b8a6, #0d9488)',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Ongoing':
        return (
          <span className="badge rounded-pill bg-success bg-opacity-15 text-success border border-success border-opacity-25 px-2 py-1 fw-semibold d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }}>
            <span className="rounded-circle bg-success" style={{ width: 6, height: 6 }}></span>
            Ongoing
          </span>
        );
      case 'Completed':
        return (
          <span className="badge rounded-pill bg-primary bg-opacity-15 text-primary border border-primary border-opacity-25 px-2 py-1 fw-semibold d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }}>
            <span className="rounded-circle bg-primary" style={{ width: 6, height: 6 }}></span>
            Completed
          </span>
        );
      case 'Paused':
        return (
          <span className="badge rounded-pill bg-warning bg-opacity-15 text-warning border border-warning border-opacity-25 px-2 py-1 fw-semibold d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }}>
            <span className="rounded-circle bg-warning" style={{ width: 6, height: 6 }}></span>
            Paused
          </span>
        );
      case 'Dropped':
        return (
          <span className="badge rounded-pill bg-danger bg-opacity-15 text-danger border border-danger border-opacity-25 px-2 py-1 fw-semibold d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }}>
            <span className="rounded-circle bg-danger" style={{ width: 6, height: 6 }}></span>
            Dropped
          </span>
        );
      case 'Rejoined':
        return (
          <span className="badge rounded-pill bg-info bg-opacity-15 text-info border border-info border-opacity-25 px-2 py-1 fw-semibold d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }}>
            <span className="rounded-circle bg-info" style={{ width: 6, height: 6 }}></span>
            Rejoined
          </span>
        );
      default:
        return <Badge bg="secondary" className="rounded-pill">{status}</Badge>;
    }
  };

  const getProjectTypeBadge = (type) => {
    switch (type) {
      case 'Software':
        return <Badge bg="info" className="bg-opacity-20 text-info border border-info border-opacity-25 fw-medium">{type}</Badge>;
      case 'App Development':
        return <Badge bg="primary" className="bg-opacity-20 text-primary border border-primary border-opacity-25 fw-medium">{type}</Badge>;
      case 'Digital Marketing Service':
        return <Badge bg="warning" className="bg-opacity-20 text-warning border border-warning border-opacity-25 fw-medium">Digital Marketing</Badge>;
      case 'SEO':
        return <Badge bg="success" className="bg-opacity-20 text-success border border-success border-opacity-25 fw-medium">{type}</Badge>;
      default:
        return <Badge bg="secondary" className="bg-opacity-20 text-light border border-secondary fw-medium">{type}</Badge>;
    }
  };
  const getClientBalance = (client) => {
  const projectCost = Number(client.projectCost) || 0;
  const totalPaid = Number(client.paymentInfo?.totalPaid) || 0;
  const totalDiscount = Number(client.paymentInfo?.totalDiscount) || 0;

  return Number(
    client.paymentInfo?.balance ??
    (projectCost - totalPaid - totalDiscount)
  );
};

const isFixedPaymentCompleted = (client) => {
  if (client.billingType === 'monthly') return false;

  return (
    Number(client.projectCost) > 0 &&
    getClientBalance(client) <= 0
  );
};

  // const handleShowPaymentModal = (client) => {
  //   setPaymentClient(client);
  //   setPaymentData({ paidAmount: '', paymentMethod: 'cash', gpayAccount: 'tsib', otherAccount: '', discount: '', discountReason: '', remarks: '' });
  //   setShowPaymentModal(true);
  // };
  const handleShowPaymentModal = (client) => {
  if (isFixedPaymentCompleted(client)) {
    alert('This client has already completed the full project payment.');
    return;
  }

  setPaymentClient(client);
  setPaymentData({
    paidAmount: '',
    paymentMethod: 'cash',
    gpayAccount: 'tsib',
    otherAccount: '',
    discount: '',
    discountReason: '',
    remarks: ''
  });
  setShowPaymentModal(true);
};

  const handleRecordPayment = async () => {
    if (submittingPayment) return;
if (isFixedPaymentCompleted(paymentClient)) {
  alert('Full project payment has already been completed.');
  setShowPaymentModal(false);
  return;
}

if (paymentClient?.billingType !== 'monthly') {
  const remainingBalance = getClientBalance(paymentClient);

  if (Number(paymentData.paidAmount) > remainingBalance) {
    alert(`Maximum payable balance is ₹${remainingBalance.toLocaleString('en-IN')}`);
    return;
  }
}

const amount = Number(paymentData.paidAmount);

if (!Number.isFinite(amount) || amount <= 0) {
  alert("Enter a valid payment amount");
  return;
}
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
      dispatchFinancialSync('payment-updated');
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

  const clientStats = useMemo(() => {
    const total = clients.length;
    const ongoing = clients.filter(c => c.status === 'Ongoing').length;
    const completed = clients.filter(c => c.status === 'Completed').length;
    const paused = clients.filter(c => c.status === 'Paused').length;
    const totalPaid = clients.reduce((sum, c) => sum + (Number(c.paymentInfo?.totalPaid) || 0), 0);
    const totalBalance = clients.reduce((sum, c) => sum + (Number(c.paymentInfo?.balance) || 0), 0);
    return { total, ongoing, completed, paused, totalPaid, totalBalance };
  }, [clients]);

  const totalItems = filteredClients.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedClients = filteredClients.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <Container fluid className="py-3">
      {/* Header Section */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-4">
        <div>
          <h2 className="fw-bold mb-1 d-flex align-items-center gap-2">
            <i className="bi bi-briefcase text-primary"></i>
            Client Management 
          </h2>
          <p className="text-muted small mb-0">
            Monitor client accounts, project status, staff allocations & payment balances
          </p>
        </div>
        {!isTeamLead && (
          <Button 
            variant="primary" 
            className="d-flex align-items-center gap-2 px-3 py-2 shadow-sm rounded-pill fw-semibold"
            onClick={() => handleShowModal()}
          >
            <i className="bi bi-plus-lg"></i>
            <span>Register Client</span>
          </Button>
        )}
      </div>

      {/* KPI Stats Cards */}
      <Row className="g-3 mb-4">
        <Col xl={3} xs={12} sm={6} lg={6}>
          <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="text-muted small fw-semibold text-uppercase" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                    Total Clients
                  </div>
                  <h3 className="fw-bold mb-0 mt-1">
                    {clientStats.total}
                  </h3>
                  <small className="text-muted">
                    {clientStats.ongoing} active projects
                  </small>
                </div>
                <div
                  className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: "rgba(59, 130, 246, 0.15)", color: "#3b82f6", width: 44, height: 44 }}
                >
                  <i className="bi bi-buildings fs-4"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col xl={3} xs={12} sm={6} lg={6}>
          <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="text-muted small fw-semibold text-uppercase" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                    Active Workflows
                  </div>
                  <h3 className="fw-bold mb-0 mt-1 text-primary">
                    {clientStats.ongoing}
                  </h3>
                  <small className="text-muted">
                    {clientStats.completed} completed, {clientStats.paused} paused
                  </small>
                </div>
                <div
                  className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: "rgba(16, 185, 129, 0.15)", color: "#10b981", width: 44, height: 44 }}
                >
                  <i className="bi bi-kanban fs-4"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {!isTeamLead && (
          <>
            <Col xl={3} xs={12} sm={6} lg={6}>
              <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
                <Card.Body className="p-3">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-muted small fw-semibold text-uppercase" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                        Total Collected
                      </div>
                      <h3 className="fw-bold mb-0 mt-1 text-success">
                        ₹{clientStats.totalPaid.toLocaleString('en-IN')}
                      </h3>
                      <small className="text-muted">Received to date</small>
                    </div>
                    <div
                      className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                      style={{ backgroundColor: "rgba(34, 197, 94, 0.15)", color: "#22c55e", width: 44, height: 44 }}
                    >
                      <i className="bi bi-cash-stack fs-4"></i>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>

            <Col xl={3} xs={12} sm={6} lg={6}>
              <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
                <Card.Body className="p-3">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-muted small fw-semibold text-uppercase" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                        Pending Balance
                      </div>
                      <h3 className="fw-bold mb-0 mt-1 text-warning">
                        ₹{clientStats.totalBalance.toLocaleString('en-IN')}
                      </h3>
                      <small className="text-muted">Receivables due</small>
                    </div>
                    <div
                      className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                      style={{ backgroundColor: "rgba(245, 158, 11, 0.15)", color: "#f59e0b", width: 44, height: 44 }}
                    >
                      <i className="bi bi-hourglass-split fs-4"></i>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </>
        )}
      </Row>
     
  {/* Search & Filter Bar */}
     <Card className="bg-dark text-white border-secondary mb-4 shadow-sm">
      <Card.Body className="p-3">

  {/* Client Count */}
        <Row className="mb-2">
          <Col xs={12} className="d-flex justify-content-end">
            <span
              className={`badge ${
                isLight
                  ? 'text-dark border border-secondary'
                  : 'bg-secondary bg-opacity-25 text-light border border-secondary'
              } px-2 py-1 text-nowrap`}
              style={{
                minHeight: "16px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "8px",
                fontSize: "12px",
                backgroundColor: isLight ? "#e9ecef" : undefined
              }}
            >
              {filteredClients.length} {filteredClients.length === 1 ? 'client' : 'clients'}
            </span>
          </Col>
        </Row>
      
        <Row className="g-2 align-items-center">
                 
           {/* Search */}
           <Col xs={12} sm={12} md={3} lg={3} xl={4}>
             <InputGroup size="sm">
               <InputGroup.Text className="bg-secondary bg-opacity-20 text-muted border-secondary">
                 <i className="bi bi-search"></i>
               </InputGroup.Text>
     
               <Form.Control
                 type="text"
                 placeholder="Search by client, project or phone..."
                 className="bg-dark text-white border-secondary"
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
               />
     
               {searchTerm && (
                 <Button
                   variant="outline-secondary"
                   className="border-secondary"
                   onClick={() => setSearchTerm('')}
                   title="Clear Search"
                 >
                   <i className="bi bi-x"></i>
                 </Button>
               )}
             </InputGroup>
           </Col>
     
           {/* Project Type */}
           <Col xs={12} sm={12} md={4} lg={4} xl={3}>
             <Dropdown className="w-100">
               <Dropdown.Toggle
                 size="sm"
                 className="w-100 d-flex align-items-center justify-content-between shadow-sm"
                 style={{
                   minHeight: "38px",
                   backgroundColor: isLight ? "#ffffff" : "#212529",
                   color: isLight ? "#212529" : "#ffffff",
                   border: `1px solid ${isLight ? "#ced4da" : "#495057"}`,
                   borderRadius: "8px",
                   fontSize: "13px"
                 }}
               >
                 <span className="d-flex align-items-center gap-2 text-truncate">
                   <i className="bi bi-grid-3x3-gap-fill text-info"></i>
                   {typeFilter === "All"
                     ? "All Project Types"
                     : typeFilter === "Digital Marketing Service"
                     ? "Digital Marketing"
                     : typeFilter}
                 </span>
               </Dropdown.Toggle>
     
               <Dropdown.Menu
                 className="w-100 shadow-lg"
                 style={{
                   backgroundColor: isLight ? "#ffffff" : "#212529",
                   border: `1px solid ${isLight ? "#dee2e6" : "#495057"}`,
                   borderRadius: "8px",
                   padding: "5px"
                 }}
               >
                 {[
                   { value: "All", label: "All Project Types", icon: "bi-grid-fill", color: "#0dcaf0" },
                   { value: "Digital Marketing Service", label: "Digital Marketing", icon: "bi-megaphone-fill", color: "#fd7e14" },
                   { value: "Software", label: "Software", icon: "bi-code-slash", color: "#0d6efd" },
                   { value: "SEO", label: "SEO", icon: "bi-search", color: "#20c997" },
                   { value: "App Development", label: "App Development", icon: "bi-phone-fill", color: "#a78bfa" }
                 ].map((type) => (
                   <Dropdown.Item
                     key={type.value}
                     active={typeFilter === type.value}
                     onClick={() => setTypeFilter(type.value)}
                     className="d-flex align-items-center justify-content-between rounded-2 py-2"
                     style={{
                       fontSize: "13px",
                       color: isLight ? "#212529" : "#ffffff",
                       backgroundColor:
                         typeFilter === type.value
                           ? isLight ? "#cfe2ff" : "#343a40"
                           : "transparent",
                       fontWeight: typeFilter === type.value ? "600" : "400",
                       borderLeft:
                         typeFilter === type.value
                           ? "3px solid #0d6efd"
                           : "3px solid transparent"
                     }}
                   >
                     <span className="d-flex align-items-center gap-2">
                       <i
                         className={`bi ${type.icon}`}
                         style={{ color: type.color }}
                       ></i>
                       {type.label}
                     </span>
     
                     {typeFilter === type.value && (
                       <i className="bi bi-check2 text-info"></i>
                     )}
                   </Dropdown.Item>
                 ))}
               </Dropdown.Menu>
             </Dropdown>
           </Col>
     
           {/* Status */}
           <Col xs={12} sm={12} md={3} lg={3} xl={3}>
             <Dropdown className="w-100">
               <Dropdown.Toggle
                 size="sm"
                 className="w-100 d-flex align-items-center justify-content-between shadow-sm"
                 style={{
                   minHeight: "38px",
                   backgroundColor: isLight ? "#ffffff" : "#212529",
                   color: isLight ? "#212529" : "#ffffff",
                   border: `1px solid ${isLight ? "#ced4da" : "#495057"}`,
                   borderRadius: "8px",
                   fontSize: "13px"
                 }}
               >
                 <span className="d-flex align-items-center gap-2">
                   <i className="bi bi-funnel-fill text-info"></i>
                   {statusFilter === "All" ? "All Statuses" : statusFilter}
                 </span>
               </Dropdown.Toggle>
     
               <Dropdown.Menu
                 className="w-100 shadow-lg"
                 style={{
                   backgroundColor: isLight ? "#ffffff" : "#212529",
                   border: `1px solid ${isLight ? "#dee2e6" : "#495057"}`,
                   borderRadius: "8px",
                   padding: "5px"
                 }}
               >
                 {[
                   { value: "All", label: "All Statuses", icon: "bi-grid-fill", color: "#0dcaf0" },
                   { value: "Ongoing", label: "Ongoing", icon: "bi-arrow-repeat", color: "#0d6efd" },
                   { value: "Completed", label: "Completed", icon: "bi-check-circle-fill", color: "#198754" },
                   { value: "Paused", label: "Paused", icon: "bi-pause-circle-fill", color: "#ffc107" },
                   { value: "Dropped", label: "Dropped", icon: "bi-x-circle-fill", color: "#dc3545" }
                 ].map((status) => (
                   <Dropdown.Item
                     key={status.value}
                     active={statusFilter === status.value}
                     onClick={() => setStatusFilter(status.value)}
                     className="d-flex align-items-center justify-content-between rounded-2 py-2"
                     style={{
                       fontSize: "13px",
                       color: isLight ? "#212529" : "#ffffff",
                       backgroundColor:
                         statusFilter === status.value
                           ? isLight ? "#cfe2ff" : "#343a40"
                           : "transparent",
                       fontWeight: statusFilter === status.value ? "600" : "400",
                       borderLeft:
                         statusFilter === status.value
                           ? "3px solid #0d6efd"
                           : "3px solid transparent"
                     }}
                   >
                     <span className="d-flex align-items-center gap-2">
                       <i
                         className={`bi ${status.icon}`}
                         style={{ color: status.color }}
                       ></i>
                       {status.label}
                     </span>
     
                     {statusFilter === status.value && (
                       <i className="bi bi-check2 text-primary"></i>
                     )}
                   </Dropdown.Item>
                 ))}
               </Dropdown.Menu>
             </Dropdown>
           </Col>
     
           {/* Reset  */}
         <Col xs={12} sm={12} md={2} lg={2} xl={2}
          className="d-flex justify-content-center justify-content-md-end align-items-center gap-1 flex-nowrap"
          >
            {(searchTerm || statusFilter !== 'All' || typeFilter !== 'All') && (
              <Button
                variant="outline-danger"
                size="sm"
                className="py-1 px-2 text-nowrap"
                style={{
                  minHeight: "25px",
                  borderRadius: "7px",
                  fontSize: "12px"
                }}
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('All');
                  setTypeFilter('All');
                }}
                title="Reset Filters"
              >
                <i className="bi bi-arrow-counterclockwise me-1"></i>
                Reset
              </Button>
            )}
           </Col>
     
         </Row>
       </Card.Body>
     </Card>

      {/* Main Table Card */}
      <Card className="bg-dark text-white border-secondary shadow-sm rounded-3">
        <Card.Body className="p-0">
          {/* Desktop Table View */}
          <div className="table-responsive d-none d-md-block">
            <Table hover variant="dark" className="align-middle mb-0">
              <thead className="table-dark text-uppercase small" style={{ fontSize: '0.74rem', letterSpacing: '0.6px' }}>
                <tr>
                  <th style={{ minWidth: '220px' }} className="ps-3">Client</th>
                  <th style={{ minWidth: '180px' }}>Project</th>
                  <th style={{ minWidth: '130px' }}>Timeline</th>
                  <th style={{ minWidth: '160px' }}>Assigned Team</th>
                  {!isTeamLead && <th style={{ minWidth: '170px' }}>Billing & Financials</th>}
                  <th style={{ minWidth: '110px' }}>Status</th>
                  <th className="text-end pe-3" style={{ minWidth: '180px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedClients.map(client => {
                  const totalPaid = Number(client.paymentInfo?.totalPaid) || 0;
                  const balance = Number(client.paymentInfo?.balance) || 0;
                  const projectCost = client.billingType === 'monthly' ? (Number(client.monthlyAmount) || Number(client.projectCost) || 0) : (Number(client.projectCost) || 0);
                  const paidPercentage = projectCost > 0 ? Math.min(100, Math.round((totalPaid / (totalPaid + balance || projectCost)) * 100)) : (totalPaid > 0 ? 100 : 0);
                  const cleanPhone = (client.phoneNumber || '').replace(/\D/g, '');

                  return (
                    <tr key={client._id} onClick={() => handleShowViewModal(client)}>
                      {/* Client Column */}
                      <td className="ps-3">
                        <div className="d-flex align-items-center gap-2">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0 shadow-sm"
                            style={{
                              width: 38,
                              height: 38,
                              background: getClientAvatarColor(client.clientName),
                              fontSize: '0.95rem',
                            }}
                          >
                            {(client.clientName || 'C').charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <abbr title={client.clientName} className="text-decoration-none d-block text-truncate" style={{ maxWidth: 170, cursor: 'help' }}>
                              <div className="fw-bold text-white text-capitalize text-truncate">
                                {client.clientName}
                              </div>
                            </abbr>
                            <div className="d-flex align-items-center gap-2 small">
                              <a
                                href={`tel:${client.phoneNumber}`}
                                className="text-muted text-decoration-none text-truncate d-inline-flex align-items-center"
                                style={{ maxWidth: 110 }}
                                title={client.phoneNumber}
                              >
                                <i className="bi bi-telephone me-1 text-primary" style={{ fontSize: '0.7rem' }}></i>
                                {client.phoneNumber}
                              </a>
                              {cleanPhone && (
                                <a
                                  href={`https://wa.me/91${cleanPhone}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-success text-decoration-none"
                                  title="Chat on WhatsApp"
                                >
                                  <i className="bi bi-whatsapp" style={{ fontSize: '0.78rem' }}></i>
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Project Column */}
                      <td>
                        <abbr title={client.projectName} className="text-decoration-none d-block text-truncate mb-1" style={{ maxWidth: 180, cursor: 'help' }}>
                          <div className="fw-semibold text-capitalize text-truncate text-white">
                            <i className="bi bi-folder2 text-primary me-1"></i>
                            {client.projectName}
                          </div>
                        </abbr>
                        <div>
                          {getProjectTypeBadge(client.type)}
                        </div>
                      </td>

                      {/* Timeline */}
                      <td>
                        <div className="small text-light d-flex align-items-center gap-1">
                          <i className="bi bi-calendar3 text-muted" style={{ fontSize: '0.7rem' }}></i>
                          <span>{client.joiningDate ? new Date(client.joiningDate).toLocaleDateString() : 'N/A'}</span>
                        </div>
                        {client.expectedCompletionDate && (
                          <small className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
                            Target: {new Date(client.expectedCompletionDate).toLocaleDateString()}
                          </small>
                        )}
                      </td>

                      {/* Assigned Staff */}
                      <td>
                        {Array.isArray(client.assignedTo) && client.assignedTo.length > 0 ? (
                          <div className="d-flex flex-wrap gap-1">
                            {client.assignedTo.map((staff, idx) => (
                              <Badge key={idx} bg="info" className="bg-opacity-20 text-info border border-info border-opacity-25 text-capitalize fw-normal" style={{ fontSize: '0.72rem' }}>
                                <i className="bi bi-person me-1"></i>
                                {typeof staff === 'object' ? staff.name : staff}
                              </Badge>
                            ))}
                          </div>
                        ) : client.assignedTo?.name ? (
                          <Badge bg="info" className="bg-opacity-20 text-info border border-info border-opacity-25 text-capitalize fw-normal" style={{ fontSize: '0.72rem' }}>
                            <i className="bi bi-person me-1"></i>
                            {client.assignedTo.name}
                          </Badge>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary border-dashed py-0 px-2 text-muted small"
                            style={{ fontSize: '0.72rem' }}
                            onClick={(e) => { e.stopPropagation(); handleShowAssignModal(client); }}
                            title="Assign Staff Member"
                          >
                            <i className="bi bi-person-plus me-1"></i>+ Assign
                          </button>
                        )}
                      </td>

                      {/* Billing & Financials */}
                      {!isTeamLead && (
                        <td>
                          <div className="d-flex align-items-center justify-content-between mb-1">
                            <span className="fw-semibold small text-light d-flex align-items-center gap-1">
                              {client.billingType === 'monthly' ? (
                                <>
                                  ₹{(client.monthlyAmount || client.projectCost || 0).toLocaleString('en-IN')}<small className="text-muted">/mo</small>
                                  {client.rateHistory && client.rateHistory.length > 1 && (
                                    <span className="badge bg-info bg-opacity-25 text-info ms-1" style={{ fontSize: '0.62rem' }} title="Rate revised">
                                      Revised
                                    </span>
                                  )}
                                </>
                              ) : (
                                <>₹{(client.projectCost || 0).toLocaleString('en-IN')}</>
                              )}
                            </span>
                            <span className="badge bg-secondary bg-opacity-25 text-white-50" style={{ fontSize: '0.62rem' }}>
                              {client.billingType === 'monthly' ? 'Monthly' : 'Fixed'}
                            </span>
                          </div>
                          <div className="progress mb-1" style={{ height: 4, backgroundColor: 'rgba(255,255,255,0.1)' }}>
                            <div
                              className="progress-bar bg-success"
                              role="progressbar"
                              style={{ width: `${paidPercentage}%` }}
                              aria-valuenow={paidPercentage}
                              aria-valuemin="0"
                              aria-valuemax="100"
                            ></div>
                          </div>
                          <div className="d-flex justify-content-between align-items-center" style={{ fontSize: '0.68rem' }}>
                            <span className="text-success">Paid: ₹{totalPaid.toLocaleString('en-IN')}</span>
                            <span className="text-danger">Bal: ₹{balance.toLocaleString('en-IN')}</span>
                          </div>
                        </td>
                      )}

                      {/* Status */}
                      <td>
                        {getStatusBadge(client.status)}
                      </td>

                      {/* Actions */}
                      <td className="text-end pe-3">
                        <div className="d-inline-flex align-items-center gap-1">
                          {/* <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-view-${client._id}`}>View Details</Tooltip>}>
                            <Button
                              variant="outline-primary"
                              size="sm"
                              className="rounded-circle d-inline-flex align-items-center justify-content-center p-0"
                              style={{ width: 32, height: 32 }}
                              onClick={() => handleShowViewModal(client)}
                            >
                              <i className="bi bi-eye"></i>
                            </Button>
                          </OverlayTrigger> */}

                          <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-assign-${client._id}`}>Assign Staff</Tooltip>}>
                            <Button
                              variant="outline-warning"
                              size="sm"
                              className="rounded-circle d-inline-flex align-items-center justify-content-center p-0"
                              style={{ width: 32, height: 32 }}
                              onClick={(e) => { e.stopPropagation(); handleShowAssignModal(client); }}
                            >
                              <i className="bi bi-person-plus"></i>
                            </Button>
                          </OverlayTrigger>

                          {!isTeamLead && (
                            <>
                              <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-pay-${client._id}`}>Record Payment</Tooltip>}>
                                {/* <Button
                                  variant="outline-success"
                                  size="sm"
                                  className="rounded-circle d-inline-flex align-items-center justify-content-center p-0"
                                  style={{ width: 32, height: 32 }}
                                  onClick={(e) => { e.stopPropagation(); handleShowPaymentModal(client); }}
                                >
                                  <i className="bi bi-cash-coin"></i>
                                </Button> */}
                                <Button
                                  variant="outline-success"
                                  size="sm"
                                  className="py-1 px-2"
                                  disabled={isFixedPaymentCompleted(client)}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleShowPaymentModal(client);
                                  }}
                                >
                                  <i className="bi bi-cash-coin me-1"></i>
                                </Button>
                              </OverlayTrigger>

                              <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-edit-${client._id}`}>Edit Client</Tooltip>}>
                                <Button
                                  variant="outline-info"
                                  size="sm"
                                  className="rounded-circle d-inline-flex align-items-center justify-content-center p-0"
                                  style={{ width: 32, height: 32 }}
                                  onClick={(e) => { e.stopPropagation(); handleShowModal(client); }}
                                >
                                  <i className="bi bi-pencil"></i>
                                </Button>
                              </OverlayTrigger>

                              <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-del-${client._id}`}>Delete Client</Tooltip>}>
                                <Button
                                  variant="outline-danger"
                                  size="sm"
                                  className="rounded-circle d-inline-flex align-items-center justify-content-center p-0"
                                  style={{ width: 32, height: 32 }}
                                  onClick={(e) => { e.stopPropagation(); handleDelete(client._id); }}
                                >
                                  <i className="bi bi-trash"></i>
                                </Button>
                              </OverlayTrigger>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan={isTeamLead ? 6 : 7} className="text-center py-5 text-muted">
                      <i className="bi bi-search fs-2 d-block mb-2 text-secondary"></i>
                      No clients found matching your search and filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>

          {/* Mobile Card Grid View */}
          <div className="d-block d-md-none p-3">
            {paginatedClients.map(client => {
              const totalPaid = Number(client.paymentInfo?.totalPaid) || 0;
              const balance = Number(client.paymentInfo?.balance) || 0;
              const projectCost = client.billingType === 'monthly' ? (Number(client.monthlyAmount) || Number(client.projectCost) || 0) : (Number(client.projectCost) || 0);
              const paidPercentage = projectCost > 0 ? Math.min(100, Math.round((totalPaid / (totalPaid + balance || projectCost)) * 100)) : (totalPaid > 0 ? 100 : 0);

              return (
                <Card key={client._id} className="bg-dark text-white border-secondary mb-3 shadow-sm rounded-3">
                  <Card.Body className="p-3" onClick={(e) => { e.stopPropagation(); handleShowViewModal(client); }}>
                    {/* Header */}
                    {/* <div className="d-flex justify-content-between align-items-start gap-2 mb-2"> */}
                    <div className="d-flex justify-content-between align-items-start gap-1 mb-2 flex-wrap">
                      <div className="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
                        <div
                          className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0 shadow-sm"
                          style={{
                            width: 36,
                            height: 36,
                            background: getClientAvatarColor(client.clientName),
                            fontSize: '0.9rem',
                          }}
                        >
                          {(client.clientName || 'C').charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h6 className="fw-bold mb-0 text-capitalize text-white fs-6 text-truncate">{client.clientName}</h6>
                          <small className="text-muted d-flex align-items-center gap-1">
                            <i className="bi bi-telephone text-primary"></i>
                            {client.phoneNumber}
                          </small>
                        </div>
                      </div>
                      <div className="flex-shrink-0  ">
                        {getStatusBadge(client.status)}
                      </div>
                    </div>

                    {/* Project & Type */}
                    <div className="p-2 mb-3 rounded bg-secondary bg-opacity-20 border border-secondary border-opacity-40">
                      <div className="d-flex justify-content-between align-items-center gap-2">
                        <span className="fw-semibold text-white text-capitalize small text-truncate">
                          <i className="bi bi-folder2 text-primary me-1"></i>
                          {client.projectName}
                        </span>
                        {getProjectTypeBadge(client.type)}
                      </div>
                    </div>

                    {/* Financial Progress */}
                    {!isTeamLead && (
                      <div className="mb-3 p-2 rounded bg-dark border border-secondary border-opacity-50">
                        <div className="d-flex justify-content-between align-items-center small mb-1">
                          <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                            {client.billingType === 'monthly' ? 'Monthly Retainer' : 'Fixed Cost'}
                          </span>
                          <span className="fw-bold text-white">₹{projectCost.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="progress mb-1" style={{ height: 4, backgroundColor: 'rgba(255,255,255,0.1)' }}>
                          <div className="progress-bar bg-success" style={{ width: `${paidPercentage}%` }}></div>
                        </div>
                        <div className="d-flex justify-content-between align-items-center small" style={{ fontSize: '0.7rem' }}>
                          <span className="text-success">Paid: ₹{totalPaid.toLocaleString('en-IN')}</span>
                          <span className="text-danger">Bal: ₹{balance.toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    )}

                    {/* Action Buttons */}
                    
                    <div className="d-flex justify-content-center align-items-center pt-2 border-top border-secondary gap-2">
                      {/* <Button variant="outline-primary" size="sm" className="flex-fill py-1 px-2 text-nowrap" style={{ fontSize: '0.75rem' }} onClick={() => handleShowViewModal(client)}>
                        <i className="bi bi-eye me-1"></i>View
                      </Button> */}
                      <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-assign-${client._id}`}>Assign Staff</Tooltip>}>
                        <Button variant="outline-warning" size="sm" className="py-1 px-2 "  onClick={(e) => { e.stopPropagation(); handleShowAssignModal(client); }}>
                          <i className="bi bi-person-plus me-1"></i>
                        </Button>
                      </OverlayTrigger>
                      {!isTeamLead && (
                        <>
                        <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-assign-${client._id}`}>Record Payment</Tooltip>}>
                          {/* <Button variant="outline-success" size="sm" className=" py-1 px-2 " onClick={(e) => { e.stopPropagation(); handleShowPaymentModal(client); }}>
                            <i className="bi bi-cash-coin me-1"></i>
                          </Button> */}
                          <Button
                            variant="outline-success"
                            size="sm"
                            disabled={isFixedPaymentCompleted(client)}
                            className="rounded-circle d-inline-flex align-items-center justify-content-center p-0"
                            style={{ width: 32, height: 32 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleShowPaymentModal(client);
                            }}
                          >
                            <i className="bi bi-cash-coin"></i>
                          </Button>
                        </OverlayTrigger>
                        <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-assign-${client._id}`}>Edit Client</Tooltip>}>
                          <Button variant="outline-info" size="sm" className="py-1 px-2" onClick={(e) => { e.stopPropagation(); handleShowModal(client); }}>
                            <i className="bi bi-pencil"></i>
                          </Button>
                        </OverlayTrigger>
                        <OverlayTrigger placement="top" overlay={<Tooltip id={`tt-assign-${client._id}`}>Delete Client</Tooltip>}>
                          <Button variant="outline-danger" size="sm" className="py-1 px-2" onClick={(e) => { e.stopPropagation(); handleDelete(client._id); }}>
                            <i className="bi bi-trash"></i>
                          </Button>
                        </OverlayTrigger>
                        </>
                      )}
                    </div>
                  </Card.Body>
                </Card>
              );
            })}

            {filteredClients.length === 0 && (
              <Card className="bg-dark text-white border-secondary text-center py-5">
                <Card.Body className="text-muted">
                  <i className="bi bi-search fs-2 d-block mb-2 text-secondary"></i>
                  No clients found.
                </Card.Body>
              </Card>
            )}
          </div>

          <div className="p-3 border-top border-secondary">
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

              {/* Financial Summary & Payment History (Admins / SuperAdmins / Administrative) */}
              {!isTeamLead && (
                <div className="mb-4">
                  <div className="d-flex justify-content-between align-items-center border-bottom border-secondary pb-2 mb-3">
                    <h6 className="text-success fw-bold mb-0">
                      <i className="bi bi-cash-stack me-1"></i> Financial Summary & Payments
                    </h6>
                    <Button
                      variant="outline-success"
                      size="sm"
                      onClick={() => {
                        setShowViewModal(false);
                        handleShowPaymentModal(viewClient);
                      }}
                    >
                      <i className="bi bi-cash-coin me-1"></i>Record Payment
                    </Button>
                  </div>

                  {/* KPI Cards */}
                  <Row className="g-2 mb-3 text-center">
                    <Col xs={6} md={3}>
                      <div className="p-2 rounded bg-dark border border-secondary">
                        <small className="text-muted d-block" style={{ fontSize: '0.72rem' }}>
                          {viewClient.billingType === 'monthly' ? 'Monthly Fee' : 'Total Agreed Cost'}
                        </small>
                        <span className="fw-bold fs-6 text-white">
                          ₹{viewClient.billingType === 'monthly' ? (viewClient.monthlyAmount || viewClient.projectCost || 0) : (viewClient.projectCost || 0)}
                          {viewClient.billingType === 'monthly' && <small className="text-muted" style={{ fontSize: '0.7rem' }}>/mo</small>}
                        </span>
                      </div>
                    </Col>
                    <Col xs={6} md={3}>
                      <div className="p-2 rounded bg-dark border border-secondary">
                        <small className="text-muted d-block" style={{ fontSize: '0.72rem' }}>Total Paid</small>
                        <span className="fw-bold fs-6 text-success">
                          ₹{viewClient.paymentInfo?.totalPaid || 0}
                        </span>
                      </div>
                    </Col>
                    <Col xs={6} md={3}>
                      <div className="p-2 rounded bg-dark border border-secondary">
                        <small className="text-muted d-block" style={{ fontSize: '0.72rem' }}>Discount</small>
                        <span className="fw-bold fs-6 text-warning">
                          ₹{viewClient.paymentInfo?.totalDiscount || 0}
                        </span>
                      </div>
                    </Col>
                    <Col xs={6} md={3}>
                      <div className="p-2 rounded bg-dark border border-secondary">
                        <small className="text-muted d-block" style={{ fontSize: '0.72rem' }}>Current Balance</small>
                        <span className="fw-bold fs-6 text-danger">
                          ₹{viewClient.paymentInfo?.balance || 0}
                        </span>
                      </div>
                    </Col>
                  </Row>

                  {/* Rate History Notice if revisions exist */}
                  {viewClient.billingType === 'monthly' && viewClient.rateHistory && viewClient.rateHistory.length > 1 && (
                    <div className="p-2 mb-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-50">
                      <div className="d-flex align-items-center gap-2 mb-1">
                        <i className="bi bi-clock-history text-info small"></i>
                        <span className="fw-semibold text-info" style={{ fontSize: '0.75rem' }}>Rate Revision Timeline:</span>
                      </div>
                      <div className="d-flex flex-wrap gap-1 align-items-center">
                        {viewClient.rateHistory.map((h, i) => (
                          <div key={i} className="d-flex align-items-center gap-1">
                            {i > 0 && <i className="bi bi-arrow-right text-muted mx-1" style={{ fontSize: '0.7rem' }}></i>}
                            <span className={`badge ${i === viewClient.rateHistory.length - 1 ? 'bg-primary' : 'bg-secondary bg-opacity-50 text-light'}`} style={{ fontSize: '0.7rem' }}>
                              ₹{(h.amount || 0).toLocaleString('en-IN')}/mo ({new Date(h.effectiveFrom).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Payment Records Table */}
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary">
                    <div className="d-flex justify-content-between align-items-center mb-2 px-1">
                      <span className="small fw-semibold text-light">Payment Records ({viewClientPayments.length})</span>
                      {loadingPayments && <Spinner animation="border" size="sm" variant="info" />}
                    </div>

                    {loadingPayments ? (
                      <div className="text-center py-3 text-muted small">
                        <Spinner animation="border" size="sm" className="me-2" /> Loading payment history...
                      </div>
                    ) : viewClientPayments.length === 0 ? (
                      <div className="text-muted small fst-italic py-2 px-1 text-center">
                        No payments recorded for this client yet.
                      </div>
                    ) : (
                      <div className="table-responsive" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                        <Table hover variant="dark" size="sm" className="align-middle mb-0" style={{ fontSize: '0.82rem' }}>
                          <thead className="table-dark">
                            <tr>
                              <th>Date</th>
                              <th>Amount</th>
                              <th>Method</th>
                              <th>Received By</th>
                              <th>Balance After</th>
                            </tr>
                          </thead>
                          <tbody>
                            {viewClientPayments.map((p) => (
                              <tr key={p._id}>
                                <td>{p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : 'N/A'}</td>
                                <td className="text-success fw-bold">₹{p.paidAmount}</td>
                                <td className="text-capitalize">
                                  <div className="d-flex align-items-center gap-1">
                                    <span>{p.paymentMethod}</span>
                                    {p.paymentMethod === 'gpay' && p.gpayAccount && (
                                      <Badge 
                                        bg={p.gpayAccount === 'tsib' ? 'success' : p.gpayAccount === 'nsib' ? 'info' : 'secondary'} 
                                        className={p.gpayAccount === 'tsib' || p.gpayAccount === 'nsib' ? 'text-dark' : 'text-white'}
                                        style={{ fontSize: '0.62rem' }}
                                        title={p.gpayAccount === 'other' ? p.otherAccount : undefined}
                                      >
                                        {p.gpayAccount === 'other' ? (p.otherAccount ? `Other: ${p.otherAccount}` : 'Other') : p.gpayAccount.toUpperCase()}
                                      </Badge>
                                    )}
                                  </div>
                                </td>
                                <td className="text-capitalize">{p.staffname || 'Staff'}</td>
                                <td className="text-danger">₹{p.balance !== undefined ? p.balance : 'N/A'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                    )}
                  </div>
                </div>
              )}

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
        <Modal.Footer className="border-secondary d-flex justify-content-between">
          <Button
            variant="outline-info"
            size="sm"
            onClick={() => {
              setShowViewModal(false);
              navigate('/client-details', { state: { client: viewClient } });
            }}
          >
            <i className="bi bi-box-arrow-up-right me-1"></i> Open Full Page Details
          </Button>
          <div className="d-flex gap-2">
            {!isTeamLead && (
              <Button
                variant="success"
                size="sm"
                onClick={() => {
                  setShowViewModal(false);
                  handleShowPaymentModal(viewClient);
                }}
              >
                <i className="bi bi-cash-coin me-1"></i> Record Payment
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => setShowViewModal(false)}>Close</Button>
          </div>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default ClientList;
