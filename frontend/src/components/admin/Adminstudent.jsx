

import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Dropdown, ProgressBar, Badge, Accordion, Alert } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import ProjectForm from './ProjectForm';
import InternshipForm from './InternshipForm';
import AcademicInternshipForm from './AcademicInternshipForm';
import api, { fetcher } from '../../api';
import useSWR from 'swr';
import Payment from './Payment';
import PaginationBar from '../common/PaginationBar';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export const getStudentPaymentPercentage = (student) => {
  if (!student) return 0;
  if (student.isDelivered) return 100;
  const status = (student.paymentStatus || '').toLowerCase().trim();
  if (status === 'completed' || status === 'paid') return 100;

  const fees = Number(student.fees || 0);
  const totalPaid = Number(student.paymentInfo?.totalPaid || 0);
  const totalDiscount = Number(student.paymentInfo?.totalDiscount || 0);
  const balance = student.paymentInfo?.balance;

  if (balance !== undefined && balance !== null && Number(balance) <= 0 && (totalPaid > 0 || fees > 0)) {
    return 100;
  }
  if (fees > 0) {
    if ((totalPaid + totalDiscount) >= fees) return 100;
    return Math.min(100, Math.max(0, Math.round(((totalPaid + totalDiscount) / fees) * 100)));
  }
  if (fees <= 0 && totalPaid > 0) return 100;
  return 0;
};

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
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const { data: studentsData, mutate: mutateStudents } = useSWR('/registrations', fetcher);
  const students = studentsData?.data || [];
  const [showForm, setShowForm] = useState(false);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStudentId, setPaymentStudentId] = useState('');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedStudentForDetails, setSelectedStudentForDetails] = useState(null);

  // 🔴 Delete Student Modal States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const { auth } = useAuth();
  let storedUser = null;
  try {
    storedUser = JSON.parse(localStorage.getItem('userData') || '{}');
  } catch (e) {
    storedUser = null;
  }
  const currentUser = userData || auth?.user || storedUser || {};
  const userRole = (currentUser?.role || localStorage.getItem('role') || '').toLowerCase();
  const canDelete = ['superadmin', 'admin'].includes(userRole);

  const handleMakePayment = (student) => {
    setPaymentStudentId(student.formId || student.groupNo || student._id);
    setShowPaymentModal(true);
  };
  const [editingStudent, setEditingStudent] = useState(null);
  const [enrollmentFilter, setEnrollmentFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [pcategoryFilter, setPcategoryFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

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

const handleRefresh = () => {
  window.location.reload();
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

    let matchesPcategory = true;
    if (typeFilter === 'project' && pcategoryFilter !== 'all') {
      const pcat = student.pcategory?.toLowerCase();
      const target = pcategoryFilter.toLowerCase();
      matchesPcategory = pcat === target || (target === 'ec+cs' && pcat === 'cs+ec');
    }

    const payPct = getStudentPaymentPercentage(student);
    const isPaid100 = payPct >= 100 || (student.paymentStatus || '').toLowerCase() === 'completed' || Boolean(student.isDelivered);
    let matchesPayment = true;
    if (paymentFilter === '0-20' || paymentFilter === '0-25') {
      matchesPayment = payPct >= 0 && payPct <= 20 && !isPaid100;
    } else if (paymentFilter === '20-50' || paymentFilter === '25-50') {
      matchesPayment = payPct > 20 && payPct <= 50 && !isPaid100;
    } else if (paymentFilter === '50-80' || paymentFilter === '50-75') {
      matchesPayment = payPct > 50 && payPct < 100 && !isPaid100;
    } else if (paymentFilter === '100') {
      matchesPayment = isPaid100;
    }

    return matchesSearch && matchesType && matchesPcategory && matchesPayment;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, typeFilter, enrollmentFilter, pcategoryFilter, paymentFilter]);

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

  const handleOpenDeleteModal = (student) => {
    setStudentToDelete(student);
    setDeleteReason('');
    setDeleteError('');
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!studentToDelete) return;

    const trimmedReason = deleteReason.trim();
    if (!trimmedReason) {
      setDeleteError('Please provide a reason for deleting this student record.');
      return;
    }
    if (trimmedReason.length < 4) {
      setDeleteError('Reason must be at least 4 characters long.');
      return;
    }

    try {
      setDeleteSubmitting(true);
      setDeleteError('');
      const res = await api.delete(`/registrations/${studentToDelete._id}`, {
        data: { reason: trimmedReason }
      });

      if (res.data?.success) {
        setShowDeleteModal(false);
        setStudentToDelete(null);
        setDeleteReason('');
        mutateStudents();
      }
    } catch (err) {
      console.error('Error deleting student:', err);
      setDeleteError(err.response?.data?.message || 'Failed to delete student. Please try again.');
    } finally {
      setDeleteSubmitting(false);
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
    setSelectedStudentForDetails(student);
    setShowDetailsModal(true);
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
        className={`${isLight ? "bg-white text-dark border-light-subtle shadow-sm" : "bg-dark text-white border-secondary border-opacity-40 shadow-sm"} mb-2.5`}
        style={{ 
          cursor: 'pointer',
          borderRadius: '12px',
          overflow: 'hidden',
          backgroundColor: isCompleted 
            ? (isLight ? 'rgba(25, 135, 84, 0.08)' : 'rgba(255, 255, 255, 0.04)') 
            : (isLight ? '#ffffff' : 'rgba(255, 255, 255, 0.04)')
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
                <h6 className={`mb-0 fw-bold text-truncate text-capitalize ${isLight ? "text-dark" : "text-white"}`} style={{ fontSize: '0.85rem' }}>
                  {displayName || 'N/A'}
                </h6>
                {isProject && student.groupMembers?.[0]?.name && (
                  <small className={`${isLight ? "text-muted" : "text-light opacity-75"} text-truncate d-block`} style={{ fontSize: '0.7rem' }}>
                    <span className={isLight ? "text-warning fw-semibold" : "text-warning"}>Lead:</span> {student.groupMembers[0].name}
                  </small>
                )}
                {student.assignedStaff && student.assignedStaff.length > 0 && (
                  <small className={`${isLight ? "text-primary" : "text-info"} text-truncate d-block`} style={{ fontSize: '0.7rem' }}>
                    Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
                  </small>
                )}
                <small className={`${isLight ? "text-secondary" : "text-light opacity-60"} text-truncate d-block font-monospace`} style={{ fontSize: '0.68rem' }}>
                  {student.formId || student.groupNo}
                </small>
              </div>
            </div>
            <span 
              className="badge text-uppercase flex-shrink-0"
              style={{ 
                fontSize: '0.62rem', 
                backgroundColor: isProject ? 'rgba(245, 158, 11, 0.15)' : isAcademic ? 'rgba(16, 185, 129, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                color: isProject ? '#d97706' : isAcademic ? '#059669' : '#2563eb',
                border: `1px solid ${isProject ? '#d97706' : isAcademic ? '#059669' : '#2563eb'}`
              }}
            >
              {student.category}
              {isProject && student.pcategory && ` • ${student.pcategory.toUpperCase()}`}
            </span>
          </div>

          {/* Info Grid: Tech, College, Status, Progress */}
          <div className={`p-2 rounded-2 my-2 border ${isLight ? "bg-light border-light-subtle" : "border-secondary border-opacity-25"}`} style={{ background: isLight ? 'rgba(0, 0, 0, 0.02)' : 'rgba(255, 255, 255, 0.02)' }}>
            <Row className="g-2">
              <Col xs={6} className="min-w-0">
                <small className={`${isLight ? "text-secondary" : "text-light opacity-60"} d-block`} style={{ fontSize: '0.68rem' }}>
                  {isProject ? 'Technology' : 'Course'}
                </small>
                <div className={`fw-semibold text-truncate text-capitalize ${isLight ? "text-dark" : "text-white"}`} style={{ fontSize: '0.78rem' }}>
                  {isProject ? (student.technology || 'N/A') : (student.course || 'N/A')}
                </div>
              </Col>
              <Col xs={6} className="min-w-0">
                <small className={`${isLight ? "text-secondary" : "text-light opacity-60"} d-block`} style={{ fontSize: '0.68rem' }}>College / Inst.</small>
                <div className={`text-truncate text-capitalize ${isLight ? "text-dark" : "text-white opacity-90"}`} style={{ fontSize: '0.78rem' }}>
                  {student.college || student.institution || student.qualification || 'N/A'}
                </div>
              </Col>
              <Col xs={6} className="min-w-0">
                <small className={`${isLight ? "text-secondary" : "text-light opacity-60"} d-block mb-0.5`} style={{ fontSize: '0.68rem' }}>Status</small>
                <div>{getStatusBadge(student.projectStatus)}</div>
              </Col>
              <Col xs={6} className="min-w-0">
                <small className={`${isLight ? "text-secondary" : "text-light opacity-60"} d-block mb-0.5`} style={{ fontSize: '0.68rem' }}>Payment</small>
                <div>
                  <span className={`badge ${getStudentPaymentPercentage(student) === 100 ? 'bg-success text-white' : 'bg-warning text-dark'}`} style={{ fontSize: '0.72rem' }}>
                    💰 {getStudentPaymentPercentage(student)}% {getStudentPaymentPercentage(student) === 100 ? 'Paid' : ''}
                  </span>
                </div>
              </Col>
              <Col xs={6} className="min-w-0">
                <small className={`${isLight ? "text-secondary" : "text-light opacity-60"} d-block`} style={{ fontSize: '0.68rem' }}>Progress</small>
                <div className="d-flex align-items-center gap-1.5 mt-0.5">
                  <ProgressBar 
                    now={student.completionPercentage || 0} 
                    variant={isCompleted ? "success" : "info"}
                    style={{ height: '5px', flexGrow: 1, backgroundColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)' }}
                  />
                  <span className={`fw-bold ${isLight ? "text-dark" : ""}`} style={{ fontSize: '0.72rem' }}>
                    {student.completionPercentage || 0}%
                  </span>
                </div>
              </Col>
              {(isProject ? student.groupMembers?.[0]?.phone : student.phone) && (
                <Col xs={12} className={`min-w-0 pt-1 border-top ${isLight ? "border-light-subtle" : "border-secondary border-opacity-25"}`}>
                  <div className="d-flex align-items-center justify-content-between small" style={{ fontSize: '0.72rem' }}>
                    <span className={isLight ? "text-secondary" : "text-light opacity-60"}>Phone:</span>
                    <a 
                      href={`tel:${isProject ? student.groupMembers?.[0]?.phone : student.phone}`} 
                      className={`${isLight ? "text-primary" : "text-info"} text-decoration-none fw-semibold font-monospace`}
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
          <div className="d-flex gap-2 mt-2" onClick={(e) => e.stopPropagation()}>
            {/* <Button
              variant={isLight ? "outline-primary" : "outline-info"}
              size="sm"
              onClick={() => handleViewDetails(student)}
              className="flex-fill d-flex align-items-center justify-content-center gap-1 py-1"
              style={{ fontSize: '0.75rem', borderRadius: '6px' }}
            >
              <i className="bi bi-eye"></i>
              <span>View</span>
            </Button> */}
            {userData?.role !== 'administrative' && (
              <Button
                variant={isLight ? "outline-secondary" : "outline-light"}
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
            {canDelete && (
              <Button
                variant="outline-danger"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenDeleteModal(student);
                }}
                className="flex-fill d-flex align-items-center justify-content-center gap-1 py-1"
                style={{ fontSize: '0.75rem', borderRadius: '6px' }}
                title="Delete Student"
              >
                <i className="bi bi-trash"></i>
                <span>Delete</span>
              </Button>
            )}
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
          backgroundColor: isCompleted 
            ? (isLight ? 'rgba(25, 135, 84, 0.08)' : 'rgba(25, 135, 84, 0.15)') 
            : (isLight ? 'transparent' : 'rgba(255, 193, 7, 0.15)')
        }}
        onClick={() => handleViewDetails(student)}
      >
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}} className="text-center">
          <span className="badge bg-primary rounded-pill small">{index}</span>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
          <code className={`small ${isLight ? "text-primary fw-semibold" : ""}`}>{student.groupNo || student.formId}</code>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)', maxWidth: '220px'}} onClick={() => handleViewDetails(student)}>
          <div className="d-flex align-items-center">
            <div className="min-w-0" style={{maxWidth: '200px'}}>
              <div 
                className={`fw-bold text-truncate small text-capitalize ${isLight ? 'text-dark' : 'text-white'}`}
                title={student.category === 'internship' || student.category === 'academic internship' ? (student.name || "N/A") : (student.projectName || "N/A")}
              >
                {student.category === 'internship' || student.category === 'academic internship' ? (student.name || "N/A") : (student.projectName || "N/A")}
              </div>
              {student.category === 'project' && (
                <small 
                  className={`${isLight ? 'text-muted' : 'text-light opacity-75'} d-block text-truncate`} 
                  style={{fontSize: '0.7rem'}}
                  title={`Lead: ${student.groupMembers?.[0]?.name || "N/A"}`}
                >
                  Lead: {student.groupMembers?.[0]?.name || "N/A"}
                </small>
              )}
              {student.assignedStaff && student.assignedStaff.length > 0 && (
                <small 
                  className={`${isLight ? 'text-primary' : 'text-info'} d-block text-truncate`} 
                  style={{fontSize: '0.7rem'}}
                  title={`Assigned: ${student.assignedStaff.map(s => s.staffName).join(', ')}`}
                >
                  Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
                </small>
              )}
              <small 
                className={`${isLight ? 'text-secondary' : 'text-light opacity-75'} d-none d-md-block text-truncate`} 
                style={{fontSize: '0.7rem'}}
                title={student.regNumber || ""}
              >
                {student.regNumber}
              </small>
            </div>
          </div>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
          <div 
            className={`text-truncate text-capitalize ${isLight ? 'text-dark' : ''}`} 
            style={{maxWidth: '140px'}}
            title={student.college || student.qualification || ""}
          >
            {student.college || student.qualification}
          </div>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
          <span className={`small text-uppercase ${isLight ? 'text-dark' : ''}`}>{student.modeOfCourse}</span>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}}>
          <div 
            className={`text-truncate small text-capitalize ${isLight ? 'text-dark' : ''}`} 
            style={{maxWidth: '130px'}}
            title={student.category === 'project' ? student.technology : student.course}
          >
            {student.category === 'project' ? student.technology : student.course}
          </div>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
          <div className="d-flex align-items-center gap-1">
            <span 
              className="fw-bold small text-uppercase"
              style={{ color: student.category === 'project' ? (isLight ? '#d97706' : '#ffc107') : '#3b82f6' }}
            >
              {student.category}
            </span>
            {student.category === 'project' && student.pcategory && (
              <span className="badge bg-warning text-dark fw-bold" style={{ fontSize: '0.65rem' }}>
                {student.pcategory.toUpperCase()}
              </span>
            )}
          </div>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
          <span className={`small ${isLight ? 'text-dark' : 'text-light opacity-90'}`}>
            {student.dateOfJoining ? new Date(student.dateOfJoining).toLocaleDateString('en-GB') : (student.createdAt ? new Date(student.createdAt).toLocaleDateString('en-GB') : 'N/A')}
          </span>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}}>
          {getStatusBadge(student.projectStatus)}
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}}>
          <div className="d-flex align-items-center gap-1 flex-wrap">
            <span className={`fw-semibold ${isLight ? 'text-dark' : ''}`} title="Milestone Progress">
              🎯 {student.completionPercentage || 0}%
            </span>
            <span className={`badge ${getStudentPaymentPercentage(student) === 100 ? 'bg-success text-white' : 'bg-info text-dark'}`} style={{ fontSize: '0.7rem' }} title="Payment Percentage">
              💰 {getStudentPaymentPercentage(student)}%
            </span>
          </div>
        </td>
        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
          <span className={`small ${isLight ? 'text-dark' : ''}`}>
            {student.category === 'project' ? student.groupMembers?.[0]?.phone : student.phone}
          </span>
        </td>

        <td style={{borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)', width: canDelete ? '150px' : '110px', minWidth: canDelete ? '150px' : '110px'}} onClick={(e) => e.stopPropagation()}>
          <div className="d-flex gap-1 flex-nowrap">
            {/* <Button
              variant={isLight ? "outline-primary" : "outline-info"}
              size="sm"
              onClick={() => handleViewDetails(student)}
              title="View Details"
              className="d-flex align-items-center justify-content-center"
              style={{width: '32px', height: '32px'}}
            >
              <i className="bi bi-eye"></i>
            </Button> */}
            {userData?.role !== 'administrative' && (
              <Button
                variant={isLight ? "outline-secondary" : "outline-light"}
                size="sm"
                onClick={() => handleEdit(student)}
                title="Edit Student"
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
            {canDelete && (
              <Button
                variant="outline-danger"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenDeleteModal(student);
                }}
                title="Delete Student"
                className="d-flex align-items-center justify-content-center"
                style={{width: '32px', height: '32px'}}
              >
                <i className="bi bi-trash"></i>
              </Button>
            )}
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
                className=" bg-transparent border-secondary text-white d-flex align-items-center gap-1"
                // onClick={fetchStudents}
                onClick={()=>handleRefresh()}
                // disabled={refreshing}
                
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
                onClick={() => {
                  setTypeFilter(key);
                  if (key !== 'project') setPcategoryFilter('all');
                }}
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

    <div className="d-flex flex-column flex-xl-row align-items-stretch align-items-xl-center gap-3 gap-xl-4 mb-2">

  {/* Project Domain / Category Filter */}
  {typeFilter === 'project' && (
    <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center gap-2 mb-0 flex-xl-shrink-0">

      <small
        className="text-light opacity-75 fw-semibold d-flex align-items-center gap-1 flex-shrink-0"style={{ fontSize: '0.78rem' }}>
        <i className="bi bi-funnel text-warning"></i>
        Domain:
      </small>

      <div
        className="overflow-x-auto pb-1"
        style={{scrollbarWidth: 'none',msOverflowStyle: 'none',maxWidth: '100%'}}>
        <div
          className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50"
          style={{
            background: 'rgba(30,30,40,0.85)',
            width: 'max-content',
            minWidth: 'max-content'
          }}
        >

          <button
            type="button"
            onClick={() => setPcategoryFilter('all')}
            className={`btn btn-xs rounded-pill fw-semibold border-0 ${pcategoryFilter === 'all' ? 'btn-light text-dark' : 'text-white'}`}
            style={{
              fontSize: '0.75rem',
              padding: '4px 12px',
              background: pcategoryFilter === 'all' ? undefined : 'rgba(255,255,255,0.08)',
              whiteSpace: 'nowrap'
            }}
          >
            All ({students.filter(s => s.category === 'project').length})
          </button>

          <button
            type="button"
            onClick={() => setPcategoryFilter('cs')}
            className={`btn btn-xs rounded-pill fw-semibold border-0 ${pcategoryFilter === 'cs' ? 'btn-warning text-dark fw-bold' : 'text-white'}`}
            style={{
              fontSize: '0.75rem',
              padding: '4px 12px',
              background: pcategoryFilter === 'cs' ? undefined : 'rgba(255,255,255,0.08)',
              whiteSpace: 'nowrap'
            }}
          >
            💻 CS ({students.filter(s => s.category === 'project' && s.pcategory?.toLowerCase() === 'cs').length})
          </button>

          <button
            type="button"
            onClick={() => setPcategoryFilter('ec')}
            className={`btn btn-xs rounded-pill fw-semibold border-0 ${pcategoryFilter === 'ec' ? 'btn-warning text-dark fw-bold' : 'text-white'}`}
            style={{
              fontSize: '0.75rem',
              padding: '4px 12px',
              background: pcategoryFilter === 'ec' ? undefined : 'rgba(255,255,255,0.08)',
              whiteSpace: 'nowrap'
            }}
          >
            ⚡ EC ({students.filter(s => s.category === 'project' && s.pcategory?.toLowerCase() === 'ec').length})
          </button>

          <button
            type="button"
            onClick={() => setPcategoryFilter('ec+cs')}
            className={`btn btn-xs rounded-pill fw-semibold border-0 ${pcategoryFilter === 'ec+cs' ? 'btn-warning text-dark fw-bold' : 'text-white'}`}
            style={{
              fontSize: '0.75rem',
              padding: '4px 12px',
              background: pcategoryFilter === 'ec+cs' ? undefined : 'rgba(255,255,255,0.08)',
              whiteSpace: 'nowrap'
            }}
          >
            ⚡💻 EC+CS ({students.filter(s => s.category === 'project' && (s.pcategory?.toLowerCase() === 'ec+cs' || s.pcategory?.toLowerCase() === 'cs+ec')).length})
          </button>

        </div>
      </div>
    </div>
  )}

  {/* Payment Percentage Filter */}
  <div className="d-flex flex-column flex-sm-row align-items-start align-items-sm-center gap-2 mb-0 flex-xl-shrink-0">

    <small
      className="text-light opacity-75 fw-semibold d-flex align-items-center gap-1 flex-shrink-0"
      style={{ fontSize: '0.78rem' }}
    >
      <i className="bi bi-cash-stack text-success"></i>
      Payment:
    </small>

    <div
      className="overflow-x-auto pb-1"
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        maxWidth: '100%'
      }}
    >
      <div
        className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50"
        style={{
          background: 'rgba(30,30,40,0.85)',
          width: 'max-content',
          minWidth: 'max-content'
        }}
      >

        <button
          type="button"
          onClick={() => setPaymentFilter('all')}
          className={`btn btn-xs rounded-pill fw-semibold border-0 ${paymentFilter === 'all' ? 'btn-light text-dark' : 'text-white'}`}
          style={{
            fontSize: '0.75rem',
            padding: '4px 12px',
            background: paymentFilter === 'all' ? undefined : 'rgba(255,255,255,0.08)',
            whiteSpace: 'nowrap'
          }}
        >
          All
        </button>

        <button
          type="button"
          onClick={() => setPaymentFilter('0-20')}
          className={`btn btn-xs rounded-pill fw-semibold border-0 ${paymentFilter === '0-20' ? 'btn-danger text-white fw-bold' : 'text-white'}`}
          style={{
            fontSize: '0.75rem',
            padding: '4px 12px',
            background: paymentFilter === '0-20' ? undefined : 'rgba(255,255,255,0.08)',
            whiteSpace: 'nowrap'
          }}
          title="0% - 20% Paid"
        >
          0-20%
        </button>

        <button
          type="button"
          onClick={() => setPaymentFilter('20-50')}
          className={`btn btn-xs rounded-pill fw-semibold border-0 ${paymentFilter === '20-50' ? 'btn-warning text-dark fw-bold' : 'text-white'}`}
          style={{
            fontSize: '0.75rem',
            padding: '4px 12px',
            background: paymentFilter === '20-50' ? undefined : 'rgba(255,255,255,0.08)',
            whiteSpace: 'nowrap'
          }}
          title="20% - 50% Paid"
        >
          20-50%
        </button>

        <button
          type="button"
          onClick={() => setPaymentFilter('50-80')}
          className={`btn btn-xs rounded-pill fw-semibold border-0 ${paymentFilter === '50-80' ? 'btn-primary text-white fw-bold' : 'text-white'}`}
          style={{
            fontSize: '0.75rem',
            padding: '4px 12px',
            background: paymentFilter === '50-80' ? undefined : 'rgba(255,255,255,0.08)',
            whiteSpace: 'nowrap'
          }}
          title="50% - 80% Paid"
        >
          50-80%
        </button>

        <button
          type="button"
          onClick={() => setPaymentFilter('100')}
          className={`btn btn-xs rounded-pill fw-semibold border-0 ${paymentFilter === '100' ? 'btn-success text-white fw-bold' : 'text-white'}`}
          style={{
            fontSize: '0.75rem',
            padding: '4px 12px',
            background: paymentFilter === '100' ? undefined : 'rgba(255,255,255,0.08)',
            whiteSpace: 'nowrap'
          }}
          title="100% Fully Paid"
        >
          ✅ 100% Paid
        </button>

      </div>
    </div>
  </div>

