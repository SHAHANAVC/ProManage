import React, { useState, useEffect } from 'react';
import { 
  Container, Row, Col, Card, Table, Button, Form, InputGroup, Badge, 
  Modal, Dropdown, Pagination, Alert 
} from 'react-bootstrap';
import StaffRegistrationForm from './StaffRegistraionForm'; // Adjust import path as needed
import StaffRegistration from '../StaffRegistration';
import api, { fetcher } from '../../api';
import useSWR from 'swr';
import { SkeletonTableRows } from './SkeletonLoader';

const AdminStaff = () => {
  const { data: staffData, mutate: mutateStaff, isLoading: loading } = useSWR('/staff/all', fetcher);
  const staffMembers = staffData?.staff || staffData || [];
  const [filteredStaff, setFilteredStaff] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(8);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);

  // Departments, designations, qualifications arrays
  const departments = [
    'Technical', 'Marketing'
  ];

  const designations = [
    'Manager', 'Supervisor', 'Senior Staff', 'Junior Staff', 
    'Technical Lead', 'Developer', 'Analyst', 'Coordinator', 
    'Specialist', 'Assistant'
  ];

  const qualifications = [
    'High School', 'Diploma', 'B.Tech', 'M.Tech', 'Bachelor\'s Degree', 
    'Master\'s Degree', 'PhD', 'Professional Certification'
  ];

  

  // Filter staff based on search and filters
  useEffect(() => {
    let filtered = staffMembers;

    if (searchTerm) {
      filtered = filtered.filter(staff =>
        staff.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        staff.designation.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (departmentFilter) {
      filtered = filtered.filter(staff => staff.department === departmentFilter);
    }

    if (statusFilter) {
      filtered = filtered.filter(staff => staff.status === statusFilter);
    }

    setFilteredStaff(filtered);
    setCurrentPage(1);
  }, [searchTerm, departmentFilter, statusFilter, staffMembers]);

  // Pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentStaff = filteredStaff.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredStaff.length / itemsPerPage);
  const isFiltered = Boolean(searchTerm || departmentFilter || statusFilter);

  // Staff Management Functions
  const handleViewDetails = (staff) => {
    setSelectedStaff(staff);
    setShowDetailsModal(true);
  };

  const handleDeleteStaff = (staffId) => {
    setStaffMembers(prev => prev.filter(staff => staff.id !== staffId));
    setShowDeleteAlert(true);
    setTimeout(() => setShowDeleteAlert(false), 3000);
  };

  const handleStatusChange = (staffId, newStatus) => {
    setStaffMembers(prev =>
      prev.map(staff =>
        staff.id === staffId ? { ...staff, status: newStatus } : staff
      )
    );
  };


  const handleUpdateStaff = async (staffData) => {
    try {
      if (editingStaff && editingStaff._id) {
        const response = await api.put(
          `/staff/${editingStaff._id}`,
          staffData,
          {
            headers: { 
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${localStorage.getItem('token')}`
            }
          }
        );
        setShowSuccessAlert(true);
        setShowEditModal(false);
        setEditingStaff(null);
        await fetchStaffs();
        setTimeout(() => setShowSuccessAlert(false), 3000);
      }
    } catch (err) {
      console.error('Error updating staff:', err);
      alert(err.response?.data?.message || 'Failed to update staff member. Please try again.');
    }
  };

  const handleStaffAdded = async () => {
  setShowRegistrationModal(false); // close the modal
  setShowSuccessAlert(true);       // show success alert

  // Re-fetch the staff list from backend
  await fetchStaffs();

  // Hide alert after 3 seconds
  setTimeout(() => setShowSuccessAlert(false), 3000);
};


  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setDepartmentFilter('');
    setStatusFilter('');
  };

  const getTotalByStatus = (status) => {
    return staffMembers.filter(staff => staff.status === status).length;
  };

  const getStatusVariant = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'probation': return 'warning';
      case 'resigned': return 'danger';
      default: return 'secondary';
    }
  };


  const fetchStaffs = () => mutateStaff();



  return (
    <div className="staff-list-page">
      <div className="content-wrapper">
        {/* Header Section - Modern ERP Structure */}
        <div className="page-header mb-3">
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
            <div>
              <div className="d-flex align-items-center gap-2">
                <h2 className="text-white mb-0 fs-4 fw-bold">Staff Management</h2>
                <Badge bg="primary" pill className="px-2.5 py-1 text-center fw-semibold" style={{ fontSize: '0.75rem' }}>
                  {staffMembers.length} Staff
                </Badge>
              </div>
              <p className="text-light opacity-75 mb-0 small mt-1">View, filter and manage staff directory</p>
            </div>
            <div>
              <Button 
                variant="success" 
                className="d-flex align-items-center gap-2 shadow-sm rounded-3 px-3 py-1.5"
                onClick={() => setShowRegistrationModal(true)}
                size="sm"
              >
                <i className="bi bi-person-plus-fill"></i>
                <span>Add New Staff</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Success Alerts */}
        {showDeleteAlert && (
          <div className="mb-3">
            <Alert variant="success" className="d-flex align-items-center py-2 mb-0">
              <i className="bi bi-check-circle-fill me-2"></i>
              <span className="small">Staff member deleted successfully!</span>
            </Alert>
          </div>
        )}

        {showSuccessAlert && (
          <div className="mb-3">
            <Alert variant="success" className="d-flex align-items-center py-2 mb-0">
              <i className="bi bi-check-circle-fill me-2"></i>
              <span className="small">Staff member registered successfully!</span>
            </Alert>
          </div>
        )}

        {/* Stats Cards - Modern Standard Structure */}
        <Row className="mb-3 g-2 g-md-3">
          {/* Active Card */}
          <Col xs={6} md={3}>
            <Card 
              className={`bg-dark text-white border-secondary h-100 stat-hover-card ${statusFilter === 'active' ? 'active-filter-card-success' : ''}`}
              style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
              onClick={() => setStatusFilter(statusFilter === 'active' ? '' : 'active')}
              title="Click to filter Active staff"
            >
              <Card.Body className="p-3 d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-light opacity-75 d-block text-uppercase fw-semibold" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                    Active Staff
                  </span>
                  <h3 className="mb-0 fw-bold mt-1 text-success" style={{ fontSize: '1.6rem' }}>
                    {getTotalByStatus('active')}
                  </h3>
                </div>
                <div 
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{ width: '44px', height: '44px', background: 'rgba(25, 135, 84, 0.15)', color: '#20c997' }}
                >
                  <i className="bi bi-person-check fs-4"></i>
                </div>
              </Card.Body>
            </Card>
          </Col>

          {/* Probation Card */}
          <Col xs={6} md={3}>
            <Card 
              className={`bg-dark text-white border-secondary h-100 stat-hover-card ${statusFilter === 'probation' ? 'active-filter-card-warning' : ''}`}
              style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
              onClick={() => setStatusFilter(statusFilter === 'probation' ? '' : 'probation')}
              title="Click to filter Probation staff"
            >
              <Card.Body className="p-3 d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-light opacity-75 d-block text-uppercase fw-semibold" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                    Probation
                  </span>
                  <h3 className="mb-0 fw-bold mt-1 text-warning" style={{ fontSize: '1.6rem' }}>
                    {getTotalByStatus('probation')}
                  </h3>
                </div>
                <div 
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{ width: '44px', height: '44px', background: 'rgba(255, 193, 7, 0.15)', color: '#ffc107' }}
                >
                  <i className="bi bi-person-dash fs-4"></i>
                </div>
              </Card.Body>
            </Card>
          </Col>

          {/* Resigned Card */}
          <Col xs={6} md={3}>
            <Card 
              className={`bg-dark text-white border-secondary h-100 stat-hover-card ${statusFilter === 'resigned' ? 'active-filter-card-danger' : ''}`}
              style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
              onClick={() => setStatusFilter(statusFilter === 'resigned' ? '' : 'resigned')}
              title="Click to filter Resigned staff"
            >
              <Card.Body className="p-3 d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-light opacity-75 d-block text-uppercase fw-semibold" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                    Resigned
                  </span>
                  <h3 className="mb-0 fw-bold mt-1 text-danger" style={{ fontSize: '1.6rem' }}>
                    {getTotalByStatus('resigned')}
                  </h3>
                </div>
                <div 
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{ width: '44px', height: '44px', background: 'rgba(220, 53, 69, 0.15)', color: '#ea868f' }}
                >
                  <i className="bi bi-person-x fs-4"></i>
                </div>
              </Card.Body>
            </Card>
          </Col>

          {/* Departments Card */}
          <Col xs={6} md={3}>
            <Card 
              className="bg-dark text-white border-secondary h-100 stat-hover-card"
              style={{ transition: 'all 0.2s ease-in-out' }}
            >
              <Card.Body className="p-3 d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-light opacity-75 d-block text-uppercase fw-semibold" style={{ fontSize: '0.72rem', letterSpacing: '0.5px' }}>
                    Departments
                  </span>
                  <h3 className="mb-0 fw-bold mt-1 text-info" style={{ fontSize: '1.6rem' }}>
                    {new Set(staffMembers.map(s => s.department).filter(Boolean)).size}
                  </h3>
                </div>
                <div 
                  className="rounded-3 d-flex align-items-center justify-content-center"
                  style={{ width: '44px', height: '44px', background: 'rgba(13, 202, 240, 0.15)', color: '#0dcaf0' }}
                >
                  <i className="bi bi-building fs-4"></i>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Professional Filter & Search Toolbar */}
        <Card className="bg-dark text-white border-secondary mb-3">
          <Card.Body className="p-3">
            <Row className="g-2 align-items-center">
              {/* Search Staff */}
              <Col xs={12} md={5} lg={4}>
                <InputGroup size="sm">
                  <InputGroup.Text className="bg-dark text-secondary border-secondary">
                    <i className="bi bi-search"></i>
                  </InputGroup.Text>
                  <Form.Control
                    type="text"
                    placeholder="Search by name, email, designation..."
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
              </Col>

              {/* Department Filter */}
              <Col xs={6} md={3} lg={3}>
                <Form.Select
                  size="sm"
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="bg-dark text-white border-secondary"
                  style={{ fontSize: '0.85rem' }}
                >
                  <option value="">All Departments</option>
                  {departments.map((dept, index) => (
                    <option key={index} value={dept}>{dept}</option>
                  ))}
                </Form.Select>
              </Col>

              {/* Status Filter */}
              <Col xs={6} md={2} lg={2}>
                <Form.Select
                  size="sm"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-dark text-white border-secondary"
                  style={{ fontSize: '0.85rem' }}
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="probation">Probation</option>
                  <option value="resigned">Resigned</option>
                </Form.Select>
              </Col>

              {/* Reset & Status Summary */}
              <Col xs={12} md={2} lg={3} className="d-flex align-items-center justify-content-between justify-content-md-end gap-2">
                <span className="text-secondary small d-none d-lg-inline text-nowrap" style={{ fontSize: '0.8rem' }}>
                  Showing <strong className="text-white">{filteredStaff.length}</strong> of {staffMembers.length}
                </span>
                <Button 
                  variant={isFiltered ? "outline-warning" : "outline-secondary"}
                  size="sm"
                  onClick={resetFilters}
                  disabled={!isFiltered}
                  className="d-inline-flex align-items-center gap-1 text-nowrap"
                  style={{ fontSize: '0.8rem' }}
                >
                  <i className="bi bi-arrow-clockwise"></i>
                  <span>Reset</span>
                </Button>
              </Col>
            </Row>

            {/* Mobile filter summary bar */}
            <div className="d-flex d-lg-none justify-content-between align-items-center mt-2 pt-2 border-top border-secondary opacity-75">
              <span className="text-secondary small" style={{ fontSize: '0.75rem' }}>
                Showing <strong className="text-white">{filteredStaff.length}</strong> of {staffMembers.length} staff
              </span>
              {isFiltered && (
                <Badge bg="warning" text="dark" className="fw-semibold" style={{ fontSize: '0.68rem' }}>
                  Filtered
                </Badge>
              )}
            </div>
          </Card.Body>
        </Card>

        {/* Staff Table - Horizontal Scroll on Mobile */}
        <Card className="bg-dark text-white border-secondary">
          <Card.Header className="border-secondary d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center py-2">
            <h5 className="mb-1 mb-md-0 fs-6 fs-md-5">
              <i className="bi bi-people me-2"></i>
              Staff Members
            </h5>
            <Badge bg="secondary" className="fs-6">
              Page {currentPage} of {totalPages}
            </Badge>
          </Card.Header>
          <Card.Body className="p-0">
            <div className="table-responsive-md">
              <Table hover variant="dark" className="mb-0">
                <thead className="border-secondary">
                  <tr>
                    <th className="border-secondary">Staff Member</th>
                    <th className="border-secondary d-none d-md-table-cell">Department</th>
                    <th className="border-secondary d-none d-sm-table-cell">Designation</th>
                    <th className="border-secondary d-none d-lg-table-cell">Qualification</th>
                    <th className="border-secondary d-none d-sm-table-cell">Join Date</th>
                    <th className="border-secondary">Role</th>
                    <th className="border-secondary">Status</th>
                    <th className="border-secondary text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <SkeletonTableRows rows={8} cols={7} />
                  ) : currentStaff.length > 0 ? (
                    currentStaff.map((staff) => (
                      <tr 
                        key={staff._id || staff.id} 
                        className="align-middle cursor-pointer"
                        style={{ cursor: 'pointer' }}
                        onClick={() => handleViewDetails(staff)}
                      >
                        <td className="border-secondary" style={{maxWidth: '200px'}}>
                          <div className="min-w-0">
                            <strong className="text-white d-block text-capitalize text-truncate" title={staff.name || ""}>{staff.name}</strong>
                            <small className="text-light opacity-75 d-block text-truncate" title={staff.phone || ""}>{staff.phone}</small>
                            <small className="text-light opacity-75 d-block d-md-none text-truncate" title={staff.department || ""}>{staff.department}</small>
                            <small className="text-light opacity-75 d-block d-sm-none text-capitalize text-truncate" title={staff.designation || ""}>{staff.designation}</small>
                          </div>
                        </td>
                        <td className="border-secondary d-none d-md-table-cell">
                          <Badge bg="outline-info" className="text-info">
                            {staff.department}
                          </Badge>
                        </td>
    
                        {/* <td className="border-secondary d-none d-sm-table-cell text-capitalize">{staff.designation}</td> */}
                        <td className="border-secondary d-none d-sm-table-cell text-capitalize"><span className="d-block text-truncate" title={staff.designation || ''}>{staff.designation || 'N/A'}</span></td>

                        <td className="border-secondary d-none d-lg-table-cell">{staff.qualification}</td>
                        <td className="border-secondary d-none d-sm-table-cell text-light">
                          {staff.dateOfJoining && !isNaN(Date.parse(staff.dateOfJoining)) ? new Date(staff.dateOfJoining).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="border-secondary">
                          <Badge bg={staff.role === 'teamlead' ? 'info' : staff.role === 'admin' ? 'danger' : 'primary'}>
                            {staff.role === 'teamlead' ? 'Team Lead' : (staff.role || 'Staff').toUpperCase()}
                          </Badge>
                        </td>
                        <td className="border-secondary">
                          <Badge bg={getStatusVariant(staff.status || 'active')}>
                            {(staff.status || 'active').toUpperCase()}
                          </Badge>
                        </td>
                        <td className="border-secondary text-center" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="outline-warning"
                            title="Edit Staff Member"
                            onClick={() => {
                              setEditingStaff(staff);
                              setShowEditModal(true);
                            }}
                          >
                            <i className="bi bi-pencil me-1"></i> Edit
                          </Button>
                        </td>
                      </tr>
                    ))
                  ) : !loading ? (
                    <tr>
                      <td colSpan="7" className="text-center py-4 border-secondary">
                        <i className="bi bi-people fs-1 text-secondary d-block mb-2"></i>
                        <span className="text-light">No staff members found</span>
                        <br />
                        <small className="text-light opacity-75">
                          Try adjusting your search or filters
                        </small>
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </Table>
            </div>
          </Card.Body>
        </Card>

        {/* Pagination - Responsive */}
        {totalPages > 1 && (
          <div className="d-flex justify-content-center mt-3 mt-md-4">
            <Pagination size="sm" className="flex-wrap justify-content-center">
              <Pagination.Prev 
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
              />
              {[...Array(totalPages)].map((_, index) => (
                <Pagination.Item
                  key={index + 1}
                  active={index + 1 === currentPage}
                  onClick={() => handlePageChange(index + 1)}
                >
                  {index + 1}
                </Pagination.Item>
              ))}
              <Pagination.Next 
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
              />
            </Pagination>
          </div>
        )}

        {/* Staff Details Modal - Responsive */}
        <Modal 
          show={showDetailsModal} 
          onHide={() => setShowDetailsModal(false)}
          size="lg"
          centered
          scrollable
        >
          <Modal.Header closeButton closeVariant="white" className="bg-dark text-white border-secondary">
            <Modal.Title className="fs-6 fs-md-5">
              <i className="bi bi-person-badge me-2"></i>
              Staff Details
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="bg-dark text-white">
            {selectedStaff && (
              <Row className="g-2 g-md-3">
                <Col xs={12} md={6}>
                  <strong className="small">Full Name:</strong>
                  <p className="text-light mb-2">{selectedStaff.name}</p>
                </Col>
                <Col xs={12} md={6}>
                  <strong className="small">Email:</strong>
                  <p className="text-light mb-2">{selectedStaff.email}</p>
                </Col>
                <Col xs={12} md={6}>
                  <strong className="small">Phone:</strong>
                  <p className="text-light mb-2">{selectedStaff.phone}</p>
                </Col>
                <Col xs={12} md={6}>
                  <strong className="small">Emergency Contact:</strong>
                  <p className="text-light mb-2">
                    {selectedStaff.emergencyContact && (selectedStaff.emergencyContact.name || selectedStaff.emergencyContact.phone) ? (
                      `${selectedStaff.emergencyContact.name || ''} ${selectedStaff.emergencyContact.relation ? `(${selectedStaff.emergencyContact.relation})` : ''} - 📱 ${selectedStaff.emergencyContact.phone || ''}`
                    ) : (
                      'N/A'
                    )}
                  </p>
                </Col>
                <Col xs={12} md={6}>
                  <strong className="small">Department:</strong>
                  <p className="text-light mb-2">{selectedStaff.department || 'N/A'}</p>
                </Col>
                <Col xs={12} md={6}>
                  <strong className="small">Designation:</strong>
                  <p className="text-light mb-2">{selectedStaff.designation || 'N/A'}</p>
                </Col>
                <Col xs={12} md={6}>
                  <strong className="small">Qualification:</strong>
                  <p className="text-light mb-2">{selectedStaff.qualification || 'N/A'}</p>
                </Col>
                {selectedStaff.dob && (
                  <Col xs={12} md={6}>
                    <strong className="small">Date of Birth:</strong>
                    <p className="text-light mb-2">
                      {isNaN(Date.parse(selectedStaff.dob)) ? selectedStaff.dob : new Date(selectedStaff.dob).toLocaleDateString()}
                    </p>
                  </Col>
                )}
                <Col xs={12} md={6}>
                  <strong className="small">Date of Joining:</strong>
                  <p className="text-light mb-2">
                    {selectedStaff.dateOfJoining && !isNaN(Date.parse(selectedStaff.dateOfJoining)) 
                      ? new Date(selectedStaff.dateOfJoining).toLocaleDateString() 
                      : 'N/A'}
                  </p>
                </Col>
                <Col xs={12} md={6}>
                  <strong className="small">Status:</strong>
                  <p className="mb-2">
                    <Badge bg={getStatusVariant(selectedStaff.status || 'active')}>
                      {(selectedStaff.status || 'active').toUpperCase()}
                    </Badge>
                  </p>
                </Col>
                <Col xs={12} md={6}>
                  <strong className="small">Role:</strong>
                  <p className="mb-2">
                    <Badge bg={selectedStaff.role === 'teamlead' ? 'info' : selectedStaff.role === 'admin' ? 'danger' : 'primary'}>
                      {selectedStaff.role === 'teamlead' ? 'Team Lead' : (selectedStaff.role || 'Staff').toUpperCase()}
                    </Badge>
                  </p>
                </Col>
                <Col xs={12}>
                  <strong className="small">Address:</strong>
                  <p className="text-light mb-0">{selectedStaff.address || 'N/A'}</p>
                </Col>
              </Row>
            )}
          </Modal.Body>
          <Modal.Footer className="bg-dark border-secondary d-flex flex-column flex-sm-row gap-2">
            <Button 
              variant="secondary" 
              onClick={() => setShowDetailsModal(false)}
              className="order-2 order-sm-1"
            >
              Close
            </Button>
            <Button 
              variant="primary"
              className="order-1 order-sm-2"
              onClick={() => {
                setEditingStaff(selectedStaff);
                setShowDetailsModal(false);
                setShowEditModal(true);
              }}
            >
              <i className="bi bi-pencil me-1"></i>
              Edit Staff Details
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Edit Staff Modal */}
        <Modal 
          show={showEditModal} 
          onHide={() => { setShowEditModal(false); setEditingStaff(null); }}
          size="lg"
          centered
          className="text-white"
        >
          <Modal.Header closeButton closeVariant="white" className="bg-dark border-secondary text-white py-2">
            <Modal.Title className="h6">
              <i className="bi bi-pencil me-2"></i>
              Edit Staff Member
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="bg-dark text-white py-2">
            {editingStaff && (
              <StaffRegistration
                staff={editingStaff}
                onSave={handleUpdateStaff}
                onCancel={() => {
                  setShowEditModal(false);
                  setEditingStaff(null);
                }}
                isEdit={true}
              />
            )}
          </Modal.Body>
        </Modal>

        {/* Staff Registration Form Component */}
        <StaffRegistrationForm
          show={showRegistrationModal}
          onHide={() => setShowRegistrationModal(false)}
          onStaffAdded={handleStaffAdded}
          departments={departments}
          designations={designations}
          qualifications={qualifications}
        />
      </div>

      {/* Responsive CSS */}
      <style>{`
        .staff-list-page {
          width: 100%;
        }
        .content-wrapper {
          padding: 0.5rem 0.25rem;
          margin-left: 0;
          transition: all 0.3s;
        }
        @media (min-width: 768px) {
          .content-wrapper {
            padding: 0.75rem 0.5rem;
          }
        }
        .stat-hover-card {
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          border-radius: 10px !important;
        }
        .stat-hover-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.3) !important;
          border-color: rgba(255, 255, 255, 0.3) !important;
        }
        .active-filter-card-success {
          border-color: #198754 !important;
          box-shadow: 0 0 0 1px #198754, 0 4px 12px rgba(25, 135, 84, 0.25) !important;
        }
        .active-filter-card-warning {
          border-color: #ffc107 !important;
          box-shadow: 0 0 0 1px #ffc107, 0 4px 12px rgba(255, 193, 7, 0.25) !important;
        }
        .active-filter-card-danger {
          border-color: #dc3545 !important;
          box-shadow: 0 0 0 1px #dc3545, 0 4px 12px rgba(220, 53, 69, 0.25) !important;
        }
        .table-responsive-md {
          overflow-x: auto;
        }
        @media (max-width: 767.98px) {
          .table-responsive-md {
            font-size: 0.875rem;
          }
        }
      `}</style>
    </div>
  );
};

export default AdminStaff;