

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Dropdown, ProgressBar } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import ProjectForm from './ProjectForm';
import InternshipForm from './InternshipForm';
import AcademicInternshipForm from './AcademicInternshipForm';
import api, { fetcher } from '../../api';
import useSWR from 'swr';
import Payment from './Payment';
import PaginationBar from '../common/PaginationBar';

const getStatusBadge = (status) => {
  const statusLower = (status || 'joined').toLowerCase();
  let bg = 'rgba(108, 117, 125, 0.15)'; // default secondary
  let color = '#6c757d';
  let border = '1px solid #6c757d';

  if (statusLower === 'not started' || statusLower === 'joined' || statusLower === 'assigned') {
    bg = 'rgba(108, 117, 125, 0.15)';
    color = '#6c757d';
    border = '1px solid #6c757d';
    return (
      <span className="badge text-capitalize" style={{ backgroundColor: bg, color, border, borderRadius: '20px', padding: '0.35em 0.75em' }}>
        Joined
      </span>
    );
  } else if (statusLower === 'ongoing') {
    bg = 'rgba(59, 130, 246, 0.15)'; // blue
    color = '#3b82f6';
    border = '1px solid #3b82f6';
  } else if (statusLower === 'completed') {
    bg = 'rgba(16, 185, 129, 0.15)'; // green
    color = '#10b981';
    border = '1px solid #10b981';
  } else if (statusLower === 'dropped') {
    bg = 'rgba(239, 68, 68, 0.15)'; // red
    color = '#ef4444';
    border = '1px solid #ef4444';
  }

  return (
    <span 
      className="badge text-capitalize small d-inline-block text-center"
      style={{
        backgroundColor: bg,
        color: color,
        border: border,
        width: '80px',
        padding: '3px 0',
        borderRadius: '4px',
        fontSize: '0.75rem',
        fontWeight: '600'
      }}
    >
      {status || 'Joined'}
    </span>
  );
};