</div>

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
                    <Table hover variant={isLight ? undefined : "dark"} className={`mb-0 ${isLight ? "table-light" : ""}`} style={{border: 'none', fontSize: '0.875rem'}}>
                      <thead style={{position: 'sticky', top: 0, zIndex: 1}} className={isLight ? "table-light" : "table-dark"}>
                        <tr>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small text-center`} style={{width: '50px'}}>#</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small d-none d-lg-table-cell`}>Form ID</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small`}>Name</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small d-none d-lg-table-cell`}>College</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small d-none d-xl-table-cell`}>Mode</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small`}>Technology</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small d-none d-sm-table-cell`}>Type</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small d-none d-sm-table-cell`}>Joining Date</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small d-none d-sm-table-cell`}>Status</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small`}>Progress</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small d-none d-lg-table-cell`}>Phone</th>
                          <th className={`${isLight ? "border-light-subtle text-secondary" : "border-secondary"} py-2 small`} style={{width: canDelete ? '150px' : '110px', minWidth: canDelete ? '150px' : '110px'}}>Actions</th>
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
        contentClassName={isLight ? "bg-white text-dark border-0 shadow-lg" : "bg-dark"}
        size="md"
      >
        <Modal.Header closeButton closeVariant={isLight ? undefined : "white"} className={`${isLight ? "bg-white text-dark border-bottom border-light-subtle" : "bg-dark text-white border-secondary"} py-2`}>
          <Modal.Title className="fs-6">
            <i className="bi bi-person-plus me-2"></i>
            Select Enrollment Type
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className={`${isLight ? "bg-white text-dark" : "bg-dark text-white"} text-center py-3`}>
          <div className="row g-2">
            <div className="col-md-4 col-12">
              <div 
                className={`card ${isLight ? "bg-light border-warning shadow-sm" : "bg-dark border-warning"} h-100 cursor-pointer`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleTypeSelect('project')}
              >
                <div className="card-body text-center py-3">
                  <i className="bi bi-folder text-warning fs-2"></i>
                  <h6 className={`mt-2 mb-1 ${isLight ? "text-dark" : ""}`}>Project</h6>
                  <p className={`${isLight ? "text-muted" : "text-light opacity-75"} mb-0 small`} style={{ fontSize: '0.75rem' }}>Register for project work</p>
                </div>
              </div>
            </div>
            <div className="col-md-4 col-12">
              <div 
                className={`card ${isLight ? "bg-light border-info shadow-sm" : "bg-dark border-info"} h-100 cursor-pointer`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleTypeSelect('internship')}
              >
                <div className="card-body text-center py-3">
                  <i className="bi bi-briefcase text-info fs-2"></i>
                  <h6 className={`mt-2 mb-1 ${isLight ? "text-dark" : ""}`}>Internship</h6>
                  <p className={`${isLight ? "text-muted" : "text-light opacity-75"} mb-0 small`} style={{ fontSize: '0.75rem' }}>Register for internship</p>
                </div>
              </div>
            </div>
            <div className="col-md-4 col-12">
              <div 
                className={`card ${isLight ? "bg-light border-success shadow-sm" : "bg-dark border-success"} h-100 cursor-pointer`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleTypeSelect('academic internship')}
              >
                <div className="card-body text-center py-3">
                  <i className="bi bi-journal-bookmark text-success fs-2"></i>
                  <h6 className={`mt-2 mb-1 ${isLight ? "text-dark" : ""}`} style={{ fontSize: '0.85rem' }}>Academic Internship</h6>
                  <p className={`${isLight ? "text-muted" : "text-light opacity-75"} mb-0 small`} style={{ fontSize: '0.75rem' }}>Academic group/single internship</p>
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
        size="xl"
        centered
        contentClassName={isLight ? "bg-white text-dark border-0 shadow-lg" : "bg-dark"}
        scrollable
      >
        <Modal.Header closeButton closeVariant={isLight ? undefined : "white"} className={`${isLight ? "bg-white text-dark border-bottom border-light-subtle" : "bg-dark text-white border-secondary"} py-2`}>
          <Modal.Title className="fs-6">
            <i className="bi bi-person-plus me-2"></i>
            {editingStudent ? 'Edit Student' : `Add New ${selectedType === 'project' ? 'Project' : selectedType === 'academic internship' ? 'Academic Internship' : 'Internship'} Student`}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className={`${isLight ? "bg-white text-dark" : "bg-dark text-white"} p-0`} style={{maxHeight: '80vh'}}>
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
        contentClassName={isLight ? "bg-white text-dark border-0 shadow-lg" : "bg-dark text-white"}
      >
        <Modal.Header closeButton closeVariant={isLight ? undefined : "white"} className={`${isLight ? "bg-white text-dark border-bottom border-light-subtle" : "border-secondary"} py-2`}>
          <Modal.Title className="fs-6">
            <i className="bi bi-gear me-2"></i>
            Update Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className={`${isLight ? "bg-white text-dark" : "bg-dark text-white"}`}>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Status</Form.Label>
              <Form.Select
                className={isLight ? "bg-white text-dark border-light-subtle" : "bg-dark text-white border-secondary"}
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
              <Form.Label className={`fw-semibold ${isLight ? "text-primary" : "text-info"}`}>Payment Info (Read-Only)</Form.Label>
              <div className={`p-3 rounded border ${isLight ? "bg-light border-light-subtle" : "border-secondary"}`} style={{ backgroundColor: isLight ? '#f8fafc' : 'rgba(255,255,255,0.05)' }}>
                {selectedStudent?.category === 'project' ? (
                  <div>
                    <div className={`mb-2 small border-bottom ${isLight ? "border-light-subtle text-secondary" : "border-secondary text-light opacity-75"} pb-1`}>
                      Group Member Breakdown:
                    </div>
                    {selectedStudent.groupMembers && selectedStudent.groupMembers.length > 0 ? (
                      selectedStudent.groupMembers.map((member, idx) => (
                        <div key={idx} className="d-flex justify-content-between align-items-center mb-2 small">
                          <span className={isLight ? "text-dark" : ""}>{member.name || `Member ${idx + 1}`}</span>
                          <strong className="text-success">₹{(member.paymentInfo?.totalPaid || 0).toLocaleString()}</strong>
                        </div>
                      ))
                    ) : (
                      <div className="small text-muted mb-2">No group members found</div>
                    )}
                    <div className={`d-flex justify-content-between align-items-center pt-2 border-top ${isLight ? "border-light-subtle" : "border-secondary"}`}>
                      <span className="fw-bold">Total Group Paid:</span>
                      <strong className="text-success fs-6">
                        ₹{(selectedStudent.paymentInfo?.totalPaid || 0).toLocaleString()}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="d-flex justify-content-between align-items-center mb-2 small">
                      <span className={isLight ? "text-dark" : ""}>{selectedStudent?.name || "Student"}</span>
                      <strong className="text-success">
                        ₹{(selectedStudent?.paymentInfo?.totalPaid || 0).toLocaleString()}
                      </strong>
                    </div>
                    <div className={`d-flex justify-content-between align-items-center pt-2 border-top ${isLight ? "border-light-subtle" : "border-secondary"} small`}>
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
                className={isLight ? "bg-white text-dark border-light-subtle" : "bg-dark text-white border-secondary"}
                value={updateStatusData.course}
                onChange={(e) => setUpdateStatusData({...updateStatusData, course: e.target.value})}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Mode of Course</Form.Label>
              <Form.Select
                className={isLight ? "bg-white text-dark border-light-subtle" : "bg-dark text-white border-secondary"}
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

      {/* Student Details Modal */}
      <Modal
        show={showDetailsModal}
        onHide={() => {
          setShowDetailsModal(false);
          setSelectedStudentForDetails(null);
        }}
        size="xl"
        centered
        scrollable
        contentClassName={isLight ? "bg-white text-dark border-0 shadow-lg" : "bg-dark text-white border-secondary"}
      >
        <Modal.Header closeButton closeVariant={isLight ? undefined : "white"} className={`${isLight ? "border-bottom border-light-subtle bg-white text-dark" : "border-secondary bg-dark text-white"} py-3`}>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Modal.Title className={`fs-5 fw-bold mb-0 d-flex align-items-center gap-2 ${isLight ? "text-dark" : "text-white"}`}>
              <i className={`bi ${selectedStudentForDetails?.category === 'project' ? 'bi-folder2-open text-warning' : 'bi-person-badge text-primary'}`}></i>
              {selectedStudentForDetails?.category === 'project' ? 'Project Student Details' : 'Internship Student Details'}
            </Modal.Title>
            {selectedStudentForDetails?.formId && (
              <Badge bg="secondary" className="px-2 py-1 font-monospace" style={{ fontSize: '0.75rem' }}>
                {selectedStudentForDetails.formId}
              </Badge>
            )}
            <Badge bg={selectedStudentForDetails?.institution === 'nexus' ? 'info' : 'primary'} className="text-uppercase" style={{ fontSize: '0.7rem' }}>
              {selectedStudentForDetails?.institution}
            </Badge>
            <Badge bg={selectedStudentForDetails?.category === 'project' ? 'warning' : 'info'} text="dark" className="text-capitalize" style={{ fontSize: '0.7rem' }}>
              {selectedStudentForDetails?.category}
            </Badge>
            {selectedStudentForDetails?.isDelivered ? (
              <Badge bg="success" style={{ fontSize: '0.7rem' }}>Delivered</Badge>
            ) : (
              getStatusBadge(selectedStudentForDetails?.projectStatus)
            )}
          </div>
        </Modal.Header>

       <Modal.Body className={`${isLight ? "bg-white text-dark" : "bg-dark text-white"} p-2 p-md-3`}>
        {selectedStudentForDetails && (
          <div className="d-flex flex-column gap-3">
       
            {/* Hero Banner */}
            <div
              className={`p-3 rounded border ${isLight ? "border-light-subtle shadow-sm" : "border-secondary border-opacity-50"}`}
              style={{
                background: isLight
                  ? 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)'
                  : 'linear-gradient(135deg, rgba(30, 41, 59, 0.8), rgba(15, 23, 42, 0.95))'
              }}
            >
              <Row className="align-items-center g-3">
                <Col xs={12} lg={8}>
                  <h4 className={`fw-bold mb-1 ${isLight ? "text-dark" : "force-text-white"}`}>
                    {selectedStudentForDetails.category === 'internship' || selectedStudentForDetails.category === 'academic internship'
                      ? (selectedStudentForDetails.name || selectedStudentForDetails.course || 'N/A')
                      : (selectedStudentForDetails.projectName || selectedStudentForDetails.name || 'Untitled Project')}
                  </h4>
       
                  <div className={`d-flex flex-wrap align-items-center gap-2 gap-md-3 mt-2 ${isLight ? "text-secondary" : "text-light opacity-90"} small`}>
                    <span className={`d-flex align-items-center gap-1 ${isLight ? "text-warning fw-bold" : "text-warning fw-semibold"}`}>
                      <i className="bi bi-building"></i>
                      {selectedStudentForDetails.college || selectedStudentForDetails.qualification || 'College Not Specified'}
                    </span>
       
                    {selectedStudentForDetails.department && (
                      <span className={`d-flex align-items-center gap-1 ${isLight ? "text-primary fw-semibold" : "text-info"}`}>
                        <i className="bi bi-diagram-3"></i>
                        {selectedStudentForDetails.department}
                      </span>
                    )}
       
                    {(selectedStudentForDetails.technology || selectedStudentForDetails.course) && (
                      <span className="badge bg-primary text-white">
                        <i className="bi bi-cpu me-1"></i>
                        {selectedStudentForDetails.technology || selectedStudentForDetails.course}
                      </span>
                    )}
       
                    {selectedStudentForDetails.modeOfCourse && (
                      <span className={`badge ${isLight ? "bg-secondary-subtle text-dark border border-secondary" : "bg-secondary text-uppercase"}`}>
                        {selectedStudentForDetails.modeOfCourse}
                      </span>
                    )}
                  </div>
                </Col>
       
                <Col xs={12} lg={4} className="text-lg-end">
                  <div className="d-flex flex-column align-items-start align-items-lg-end gap-1">
                    <span className="text-secondary small">Progress Completion</span>
                    <div className="d-flex align-items-center gap-2 w-100 justify-content-start justify-content-lg-end">
                      <ProgressBar
                        now={selectedStudentForDetails.completionPercentage || 0}
                        variant={selectedStudentForDetails.completionPercentage === 100 ? "success" : "primary"}
                        style={{
                          width: '120px',
                          height: '8px',
                          borderRadius: '4px',
                          backgroundColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)'
                        }}
                      />
                      <span className="fw-bold text-success fs-6">
                        {selectedStudentForDetails.completionPercentage || 0}%
                      </span>
                    </div>
                  </div>
                </Col>
              </Row>
            </div>
       
            {/* Basic Information */}
            <div>
              <h6 className={`fw-bold mb-3 d-flex align-items-center gap-2 ${isLight ? "text-dark" : "text-white"}`}>
                <i className="bi bi-info-circle text-info"></i>
                Basic & Academic Information
              </h6>
       
              <Row className="g-2">
       
                {/* College */}
                <Col xs={12} sm={6} lg={3}>
                  <div className={`p-3 rounded h-100 ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30"}`}>
                    <small className="text-secondary d-block mb-1">College / Institution</small>
                    <span className={`fw-bold ${isLight ? "text-dark" : "text-white"} d-block text-break small`}>
                      <i className="bi bi-building text-warning me-1"></i>
                      {selectedStudentForDetails.college || selectedStudentForDetails.qualification || 'N/A'}
                    </span>
                  </div>
                </Col>
       
                {/* Department */}
                <Col xs={12} sm={6} lg={3}>
                  <div className={`p-3 rounded h-100 ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30"}`}>
                    <small className="text-secondary d-block mb-1">Department / Branch</small>
                    <span className={`fw-bold ${isLight ? "text-dark" : "text-white"} d-block small text-break`}>
                      <i className="bi bi-diagram-3 text-info me-1"></i>
                      {selectedStudentForDetails.department || 'N/A'}
                    </span>
                  </div>
                </Col>
       
                {/* Joining Date */}
                <Col xs={12} sm={6} lg={3}>
                  <div className={`p-3 rounded h-100 ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30"}`}>
                    <small className="text-secondary d-block mb-1">Date of Joining</small>
                    <span className={`fw-bold ${isLight ? "text-dark" : "text-white"} d-block small`}>
                      <i className="bi bi-calendar-check text-success me-1"></i>
                      {selectedStudentForDetails.dateOfJoining
                        ? new Date(selectedStudentForDetails.dateOfJoining).toLocaleDateString('en-GB')
                        : (selectedStudentForDetails.createdAt ? new Date(selectedStudentForDetails.createdAt).toLocaleDateString('en-GB') : 'N/A')}
                    </span>
                  </div>
                </Col>
       
                {/* Work Status */}
                <Col xs={12} sm={6} lg={3}>
                  <div className={`p-3 rounded h-100 ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30"}`}>
                    <small className="text-secondary d-block mb-1">Delivery / Work Status</small>
                    <span className={`fw-bold ${isLight ? "text-dark" : "text-white"} d-block small`}>
                      <i className={`bi ${selectedStudentForDetails.isDelivered ? 'bi-check-circle-fill text-success' : 'bi-hourglass-split text-warning'} me-1`}></i>
                      {selectedStudentForDetails.isDelivered ? 'Delivered' : (selectedStudentForDetails.projectStatus || 'Joined')}
                    </span>
                  </div>
                </Col>
       
                {/* Total Fees */}
                <Col xs={12} sm={6} lg={3}>
                  <div className={`p-3 rounded h-100 ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30"}`}>
                    <small className="text-secondary d-block mb-1">Total Fees</small>
                    <span className="fw-bold text-success d-block">
                      ₹{selectedStudentForDetails.fees || 0}
                    </span>
                  </div>
                </Col>
       
                {/* Payment Status */}
                <Col xs={12} sm={6} lg={3}>
                  <div className={`p-3 rounded h-100 ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30"}`}>
                    <small className="text-secondary d-block mb-1">Payment Status</small>
                    <div className="d-flex flex-wrap align-items-center gap-1">
                      {/* <Badge bg={selectedStudentForDetails.paymentStatus === 'completed' ? 'success' : 'warning'} text={selectedStudentForDetails.paymentStatus === 'completed' ? 'white' : 'dark'} className="text-capitalize">
                        {selectedStudentForDetails.paymentStatus || 'pending'}
                      </Badge> */}
                      <Badge
                        bg={
                          selectedStudentForDetails.isDelivered ||
                          selectedStudentForDetails.paymentStatus === "completed"
                            ? "success"
                            : "warning"
                        }
                      >
                        {selectedStudentForDetails.isDelivered
                          ? "completed"
                          : selectedStudentForDetails.paymentStatus || "pending"}
                      </Badge>
                      {/* <small className={`${isLight ? "text-muted" : "text-light opacity-75"}`}>
                        Paid: ₹{selectedStudentForDetails.paymentInfo?.totalPaid || 0}
                      </small>
                      <small className={`${isLight ? "text-muted" : "text-light opacity-75"}`}>
                        Bal: ₹{selectedStudentForDetails.paymentInfo?.balance ?? ((selectedStudentForDetails.fees || 0) - (selectedStudentForDetails.paymentInfo?.totalPaid || 0))}
                      </small> */}
                    </div>
                  </div>
                </Col>
       
                {/* Phone */}
                <Col xs={12} sm={6} lg={3}>
                  <div className={`p-3 rounded h-100 ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30"}`}>
                    <small className="text-secondary d-block mb-1">Primary Contact Phone</small>
                    {(() => {
                      const contactPhone = selectedStudentForDetails.category === 'project'
                        ? (selectedStudentForDetails.groupMembers?.[0]?.phone || selectedStudentForDetails.phone)
                        : selectedStudentForDetails.phone;
       
                      return contactPhone ? (
                        <a href={`tel:${contactPhone}`} className={`${isLight ? "text-primary" : "text-warning"} text-decoration-none fw-bold small`}>
                          <i className="bi bi-telephone-fill me-1"></i>
                          {contactPhone}
                        </a>
                      ) : <span className="text-secondary small">No phone</span>;
                    })()}
                  </div>
                </Col>
       
                {/* Email */}
                <Col xs={12} sm={6} lg={3}>
                  <div className={`p-3 rounded h-100 ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30"}`}>
                    <small className="text-secondary d-block mb-1">Primary Email</small>
                    {(() => {
                      const contactEmail = selectedStudentForDetails.category === 'project'
                        ? (selectedStudentForDetails.groupMembers?.[0]?.email || selectedStudentForDetails.email)
                        : selectedStudentForDetails.email;
       
                      return contactEmail ? (
                        <a href={`mailto:${contactEmail}`} className="text-info text-decoration-none fw-bold small text-break">
                          {contactEmail}
                        </a>
                      ) : <span className="text-secondary small">N/A</span>;
                    })()}
                  </div>
                </Col>
       
              </Row>
            </div>
       
            {/* Project Specific Details */}
            {selectedStudentForDetails.category === 'project' && (
              <div className={`p-3 rounded ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-dark border border-secondary border-opacity-40"}`}>
                <h6 className={`fw-bold mb-3 d-flex align-items-center gap-2 ${isLight ? "text-primary" : "text-warning"}`}>
                  <i className="bi bi-folder"></i>
                  Project Specifications
                </h6>
       
                <Row className="g-3">
                  <Col xs={12} sm={6} lg={4}>
                    <small className="text-secondary d-block">Project Name</small>
                    <span className={`fw-semibold ${isLight ? "text-dark" : "text-white"} text-break`}>
                      {selectedStudentForDetails.projectName || 'N/A'}
                    </span>
                  </Col>
       
                  <Col xs={12} sm={6} lg={4}>
                    <small className="text-secondary d-block">Technology</small>
                    <Badge bg="info" className="text-dark fw-bold mt-1">
                      {selectedStudentForDetails.technology || 'N/A'}
                    </Badge>
                  </Col>
       
                  <Col xs={12} sm={6} lg={4}>
                    <small className="text-secondary d-block">Project Domain / Category</small>
                    <span className={`fw-semibold ${isLight ? "text-dark" : "text-white"} text-uppercase`}>
                      {selectedStudentForDetails.pcategory || 'N/A'}
                    </span>
                  </Col>
       
                  <Col xs={12} sm={6} lg={4}>
                    <small className="text-secondary d-block">Leader Name</small>
                    <span className={`fw-semibold ${isLight ? "text-dark" : "text-white"}`}>
                      {selectedStudentForDetails.leaderName || selectedStudentForDetails.groupMembers?.[0]?.name || 'N/A'}
                    </span>
                  </Col>
       
                  <Col xs={12} sm={6} lg={4}>
                    <small className="text-secondary d-block">Course Mode</small>
                    <span className={`fw-semibold ${isLight ? "text-dark" : "text-white"} text-uppercase`}>
                      {selectedStudentForDetails.modeOfCourse || 'N/A'}
                    </span>
                  </Col>
       
                  <Col xs={12} sm={6} lg={4}>
                    <small className="text-secondary d-block">Expected Delivery Date</small>
                    <span className="fw-semibold text-warning">
                      {selectedStudentForDetails.expectedDeliveryDate
                        ? new Date(selectedStudentForDetails.expectedDeliveryDate).toLocaleDateString('en-GB')
                        : 'Not Set'}
                    </span>
                  </Col>
       
                  {selectedStudentForDetails.description && (
                    <Col xs={12}>
                      <small className="text-secondary d-block mb-1">Project Description</small>
                      <div className={`p-3 rounded ${isLight ? "bg-white border text-dark" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30 text-light"} small`}
                        style={{ whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                        {selectedStudentForDetails.description}
                      </div>
                    </Col>
                  )}
       
                  {selectedStudentForDetails.additionalModules && (
                    <Col xs={12}>
                      <small className="text-secondary d-block mb-1">Additional Modules / Requirements</small>
                      <div className={`p-3 rounded ${isLight ? "bg-white border text-dark" : "bg-secondary bg-opacity-10 border border-secondary border-opacity-30 text-light"} small`}
                        style={{ whiteSpace: 'pre-wrap', lineHeight: '1.5' }}>
                        {selectedStudentForDetails.additionalModules}
                      </div>
                    </Col>
                  )}
                </Row>
              </div>
            )}
       
            {/* Internship Specific Details */}
            {selectedStudentForDetails.category !== 'project' && (
              <div className={`p-3 rounded ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-dark border border-secondary border-opacity-40"}`}>
                <h6 className={`fw-bold mb-3 d-flex align-items-center gap-2 ${isLight ? "text-primary" : "text-info"}`}>
                  <i className="bi bi-briefcase"></i>
                  Internship Details
                </h6>
       
                <Row className="g-3">
                  {[
                    { label: 'Course', value: selectedStudentForDetails.course },
                    { label: 'Qualification', value: selectedStudentForDetails.qualification },
                    { label: 'Preferred Duration', value: selectedStudentForDetails.preferredDuration },
                    { label: 'Semester', value: selectedStudentForDetails.semester },
                    { label: 'Option', value: selectedStudentForDetails.internshipOption },
                    { label: 'Exam Reg Number', value: selectedStudentForDetails.examRegistrationNumber }
                  ].filter(item => item.value).map((item, index) => (
                    <Col xs={12} sm={6} lg={4} key={index}>
                      <small className="text-secondary d-block">{item.label}</small>
                      <span className={`fw-semibold ${isLight ? "text-dark" : "text-white"} text-break`}>
                        {item.value}
                      </span>
                    </Col>
                  ))}
                </Row>
              </div>
            )}
       
            {/* Group Members */}
            {selectedStudentForDetails.groupMembers && selectedStudentForDetails.groupMembers.length > 0 && (
              <div className={`rounded border ${isLight ? "border-light-subtle shadow-sm" : "border-secondary border-opacity-50"} overflow-hidden`}>
                <div className={`p-3 ${isLight ? "bg-light border-bottom" : "bg-secondary bg-opacity-15 border-bottom border-secondary border-opacity-40"}`}>
                  <h6 className={`fw-bold mb-0 d-flex align-items-center gap-2 ${isLight ? "text-dark" : "text-white"}`}>
                    <i className="bi bi-people-fill text-primary"></i>
                    Project Group Members ({selectedStudentForDetails.groupMembers.length})
                  </h6>
                </div>
       
                <div className="table-responsive">
                  <table className={`table ${isLight ? "table-hover table-light" : "table-dark table-hover"} mb-0 align-middle small`}>
                    <thead>
                      <tr>
                        <th className="py-2 px-3">#</th>
                        <th className="py-2 px-3">Student Name</th>
                        <th className="py-2 px-3">Reg Number</th>
                        <th className="py-2 px-3">Phone</th>
                        <th className="py-2 px-3">Email</th>
                      </tr>
                    </thead>
       
                    <tbody>
                      {selectedStudentForDetails.groupMembers.map((member, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 text-secondary">{idx + 1}</td>
       
                          <td className={`py-2 px-3 fw-semibold ${isLight ? "text-dark" : "text-white"}`}>
                            {member.name || "N/A"}
                            {idx === 0 && (
                              <Badge bg="warning" text="dark" className="ms-2">
                                Leader
                              </Badge>
                            )}
                          </td>
       
                          <td className={`py-2 px-3 font-monospace ${isLight ? "text-primary" : "text-info"}`}>
                            {member.regNumber || 'N/A'}
                          </td>
       
                          <td className="py-2 px-3">
                            {member.phone ? (
                              <div className="d-flex align-items-center gap-2">
                                <a href={`tel:${member.phone}`} className="badge bg-warning text-dark text-decoration-none">
                                  <i className="bi bi-telephone-fill me-1"></i>
                                  {member.phone}
                                </a>
       
                                <a
                                  href={`https://wa.me/${member.phone.replace(/[^0-9]/g, '')}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="badge bg-success text-white text-decoration-none"
                                >
                                  <i className="bi bi-whatsapp"></i>
                                </a>
                              </div>
                            ) : (
                              <span className="text-secondary">No phone</span>
                            )}
                          </td>
       
                          <td className={`py-2 px-3 ${isLight ? "text-dark" : "text-light"}`}>
                            {member.email ? (
                              <a href={`mailto:${member.email}`} className={isLight ? "text-primary text-decoration-none" : "text-light text-decoration-none"}>
                                {member.email}
                              </a>
                            ) : 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
       
            {/* Assigned Staff */}
            <div className={`p-3 rounded ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-dark border border-secondary border-opacity-40"}`}>
              <h6 className={`fw-bold mb-3 d-flex align-items-center gap-2 ${isLight ? "text-dark" : "text-white"}`}>
                <i className="bi bi-person-workspace text-info"></i>
                Assigned Staff & Mentors
              </h6>
       
              <div className="d-flex flex-wrap gap-2">
                {selectedStudentForDetails.assignedStaff && selectedStudentForDetails.assignedStaff.length > 0 ? (
                  selectedStudentForDetails.assignedStaff.map((s, idx) => {
                    const phone = s.staffPhone || s.staffId?.phone || s.staffId?.phoneNumber || "";
                    const role = s.staffRole || s.staffId?.role || "Staff";
       
                    return (
                      <div key={idx} className={`p-2 rounded d-flex flex-wrap align-items-center gap-2 ${isLight ? "bg-white border shadow-sm" : "bg-secondary bg-opacity-20 border border-secondary border-opacity-50"}`}>
                        <span className={`badge ${role === 'teamlead' ? 'bg-warning text-dark' : 'bg-info text-dark'}`}>
                          {role}
                        </span>
       
                        <span className={`fw-bold small ${isLight ? "text-dark" : "text-white"}`}>
                          {s.staffName}
                        </span>
       
                        {phone && (
                          <a href={`tel:${phone}`} className="text-warning text-decoration-none small">
                            <i className="bi bi-telephone-fill me-1"></i>
                            {phone}
                          </a>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <span className="text-secondary small fst-italic">Unassigned</span>
                )}
              </div>
            </div>
       
            {/* Progress History */}
            {(
              (selectedStudentForDetails.progressHistory && selectedStudentForDetails.progressHistory.length > 0) ||
              (selectedStudentForDetails.staffProgressHistory && selectedStudentForDetails.staffProgressHistory.length > 0)
            ) && (
              <div className={`p-3 rounded ${isLight ? "bg-light border border-light-subtle shadow-sm" : "bg-dark border border-secondary border-opacity-40"}`}>
                <h6 className={`fw-bold mb-3 d-flex align-items-center gap-2 ${isLight ? "text-dark" : "text-white"}`}>
                  <i className="bi bi-clock-history text-warning"></i>
                  Progress Updates & Milestones
                </h6>
       
                <Row className="g-3">
       
                  {/* Student Progress */}
                  {selectedStudentForDetails.progressHistory && selectedStudentForDetails.progressHistory.length > 0 && (
                    <Col xs={12} lg={6}>
                      <div className={`p-3 rounded h-100 ${isLight ? "bg-white border border-warning shadow-sm" : "bg-secondary bg-opacity-10 border border-warning border-opacity-30"}`}>
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                          <span className="fw-bold text-warning small">
                            <i className="bi bi-mortarboard me-1"></i>
                            Student Milestones ({selectedStudentForDetails.completionPercentage || 0}%)
                          </span>
       
                          <Badge bg="warning" text="dark">
                            {selectedStudentForDetails.progressHistory.length} logs
                          </Badge>
                        </div>
       
                        <div className="d-flex flex-column gap-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                          {selectedStudentForDetails.progressHistory.slice().reverse().map((log, lIdx) => (
                            <div key={lIdx} className={`p-2 rounded ${isLight ? "bg-light border border-light-subtle" : "bg-dark border border-secondary border-opacity-30"} small`}>
                              <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                                <span className="badge bg-warning text-dark">{log.percentage}%</span>
                                <small className="text-secondary">
                                  {log.updatedAt ? new Date(log.updatedAt).toLocaleDateString('en-GB') : ""}
                                </small>
                              </div>
                              <div className={`${isLight ? "text-dark" : "text-light"} text-break`}>
                                {log.message}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Col>
                  )}
       
                  {/* Staff Progress */}
                  {selectedStudentForDetails.staffProgressHistory && selectedStudentForDetails.staffProgressHistory.length > 0 && (
                    <Col xs={12} lg={6}>
                      <div className={`p-3 rounded h-100 ${isLight ? "bg-white border border-info shadow-sm" : "bg-secondary bg-opacity-10 border border-info border-opacity-30"}`}>
                        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                          <span className="fw-bold text-info small">
                            <i className="bi bi-person-workspace me-1"></i>
                            Staff Work Logs ({selectedStudentForDetails.staffCompletionPercentage || 0}%)
                          </span>
       
                          <Badge bg="info" text="dark">
                            {selectedStudentForDetails.staffProgressHistory.length} logs
                          </Badge>
                        </div>
       
                        <div className="d-flex flex-column gap-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                          {selectedStudentForDetails.staffProgressHistory.slice().reverse().map((log, lIdx) => (
                            <div key={lIdx} className={`p-2 rounded ${isLight ? "bg-light border border-light-subtle" : "bg-dark border border-secondary border-opacity-30"} small`}>
                              <div className="d-flex justify-content-between align-items-center gap-2 mb-1">
                                <span className="badge bg-info text-dark">{log.percentage}%</span>
                                <small className="text-secondary">
                                  {log.updatedAt ? new Date(log.updatedAt).toLocaleDateString('en-GB') : ""}
                                </small>
                              </div>
                              <div className={`${isLight ? "text-dark" : "text-light"} text-break`}>
                                {log.message}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </Col>
                  )}
       
                </Row>
              </div>
            )}
       
          </div>
        )}
       </Modal.Body>

        <Modal.Footer className={`${isLight ? "bg-white border-top border-light-subtle" : "border-secondary bg-dark"} d-flex justify-content-between`}>
          <Button 
            variant="secondary" 
            size="sm" 
            onClick={() => {
              setShowDetailsModal(false);
              setSelectedStudentForDetails(null);
            }}
          >
            Close
          </Button>
          <div className="d-flex gap-2">
            {userData?.role !== 'administrative' && (
              <Button 
                variant={isLight ? "outline-secondary" : "outline-light"} 
                size="sm" 
                onClick={() => {
                  const s = selectedStudentForDetails;
                  setShowDetailsModal(false);
                  handleEdit(s);
                }}
              >
                <i className="bi bi-pencil me-1"></i>
                Edit
              </Button>
            )}
            <Button 
              variant="success" 
              size="sm" 
              onClick={() => {
                const s = selectedStudentForDetails;
                setShowDetailsModal(false);
                handleMakePayment(s);
              }}
            >
              <i className="bi bi-credit-card me-1"></i>
              Make Payment
            </Button>
            {canDelete && (
              <Button 
                variant="outline-danger" 
                size="sm" 
                onClick={() => {
                  const s = selectedStudentForDetails;
                  setShowDetailsModal(false);
                  handleOpenDeleteModal(s);
                }}
              >
                <i className="bi bi-trash me-1"></i>
                Delete Student
              </Button>
            )}
          </div>
        </Modal.Footer>
      </Modal>

      {/* 🔴 Delete Student Confirmation Modal with Mandatory Reason */}
      <Modal
        show={showDeleteModal}
        onHide={() => !deleteSubmitting && setShowDeleteModal(false)}
        centered
        backdrop="static"
        contentClassName={isLight ? "bg-white text-dark border-0 shadow-lg" : "bg-dark text-white border-secondary"}
      >
        <Modal.Header 
          closeButton={!deleteSubmitting} 
          closeVariant={isLight ? undefined : "white"} 
          className={isLight ? "border-bottom border-light-subtle bg-danger-subtle text-danger py-2.5" : "border-secondary bg-danger bg-opacity-25 text-danger py-2.5"}
        >
          <Modal.Title className="fs-6 fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-exclamation-triangle-fill"></i>
            <span>Delete Student Record</span>
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleConfirmDelete}>
          <Modal.Body className="p-3 p-md-4">
            {studentToDelete && (
              <div 
                className="p-3 mb-3 rounded border"
                style={{
                  background: isLight ? "#f8f9fa" : "rgba(255,255,255,0.04)",
                  borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.1)"
                }}
              >
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <div>
                    <h5 className="fw-bold mb-0 text-truncate" style={{ maxWidth: '280px' }}>
                      {studentToDelete.name}
                    </h5>
                    <small className="text-muted d-block font-monospace">
                      {studentToDelete.formId ? `Form ID: ${studentToDelete.formId}` : (studentToDelete.groupNo ? `Group: ${studentToDelete.groupNo}` : '')}
                    </small>
                  </div>
                  <Badge bg={studentToDelete.category === 'project' ? 'info' : 'primary'} className="text-uppercase">
                    {studentToDelete.category || 'Student'}
                  </Badge>
                </div>

                <div className="small text-muted d-flex flex-column gap-1">
                  {studentToDelete.college && (
                    <div><i className="bi bi-building me-1.5 text-secondary"></i>{studentToDelete.college}</div>
                  )}
                  {(studentToDelete.course || studentToDelete.technology) && (
                    <div><i className="bi bi-book me-1.5 text-secondary"></i>{studentToDelete.course || studentToDelete.technology}</div>
                  )}
                  {studentToDelete.phone && (
                    <div><i className="bi bi-telephone me-1.5 text-secondary"></i>{studentToDelete.phone}</div>
                  )}
                </div>
              </div>
            )}

            <Alert variant="danger" className="py-2 px-3 small d-flex align-items-start gap-2 mb-3">
              <i className="bi bi-info-circle-fill mt-0.5 flex-shrink-0"></i>
              <div>
                <strong>SuperAdmin Audit Notice:</strong> Deleting this student will remove them from active student lists. The deletion along with your <strong>Reason</strong> will be permanently recorded in the SuperAdmin Edit History.
              </div>
            </Alert>

            {deleteError && (
              <Alert variant="danger" dismissible onClose={() => setDeleteError('')} className="py-2 px-3 small mb-3">
                <i className="bi bi-exclamation-circle-fill me-1"></i>
                {deleteError}
              </Alert>
            )}

            {/* Quick Reason Presets */}
            <Form.Group className="mb-2">
              <Form.Label className="small fw-semibold text-secondary">Quick Reason Presets</Form.Label>
              <Form.Select
                size="sm"
                value=""
                onChange={(e) => {
                  if (e.target.value) {
                    setDeleteReason(e.target.value);
                  }
                }}
                className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                style={{ fontSize: "0.85rem" }}
              >
                <option value="">Select a common reason...</option>
                <option value="Student dropped out / Discontinued course">Student dropped out / Discontinued course</option>
                <option value="Duplicate registration entry">Duplicate registration entry</option>
                <option value="Wrong admission / Entered by mistake">Wrong admission / Entered by mistake</option>
                <option value="Fee refunded & admission cancelled">Fee refunded & admission cancelled</option>
                <option value="Transferred to another college / institute">Transferred to another college / institute</option>
                <option value="Non-responsive / Did not join after registration">Non-responsive / Did not join after registration</option>
              </Form.Select>
            </Form.Group>

            {/* Mandatory Reason Input */}
            <Form.Group className="mb-3">
              <Form.Label className="small fw-semibold">
                Reason for Deletion <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder="Explain clearly why this student is being deleted..."
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                required
                className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                style={{ fontSize: "0.85rem" }}
              />
              <Form.Text className="text-muted small">
                Minimum 4 characters. Be specific so SuperAdmin understands the reason in the audit trail.
              </Form.Text>
            </Form.Group>
          </Modal.Body>

          <Modal.Footer className={isLight ? "bg-light border-top border-light-subtle" : "border-secondary bg-dark"}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowDeleteModal(false)}
              disabled={deleteSubmitting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              type="submit"
              disabled={deleteSubmitting || !deleteReason.trim()}
              className="d-flex align-items-center gap-1.5 fw-semibold"
            >
              {deleteSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  <span>Deleting...</span>
                </>
              ) : (
                <>
                  <i className="bi bi-trash-fill"></i>
                  <span>Confirm Deletion</span>
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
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
        contentClassName={isLight ? "bg-white text-dark border-0 shadow-lg" : "bg-dark"}
        scrollable
      >
        <Modal.Header closeButton closeVariant={isLight ? undefined : "white"} className={`${isLight ? "bg-white text-dark border-bottom border-light-subtle" : "bg-dark text-white border-secondary"} py-2`}>
          <Modal.Title className="fs-6">
            <i className="bi bi-credit-card me-2"></i>
            Make a Payment
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className={`${isLight ? "bg-white text-dark" : "bg-dark text-white"} p-0`}>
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