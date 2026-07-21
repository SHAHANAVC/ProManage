
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Dropdown } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import ProjectForm from '../admin/ProjectForm';
import InternshipForm from '../admin/InternshipForm';
import Payment from '../admin/Payment';

const SuperadminStudent = () => {
  const [students, setStudents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingStudent, setEditingStudent] = useState(null);
  const [enrollmentFilter, setEnrollmentFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStudentId, setPaymentStudentId] = useState('');

  const handleMakePayment = (student) => {
    setPaymentStudentId(student.formId || student.groupNo || student._id);
    setShowPaymentModal(true);
  };
  
  const navigate = useNavigate();

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await api.get('/registrations')
      setStudents(response.data.data);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  // Filter students based on search and type filter
  const filteredStudents = students.filter(student => {
    const matchesSearch =
      student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.college?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.institution?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.projectName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.technology?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.course?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.internshipOption?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.formId?.toLowerCase().includes(searchTerm.toLowerCase());

    let matchesType = true;
    if (typeFilter !== 'all') {
      if (typeFilter === 'project') matchesType = student.category === 'project';
      else if (typeFilter === 'internship') matchesType = student.category === 'internship';
      else if (typeFilter === 'academic') matchesType = student.category === 'academic internship';
      else if (typeFilter === 'KTU') matchesType = student.internshipOption === 'KTU';
      else if (typeFilter === 'FYUG') matchesType = student.internshipOption === 'FYUG';
      else if (typeFilter === 'B.Tech') matchesType = student.internshipOption === 'B.Tech';
      else if (typeFilter === 'Diploma') matchesType = student.internshipOption === 'Diploma';
    }

    return matchesSearch && matchesType;
  });

  // Get sequential index based on filtered results
  const getSequentialIndex = (index) => {
    return index + 1;
  };

  const handleAddStudent = async (studentData) => {
    if (editingStudent) {
      // Update existing student
      setStudents(students.map(s => 
        s.id === editingStudent.id ? { ...studentData, id: editingStudent.id } : s
      ));
    } else {
      // Add new student
      const newStudent = {
        ...studentData,
        id: Date.now().toString(),
        category: selectedType,
        name: selectedType === 'project' ? studentData.groupMembers?.[0]?.name : studentData.name
      };
      setStudents([...students, newStudent]);
    }
    setShowForm(false);
    setShowTypeModal(false);
    setEditingStudent(null);
    setSelectedType('');
    await fetchStudents();
  };

  const handleEdit = (student) => {
    setEditingStudent(student);
    setSelectedType(student.category);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this student?")) return;

    try {
      const response = await api.delete(`/registrations/${id}`);
      alert(response.data.message || "Student deleted successfully!");
      setStudents(students.filter(s => s.id !== id));
      await fetchStudents();
    } catch (error) {
      console.error("Error deleting student:", error);
      alert(error.response?.data?.message || "Failed to delete student");
    }
  };

  const handleAddNewStudent = () => {
    setEditingStudent(null);
    setSelectedType('');
    setShowTypeModal(true);
  };

  const handleTypeSelect = (type) => {
    setSelectedType(type);
    setShowTypeModal(false);
    setShowForm(true);
  };

  const handleViewDetails = (student) => {
    navigate('/student-details', { state: { student } });
  };

  // Mobile Card View - Enhanced for very small screens with index
  const MobileStudentCard = ({ student, index }) => (
    <Card 
      className="bg-dark text-white mb-2 border-secondary"
      style={{ cursor: 'pointer' }}
      onClick={() => handleViewDetails(student)}
    >
      <Card.Body className="p-2 p-sm-3">
        {/* Header with basic info and index */}
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div className="d-flex align-items-center flex-grow-1 me-2">
            <div 
              className="rounded-circle d-flex align-items-center justify-content-center me-2 flex-shrink-0 position-relative"
              style={{ 
                width: '36px', 
                height: '36px', 
                background: 'rgba(255,255,255,0.1)',
                fontSize: '0.875rem'
              }}
            >
              <span className="position-absolute top-0 start-100 translate-middle badge bg-primary rounded-pill" style={{fontSize: '0.5rem'}}>
                {index}
              </span>
              <i className="bi bi-person-fill"></i>
            </div>
            <div className="min-w-0 flex-grow-1">
              <div className="fw-bold text-truncate small">
                {student.category === 'internship' || student.category === 'academic internship' ? (student.name || "N/A") : (student.projectName || "N/A")}
              </div>
              <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.7rem'}}>
                {student.formId}
              </small>
            </div>
          </div>
          <span 
            className="fw-bold text-uppercase flex-shrink-0"
            style={{ fontSize: '0.65rem', color: student.category === 'project' ? '#ffc107' : '#3b82f6' }}
          >
            {student.category}
          </span>
        </div>

        {/* Course/Project Info */}
        <div className="mb-2">
          <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>
            {student.category === 'project' ? 'Project' : 'Course'}:
          </small>
          <div className="fw-bold text-truncate" style={{fontSize: '0.8rem'}}>
            {student.category === 'project' ? student.technology : student.course}
          </div>
        </div>

        {/* Institute & College */}
        <div className="row g-1 mb-2">
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Institute</small>
            <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.institution}</div>
          </Col>
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>College</small>
            <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.college}</div>
          </Col>
        </div>

        {/* Date & Mode */}
        <div className="row g-1 mb-2">
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Date</small>
            <div style={{fontSize: '0.75rem'}}>
              {student.dateOfJoining ? student.dateOfJoining.slice(0, 10) : 'N/A'}
            </div>
          </Col>
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Mode</small>
            <div style={{fontSize: '0.75rem'}}>{student.modeOfCourse}</div>
          </Col>
        </div>

        {/* Actions */}
        <div className="d-flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="outline-info"
            size="sm"
            onClick={() => handleViewDetails(student)}
            className="flex-fill d-flex align-items-center justify-content-center gap-1"
            style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
          >
            <i className="bi bi-eye"></i>
            <span className="d-none d-xs-inline">View</span>
          </Button>
          <Button
            variant="outline-light"
            size="sm"
            onClick={() => handleEdit(student)}
            className="flex-fill d-flex align-items-center justify-content-center gap-1"
            style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
          >
            <i className="bi bi-pencil"></i>
            <span className="d-none d-xs-inline">Edit</span>
          </Button>
          <Button
            variant="outline-success"
            size="sm"
            onClick={() => handleMakePayment(student)}
            className="flex-fill d-flex align-items-center justify-content-center gap-1"
            style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
            title="Make a Payment"
          >
            <i className="bi bi-credit-card"></i>
            <span className="d-none d-xs-inline">Pay</span>
          </Button>
          <Button
            variant="outline-danger"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(student._id);
            }}
            className="flex-fill d-flex align-items-center justify-content-center gap-1"
            style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
            title="Delete"
          >
            <i className="bi bi-trash"></i>
            <span className="d-none d-xs-inline">Delete</span>
          </Button>
        </div>
      </Card.Body>
    </Card>
  );

  // Desktop Table Row with responsive improvements and index
  const DesktopTableRow = ({ student, index }) => (
    <tr 
      className="align-middle cursor-pointer"
      style={{ cursor: 'pointer' }}
      onClick={() => handleViewDetails(student)}
    >
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="text-center">
        <span className="badge bg-primary rounded-pill small">{index}</span>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
        <code className="small">{student.groupNo || student.formId}</code>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
        <div className="d-flex align-items-center">
          <div className="min-w-0">
            <div className="fw-bold text-truncate small">{student.name || student.projectName||student.leaderName}</div>
            <small className="text-light opacity-75 d-none d-md-block" style={{fontSize: '0.7rem'}}>
              {student.regNumber}
            </small>
          </div>
        </div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
        <div className="text-truncate text-uppercase" style={{maxWidth: '150px'}}>{student.institution}</div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
        <div className="text-truncate" style={{maxWidth: '120px'}}>{student.college||student.qualification}</div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-md-table-cell">
        <span className="small">{student.dateOfJoining ? student.dateOfJoining.slice(0, 10) : 'N/A'}</span>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
        <span className="small text-uppercase">{student.modeOfCourse}</span>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
        <div className="text-truncate small" style={{maxWidth: '120px'}}>
          {student.category === 'project' ? student.technology : student.course}
        </div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
        <span 
          className="fw-bold small text-uppercase"
          style={{ color: student.category === 'project' ? '#ffc107' : '#3b82f6' }}
        >
          {student.category}
        </span>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} onClick={(e) => e.stopPropagation()}>
        <div className="d-flex gap-1 flex-nowrap">
          <Button
            variant="outline-info"
            size="sm"
            onClick={() => handleViewDetails(student)}
            title="View Details"
            className="d-flex align-items-center justify-content-center"
            style={{width: '32px', height: '32px'}}
          >
            <i className="bi bi-eye"></i>
          </Button>
          <Button
            variant="outline-light"
            size="sm"
            onClick={() => handleEdit(student)}
            title="Edit"
            className="d-flex align-items-center justify-content-center"
            style={{width: '32px', height: '32px'}}
          >
            <i className="bi bi-pencil"></i>
          </Button>
          <Button
            variant="outline-success"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleMakePayment(student);
            }}
            title="Make a Payment"
            className="d-flex align-items-center justify-content-center"
            style={{width: '32px', height: '32px'}}
          >
            <i className="bi bi-credit-card"></i>
          </Button>
          <Button
            variant="outline-danger"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleDelete(student._id);
            }}
            title="Delete"
            className="d-flex align-items-center justify-content-center"
            style={{width: '32px', height: '32px'}}
          >
            <i className="bi bi-trash"></i>
          </Button>
        </div>
      </td>
    </tr>
  );

  return (
    <Container fluid className="px-1 px-sm-2 px-md-3 py-2">
      {/* Header Section */}
      <Row className="mb-2 mb-md-3">
        <Col>
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
            <div className="text-center text-sm-start">
              <h2 className="text-white mb-1 fs-5 fs-sm-4 fs-md-3">Student Management</h2>
              <p className="text-light mb-0 d-none d-md-block small">Manage student records and enrollment</p>
            </div>
            <div className='d-flex gap-1 w-100 w-sm-auto justify-content-sm-end'>
              <Button
                variant="outline-light" 
                className="bg-transparent border-white text-white d-flex align-items-center"
                onClick={fetchStudents}
                size="sm"
              >
                <i className="bi bi-arrow-clockwise pe-1 pe-sm-2"></i>
                <span className="d-none d-sm-inline">Refresh</span>
              </Button>
              <Button 
                variant="primary" 
                onClick={handleAddNewStudent}
                className="d-none d-sm-flex align-items-center gap-1 gap-md-2"
                size="sm"
              >
                <i className="bi bi-plus-circle"></i>
                <span className="d-none d-lg-inline">Add New Student</span>
                <span className="d-lg-none">Add Student</span>
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {/* Stats Cards - Row 1 */}
      <Row className="mb-2 g-1 g-sm-2 g-md-3">
        {/* Total Students */}
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">{students.length}</h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Total Students</small>
                </div>
                <i className="bi bi-people text-primary fs-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* Project Students */}
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.category === 'project').length}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Project Students</small>
                </div>
                <i className="bi bi-folder text-warning fs-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* Internship Students */}
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.category === 'internship').length}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Internship Students</small>
                </div>
                <i className="bi bi-briefcase text-info fs-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* Colleges */}
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {new Set(students.map(s => s.college)).size}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Colleges</small>
                </div>
                <i className="bi bi-building text-success fs-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Stats Cards - Row 2 */}
      <Row className="mb-2 mb-md-3 g-1 g-sm-2 g-md-3">
        {/* KTU Students */}
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{border: '1px solid rgba(99, 102, 241, 0.35)'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.internshipOption === 'KTU').length}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>KTU Students</small>
                </div>
                <i className="bi bi-mortarboard fs-4" style={{color: '#818cf8'}}></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* FYUG Students */}
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{border: '1px solid rgba(236, 72, 153, 0.35)'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.internshipOption === 'FYUG').length}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>FYUG Students</small>
                </div>
                <i className="bi bi-journal-bookmark fs-4" style={{color: '#ec4899'}}></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* B.Tech Students */}
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{border: '1px solid rgba(16, 185, 129, 0.35)'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.internshipOption === 'Diploma').length}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>DIPLOMA Students</small>
                </div>
                <i className="bi bi-laptop fs-4" style={{color: '#10b981'}}></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* Others */}
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{border: '1px solid rgba(251, 191, 36, 0.35)'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.internshipOption && !['KTU','FYUG','B.Tech'].includes(s.internshipOption)).length}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Others</small>
                </div>
                <i className="bi bi-three-dots fs-4" style={{color: '#fbbf24'}}></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>


      {/* Search and Filter Controls */}
      <Row className="mb-2 g-2">
        <Col xs={12} md={5} lg={4}>
          <InputGroup size="sm">
            <Form.Control
              type="text"
              placeholder="Search by name, college, course..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-dark text-white"
              style={{border: '1px solid rgba(255,255,255,0.2)', fontSize: '0.875rem'}}
            />
            {searchTerm && (
              <Button variant="outline-secondary" size="sm" style={{border: '1px solid rgba(255,255,255,0.2)'}} onClick={() => setSearchTerm('')}>
                <i className="bi bi-x"></i>
              </Button>
            )}
            <Button
              variant="outline-secondary"
              style={{border: '1px solid rgba(255,255,255,0.2)'}}
              size="sm"
            >
              <i className="bi bi-search"></i>
            </Button>
          </InputGroup>
        </Col>
      </Row>
      {/* Filter Pills */}
      <div className="d-flex flex-wrap gap-2 mb-2 mb-md-3">
        {[
          { key: 'all',        label: 'All',        icon: 'bi-grid' },
          { key: 'project',    label: 'Project',    icon: 'bi-folder' },
          { key: 'internship', label: 'Internship', icon: 'bi-briefcase' },
          { key: 'academic',   label: 'Academic',   icon: 'bi-mortarboard' },
          { key: 'KTU',        label: 'KTU',        icon: 'bi-award' },
          { key: 'FYUG',       label: 'FYUG',       icon: 'bi-journal-bookmark' },
          
          { key: 'Diploma',    label: 'Diploma',    icon: 'bi-file-earmark-text' },
        ].map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setTypeFilter(key)}
            style={{
              padding: '4px 12px',
              borderRadius: '20px',
              fontSize: '0.78rem',
              fontWeight: '500',
              cursor: 'pointer',
              border: typeFilter === key ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.15)',
              background: typeFilter === key ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.05)',
              color: typeFilter === key ? '#a5b4fc' : '#94a3b8',
              transition: 'all 0.15s'
            }}
          >
            <i className={`bi ${icon} me-1`}></i>{label}
            {key !== 'all' && (
              <span style={{
                marginLeft: '5px',
                background: typeFilter === key ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.1)',
                borderRadius: '10px',
                padding: '1px 6px',
                fontSize: '0.7rem'
              }}>
                {key === 'project' ? students.filter(s => s.category === 'project').length
                  : key === 'internship' ? students.filter(s => s.category === 'internship').length
                  : key === 'academic' ? students.filter(s => s.category === 'academic internship').length
                  : students.filter(s => s.internshipOption === key).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Students List - Mobile Card View */}
      <div className="d-block d-md-none">
        <Row>
          <Col>
            {filteredStudents.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-people fs-1 text-light opacity-50"></i>
                <h5 className="text-light mt-2 fs-6">No students found</h5>
                <p className="text-light opacity-75 px-3 small">
                  {students.length === 0 
                    ? "Get started by adding your first student" 
                    : "No students match your search criteria"}
                </p>
                {students.length === 0 && (
                  <Button 
                    variant="primary" 
                    onClick={handleAddNewStudent}
                    size="sm"
                  >
                    Add First Student
                  </Button>
                )}
              </div>
            ) : (
              <div>
                {filteredStudents.map((student, index) => (
                  <MobileStudentCard 
                    key={student.id} 
                    student={student} 
                    index={getSequentialIndex(index)} 
                  />
                ))}
              </div>
            )}
          </Col>
        </Row>
      </div>

      {/* Students Table - Desktop View */}
      <div className="d-none d-md-block">
        <Row>
          <Col>
            <Card className="bg-dark text-white" style={{border: 'none'}}>
              <Card.Body className="p-0">
                {filteredStudents.length === 0 ? (
                  <div className="text-center py-4">
                    <i className="bi bi-people display-1 text-light opacity-50"></i>
                    <h5 className="text-light mt-2">No students found</h5>
                    <p className="text-light opacity-75 small">
                      {students.length === 0 
                        ? "Get started by adding your first student" 
                        : "No students match your search criteria"}
                    </p>
                    {students.length === 0 && (
                      <Button variant="primary" onClick={handleAddNewStudent} size="sm">
                        Add First Student
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="table-responsive" style={{maxHeight: 'calc(100vh - 300px)'}}>
                    <Table hover variant="dark" className="mb-0" style={{border: 'none', fontSize: '0.875rem'}}>
                      <thead style={{position: 'sticky', top: 0, zIndex: 1, background: '#212529'}}>
                        <tr>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)', width: '60px'}} className="text-center">#</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">Form ID</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)'}}>Name</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">Institute</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">College</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-md-table-cell">Date</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">Mode</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)'}}>Technology</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">Type</th>
                          <th style={{borderColor: 'rgba(255,255,255,0.1)', width: '120px'}}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStudents.map((student, index) => (
                          <DesktopTableRow 
                            key={student.id} 
                            student={student} 
                            index={getSequentialIndex(index)} 
                          />
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </div>

      {/* Floating Action Button for Mobile */}
      <div className="d-md-none position-fixed bottom-0 end-0 m-2 m-sm-3" style={{zIndex: 1050}}>
        <Button
          variant="primary"
          onClick={handleAddNewStudent}
          className="rounded-circle d-flex align-items-center justify-content-center"
          style={{ 
            width: '50px', 
            height: '50px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
          }}
        >
          <i className="bi bi-plus fs-5"></i>
        </Button>
      </div>

      {/* Type Selection Modal */}
      <Modal 
        show={showTypeModal} 
        onHide={() => setShowTypeModal(false)}
        centered
        contentClassName="bg-dark"
        size="md"
      >
        <Modal.Header closeButton className="bg-dark text-white border-secondary py-2">
          <Modal.Title className="fs-6">
            <i className="bi bi-person-plus me-2"></i>
            Select Enrollment Type
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white text-center py-3">
          <div className="row g-2">
            <div className="col-md-4 col-12">
              <div 
                className="card bg-dark border-warning h-100 cursor-pointer"
                style={{ cursor: 'pointer' }}
                onClick={() => handleTypeSelect('project')}
              >
                <div className="card-body text-center py-3">
                  <i className="bi bi-folder text-warning fs-2"></i>
                  <h6 className="mt-2 mb-1">Project</h6>
                  <p className="text-light opacity-75 mb-0 small" style={{ fontSize: '0.75rem' }}>Register for project work</p>
                </div>
              </div>
            </div>
            <div className="col-md-4 col-12">
              <div 
                className="card bg-dark border-info h-100 cursor-pointer"
                style={{ cursor: 'pointer' }}
                onClick={() => handleTypeSelect('internship')}
              >
                <div className="card-body text-center py-3">
                  <i className="bi bi-briefcase text-info fs-2"></i>
                  <h6 className="mt-2 mb-1">Internship</h6>
                  <p className="text-light opacity-75 mb-0 small" style={{ fontSize: '0.75rem' }}>Register for internship</p>
                </div>
              </div>
            </div>
            <div className="col-md-4 col-12">
              <div 
                className="card bg-dark border-success h-100 cursor-pointer"
                style={{ cursor: 'pointer' }}
                onClick={() => handleTypeSelect('academic internship')}
              >
                <div className="card-body text-center py-3">
                  <i className="bi bi-journal-bookmark text-success fs-2"></i>
                  <h6 className="mt-2 mb-1" style={{ fontSize: '0.85rem' }}>Academic Internship</h6>
                  <p className="text-light opacity-75 mb-0 small" style={{ fontSize: '0.75rem' }}>Academic group/single internship</p>
                </div>
              </div>
            </div>
          </div>
        </Modal.Body>
      </Modal>

      {/* Student Form Modal */}
      <Modal 
        show={showForm} 
        onHide={() => {
          setShowForm(false);
          setEditingStudent(null);
          setSelectedType('');
        }}
        size="lg"
        centered
        contentClassName="bg-dark"
        scrollable
      >
        <Modal.Header closeButton className="bg-dark text-white border-secondary py-2">
          <Modal.Title className="fs-6">
            <i className="bi bi-person-plus me-2"></i>
            {editingStudent ? 'Edit Student' : `Add New ${selectedType === 'project' ? 'Project' : selectedType === 'academic internship' ? 'Academic Internship' : 'Internship'} Student`}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white p-0" style={{maxHeight: '80vh'}}>
          {selectedType === 'project' ? (
            <ProjectForm
              student={editingStudent}
              onSave={handleAddStudent}
              onCancel={() => {
                setShowForm(false);
                setEditingStudent(null);
                setSelectedType('');
              }}
            />
          ) : (
            <InternshipForm
              student={editingStudent}
              category={selectedType}
              onSave={handleAddStudent}
              onCancel={() => {
                setShowForm(false);
                setEditingStudent(null);
                setSelectedType('');
              }}
            />
          )}
        </Modal.Body>
      </Modal>

      {/* Payment Modal */}
      <Modal 
        show={showPaymentModal} 
        onHide={() => {
          setShowPaymentModal(false);
          setPaymentStudentId('');
        }}
        size="lg"
        centered
        contentClassName="bg-dark"
        scrollable
      >
        <Modal.Header closeButton className="bg-dark text-white border-secondary py-2">
          <Modal.Title className="fs-6">
            <i className="bi bi-credit-card me-2"></i>
            Make a Payment
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white p-0">
          <Payment 
            staffData={{ role: 'superadmin' }}
            initialStudentId={paymentStudentId}
            onSuccess={() => {
              setShowPaymentModal(false);
              setPaymentStudentId('');
              fetchStudents();
            }}
          />
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default SuperadminStudent;