const Adminstudent = ({ userData }) => {
  const { data: studentsData, mutate: mutateStudents } = useSWR('/registrations', fetcher);
  const students = studentsData?.data || [];
  const [showForm, setShowForm] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStudentId, setPaymentStudentId] = useState('');

  const handleMakePayment = (student) => {
    setPaymentStudentId(student.formId || student.groupNo || student._id);
    setShowPaymentModal(true);
  };
  const [editingStudent, setEditingStudent] = useState(null);
  const [enrollmentFilter, setEnrollmentFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [updateStatusData, setUpdateStatusData] = useState({
    projectStatus: 'Joined',
    totalPaid: 0,
    course: '',
    modeOfCourse: ''
  });
  const navigate = useNavigate();

  const fetchStudents = async () => {
    mutateStudents();
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Filter students based on search and type filter
  const filteredStudents = students.filter(student => {
    const term = searchTerm.toLowerCase().trim();
    const matchesSearch = !term ||
      student.name?.toLowerCase().includes(term) ||
      student.leaderName?.toLowerCase().includes(term) ||
      student.groupMembers?.some(m => m.name?.toLowerCase().includes(term)) ||
      student.projectName?.toLowerCase().includes(term) ||
      student.college?.toLowerCase().includes(term) ||
      student.phone?.toLowerCase().includes(term) ||
      student.phoneNumber?.toLowerCase().includes(term) ||
      student.pcategory?.toLowerCase().includes(term) ||
      student.department?.toLowerCase().includes(term) ||
      student.qualification?.toLowerCase().includes(term) ||
      student.course?.toLowerCase().includes(term) ||
      student.technology?.toLowerCase().includes(term) ||
      student.modeOfCourse?.toLowerCase().includes(term) ||
      student.category?.toLowerCase().includes(term) ||
      student.internshipOption?.toLowerCase().includes(term) ||
      student.formId?.toLowerCase().includes(term);

    let matchesType = true;
    if (typeFilter !== 'all') {
      if (typeFilter === 'project') matchesType = student.category === 'project';
      else if (typeFilter === 'internship') matchesType = student.category === 'internship';
      else if (typeFilter === 'academic') matchesType = student.category === 'academic internship' || student.category === 'academic';
      else if (typeFilter === 'KTU') matchesType = student.internshipOption === 'KTU';
      else if (typeFilter === 'FYUG') matchesType = student.internshipOption === 'FYUG';
      else if (typeFilter === 'B.Tech') matchesType = student.internshipOption === 'B.Tech';
      else if (typeFilter === 'Diploma') matchesType = student.internshipOption === 'Diploma';
    }

    return matchesSearch && matchesType;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, enrollmentFilter]);

  const totalItems = filteredStudents.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const paginatedStudents = filteredStudents.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleAddStudent = async (studentData) => {
    // Handled by API calls within forms
    // Just re-fetch afterwards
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
    // Optimistic UI update could go here, for now just refetch after delete
    // setStudents(students.filter(s => s.id !== id));
    // Needs API call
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
const handleCurrentStatus = (student) => {
  setSelectedStudent(student);
  setUpdateStatusData({
    projectStatus: student.projectStatus || 'Joined',
    totalPaid: student.paymentInfo?.totalPaid || 0,
    course: student.category === 'project' ? (student.technology || '') : (student.course || ''),
    modeOfCourse: student.modeOfCourse || ''
  });
  setShowStatusModal(true);
}; 

  useEffect(() => {
    fetchData();
  }, []);

const fetchData = async ()=>{
  try{
    const staffRes = await api.get('/staff/all')
    console.log(staffRes, "staff of team lead");
    
  }
  catch(e){
    console.log(e);
    
  }
}



// const handleSaveStatus = async () => {
//   if (!selectedStudent) return;
//   console.log(newStatus,selectedStudent._id,selectedStudent);
//   const studentId = selectedStudent._id
  

//   try {
//     // Update backend
//     // await api.put(`/registrations/${selectedStudent._id}`, { status: newStatus });

//     // Update local state
//     // setStudents((prev) =>
//     //   prev.map((s) =>
//     //     s._id === selectedStudent._id ? { ...s, status: newStatus } : s
//     //   )
//     // );

//     setShowStatusModal(false);
//     setSelectedStudent(null);
//   } catch (error) {
//     console.error('Error updating status:', error);
//   }
// };


  // Mobile Card View - Enhanced for very small screens
  const handleSaveStatus = async () => {
  if (!selectedStudent) return;

  const studentId = selectedStudent._id;
  const updatePayload = {
    projectStatus: updateStatusData.projectStatus,
    modeOfCourse: updateStatusData.modeOfCourse
  };

  if (selectedStudent.category === 'project') {
    updatePayload.technology = updateStatusData.course;
  } else {
    updatePayload.course = updateStatusData.course;
  }

  try {
    const response = await api.put(`/registrations/${studentId}`, updatePayload);
    alert("Details updated successfully!!");
    setShowStatusModal(false);
    setSelectedStudent(null);
    fetchStudents();
  } catch (error) {
    alert("Updation failed!!");
    console.error("Error updating details:", error);
  }
};

  
  
  const MobileStudentCard = ({ student, index }) => {
    const isCompleted = (student.completionPercentage || 0) === 100;
    const isProject = student.category === 'project';
    const isAcademic = student.category === 'academic internship' || student.category === 'academic';
    const displayName = (student.category === 'internship' || isAcademic) ? student.name : (student.projectName || student.name);

    return (
      <Card 
        className="bg-dark text-white mb-2.5 border-secondary border-opacity-40 shadow-sm"
        style={{ 
          cursor: 'pointer',
          borderRadius: '12px',
          overflow: 'hidden',
          backgroundColor: isCompleted ? 'rgba(25, 135, 84, 0.12)' : 'rgba(255, 255, 255, 0.04)'
        }}
        onClick={() => handleViewDetails(student)}
      >
        <Card.Body className="p-2.5 p-sm-3">
          {/* Header with avatar, title, category badge */}
          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
            <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1" style={{ minWidth: 0 }}>
              <div 
                className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 position-relative"
                style={{ 
                  width: '36px', 
                  height: '36px', 
                  background: isProject ? 'rgba(245, 158, 11, 0.15)' : isAcademic ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                  color: isProject ? '#fbbf24' : isAcademic ? '#34d399' : '#60a5fa',
                  fontSize: '0.875rem'
                }}
              >
                <span className="position-absolute top-0 start-100 translate-middle badge bg-primary rounded-pill" style={{ fontSize: '0.55rem' }}>
                  {index}
                </span>
                <i className={`bi ${isProject ? 'bi-folder-fill' : isAcademic ? 'bi-journal-bookmark-fill' : 'bi-person-fill'}`}></i>
              </div>
              <div className="min-w-0 flex-grow-1" style={{ minWidth: 0 }}>
                <h6 className="mb-0 fw-bold text-truncate text-capitalize text-white" style={{ fontSize: '0.85rem' }}>
                  {displayName || 'N/A'}
                </h6>
                {isProject && student.groupMembers?.[0]?.name && (
                  <small className="text-light opacity-75 text-truncate d-block" style={{ fontSize: '0.7rem' }}>
                    <span className="text-warning">Lead:</span> {student.groupMembers[0].name}
                  </small>
                )}
                {student.assignedStaff && student.assignedStaff.length > 0 && (
                  <small className="text-info text-truncate d-block" style={{ fontSize: '0.7rem' }}>
                    Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
                  </small>
                )}
                <small className="text-light opacity-60 text-truncate d-block font-monospace" style={{ fontSize: '0.68rem' }}>
                  {student.formId || student.groupNo}
                </small>
              </div>
            </div>
            <span 
              className="badge text-uppercase flex-shrink-0"
              style={{ 
                fontSize: '0.62rem', 
                backgroundColor: isProject ? 'rgba(245, 158, 11, 0.15)' : isAcademic ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                color: isProject ? '#fbbf24' : isAcademic ? '#34d399' : '#60a5fa',
                border: `1px solid ${isProject ? '#fbbf24' : isAcademic ? '#34d399' : '#60a5fa'}`
              }}
            >
              {student.category}
            </span>
          </div>

          {/* Info Grid: Tech, College, Status, Progress */}
          <div className="p-2 rounded-2 my-2 border border-secondary border-opacity-25" style={{ background: 'rgba(255, 255, 255, 0.02)' }}>
            <Row className="g-2">
              <Col xs={6} className="min-w-0">
                <small className="text-light opacity-60 d-block" style={{ fontSize: '0.68rem' }}>
                  {isProject ? 'Technology' : 'Course'}
                </small>
                <div className="fw-semibold text-truncate text-capitalize text-white" style={{ fontSize: '0.78rem' }}>
                  {isProject ? (student.technology || 'N/A') : (student.course || 'N/A')}
                </div>
              </Col>
              <Col xs={6} className="min-w-0">
                <small className="text-light opacity-60 d-block" style={{ fontSize: '0.68rem' }}>College / Inst.</small>
                <div className="text-truncate text-capitalize text-white opacity-90" style={{ fontSize: '0.78rem' }}>
                  {student.college || student.institution || student.qualification || 'N/A'}
                </div>
              </Col>
              <Col xs={6} className="min-w-0">
                <small className="text-light opacity-60 d-block mb-0.5" style={{ fontSize: '0.68rem' }}>Status</small>
                <div>{getStatusBadge(student.projectStatus)}</div>
              </Col>
              <Col xs={6} className="min-w-0">
                <small className="text-light opacity-60 d-block" style={{ fontSize: '0.68rem' }}>Progress</small>
                <div className="d-flex align-items-center gap-1.5 mt-0.5">
                  <ProgressBar 
                    now={student.completionPercentage || 0} 
                    variant={isCompleted ? "success" : "info"}
                    style={{ height: '5px', flexGrow: 1, backgroundColor: 'rgba(255,255,255,0.1)' }}
                  />
                  <span className="fw-bold" style={{ fontSize: '0.72rem' }}>
                    {student.completionPercentage || 0}%
                  </span>
                </div>
              </Col>
              {(isProject ? student.groupMembers?.[0]?.phone : student.phone) && (
                <Col xs={12} className="min-w-0 pt-1 border-top border-secondary border-opacity-25">
                  <div className="d-flex align-items-center justify-content-between small" style={{ fontSize: '0.72rem' }}>
                    <span className="text-light opacity-60">Phone:</span>
                    <a 
                      href={`tel:${isProject ? student.groupMembers?.[0]?.phone : student.phone}`} 
                      className="text-info text-decoration-none fw-semibold font-monospace"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <i className="bi bi-telephone-fill me-1"></i>
                      {isProject ? student.groupMembers?.[0]?.phone : student.phone}
                    </a>
                  </div>
                </Col>
              )}
            </Row>
          </div>

          {/* Action Buttons */}
          <div className="d-flex gap-1.5 mt-2" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline-info"
              size="sm"
              onClick={() => handleViewDetails(student)}
              className="flex-fill d-flex align-items-center justify-content-center gap-1 py-1"
              style={{ fontSize: '0.75rem', borderRadius: '6px' }}
            >
              <i className="bi bi-eye"></i>
              <span>View</span>
            </Button>
            {userData?.role !== 'administrative' && (
              <Button
                variant="outline-light"
                size="sm"
                onClick={() => handleEdit(student)}
                className="flex-fill d-flex align-items-center justify-content-center gap-1 py-1"
                style={{ fontSize: '0.75rem', borderRadius: '6px' }}
              >
                <i className="bi bi-pencil"></i>
                <span>Edit</span>
              </Button>
            )}
            <Button
              variant="outline-success"
              size="sm"
              onClick={() => handleMakePayment(student)}
              className="flex-fill d-flex align-items-center justify-content-center gap-1 py-1"
              style={{ fontSize: '0.75rem', borderRadius: '6px' }}
              title="Make a Payment"
            >
              <i className="bi bi-credit-card"></i>
              <span>Pay</span>
            </Button>
          </div>
        </Card.Body>
      </Card>
    );
  };

  // Desktop Table Row with responsive improvements
  const DesktopTableRow = ({ student, index }) => {
    const isCompleted = (student.completionPercentage || 0) === 100;
    return (
      <tr 
        className="align-middle cursor-pointer"
        style={{ 
          cursor: 'pointer',
          backgroundColor: isCompleted ? 'rgba(25, 135, 84, 0.15)' : 'rgba(255, 193, 7, 0.15)'
        }}
        onClick={() => handleViewDetails(student)}
      >
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="text-center">
          <span className="badge bg-primary rounded-pill small">{index}</span>
        </td>
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
          <code className="small">{student.groupNo || student.formId}</code>
        </td>
        <td style={{borderColor: 'rgba(255,255,255,0.1)', maxWidth: '220px'}} onClick={() => handleViewDetails(student)}>
          <div className="d-flex align-items-center">
            <div className="min-w-0" style={{maxWidth: '200px'}}>
              <div 
                className="fw-bold text-truncate small text-capitalize"
                title={student.category === 'internship' || student.category === 'academic internship' ? (student.name || "N/A") : (student.projectName || "N/A")}
              >
                {student.category === 'internship' || student.category === 'academic internship' ? (student.name || "N/A") : (student.projectName || "N/A")}
              </div>
              {student.category === 'project' && (
                <small 
                  className="text-light opacity-75 d-block text-truncate" 
                  style={{fontSize: '0.7rem'}}
                  title={`Lead: ${student.groupMembers?.[0]?.name || "N/A"}`}
                >
                  Lead: {student.groupMembers?.[0]?.name || "N/A"}
                </small>
              )}
              {student.assignedStaff && student.assignedStaff.length > 0 && (
                <small 
                  className="text-info d-block text-truncate" 
                  style={{fontSize: '0.7rem'}}
                  title={`Assigned: ${student.assignedStaff.map(s => s.staffName).join(', ')}`}
                >
                  Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
                </small>
              )}
              <small 
                className="text-light opacity-75 d-none d-md-block text-truncate" 
                style={{fontSize: '0.7rem'}}
                title={student.regNumber || ""}
              >
                {student.regNumber}
              </small>
            </div>
          </div>
        </td>
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
          <div 
            className="text-truncate text-capitalize" 
            style={{maxWidth: '140px'}}
            title={student.college || student.qualification || ""}
          >
            {student.college || student.qualification}
          </div>
        </td>
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
          <span className="small text-uppercase">{student.modeOfCourse}</span>
        </td>
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
          <div 
            className="text-truncate small text-capitalize" 
            style={{maxWidth: '130px'}}
            title={student.category === 'project' ? student.technology : student.course}
          >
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
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
          <span className="small text-light opacity-90">
            {student.dateOfJoining ? new Date(student.dateOfJoining).toLocaleDateString('en-GB') : (student.createdAt ? new Date(student.createdAt).toLocaleDateString('en-GB') : 'N/A')}
          </span>
        </td>
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
          {getStatusBadge(student.projectStatus)}
        </td>
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
          <span className="fw-semibold">
            {student.completionPercentage || 0}%
          </span>
        </td>
        <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
          <span className="small">
            {student.category === 'project' ? student.groupMembers?.[0]?.phone : student.phone}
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
          {userData?.role !== 'administrative' && (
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
          )}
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
        </div>
      </td>
    </tr>
    );
  };

  return (
    <Container fluid className="px-2 px-md-3 py-2 pb-5 pb-md-3" style={{ maxWidth: '100%', overflowX: 'hidden' }}>
      {/* Header Section */}
      <Row className="mb-3 g-2 align-items-center">
        <Col>
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <h2 className="text-white mb-0 fs-5 fs-sm-4 fs-md-3 fw-bold">Student Management</h2>
              <p className="text-light mb-0 d-none d-sm-block small opacity-75">Manage student records and enrollment</p>
            </div>
            <div className="d-flex gap-2">
              <Button
                variant="outline-light" 
                className="border-secondary text-white d-flex align-items-center gap-1"
                onClick={fetchStudents}
                size="sm"
                style={{ borderRadius: '8px' }}
              >
                <i className="bi bi-arrow-clockwise"></i>
                <span className="d-none d-sm-inline">Refresh</span>
              </Button>
              <Button 
                variant="primary" 
                onClick={handleAddNewStudent}
                className="d-flex align-items-center gap-1"
                size="sm"
                style={{ borderRadius: '8px' }}
              >
                <i className="bi bi-plus-circle"></i>
                <span className="d-none d-sm-inline">Add New Student</span>
                <span className="d-sm-none">Add</span>
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {/* Stats Cards - Row 1 */}
      <Row className="mb-3 g-2 g-md-3">
        {/* Total Students */}
        <Col xs={6} md={3}>
          <Card className="bg-dark text-white h-100 border-secondary border-opacity-30 shadow-sm" style={{ borderRadius: '10px' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div className="min-w-0 flex-grow-1 me-1">
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4 fw-bold">{students.length}</h4>
                  <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.72rem'}}>Total Students</small>
                </div>
                <div className="flex-shrink-0 rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ background: 'rgba(59, 130, 246, 0.15)', width: '36px', height: '36px' }}>
                  <i className="bi bi-people text-primary fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* Project Students */}
        <Col xs={6} md={3}>
          <Card className="bg-dark text-white h-100 border-secondary border-opacity-30 shadow-sm" style={{ borderRadius: '10px' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div className="min-w-0 flex-grow-1 me-1">
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4 fw-bold">
                    {students.filter(s => s.category === 'project').length}
                  </h4>
                  <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.72rem'}}>Project Students</small>
                </div>
                <div className="flex-shrink-0 rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ background: 'rgba(245, 158, 11, 0.15)', width: '36px', height: '36px' }}>
                  <i className="bi bi-folder text-warning fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* Internship Students */}
        <Col xs={6} md={3}>
          <Card className="bg-dark text-white h-100 border-secondary border-opacity-30 shadow-sm" style={{ borderRadius: '10px' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div className="min-w-0 flex-grow-1 me-1">
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4 fw-bold">
                    {students.filter(s => s.category === 'internship').length}
                  </h4>
                  <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.72rem'}}>Internship</small>
                </div>
                <div className="flex-shrink-0 rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ background: 'rgba(59, 130, 246, 0.15)', width: '36px', height: '36px' }}>
                  <i className="bi bi-briefcase text-info fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        {/* Colleges */}
        <Col xs={6} md={3}>
          <Card className="bg-dark text-white h-100 border-secondary border-opacity-30 shadow-sm" style={{ borderRadius: '10px' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div className="min-w-0 flex-grow-1 me-1">
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4 fw-bold">
                    {new Set(students.map(s => s.college)).size}
                  </h4>
                  <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.72rem'}}>Colleges</small>
                </div>
                <div className="flex-shrink-0 rounded-circle p-2 d-flex align-items-center justify-content-center" style={{ background: 'rgba(16, 185, 129, 0.15)', width: '36px', height: '36px' }}>
                  <i className="bi bi-building text-success fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Search and Prominent Filter Controls */}
      <Row className="mb-3 g-2 align-items-center">
        <Col xs={12} lg={5}>
          <InputGroup size="sm">
            <Form.Control
              type="text"
              placeholder="Search student, leader, project, college, phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-dark text-white border-secondary"
              style={{fontSize: '0.85rem', borderRadius: '8px 0 0 8px'}}
            />
            {searchTerm && (
              <Button variant="outline-secondary" size="sm" className="border-secondary text-white" onClick={() => setSearchTerm('')}>
                <i className="bi bi-x"></i>
              </Button>
            )}
            <Button variant="outline-secondary" className="border-secondary text-white" size="sm" style={{borderRadius: '0 8px 8px 0'}}>
              <i className="bi bi-search"></i>
            </Button>
          </InputGroup>
        </Col>

        <Col xs={12} lg={7}>
          <div className="d-flex gap-1.5 overflow-x-auto pb-1 flex-nowrap flex-lg-wrap justify-content-start justify-content-lg-end" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {[
              { key: 'all',        label: 'All', icon: 'bi-people' },
              { key: 'project',    label: 'Project',      icon: 'bi-folder' },
              { key: 'internship', label: 'Internship',   icon: 'bi-briefcase' },
              { key: 'academic',   label: 'Academic Internship', icon: 'bi-journal-bookmark' },
            ].map(({ key, label, icon }) => (
              <button
                key={key}
                onClick={() => setTypeFilter(key)}
                className="d-flex align-items-center gap-1 border-0 flex-shrink-0"
                style={{
                  padding: '5px 12px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: '500',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  border: typeFilter === key ? '1px solid #6366f1' : '1px solid rgba(255,255,255,0.15)',
                  background: typeFilter === key ? 'rgba(99,102,241,0.25)' : 'rgba(255,255,255,0.05)',
                  color: typeFilter === key ? '#a5b4fc' : '#94a3b8',
                  transition: 'all 0.15s'
                }}
              >
                <i className={`bi ${icon}`}></i>
                <span>{label}</span>
                <span style={{
                  marginLeft: '3px',
                  background: typeFilter === key ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  padding: '1px 6px',
                  fontSize: '0.68rem',
                  color: typeFilter === key ? '#ffffff' : '#cbd5e1'
                }}>
                  {key === 'all' ? students.length
                    : key === 'project' ? students.filter(s => s.category === 'project').length
                    : key === 'internship' ? students.filter(s => s.category === 'internship').length
                    : students.filter(s => s.category === 'academic internship' || s.category === 'academic').length}
                </span>
              </button>
            ))}
          </div>
        </Col>
      </Row>

      {/* Students List - Mobile Card View */}
      <div className="d-block d-md-none">
        <Row className="g-2">
          <Col xs={12}>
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
                {paginatedStudents.map((student, index) => (
                  <MobileStudentCard key={student.id || student._id} student={student} index={(currentPage - 1) * itemsPerPage + index + 1} />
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
                  <div className="table-responsive">
                    <Table hover variant="dark" className="mb-0" style={{border: 'none', fontSize: '0.875rem'}}>
                      <thead style={{position: 'sticky', top: 0, zIndex: 1}} className="table-dark">
                        <tr>
                          <th className="border-secondary py-2 small text-center" style={{width: '50px'}}>#</th>
                          <th className="border-secondary py-2 small d-none d-lg-table-cell">Form ID</th>
                          <th className="border-secondary py-2 small">Name</th>
                          <th className="border-secondary py-2 small d-none d-lg-table-cell">College</th>
                          <th className="border-secondary py-2 small d-none d-xl-table-cell">Mode</th>
                          <th className="border-secondary py-2 small">Technology</th>
                          <th className="border-secondary py-2 small d-none d-sm-table-cell">Type</th>
                          <th className="border-secondary py-2 small d-none d-sm-table-cell">Joining Date</th>
                          <th className="border-secondary py-2 small d-none d-sm-table-cell">Status</th>
                          <th className="border-secondary py-2 small">Progress</th>
                          <th className="border-secondary py-2 small d-none d-lg-table-cell">Phone</th>
                          <th className="border-secondary py-2 small" style={{width: '100px'}}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedStudents.map((student, index) => (
                          <DesktopTableRow key={student.id || student._id} student={student} index={(currentPage - 1) * itemsPerPage + index + 1} />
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

      {/* Pagination Controls */}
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
        <Modal.Header closeButton closeVariant="white" className="bg-dark text-white border-secondary py-2">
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
        <Modal.Header closeButton closeVariant="white" className="bg-dark text-white border-secondary py-2">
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
          ) : selectedType === 'academic internship' ? (
            <AcademicInternshipForm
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


<Modal 
  show={showStatusModal} 
  onHide={() => setShowStatusModal(false)}
  centered
  contentClassName="bg-dark text-white"
>
  <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
    <Modal.Title className="fs-6">
      <i className="bi bi-gear me-2"></i>
      Update Details
    </Modal.Title>
  </Modal.Header>
  <Modal.Body className="bg-dark text-white">
    <Form>
      <Form.Group className="mb-3">
        <Form.Label>Status</Form.Label>
        <Form.Select
          className="bg-dark text-white border-secondary"
          value={updateStatusData.projectStatus}
          onChange={(e) => setUpdateStatusData({...updateStatusData, projectStatus: e.target.value})}
        >
          <option value="Joined">Joined</option>
          <option value="ongoing">Ongoing</option>
          <option value="completed">Completed</option>
          <option value="dropped">Dropped</option>
        </Form.Select>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label className="fw-semibold text-info">Payment Info (Read-Only)</Form.Label>
        <div className="p-3 rounded border border-secondary" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
          {selectedStudent?.category === 'project' ? (
            <div>
              <div className="mb-2 small border-bottom border-secondary pb-1 text-light opacity-75">
                Group Member Breakdown:
              </div>
              {selectedStudent.groupMembers && selectedStudent.groupMembers.length > 0 ? (
                selectedStudent.groupMembers.map((member, idx) => (
                  <div key={idx} className="d-flex justify-content-between align-items-center mb-2 small">
                    <span>{member.name || `Member ${idx + 1}`}</span>
                    <strong className="text-success">₹{(member.paymentInfo?.totalPaid || 0).toLocaleString()}</strong>
                  </div>
                ))
              ) : (
                <div className="small text-muted mb-2">No group members found</div>
              )}
              <div className="d-flex justify-content-between align-items-center pt-2 border-top border-secondary">
                <span className="fw-bold">Total Group Paid:</span>
                <strong className="text-success fs-6">
                  ₹{(selectedStudent.paymentInfo?.totalPaid || 0).toLocaleString()}
                </strong>
              </div>
            </div>
          ) : (
            <div>
              <div className="d-flex justify-content-between align-items-center mb-2 small">
                <span>{selectedStudent?.name || "Student"}</span>
                <strong className="text-success">
                  ₹{(selectedStudent?.paymentInfo?.totalPaid || 0).toLocaleString()}
                </strong>
              </div>
              <div className="d-flex justify-content-between align-items-center pt-2 border-top border-secondary small">
                <span className="fw-bold">Remaining Balance:</span>
                <strong className="text-danger">
                  ₹{(selectedStudent?.paymentInfo?.balance || 0).toLocaleString()}
                </strong>
              </div>
            </div>
          )}
        </div>
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>{selectedStudent?.category === 'project' ? 'Technology' : 'Course'}</Form.Label>
        <Form.Control
          type="text"
          className="bg-dark text-white border-secondary"
          value={updateStatusData.course}
          onChange={(e) => setUpdateStatusData({...updateStatusData, course: e.target.value})}
        />
      </Form.Group>

      <Form.Group className="mb-3">
        <Form.Label>Mode of Course</Form.Label>
        <Form.Select
          className="bg-dark text-white border-secondary"
          value={updateStatusData.modeOfCourse}
          onChange={(e) => setUpdateStatusData({...updateStatusData, modeOfCourse: e.target.value})}
        >
          <option value="">Select Mode</option>
          {selectedStudent?.category === 'project' ? (
            <>
              <option value="Detailed">Detailed</option>
              <option value="Fastrack">Fastrack</option>
              <option value="Ready Made">Ready Made</option>
            </>
          ) : (
            <>
              <option value="Online">Online</option>
              <option value="Offline">Offline</option>
            </>
          )}
        </Form.Select>
      </Form.Group>
    </Form>

    <div className="d-flex justify-content-end gap-2 mt-4">
      <Button variant="secondary" size="sm" onClick={() => setShowStatusModal(false)}>
        Cancel
      </Button>
      <Button variant="primary" size="sm" onClick={handleSaveStatus}>
        Save Changes
      </Button>
    </div>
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
        <Modal.Header closeButton closeVariant="white" className="bg-dark text-white border-secondary py-2">
          <Modal.Title className="fs-6">
            <i className="bi bi-credit-card me-2"></i>
            Make a Payment
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white p-0">
          <Payment 
            staffData={userData || { role: 'admin' }}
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

export default Adminstudent;