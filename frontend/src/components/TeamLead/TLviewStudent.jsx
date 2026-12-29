import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, ProgressBar, Badge, Accordion, Dropdown } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import { useTheme } from '../../context/ThemeContext';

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

const Adminstudent = () => {
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [enrollmentFilter, setEnrollmentFilter] = useState('project');
  const [pcategoryFilter, setPcategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'table'
  const [progressFilter, setProgressFilter] = useState('all'); // 'all' | '0-25' | '25-75' | '75-99' | '100'
  const [deliveredFilter, setDeliveredFilter] = useState('all'); // 'all' | 'delivered' | 'not-delivered'
  
  const [selectedstaffFiltered,setSelectedStaffFiltered]=useState("all");
  const [refreshing, setRefreshing] = useState(false);
  
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Student Details Modal State
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedStudentForDetails, setSelectedStudentForDetails] = useState(null);

  // Edit Modal State for Team Lead
  const [showEditModal, setShowEditModal] = useState(false);
  const [editFormData, setEditFormData] = useState({
    id: '',
    phone: '',
    projectName: '',
    technology: '',
    description: '',
    isDelivered: false,
    expectedDeliveryDate: '',
    category: '',
    paymentStatus: ''
  });

  const handleOpenEditModal = (student) => {
    console.log('DEBUG paymentStatus:', student.paymentStatus, '| category:', student.category);
    setEditFormData({
      id: student._id,
      phone: student.phone || student.phoneNumber || '',
      projectName: student.projectName || student.name || '',
      technology: student.category === 'project' ? (student.technology || '') : (student.course || ''),
      description: student.description || '',
      isDelivered: student.isDelivered || false,
      expectedDeliveryDate: student.expectedDeliveryDate ? student.expectedDeliveryDate.split('T')[0] : '',
      category: student.category || '',
      paymentStatus: student.paymentStatus || ''
    });
    setShowEditModal(true);
  };

  
  const handleSaveEdit = async () => {
    if (!editFormData.id) return;
    try {
      const payload = {
        phone: editFormData.phone,
        description: editFormData.description,
        isDelivered: editFormData.isDelivered,
        expectedDeliveryDate: editFormData.expectedDeliveryDate || null,
        ...(editFormData.isDelivered && { projectStatus: 'completed' })
      };
      if (editFormData.projectName) payload.projectName = editFormData.projectName;
      if (editFormData.technology) payload.technology = editFormData.technology;

      await api.put(`/registrations/${editFormData.id}`, payload);
      alert('Project details updated successfully!');
      setShowEditModal(false);
      fetchStudents();
    } catch (err) {
      console.error('Error updating project details:', err);
      alert('Failed to update project details. Please try again.');
    }
  };

  const handleToggleDelivered = async (student, e) => {
    if (e) e.stopPropagation();
    const nextDeliveredStatus = !student.isDelivered;
    try {
      await api.put(`/registrations/${student._id}`, { isDelivered: nextDeliveredStatus });
      setStudents(prev => prev.map(s => s._id === student._id ? { ...s, isDelivered: nextDeliveredStatus } : s));
    } catch (err) {
      console.error('Error toggling delivery status:', err);
      alert('Failed to update delivery status. Please try again.');
    }
  };


const handleRefresh = async () => {
  try {
    setRefreshing(true);

    // Reset filters
    setSearchTerm('');
    setEnrollmentFilter('project');
    setPcategoryFilter('all');
    setViewMode('cards');
    setProgressFilter('all');
    setDeliveredFilter('all');
    setSelectedStaffFiltered('all');

    // Refresh data without reloading the browser
    await Promise.all([
      fetchStudents(),
      fetchStaff()
    ]);

  } catch (error) {
    console.error('Refresh failed:', error);
  } finally {
    setRefreshing(false);
  }
};


  // States for staff assignment
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [staffList, setStaffList] = useState([]);
  const [selectedStaff, setSelectedStaff] = useState([]);
  const [currentStudentForStaff, setCurrentStudentForStaff] = useState(null);
  const [staffSearchTerm, setStaffSearchTerm] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    fetchStudents();
    fetchStaff();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await api.get('/registrations')
      setStudents(response.data.data);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const fetchStaff = async () => {
    try {
      const staffRes = await api.get('/staff/all');
      setStaffList(staffRes.data.staff || []);
    } catch (error) {
      console.error('Error fetching staff:', error);
    }
  };

  // Filter staff: Technical staff (role === 'staff') and Team Leads (role === 'teamlead')
  const filteredStaff = staffList.filter(staff =>
    (staff.role === 'staff' || staff.role === 'teamlead') &&
    (staff.name?.toLowerCase().includes(staffSearchTerm.toLowerCase()) ||
      staff.email?.toLowerCase().includes(staffSearchTerm.toLowerCase()))
  );

  // Staff assignment functions
  const assignstaff = (student) => {
    setCurrentStudentForStaff(student);
    const existingStaffIds = [];
    if (student?.assignedStaff && Array.isArray(student.assignedStaff)) {
      student.assignedStaff.forEach(s => {
        let id = null;
        if (s && typeof s.staffId === 'object' && s.staffId !== null) {
          id = (s.staffId._id || s.staffId.id || '').toString();
        } else if (s && s.staffId) {
          id = s.staffId.toString();
        } else if (s && typeof s === 'object' && s._id) {
          id = s._id.toString();
        } else if (typeof s === 'string') {
          id = s;
        }

        if (id) {
          existingStaffIds.push(id);
        } else if (s && s.staffName) {
          const matched = staffList.find(st => st.name?.toLowerCase() === s.staffName.toLowerCase());
          if (matched && matched._id) {
            existingStaffIds.push(matched._id.toString());
          }
        }
      });
    }
    setSelectedStaff([...new Set(existingStaffIds)]);
    setStaffSearchTerm('');
    setShowStaffModal(true);
  };

  const handleStaffSelection = (staffId) => {
    setSelectedStaff(prev => {
      if (prev.includes(staffId)) {
        return prev.filter(id => id !== staffId);
      } else {
        return [...prev, staffId];
      }
    });
  };

  const handleAssignStaff = async () => {
    if (!currentStudentForStaff || selectedStaff.length === 0) {
      alert('Please select at least one staff member');
      return;
    }

    try {
      const assignmentData = {
        studentId: currentStudentForStaff._id,
        staffIds: selectedStaff
      };
      console.log(assignmentData, 'asssssssss');

      const response = await api.post('/registrations/assign-staff', assignmentData);

      console.log('Staff assigned successfully:', response.data);
      alert('Staff assigned successfully!');

      setShowStaffModal(false);
      setSelectedStaff([]);
      setCurrentStudentForStaff(null);
      setStaffSearchTerm('');

      fetchStudents();

    } catch (error) {
      console.error('Error assigning staff:', error);
      alert('Error assigning staff. Please try again.');
    }
  };

  // Filter students based on multi-field search and prominent category tabs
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
      student.technologyPreferred?.toLowerCase().includes(term) ||
      student.modeOfCourse?.toLowerCase().includes(term) ||
      student.category?.toLowerCase().includes(term) ||
      student.formId?.toLowerCase().includes(term) ||
      student.groupNo?.toLowerCase().includes(term);

    const matchesEnrollment =
      enrollmentFilter === 'all' ||
      student.category?.toLowerCase() === enrollmentFilter.toLowerCase() ||
      (enrollmentFilter === 'academic internship' && (student.category?.toLowerCase() === 'academic' || student.category?.toLowerCase() === 'academic internship'));

    const matchesPcategory =
      pcategoryFilter === 'all' ||
      enrollmentFilter !== 'project' ||
      (student.pcategory && (
        student.pcategory.toLowerCase() === pcategoryFilter.toLowerCase() ||
        (pcategoryFilter === 'ec+cs' && student.pcategory.toLowerCase() === 'cs+ec')
      ));

    const payPct = getStudentPaymentPercentage(student);
    const isPaid100 = payPct >= 100 || (student.paymentStatus || '').toLowerCase() === 'completed' || Boolean(student.isDelivered);

    const matchesProgress =
      progressFilter === 'all' ||
      ((progressFilter === '0-20' || progressFilter === '0-25') && payPct >= 0 && payPct <= 20 && !isPaid100) ||
      ((progressFilter === '20-50' || progressFilter === '25-50' || progressFilter === '25-75') && payPct > 20 && payPct <= 50 && !isPaid100) ||
      ((progressFilter === '50-80' || progressFilter === '50-75' || progressFilter === '75-99') && payPct > 50 && payPct < 100 && !isPaid100) ||
      (progressFilter === '100' && isPaid100);

    const matchesDelivered =
      deliveredFilter === 'all' ||
      (deliveredFilter === 'delivered' && student.isDelivered === true) ||
      (deliveredFilter === 'not-delivered' && !student.isDelivered);
      
    const matchesStaff = selectedstaffFiltered === 'all' ||student.assignedStaff?.some((assigned) => {
    const assignedId =typeof assigned === 'string'? assigned
        : typeof assigned?.staffId === 'object' && assigned?.staffId !== null
          ? assigned.staffId._id || assigned.staffId.id
          : assigned?.staffId || assigned?._id;

    if (String(assignedId || '') === selectedstaffFiltered) {
      return true;
    }

    // Fallback: match using staff name if no staff ID matches
    const assignedName = assigned?.staffName || assigned?.name;

    const selectedStaffMember = staffList.find(
      staff => String(staff._id) === selectedstaffFiltered
    );

  });  

    return matchesSearch && matchesEnrollment && matchesPcategory && matchesProgress && matchesDelivered && matchesStaff;
  });

  const handleViewDetails = (student) => {
    setSelectedStudentForDetails(student);
    setShowDetailsModal(true);
  };


  // Mobile Card View
  const MobileStudentCard = ({ student, index }) => {
    const isDropped = student.projectStatus === 'dropped';
    const isProject = student.category === 'project';
    const hasValidName = isProject ? !!student.projectName : !!student.name;
    const bgColor = isDropped ? 'rgba(220, 53, 69, 0.15)' : '';

    return (
      <Card
        className="text-white mb-2 border-secondary overflow-hidden"
        style={{
          cursor: 'pointer',
          backgroundColor: bgColor
        }}
        onClick={() => handleViewDetails(student)}
      >
          <span className="d-inline-flex align-items-center justify-content-center rounded-circle me-2 flex-shrink-0 fw-bold"
            style={{
              width: '25px',
              height: '25px',
              minWidth: '25px',
              fontSize: '0.68rem',
              color: '#fff',
              background: 'linear-gradient(135deg, #0d6efd, #6610f2)',
              border: '1px solid rgba(255,255,255,0.2)',
              boxShadow: '0 2px 6px rgba(13,110,253,0.3)'
            }}
            title={`Serial Number ${index + 1}`}
          >
            {index + 1}
          </span>
        <Card.Body className="p-2 p-sm-3">
          {/* Header with basic info */}
          <div className="d-flex justify-content-between align-items-start mb-2">
            <div className="d-flex align-items-center flex-grow-1 me-2">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center me-2 flex-shrink-0"
                style={{
                  width: '36px',
                  height: '36px',
                  background: 'rgba(255,255,255,0.1)',
                  fontSize: '0.875rem'
                }}
              >
                <i className="bi bi-person-fill"></i>
              </div>
              <div className="min-w-0 flex-grow-1">
              
                <h6 className="mb-0 fw-bold text-truncate small"
                 style={{
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  lineHeight: '1.4'
                }}>
                  {isProject ? (student.projectName || student.name || "N/A") : (student.name || "N/A")}
                </h6>
                {student.category === 'project' && (
                  <small className="text-light opacity-75 text-truncate d-block" style={{ fontSize: '0.7rem' }}>
                    Lead: {student.groupMembers?.[0]?.name || "N/A"}
                  </small>
                )}
                {student.assignedStaff && student.assignedStaff.length > 0 && (
                  <small className="text-info text-truncate d-block" style={{ fontSize: '0.7rem' }}>
                    Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
                  </small>
                )}
                <small className="d-block text-truncate fw-bold" style={{ fontSize: '0.75rem', color: (student.paymentStatus === 'completed' || student.paymentStatus === 'paid') ? '#22c55e' : '#e879f9' }}>
                  {student.groupNo || student.formId}
                </small>

              </div>
            </div>
            {/* <span
              className={`badge ${student.category === 'project' ? 'bg-warning text-dark' : 'bg-primary'} flex-shrink-0`}
              style={{ fontSize: '0.65rem' }}
            >
              {student.category?.toUpperCase()}
            </span> */}
          </div>

          {/* Course/Project Info */}
          <div className="mb-2">
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>
              {student.category === 'project' ? 'Technology' : 'Technology'}:
            </small>
            <div className="fw-bold text-truncate" style={{ fontSize: '0.8rem' }}>
              {student.category === 'project' ? student.technology : student.course}
            </div>
          </div>

          {/* Institute & College */}
          <div className="row g-1 mb-2">
            <Col xs={6}>
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Institute</small>
              <div className="text-truncate text-uppercase" style={{ fontSize: '0.75rem' }}>{student.institution}</div>
            </Col>
            <Col xs={6}>
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>{student.college ? 'College' : 'Qualification'}</small>
              <div className="text-truncate" style={{ fontSize: '0.75rem' }}>{student.college || student.qualification || 'N/A'}</div>
            </Col>
          </div>

          {/* Date & Mode */}
          <div className="row g-1 mb-2">
            <Col xs={6}>
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Mode</small>
              <div className="text-uppercase" style={{ fontSize: '0.75rem' }}>{student.modeOfCourse}</div>
            </Col>

            <Col xs={6}>
              <div className="d-flex justify-content-between align-items-center">
                <small className="text-light opacity-75" style={{ fontSize: '0.7rem' }}>Payment</small>
                <small className="text-light opacity-50" style={{ fontSize: '0.65rem' }}>Prog: {student.completionPercentage || 0}%</small>
              </div>
              <div style={{ fontSize: '0.75rem' }} className={`fw-semibold ${getStudentPaymentPercentage(student) === 100 ? 'text-success' : 'text-warning'}`}>
                {getStudentPaymentPercentage(student)}% {getStudentPaymentPercentage(student) === 100 ? 'Paid' : ''}
              </div>
            </Col>
            <Col xs={12} className="mt-2 text-info">
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Latest Update</small>
              <div className="text-truncate" style={{ fontSize: '0.75rem' }}>
                {student.progressHistory && student.progressHistory.length > 0
                  ? student.progressHistory[student.progressHistory.length - 1].message
                  : "No updates yet"}
              </div>
            </Col>
          </div>

          {/* Actions - Only View and Assign */}
          <div className="d-flex gap-1" onClick={(e) => e.stopPropagation()}>
            {/* <Button
              variant="outline-info"
              size="sm"
              onClick={() => handleViewDetails(student)}
              className="flex-fill d-flex align-items-center justify-content-center gap-1"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
            >
              <i className="bi bi-eye"></i>
              <span className="d-none d-xs-inline">View</span>
            </Button> */}
             <Button 
              variant="outline-primary"
              size="sm" 
              onClick={() => handleOpenEditModal(student)} 
              title="Edit Project Details" 
               className="flex-fill d-flex align-items-center justify-content-center gap-1"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}>
                <i className="bi bi-pencil"></i>
              </Button>
            <Button
              variant="outline-warning"
              size="sm"
              onClick={() => assignstaff(student)}
              className="flex-fill d-flex align-items-center justify-content-center gap-1"
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}
              disabled={isDropped}
            >
              <i className="bi bi-person-plus"></i>
              <span className="d-none d-xs-inline">Assign</span>
            </Button>
          </div>
        </Card.Body>
      </Card>
    );
  };

  // Desktop Table Row
  const DesktopTableRow = ({ student ,index}) => {
    const isDropped = student.projectStatus === 'dropped';
    const isProject = student.category === 'project';
    const bgColor = isDropped ? 'rgba(220, 53, 69, 0.15)' : '';

    if (enrollmentFilter === 'project') {
      const leaderPhone = student.groupMembers?.[0]?.phone || student.phone || student.phoneNumber || 'N/A';
      return (
        <tr
          className="align-middle cursor-pointer"
          style={{ cursor: 'pointer', ...(bgColor ? { backgroundColor: bgColor, '--bs-table-bg': bgColor } : {}) }}
          onClick={() => handleViewDetails(student)}
        >
          <td>{index + 1}</td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
            {student.isDelivered ? (
              <span className="badge bg-success text-white font-monospace fw-bold px-2 py-1 shadow-sm d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }} title="Project Delivered">
                {/* <i className="bi bi-box-seam-fill me-0.5"></i> */}
                {student.groupNo || student.formId}
                {/* <i className="bi bi-patch-check-fill ms-0.5"></i> */}
              </span>
            ) : (
              <code className="small" style={{ color: (student.paymentStatus === 'completed' || student.paymentStatus === 'paid') ? '#22c55e' : '#e879f9', fontWeight: 'bold' }}>
                {student.groupNo || student.formId}
              </code>
            )}
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)', maxWidth: '200px' }}>
            <div className="fw-bold text-truncate small text-warning" style={{ maxWidth: '180px' }} title={student.projectName || "N/A"}>{student.projectName || "N/A"}</div>
            <small className="text-light opacity-75 d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '180px' }} title={`Lead: ${student.groupMembers?.[0]?.name || student.leaderName || "N/A"}`}>
              Lead: {student.groupMembers?.[0]?.name || student.leaderName || "N/A"}
            </small>
            {student.assignedStaff && student.assignedStaff.length > 0 && (
              <small className="text-info d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '180px' }} title={`Assigned: ${student.assignedStaff.map(s => s.staffName).join(', ')}`}>
                Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
              </small>
            )}
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
            <div className="text-truncate" style={{ maxWidth: '140px' }} title={student.college || "N/A"}>{student.college || "N/A"}</div>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
            <div className="text-truncate small opacity-90" style={{ maxWidth: '120px' }} title={student.department || student.qualification || student.course || "N/A"}>
              {student.department || student.qualification || student.course || "N/A"}
            </div>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
            <small className="text-light opacity-90">{leaderPhone}</small>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-xl-table-cell">
            <span className="small text-uppercase">{student.modeOfCourse || 'N/A'}</span>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <div className="text-truncate small" style={{ maxWidth: '110px' }}>{student.technology || 'N/A'}</div>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
            {student.pcategory ? (
              <span className="badge bg-info text-dark fw-bold" style={{ fontSize: '0.75rem' }}>{student.pcategory.toUpperCase()}</span>
            ) : (
              <span className="text-light opacity-50 small">—</span>
            )}
          </td>
          {/* Student Status */}
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <div className="d-flex align-items-center gap-1 flex-wrap">
              <span className={`badge ${student.completionPercentage === 100 ? 'bg-success text-white' : 'bg-warning text-dark'}`} style={{ fontSize: '0.725rem' }} title="Milestone Progress">
                🎯 {student.completionPercentage || 0}%
              </span>
              <span className={`badge ${getStudentPaymentPercentage(student) === 100 ? 'bg-success text-white' : 'bg-info text-dark'}`} style={{ fontSize: '0.725rem' }} title="Payment Percentage">
                💰 {getStudentPaymentPercentage(student)}%
              </span>
            </div>
            <small className="text-light opacity-75 d-block text-truncate mt-0.5" style={{ fontSize: '0.7rem', maxWidth: '130px' }} title={student.progressHistory?.slice(-1)[0]?.message || 'No student update'}>
              {student.progressHistory && student.progressHistory.length > 0
                ? student.progressHistory[student.progressHistory.length - 1].message
                : "No student update"}
            </small>
          </td>

          {/* Staff Status */}
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
            <div className="d-flex align-items-center gap-1">
              <span className={`badge ${student.staffCompletionPercentage === 100 ? 'bg-success text-white' : 'bg-info text-dark'}`} style={{ fontSize: '0.725rem' }}>{student.staffCompletionPercentage || 0}%</span>
            </div>
            <small className="text-info opacity-90 d-block text-truncate mt-0.5" style={{ fontSize: '0.7rem', maxWidth: '130px' }} title={student.staffProgressHistory?.slice(-1)[0]?.message || 'No staff update'}>
              {student.staffProgressHistory && student.staffProgressHistory.length > 0
                ? student.staffProgressHistory[student.staffProgressHistory.length - 1].message
                : "No staff update"}
            </small>
          </td>


          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex gap-1 flex-nowrap">
              {/* <Button variant="outline-info" size="sm" onClick={() => handleViewDetails(student)} title="View Details" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center">
                <i className="bi bi-eye"></i>
              </Button> */}
              <Button variant="outline-primary" size="sm" onClick={() => handleOpenEditModal(student)} title="Edit Project Details" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center">
                <i className="bi bi-pencil"></i>
              </Button>
              <Button variant="outline-warning" size="sm" onClick={() => assignstaff(student)} title="Assign Staff" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center" disabled={isDropped}>
                <i className="bi bi-person-plus"></i>
              </Button>
            </div>
          </td>
        </tr>
      );
    }

    if (enrollmentFilter === 'internship') {
      return (
        <tr
          className="align-middle cursor-pointer"
          style={{ cursor: 'pointer', ...(bgColor ? { backgroundColor: bgColor, '--bs-table-bg': bgColor } : {}) }}
          onClick={() => handleViewDetails(student)}
        >
          <td>{index + 1}</td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
            {student.isDelivered ? (
              <span className="badge bg-success text-white font-monospace fw-bold px-2 py-1 shadow-sm d-inline-flex align-items-center gap-1" style={{ fontSize: '0.75rem' }} title="Completed">
                <i className="bi bi-patch-check-fill me-0.5"></i>
                {student.formId}
              </span>
            ) : (
              <code className="small" style={{ color: (student.paymentStatus === 'completed' || student.paymentStatus === 'paid') ? '#22c55e' : '#e879f9', fontWeight: 'bold' }}>
                {student.formId}
              </code>
            )}
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
            <div className="fw-bold text-truncate small text-primary" style={{ maxWidth: '140px' }}>{student.name || "N/A"}</div>
            {student.assignedStaff && student.assignedStaff.length > 0 && (
              <small className="text-info d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '140px' }}>
                Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
              </small>
            )}
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
            <div className="text-truncate small opacity-90" style={{ maxWidth: '120px' }} title={student.department || student.qualification || student.course || "N/A"}>
              {student.department || student.qualification || student.course || "N/A"}
            </div>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
            <small className="text-light opacity-90">{student.phone || student.phoneNumber || 'N/A'}</small>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
            <span className="badge bg-primary small">{student.category?.toUpperCase()}</span>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
            <span className="small text-light opacity-90">
              {student.dateOfJoining ? new Date(student.dateOfJoining).toLocaleDateString('en-GB') : (student.createdAt ? new Date(student.createdAt).toLocaleDateString('en-GB') : 'N/A')}
            </span>
          </td>
          <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
            <div className="d-flex gap-1 flex-nowrap">
              {/* <Button variant="outline-info" size="sm" onClick={() => handleViewDetails(student)} title="View Details" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center">
                <i className="bi bi-eye"></i>
              </Button> */}
              <Button variant="outline-primary" size="sm" onClick={() => handleOpenEditModal(student)} title="Edit Student Details" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center">
                <i className="bi bi-pencil"></i>
              </Button>
              <Button variant="outline-warning" size="sm" onClick={() => assignstaff(student)} title="Assign Staff" style={{ width: '30px', height: '30px', padding: 0 }} className="d-flex align-items-center justify-content-center" disabled={isDropped}>
                <i className="bi bi-person-plus"></i>
              </Button>
            </div>
          </td>
        </tr>
      );
    }


    return (
      <tr
        className="align-middle cursor-pointer"
        style={{
          cursor: 'pointer',
          ...(bgColor ? { backgroundColor: bgColor, '--bs-table-bg': bgColor } : {})
        }}
        onClick={() => handleViewDetails(student)}
      >
        <td>{index + 1}</td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
          <code className="small" style={{ color: (student.paymentStatus === 'completed' || student.paymentStatus === 'paid') ? '#22c55e' : '#e879f9', fontWeight: 'bold' }}>
            {student.groupNo || student.formId}
          </code>
        </td>

        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <div className="d-flex align-items-center">
            <div className="min-w-0">
              <div className="fw-bold text-truncate small" style={{ maxWidth: '140px' }}>
                {isProject ? (student.projectName || "N/A") : (student.name || "N/A")}
              </div>
              {student.category === 'project' && (
                <small className="text-light opacity-75 d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '140px' }}>
                  Lead: {student.groupMembers?.[0]?.name || "N/A"}
                </small>
              )}
              {student.assignedStaff && student.assignedStaff.length > 0 && (
                <small className="text-info d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '140px' }}>
                  Assigned: {student.assignedStaff.map(s => s.staffName).join(', ')}
                </small>
              )}
              <small className="text-light opacity-75 d-none d-md-block" style={{ fontSize: '0.7rem' }}>
                {student.regNumber}
              </small>
            </div>
          </div>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
          <div className="text-truncate" style={{ maxWidth: '120px' }}>{student.college || "N/A"}</div>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
          <div className="text-truncate small opacity-90" style={{ maxWidth: '120px' }} title={student.department || student.qualification || student.course || "N/A"}>
            {student.department || student.qualification || student.course || "N/A"}
          </div>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-md-table-cell">
          <small className="text-light opacity-90">
            {student.phone || student.phoneNumber || 'N/A'}
          </small>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-xl-table-cell">
          <span className="small text-uppercase">{student.modeOfCourse || 'N/A'}</span>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <div className="text-truncate small" style={{ maxWidth: '110px' }}>
            {student.category === 'project' ? (student.technology || 'N/A') : (student.course || 'N/A')}
          </div>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
          {student.category === 'project' ? (
            student.pcategory ? (
              <span className="badge bg-info text-dark fw-bold" style={{ fontSize: '0.75rem' }}>{student.pcategory.toUpperCase()}</span>
            ) : (
              <span className="badge bg-warning text-dark small">{student.category?.toUpperCase()}</span>
            )
          ) : (
            <span className="badge bg-primary small">{student.category?.toUpperCase()}</span>
          )}
        </td>

        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-sm-table-cell">
          <span className="small text-light opacity-90">
            {student.dateOfJoining ? new Date(student.dateOfJoining).toLocaleDateString('en-GB') : (student.createdAt ? new Date(student.createdAt).toLocaleDateString('en-GB') : 'N/A')}
          </span>
        </td>

        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }}>
          <span className="fw-semibold">
            {student.completionPercentage || 0}%
          </span>
        </td>
        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} className="d-none d-lg-table-cell">
          <div className="text-truncate text-info small" style={{ maxWidth: '130px' }} title={student.progressHistory && student.progressHistory.length > 0 ? student.progressHistory[student.progressHistory.length - 1].message : ""}>
            {student.progressHistory && student.progressHistory.length > 0
              ? student.progressHistory[student.progressHistory.length - 1].message
              : "No updates"}
          </div>
        </td>

        <td style={{ borderColor: 'rgba(255,255,255,0.1)' }} onClick={(e) => e.stopPropagation()}>
          <div className="d-flex gap-1 flex-nowrap">
            {/* <Button
              variant="outline-info"
              size="sm"
              onClick={() => handleViewDetails(student)}
              title="View Details"
              className="d-flex align-items-center justify-content-center"
              style={{ width: '30px', height: '30px', padding: 0 }}
            >
              <i className="bi bi-eye"></i>
            </Button> */}
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => handleOpenEditModal(student)}
              title="Edit Student Details"
              className="d-flex align-items-center justify-content-center"
              style={{ width: '30px', height: '30px', padding: 0 }}
            >
              <i className="bi bi-pencil"></i>
            </Button>
            <Button
              variant="outline-warning"
              size="sm"
              onClick={() => assignstaff(student)}
              title="Assign Staff"
              className="d-flex align-items-center justify-content-center"
              style={{ width: '30px', height: '30px', padding: 0 }}
              disabled={isDropped}
            >
              <i className="bi bi-person-plus"></i>
            </Button>
          </div>
        </td>
      </tr>
    );
  };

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
                // onClick={() => window.location.reload()}
                 onClick={handleRefresh}
                 disabled={refreshing}
                size="sm"
              >
                <i className="bi bi-arrow-clockwise pe-1 pe-sm-2"></i>
                <span className="d-none d-sm-inline">Refresh</span>
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {/* Stats Cards */}
      <Row className="mb-2 mb-md-3 g-1 g-sm-2 g-md-3">
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">{students.length}</h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Total Students</small>
                </div>
                <i className="bi bi-people text-primary fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.category === 'project').length}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Project Students</small>
                </div>
                <i className="bi bi-folder text-warning fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.category === 'internship').length}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Internship Students</small>
                </div>
                <i className="bi bi-briefcase text-info fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={3}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {new Set(students.map(s => s.college)).size}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Colleges</small>
                </div>
                <i className="bi bi-building text-success fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Search and Prominent Filter Controls */}
     
<Row className="mb-3 g-2 align-items-center">

  {/* SEARCH + STAFF */}
  <Col xs={12} lg={5}>
    <div className="d-flex flex-column flex-sm-row gap-2">

      <InputGroup size="sm" className="flex-grow-1">
        <Form.Control
          type="text"
          placeholder="Search by student, leader, project, college, phone, dept..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-dark text-white border-secondary"
          style={{
            fontSize: "0.85rem",
            minHeight: "40px",
            borderRadius: "9px 0 0 9px",
            minWidth: 0
          }}
        />

        <Button
          variant="outline-secondary"
          className="border-secondary text-white"
          size="sm"
          style={{ borderRadius: "0 9px 9px 0" }}
        >
          <i className="bi bi-search"></i>
        </Button>
      </InputGroup>

      <Dropdown>
        <Dropdown.Toggle
          variant="dark"
          size="sm"
          className="border-secondary shadow-sm d-flex align-items-center justify-content-between"
          style={{
            width: "100%",
            minWidth: "180px",
            minHeight: "40px",
            borderRadius: "9px",
            fontSize: "0.85rem",
            backgroundColor: isLight ? "#fff" : "#212529",
            color: isLight ? "#212529" : "#fff",
            border: `1px solid ${isLight ? "#ced4da" : "#495057"}`
          }}
        >
          <span className="d-flex align-items-center gap-2 text-truncate">
            <i className="bi bi-people-fill text-primary"></i>

            {selectedstaffFiltered === "all"
              ? "All Assigned Staff"
              : (() => {
                  const staff = staffList.find(
                    s => s._id === selectedstaffFiltered
                  );

                  const name =
                    staff?.name ||
                    staff?.staffName ||
                    staff?.email ||
                    "Unnamed Staff";

                  return name.length > 18
                    ? name.substring(0, 18) + "..."
                    : name;
                })()}
          </span>
        </Dropdown.Toggle>

        <Dropdown.Menu
          variant="dark"
          className="shadow"
          style={{
            width: "220px",
            maxHeight: "250px",
            overflowY: "auto",
            borderRadius: "10px"
          }}
        >
          <Dropdown.Item
            active={selectedstaffFiltered === "all"}
            onClick={() => setSelectedStaffFiltered("all")}
            className="py-2"
          >
            <i className="bi bi-people-fill me-2"></i>
            All Assigned Staff
            {selectedstaffFiltered === "all" && (
              <i className="bi bi-check-circle-fill ms-2"></i>
            )}
          </Dropdown.Item>

          <Dropdown.Divider />

          {staffList.map(staff => {
            const staffName =
              staff.name || staff.staffName || staff.email || "Unnamed Staff";

            const isSelected = selectedstaffFiltered === staff._id;

            return (
              <Dropdown.Item
                key={staff._id}
                active={isSelected}
                onClick={() => setSelectedStaffFiltered(staff._id)}
                className="py-2"
              >
                <i className="bi bi-person-circle me-2"></i>
                {staffName}
                {isSelected && (
                  <i className="bi bi-check-circle-fill ms-2"></i>
                )}
              </Dropdown.Item>
            );
          })}
        </Dropdown.Menu>
      </Dropdown>

    </div>
  </Col>


  {/* PROJECT / INTERNSHIP / ALL */}
  <Col xs={12} lg={7}>
    <div
      className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50"
      style={{
        background: isLight ? "#e9ecef" : "#17191b",
        width: "100%"
      }}
    >

      <button
        type="button"
        onClick={() => {
          setEnrollmentFilter("project");
          setPcategoryFilter("all");
        }}
        className={`btn btn-sm rounded-pill flex-fill fw-semibold border-0 ${
          enrollmentFilter === "project"
            ? "btn-warning text-dark shadow-sm"
            : "text-white bg-transparent"
        }`}
        style={{ fontSize: "clamp(0.65rem, 1vw, 0.82rem)", padding: "8px 3px", whiteSpace: "nowrap" }}
      >
        <i className="bi bi-folder2-open me-1"></i>
       Projects ({students.filter(s =>s.category?.toLowerCase() === "project" &&
          (selectedstaffFiltered === "all" ||
            s.assignedStaff?.some(assigned => {
              const id =typeof assigned === "string"
                  ? assigned: assigned?.staffId?._id ||
                    assigned?.staffId ||assigned?._id;
              return String(id) === String(selectedstaffFiltered);
            })
          )
        ).length}
      )
      </button>

      <button
        type="button"
        onClick={() => {
          setEnrollmentFilter("internship");
          setPcategoryFilter("all");
        }}
        className={`btn btn-sm rounded-pill flex-fill fw-semibold border-0 ${
          enrollmentFilter === "internship" ||
          enrollmentFilter === "academic internship"
            ? "btn-primary text-white shadow-sm"
            : "text-white bg-transparent"
        }`}
        style={{ fontSize: "clamp(0.65rem, 1vw, 0.82rem)", padding: "8px 3px", whiteSpace: "nowrap" }}
      >
        <i className="bi bi-mortarboard me-1"></i>
        Internships (
        {students.filter(s =>
          s.category?.toLowerCase() === "internship" &&
          (
            selectedstaffFiltered === "all" ||
            s.assignedStaff?.some(assigned => {
              const id =
                typeof assigned === "string"
                  ? assigned: assigned?.staffId?._id ||
                    assigned?.staffId ||assigned?._id;
      
              return String(id) === String(selectedstaffFiltered);
            })
          )
        ).length}
      )
      </button>

      <button
        type="button"
        onClick={() => {
          setEnrollmentFilter("all");
          setPcategoryFilter("all");
        }}
        className={`btn btn-sm rounded-pill flex-fill fw-semibold border-0 ${
          enrollmentFilter === "all"
            ? "btn-secondary text-white shadow-sm"
            : "text-white"
        }`}
        style={{
          fontSize: "clamp(0.65rem, 1vw, 0.82rem)",
          padding: "8px 3px",
          whiteSpace: "nowrap",
          background: enrollmentFilter === "all"
            ? undefined
            : "rgba(255,255,255,0.06)"
        }}
      >
       <i className="bi bi-people me-1"></i>
        All ({students.filter(s =>selectedstaffFiltered === "all" ||
          s.assignedStaff?.some(assigned => {
            const id =typeof assigned === "string"? assigned
                : assigned?.staffId?._id ||assigned?.staffId ||assigned?._id;
            return String(id) === String(selectedstaffFiltered);
          })).length}
      )
      </button>

    </div>
  </Col>


  {/* ALL SECONDARY FILTERS */}
  <Col xs={12}>
    <div className="d-flex flex-wrap align-items-center justify-content-end gap-2">

      {/* CATEGORY */}
      {enrollmentFilter === "project" && (
        <div
          className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50 flex-grow-1"
          style={{
            flex: "1 1 230px",
            minWidth: 0,
            background: isLight ? "#f1f3f5" : "#17191b"
          }}
        >
          {[
            {
              key: "all",
              label: "All",
              count: students.filter(s => s.category === "project").length
            },
            {
              key: "cs",
              label: "💻 CS",
              count: students.filter(s =>
                s.category === "project" &&
                s.pcategory?.toLowerCase() === "cs"
              ).length
            },
            {
              key: "ec",
              label: "⚡ EC",
              count: students.filter(s =>
                s.category === "project" &&
                s.pcategory?.toLowerCase() === "ec"
              ).length
            },
            {
              key: "ec+cs",
              label: "⚡💻 EC+CS",
              count: students.filter(s =>
                s.category === "project" &&
                ["ec+cs", "cs+ec"].includes(s.pcategory?.toLowerCase())
              ).length
            }
          ].map(item => (
            <button
              key={item.key}
              type="button"
              onClick={() => setPcategoryFilter(item.key)}
              className={`btn btn-sm rounded-pill flex-fill fw-semibold border-0 ${
                pcategoryFilter === item.key
                  ? "btn-primary text-white"
                  : "text-white"
              }`}
              style={{
                fontSize: "clamp(0.62rem, 0.85vw, 0.75rem)",
                padding: "6px 3px",
                whiteSpace: "nowrap",
                minWidth: 0,
                background: pcategoryFilter === item.key
                  ? undefined
                  : "rgba(255,255,255,0.08)"
              }}
            >
              {item.label} ({item.count})
            </button>
          ))}
        </div>
      )}


      {/* PAYMENT */}
      <div
        className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50 flex-grow-1"
        style={{
          flex: "2 1 300px",
          minWidth: 0,
          background: isLight ? "#f1f3f5" : "#17191b"
        }}
      >
        {[
          { key: "all", label: "💰 All" },
          { key: "0-20", label: "0-20%" },
          { key: "20-50", label: "20-50%" },
          { key: "50-80", label: "50-80%" },
          { key: "100", label: "✅ 100%" }
        ].map(item => {
          const active =
            progressFilter === item.key ||
            (item.key === "0-20" && progressFilter === "0-25") ||
            (item.key === "20-50" && progressFilter === "25-75") ||
            (item.key === "50-80" && progressFilter === "75-99");

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setProgressFilter(item.key)}
              className={`btn btn-sm rounded-pill flex-fill fw-semibold border-0 ${
                active
                  ? item.key === "0-20"
                    ? "btn-danger text-white"
                    : item.key === "20-50"
                    ? "btn-warning text-dark"
                    : item.key === "50-80"
                    ? "btn-primary text-white"
                    : item.key === "100"
                    ? "btn-success text-white"
                    : "btn-light text-dark"
                  : "text-white"
              }`}
              style={{
                fontSize: "clamp(0.61rem, 0.85vw, 0.73rem)",
                padding: "6px 2px",
                whiteSpace: "nowrap",
                minWidth: 0,
                background: active
                  ? undefined
                  : "rgba(255,255,255,0.08)"
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>


      {/* DELIVERY */}
      <div
        className="d-flex align-items-center gap-1 p-1 rounded-pill border border-secondary border-opacity-50 flex-grow-1"
        style={{
          flex: "1 1 210px",
          minWidth: 0,
          background: isLight ? "#f1f3f5" : "#17191b"
        }}
      >
        {[
          {
            key: "all",
            label: (
              <>
                {enrollmentFilter === "project" ? "📦" : "📝"} All
              </>
            )
          },
          {
            key: "delivered",
            label: (
              <>
                <i className={`bi ${
                  enrollmentFilter === "project"
                    ? "bi-box-seam-fill"
                    : "bi-patch-check-fill"
                } me-1`}></i>
                {enrollmentFilter === "project" ? "Delivered" : "Completed"}
              </>
            )
          },
          {
            key: "not-delivered",
            label: (
              <>
                <i className="bi bi-clock me-1"></i>
                {enrollmentFilter === "project" ? "Pending" : "Ongoing"}
              </>
            )
          }
        ].map(item => (
          <button
            key={item.key}
            type="button"
            onClick={() => setDeliveredFilter(item.key)}
            className={`btn btn-sm rounded-pill flex-fill fw-semibold border-0 ${
              deliveredFilter === item.key
                ? item.key === "delivered"
                  ? "btn-success text-white"
                  : item.key === "not-delivered"
                  ? "btn-warning text-dark"
                  : "btn-primary text-white"
                : "text-white"
            }`}
            style={{
              fontSize: "clamp(0.62rem, 0.85vw, 0.75rem)",
              padding: "6px 3px",
              whiteSpace: "nowrap",
              minWidth: 0,
              background: deliveredFilter === item.key
                ? undefined
                : "rgba(255,255,255,0.08)"
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

    </div>
  </Col>

</Row>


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
                    ? "No students available"
                    : "No students match your search criteria"}
                </p>
              </div>
            ) : (
              <div>
                {filteredStudents.map((student, index) => (
                  <MobileStudentCard key={student._id || student.formId || index} student={student} index={index} />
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
            <Card className="bg-dark text-white" style={{ border: 'none' }}>
              <Card.Body className="p-0">
                {filteredStudents.length === 0 ? (
                  <div className="text-center py-4">
                    <i className="bi bi-people display-1 text-light opacity-50"></i>
                    <h5 className="text-light mt-2">No students found</h5>
                    <p className="text-light opacity-75 small">
                      {students.length === 0
                        ? "No students available"
                        : "No students match your search criteria"}
                    </p>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <Table hover variant="dark" className="mb-0" style={{ border: 'none', fontSize: '0.875rem' }}>
                      <thead style={{ position: 'sticky', top: 0, zIndex: 1 }} className="table-dark">
                        {enrollmentFilter === 'project' ? (
                          <tr>
                            <th className="border-secondary py-2 small">S.No.</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Form ID</th>
                            <th className="border-secondary py-2 small">Project Name</th>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">College</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Dept / Qual</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Phone</th>
                            <th className="border-secondary py-2 small d-none d-xl-table-cell">Mode</th>
                            <th className="border-secondary py-2 small">Technology</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Category</th>
                            <th className="border-secondary py-2 small">Student Status</th>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">Staff Status</th>

                            <th className="border-secondary py-2 small" style={{ width: '120px' }}>Actions</th>
                          </tr>
                        ) : enrollmentFilter === 'internship' ? (
                          <tr>
                            <th className="border-secondary py-2 small">S.No.</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Form ID</th>
                            <th className="border-secondary py-2 small">Student Name</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Dept / Qual</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Phone</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Type</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Joining Date</th>
                            <th className="border-secondary py-2 small" style={{ width: '120px' }}>Actions</th>
                          </tr>
                        ) : (
                          <tr>
                            <th className="border-secondary py-2 small">S.No.</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Form ID</th>
                            <th className="border-secondary py-2 small">Name / Project</th>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">College</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Dept / Qual</th>
                            <th className="border-secondary py-2 small d-none d-md-table-cell">Phone</th>
                            <th className="border-secondary py-2 small d-none d-xl-table-cell">Mode</th>
                            <th className="border-secondary py-2 small">Technology</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Type</th>
                            <th className="border-secondary py-2 small d-none d-sm-table-cell">Joining Date</th>
                            <th className="border-secondary py-2 small">Progress</th>
                            <th className="border-secondary py-2 small d-none d-lg-table-cell">Latest Update</th>
                            <th className="border-secondary py-2 small" style={{ width: '120px' }}>Actions</th>
                          </tr>
                        )}
                      </thead>
                      <tbody>
                        {filteredStudents.map((student, index) => (
                          <DesktopTableRow key={student._id || student.formId || index} student={student} index={index}/>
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

      {/* Staff Assignment Modal */}
      <Modal
        show={showStaffModal}
        onHide={() => setShowStaffModal(false)}
        centered
        contentClassName="bg-dark text-white"
        size="lg"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
          <Modal.Title className="fs-6">
            <i className="bi bi-person-plus me-2"></i>
            Assign Staff to {currentStudentForStaff?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white">
          <div className="mb-3">
            <p className="mb-2">
              <strong>Student:</strong> {currentStudentForStaff?.name} ({currentStudentForStaff?.formId})
            </p>
            <p className="mb-3 text-light opacity-75">
              Select one or more staff members to assign to this student:
            </p>
          </div>

          {/* Staff Search Input */}
          <div className="mb-3">
            <InputGroup size="sm">
              <Form.Control
                type="text"
                placeholder="Search staff by name..."
                value={staffSearchTerm}
                onChange={(e) => setStaffSearchTerm(e.target.value)}
                className="bg-dark text-white border-secondary"
              />
              <Button
                variant="outline-secondary"
                className="border-secondary"
                size="sm"
              >
                <i className="bi bi-search"></i>
              </Button>
            </InputGroup>
          </div>

          <div className="staff-list pe-1" style={{ maxHeight: '380px', overflowY: 'auto', overflowX: 'hidden' }}>
            {filteredStaff.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-people fs-1 text-light opacity-50"></i>
                <p className="text-light mt-2">
                  {staffSearchTerm ? 'No technical staff members match your search' : 'No technical staff members available'}
                </p>
              </div>
            ) : (
              <Row className="g-2 m-0">
                {filteredStaff.map((staff) => {
                  const isSelected = selectedStaff.includes(staff._id);
                  return (
                    <Col xs={12} sm={6} key={staff._id} className="p-1">
                      <div
                        className="p-3 rounded d-flex align-items-center justify-content-between"
                        style={{
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          backgroundColor: isSelected ? 'rgba(37, 99, 235, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                          boxShadow: isSelected ? '0 0 10px rgba(37, 99, 235, 0.3)' : 'none'
                        }}
                        onClick={() => handleStaffSelection(staff._id)}
                      >
                        <div className="d-flex align-items-center gap-2 overflow-hidden me-2">
                          <div
                            className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                            style={{
                              width: '38px',
                              height: '38px',
                              background: isSelected ? '#2563eb' : '#64748b',
                              color: 'white',
                              fontWeight: 'bold'
                            }}
                          >
                            {isSelected ? <i className="bi bi-check-lg fs-5"></i> : (staff.name ? staff.name.charAt(0).toUpperCase() : 'S')}
                          </div>
                          <div className="overflow-hidden">
                            <div className="fw-bold text-truncate small d-flex align-items-center gap-1" style={{ lineHeight: 1.2 }}>
                              <span>{staff.name}</span>
                              {staff.role === 'teamlead' && (
                                <Badge bg="warning" text="dark" style={{ fontSize: '0.6rem' }}>TL</Badge>
                              )}
                            </div>
                            <small className="text-muted text-truncate d-block" style={{ fontSize: '0.725rem' }}>
                              {staff.role === 'teamlead' ? 'Team Lead' : 'Staff'} • {staff.email}
                            </small>
                          </div>
                        </div>

                        <div className="d-flex align-items-center">
                          {isSelected ? (
                            <span className="badge bg-primary d-flex align-items-center gap-1 px-2 py-1" style={{ fontSize: '0.75rem' }}>
                              <i className="bi bi-check-circle-fill"></i> Selected
                            </span>
                          ) : (
                            <i className="bi bi-circle text-muted fs-5"></i>
                          )}
                        </div>
                      </div>
                    </Col>
                  );
                })}
              </Row>
            )}
          </div>

          {selectedStaff.length > 0 && (
            <div className="mt-3 p-3 bg-secondary bg-opacity-25 rounded">
              <strong>Selected Staff ({selectedStaff.length}):</strong>
              <div className="mt-1">
                {staffList
                  .filter(staff => selectedStaff.includes(staff._id))
                  .map(staff => (
                    <span key={staff._id} className="badge bg-primary me-1">
                      {staff.name}
                    </span>
                  ))
                }
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button variant="secondary" size="sm" onClick={() => setShowStaffModal(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleAssignStaff}
            disabled={selectedStaff.length === 0}
          >
            Assign Selected Staff ({selectedStaff.length})
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Student / Project Details Modal */}
      <Modal show={showEditModal} onHide={() => setShowEditModal(false)} centered className="text-white">
        <Modal.Header closeButton className="bg-dark text-white border-secondary">
          <Modal.Title className="fs-6 fw-bold">
            <i className="bi bi-pencil-square me-2 text-warning"></i>Update Project Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white">
          <Form>
            <Form.Group className="mb-3">
              <Form.Label className="small text-secondary fw-semibold">Project Name</Form.Label>
              <Form.Control
                type="text"
                value={editFormData.projectName}
                onChange={(e) => setEditFormData({ ...editFormData, projectName: e.target.value })}
                placeholder="Enter project name"
                className="bg-secondary bg-opacity-25 text-white border-secondary"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="small text-secondary fw-semibold">Technology</Form.Label>
              <Form.Control
                type="text"
                value={editFormData.technology}
                onChange={(e) => setEditFormData({ ...editFormData, technology: e.target.value })}
                placeholder="Enter technology (e.g. MERN, Python, Flutter)"
                className="bg-secondary bg-opacity-25 text-white border-secondary"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="small text-secondary fw-semibold">Project Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={editFormData.description}
                onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                placeholder="Enter project overview or description"
                className="bg-secondary bg-opacity-25 text-white border-secondary"
              />
            </Form.Group>

            {editFormData.category === 'project' && (
              <Form.Group className="mb-3">
                <Form.Label className="small text-secondary fw-semibold">Expected Delivery Date (Optional)</Form.Label>
                <Form.Control
                  type="date"
                  value={editFormData.expectedDeliveryDate}
                  onChange={(e) => setEditFormData({ ...editFormData, expectedDeliveryDate: e.target.value })}
                  className="bg-secondary bg-opacity-25 text-white border-secondary"
                />
              </Form.Group>
            )}

            {/* Delivered / Completed Toggle — all categories */}
            <Form.Group className="mb-2">
              {(() => {
                const paymentLower = (editFormData.paymentStatus || '').toLowerCase().trim();
                const isPaymentDone = paymentLower === 'completed' || paymentLower === 'paid';
                const isProject = editFormData.category === 'project';
                const isBlocked = isProject && !isPaymentDone;


                return (
                  <>
                    <div
                      className={`d-flex align-items-center justify-content-between p-3 rounded border ${
                        isBlocked
                          ? 'border-danger bg-danger bg-opacity-10'
                          : editFormData.isDelivered
                            ? 'border-success bg-success bg-opacity-10'
                            : 'border-secondary bg-secondary bg-opacity-10'
                      }`}
                      style={{ cursor: isBlocked ? 'not-allowed' : 'pointer', userSelect: 'none', opacity: isBlocked ? 0.7 : 1 }}
                      onClick={() => {
                        if (!isBlocked) setEditFormData({ ...editFormData, isDelivered: !editFormData.isDelivered });
                      }}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <i className={`bi ${
                          isBlocked
                            ? 'bi-lock-fill text-danger'
                            : editFormData.isDelivered
                              ? (isProject ? 'bi-box-seam-fill' : 'bi-patch-check-fill')
                              : (isProject ? 'bi-box-seam' : 'bi-clock')
                        } ${isBlocked ? '' : editFormData.isDelivered ? 'text-success' : 'text-secondary'} fs-5`}></i>
                        <div>
                          <div className="fw-semibold small">
                            {isBlocked
                              ? 'Payment Not Completed'
                              : editFormData.isDelivered
                                ? (isProject ? 'Project Delivered ' : 'Internship Completed ✅')
                                : (isProject ? 'Not Delivered' : 'Not Completed')}
                          </div>
                          <div className={`${isBlocked ? 'text-danger' : 'text-light'} opacity-75`} style={{ fontSize: '0.72rem' }}>
                            {isBlocked
                              ? 'Complete payment before marking as delivered'
                              : isProject ? 'Click to toggle delivery status' : 'Click to mark internship as completed'}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`rounded-pill border ${
                          isBlocked
                            ? 'bg-secondary bg-opacity-25 border-danger'
                            : editFormData.isDelivered
                              ? 'bg-success border-success'
                              : 'bg-secondary bg-opacity-25 border-secondary'
                        }`}
                        style={{ width: '44px', height: '24px', position: 'relative', transition: 'all 0.2s' }}
                      >
                        <div
                          className="bg-white rounded-circle"
                          style={{
                            width: '18px', height: '18px',
                            position: 'absolute', top: '3px',
                            left: (!isBlocked && editFormData.isDelivered) ? '23px' : '3px',
                            transition: 'left 0.2s'
                          }}
                        />
                      </div>
                    </div>
                  </>
                );
              })()}
            </Form.Group>
          </Form>

        </Modal.Body>
        <Modal.Footer className="bg-dark text-white border-secondary">
          <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSaveEdit}>
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Student Details Modal */}
      <Modal
        show={showDetailsModal}
        onHide={() => setShowDetailsModal(false)}
        size="xl"
        centered
        scrollable
        contentClassName="bg-dark text-white"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-3">
          <Modal.Title className="fs-5 fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-person-bounding-box text-info"></i>
            <span>
              {selectedStudentForDetails?.projectName || selectedStudentForDetails?.name || 'Student Details'}
            </span>
            <Badge
              bg={selectedStudentForDetails?.category === 'project' ? 'warning' : 'primary'}
              className="ms-2 fs-7 px-2.5 py-1 text-uppercase text-dark"
            >
              {selectedStudentForDetails?.category || 'Student'}
            </Badge>
          </Modal.Title>
        </Modal.Header>
        
          <Modal.Body className="bg-dark text-white p-2 p-sm-3 p-md-4">
  {selectedStudentForDetails && (() => {
    const student = selectedStudentForDetails;
    const isProject = student.category === 'project';

    return (
      <div className="d-flex flex-column gap-3 gap-md-4">

        {/* Section 1: Overview Cards */}
        <Row className="g-2 g-md-3">

          {/* Form ID */}
          <Col xs={6} md={6} lg={3}>
            <div className="p-2 p-md-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10 h-100">
              <small className="text-light opacity-75 d-block mb-1">
                Form ID / Group No
              </small>
              <span className="fw-bold text-info fs-6 text-break">
                {student.groupNo || student.formId || 'N/A'}
              </span>
            </div>
          </Col>

          {/* Work Status */}
          <Col xs={6} md={6} lg={3}>
            <div className="p-2 p-md-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10 h-100">
              <small className="text-light opacity-75 d-block mb-1">
                Work Status
              </small>
              <Badge
                bg={student.projectStatus === 'dropped' ? 'danger' : 'success'}
                className="text-uppercase"
              >
                {student.isDelivered
                  ? (isProject ? 'Delivered' : 'Completed')
                  : (student.projectStatus || 'Active')}
              </Badge>
            </div>
          </Col>

          {/* Payment Status */}
          {/* <Col xs={6} md={6} lg={3}>
            <div className="p-2 p-md-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10 h-100">
              <small className="text-light opacity-75 d-block mb-1">
                Payment Status
              </small>
              <Badge
                bg={
                  student.paymentStatus === 'completed' || student.paymentStatus === 'paid'
                    ? 'success'
                    : student.paymentStatus === 'pending'? 'warning'
                    : 'secondary'
                    
                }
                className="text-uppercase"
              >
                {student.paymentStatus || 'Pending'}
              </Badge>
            </div>
          </Col> */}
          {/* Payment Status */}
<Col xs={6} md={6} lg={3}>
  <div className="p-2 p-md-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10 h-100">
    <small className="text-light opacity-75 d-block mb-1">
      Payment Status
    </small>

    <Badge
      bg={
        student.isDelivered ||
        student.paymentStatus === 'completed' ||
        student.paymentStatus === 'paid'
          ? 'success'
          : student.paymentStatus === 'pending'
            ? 'warning'
            : 'secondary'
      }
      className="text-uppercase"
    >
      {student.isDelivered ? 'Completed' : (student.paymentStatus || 'Pending')}
    </Badge>
  </div>
</Col>

          {/* Progress Overview */}
          <Col xs={6} md={6} lg={3}>
            <div className="p-2 p-md-3 rounded border border-secondary border-opacity-50 bg-secondary bg-opacity-10 h-100">
              <small className="text-light opacity-75 d-block mb-1">
                Progress Overview
              </small>

              <div className="d-flex flex-column align-items-start gap-2 mt-2">
                <span className="badge bg-warning text-dark">
                  Student: {student.completionPercentage || 0}%
                </span>

                <span className="badge bg-info text-dark">
                  Staff: {student.staffCompletionPercentage || 0}%
                </span>
              </div>
            </div>
          </Col>
        </Row>

        {/* Section 2: General & Academic Details */}
        <Card className="bg-dark text-white border-secondary">
          <Card.Header className="border-secondary py-2">
            <h6 className="mb-0 fw-bold text-info">
              <i className="bi bi-info-circle me-2"></i>
              General & Academic Details
            </h6>
          </Card.Header>

          <Card.Body>
            <Row className="g-2 g-md-3">

              <Col xs={6} md={6} lg={4}>
                <small className="text-light opacity-75 d-block">
                  Institution
                </small>
                <div className="fw-semibold text-uppercase text-break">
                  {student.institution || 'N/A'}
                </div>
              </Col>

              <Col xs={6} md={6} lg={4}>
                <small className="text-light opacity-75 d-block">
                  College / Qualification
                </small>
                <div className="fw-semibold text-break">
                  {student.college || student.qualification || 'N/A'}
                </div>
              </Col>

              <Col xs={6} md={6} lg={4}>
                <small className="text-light opacity-75 d-block">
                  Department
                </small>
                <div className="fw-semibold text-break">
                  {student.department || 'N/A'}
                </div>
              </Col>

              <Col xs={6} md={6} lg={4}>
                <small className="text-light opacity-75 d-block">
                  Mode of Course
                </small>
                <div className="fw-semibold text-uppercase">
                  {student.modeOfCourse || 'N/A'}
                </div>
              </Col>

              <Col xs={6} md={6} lg={4}>
                <small className="text-light opacity-75 d-block">
                  Date of Joining
                </small>
                <div className="fw-semibold">
                  {student.dateOfJoining
                    ? new Date(student.dateOfJoining).toLocaleDateString('en-GB')
                    : student.createdAt
                      ? new Date(student.createdAt).toLocaleDateString('en-GB')
                      : 'N/A'}
                </div>
              </Col>

              {/* <Col xs={6} md={6} lg={4}> */}
                {/* <small className="text-light opacity-75 d-block">
                  Total Fees
                </small>
                <div className="fw-semibold text-success">
                  ₹{student.fees || 0}
                </div> */}
                
              {/* </Col> */}
             <Col xs={6} md={6} lg={4}>
               {(() => {
                 const fees = Number(student.fees || 0);
                 const totalPaid = Number(student.paymentInfo?.totalPaid || 0);
                 const totalDiscount = Number(student.paymentInfo?.totalDiscount || 0);
             
                //  const paymentPercentage = fees > 0
                //    ? Math.min(100, Math.round(((totalPaid + totalDiscount) / fees) * 100))
                //    : 0;
                const paymentPercentage = student.isDelivered
                 ? 100: fees > 0
                ? Math.min(100, Math.round(((totalPaid + totalDiscount) / fees) * 100)): 0;
             
                 return (
                   <>
                     <small className="text-light opacity-75 d-block">
                       Payment Percentage
                     </small>
             
                     <div className="fw-semibold text-success">
                       {paymentPercentage}%
                     </div>
             
                     <ProgressBar
                       now={paymentPercentage}
                       variant="success"
                       style={{ height: '6px' }}
                       className="mt-2"
                     />
                   </>
                 );
               })()}
              </Col>

              <Col xs={12}>
                <small className="text-light opacity-75 d-block mb-1">
                  Assigned Staff / Team Leads
                </small>

                <div className="d-flex flex-wrap gap-1">
                  {student.assignedStaff && student.assignedStaff.length > 0 ? (
                    student.assignedStaff.map((s, idx) => (
                      <Badge
                        key={idx}
                        bg="info"
                        text="dark"
                        className="px-2 py-1 text-break"
                      >
                        <i className="bi bi-person-fill me-1"></i>
                        {s.staffName}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-muted fst-italic small">
                      Unassigned
                    </span>
                  )}
                </div>
              </Col>
            </Row>

            {/* Project Specific Info */}
            {isProject && (
              <>
                <hr className="border-secondary my-3" />

                <h6 className="mb-3 text-warning fw-bold">
                  <i className="bi bi-folder2-open me-2"></i>
                  Project Specifications
                </h6>

                <Row className="g-2 g-md-3">

                  <Col xs={6} md={6} lg={4}>
                    <small className="text-light opacity-75 d-block">
                      Project Name
                    </small>
                    <div className="fw-bold text-warning text-break">
                      {student.projectName || 'N/A'}
                    </div>
                  </Col>

                  <Col xs={6} md={6} lg={4}>
                    <small className="text-light opacity-75 d-block">
                      Technology Stack
                    </small>
                    <Badge bg="info" text="dark" className="text-break">
                      {student.technology || 'N/A'}
                    </Badge>
                  </Col>

                  <Col xs={6} md={6} lg={4}>
                    <small className="text-light opacity-75 d-block">
                      Project Category
                    </small>
                    <div className="fw-semibold text-uppercase">
                      {student.pcategory || 'CS'}
                    </div>
                  </Col>

                  {student.leaderName && (
                    <Col xs={6} md={6} lg={4}>
                      <small className="text-light opacity-75 d-block">
                        Group Leader
                      </small>
                      <div className="fw-semibold text-break">
                        {student.leaderName}
                      </div>
                    </Col>
                  )}

                  <Col xs={6} md={6} lg={4}>
                    <small className="text-light opacity-75 d-block">
                      Expected Delivery Date
                    </small>
                    <div className="fw-semibold text-warning">
                      {student.expectedDeliveryDate
                        ? new Date(student.expectedDeliveryDate).toLocaleDateString('en-GB')
                        : 'Not Set'}
                    </div>
                  </Col>

                  {student.description && (
                    <Col xs={12}>
                      <small className="text-light opacity-75 d-block">
                        Description
                      </small>
                      <div className="fw-normal small text-slate-300 mt-1 text-break">
                        {student.description}
                      </div>
                    </Col>
                  )}
                </Row>
              </>
            )}

            {/* Internship Specific Info */}
            {!isProject && (
              <>
                <hr className="border-secondary my-3" />

                <h6 className="mb-3 text-primary fw-bold">
                  <i className="bi bi-mortarboard me-2"></i>
                  Internship Specifications
                </h6>

                <Row className="g-2 g-md-3">

                  <Col xs={6} md={6} lg={4}>
                    <small className="text-light opacity-75 d-block">
                      Course / Domain
                    </small>
                    <div className="fw-bold text-primary text-break">
                      {student.course || 'N/A'}
                    </div>
                  </Col>

                  {student.qualification && (
                    <Col xs={6} md={6} lg={4}>
                      <small className="text-light opacity-75 d-block">
                        Qualification
                      </small>
                      <div className="fw-semibold text-break">
                        {student.qualification}
                      </div>
                    </Col>
                  )}

                  {student.preferredDuration && (
                    <Col xs={6} md={6} lg={4}>
                      <small className="text-light opacity-75 d-block">
                        Duration
                      </small>
                      <div className="fw-semibold">
                        {student.preferredDuration}
                      </div>
                    </Col>
                  )}

                  {student.semester && (
                    <Col xs={6} md={6} lg={4}>
                      <small className="text-light opacity-75 d-block">
                        Semester
                      </small>
                      <div className="fw-semibold">
                        {student.semester}
                      </div>
                    </Col>
                  )}
                </Row>
              </>
            )}
          </Card.Body>
        </Card>

        {/* Section 3: Group Members */}
        {isProject && student.groupMembers && student.groupMembers.length > 0 && (
          <Card className="bg-dark text-white border-secondary">
            <Card.Header className="border-secondary py-2">
              <h6 className="mb-0 fw-bold text-warning">
                <i className="bi bi-people me-2"></i>
                Group Members ({student.groupMembers.length})
              </h6>
            </Card.Header>

            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover variant="dark" className="mb-0 small align-middle">
                  <thead>
                    <tr>
                      <th className="border-secondary">Member Name</th>
                      <th className="border-secondary">Email</th>
                      <th className="border-secondary">Phone</th>
                      <th className="border-secondary">Reg Number</th>
                    </tr>
                  </thead>

                  <tbody>
                    {student.groupMembers.map((member, idx) => (
                      <tr key={idx}>
                        <td className="border-secondary fw-semibold">
                          <i className="bi bi-person me-1 text-info"></i>
                          {member.name}
                        </td>
                        <td className="border-secondary">{member.email || 'N/A'}</td>
                        <td className="border-secondary">
                          {member.phone || member.phoneNumber || 'N/A'}
                        </td>
                        <td className="border-secondary">
                          {member.regNumber || 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        )}

        {/* Section 4: Contact Information */}
        <Card className="bg-dark text-white border-secondary">
          <Card.Header className="border-secondary py-2">
            <h6 className="mb-0 fw-bold text-success">
              <i className="bi bi-telephone me-2"></i>
              Contact Information
            </h6>
          </Card.Header>

          <Card.Body>
            <Row className="g-2 g-md-3">

              <Col xs={12} sm={6}>
                <small className="text-light opacity-75 d-block">
                  Phone Number
                </small>
                <div className="fw-semibold text-break">
                  {student.phone ||
                    student.phoneNumber ||
                    student.groupMembers?.[0]?.phone ||
                    'N/A'}
                </div>
              </Col>

              <Col xs={12} sm={6}>
                <small className="text-light opacity-75 d-block">
                  Email Address
                </small>
                <div className="fw-semibold text-break">
                  {student.email || student.groupMembers?.[0]?.email || 'N/A'}
                </div>
              </Col>

              {student.address && (
                <Col xs={12}>
                  <small className="text-light opacity-75 d-block">
                    Address
                  </small>
                  <div className="fw-normal small text-break">
                    {student.address}
                    {student.city ? `, ${student.city}` : ''}
                    {student.district ? `, ${student.district}` : ''}
                    {student.state ? `, ${student.state}` : ''}
                    {student.pincode ? ` - ${student.pincode}` : ''}
                  </div>
                </Col>
              )}
            </Row>
          </Card.Body>
        </Card>

        {/* Section 5: Progress History */}
        <Card className="bg-dark text-white border-secondary">
          <Card.Header className="border-secondary py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">

            <h6 className="mb-0 fw-bold text-info">
              <i className="bi bi-clock-history me-2"></i>
              Progress History
            </h6>
              
            <div className="d-flex flex-wrap align-items-center gap-1">
              <Badge bg="info">
                Student: {student.progressHistory ? student.progressHistory.length : 0}
              </Badge>

              <Badge bg="warning" text="dark">
                Staff: {student.staffProgressHistory ? student.staffProgressHistory.length : 0}
              </Badge>
            </div>
          </Card.Header>
              
          <Card.Body className="p-2">
            <Accordion alwaysOpen className="custom-dark-accordion">

              {/* Student Progress History */}
              <Accordion.Item eventKey="0" className="bg-dark text-white border-secondary mb-2">

                <Accordion.Header>
                  <div className="d-flex flex-wrap justify-content-between align-items-center w-100 me-2 gap-2">

                    <span className="fw-semibold text-info">
                      <i className="bi bi-person me-2"></i>
                      Student Progress History
                    </span>

                    <div className="d-flex flex-wrap align-items-center gap-1 me-2">
                      <Badge
                        bg={student.completionPercentage === 100 ? 'success' : 'warning'}
                        className="text-dark fw-bold"
                      >
                        {student.completionPercentage || 0}%
                      </Badge>

                      <Badge bg="info">
                        {student.progressHistory ? student.progressHistory.length : 0} Update(s)
                      </Badge>
                    </div>
                  </div>
                </Accordion.Header>

                <Accordion.Body className="p-0 bg-dark text-white">

                  {!student.progressHistory || student.progressHistory.length === 0 ? (
                    <div className="text-center py-3 text-muted small">
                      <i className="bi bi-info-circle fs-5 d-block mb-1 opacity-50"></i>
                      No student progress updates recorded yet.
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <Table
                        hover
                        variant="dark"
                        className="mb-0 small align-middle"
                        style={{ tableLayout: 'fixed', width: '100%' }}
                      >
                        <thead>
                          <tr>
                            <th className="border-secondary" style={{ width: '150px' }}>
                              Date & Time
                            </th>
                            <th className="border-secondary text-center" style={{ width: '85px' }}>
                              Progress
                            </th>
                            <th className="border-secondary" style={{width:'200px'}}>Message</th>
                            <th className="border-secondary" style={{ width: '120px' }}>
                              Updated By
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {student.progressHistory.slice().reverse().map((history, idx) => (
                            <tr key={idx}>
                              <td className="border-secondary text-nowrap">
                                {new Date(history.updatedAt || history.date).toLocaleString('en-GB')}
                              </td>

                              <td className="border-secondary text-center">
                                <Badge bg={history.percentage === 100 ? 'success' : 'primary'}>
                                  {history.percentage}%
                                </Badge>
                              </td>

                              <td
                                className="border-secondary"
                                style={{
                                  wordBreak: 'break-word',
                                  overflowWrap: 'anywhere',
                                  whiteSpace: 'pre-wrap',
                                  lineHeight: '1.4'
                                }}
                              >
                                {history.message}
                              </td>

                              <td className="border-secondary text-info text-nowrap">
                                {history.updatedBy || 'Student'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                     </div>
                  )}
                </Accordion.Body>
              </Accordion.Item>

              {/* Staff Progress History */}
              <Accordion.Item eventKey="1" className="bg-dark text-white border-secondary">

                <Accordion.Header>
                  <div className="d-flex flex-wrap justify-content-between align-items-center w-100 me-2 gap-2">

                    <span className="fw-semibold text-warning">
                      <i className="bi bi-person-workspace me-2"></i>
                      Staff Progress History
                    </span>

                    <div className="d-flex flex-wrap align-items-center gap-1 me-2">
                      <Badge
                        bg={student.staffCompletionPercentage === 100 ? 'success' : 'info'}
                        className="text-dark fw-bold"
                      >
                        {student.staffCompletionPercentage || 0}%
                      </Badge>

                      <Badge bg="warning" text="dark">
                        {student.staffProgressHistory ? student.staffProgressHistory.length : 0} Update(s)
                      </Badge>
                    </div>
                  </div>
                </Accordion.Header>

                <Accordion.Body className="p-0 bg-dark text-white">

                  {!student.staffProgressHistory || student.staffProgressHistory.length === 0 ? (
                    <div className="text-center py-3 text-muted small">
                      <i className="bi bi-info-circle fs-5 d-block mb-1 opacity-50"></i>
                      No staff progress updates recorded yet.
                    </div>
                  ) : (
                    <div className="table-responsive">
                      <Table
                        hover
                        variant="dark"
                        className="mb-0 small align-middle"
                        style={{ tableLayout: 'fixed', width: '100%' }}
                      >
                        <thead>
                          <tr>
                            <th className="border-secondary" style={{ width: '150px' }}>
                              Date & Time
                            </th>
                            <th className="border-secondary text-center" style={{ width: '85px' }}>
                              Progress
                            </th>
                            <th className="border-secondary"style={{width:'200px'}}>Message</th>
                            <th className="border-secondary" style={{ width: '120px' }}>
                              Updated By
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {student.staffProgressHistory.slice().reverse().map((history, idx) => (
                            <tr key={idx}>
                              <td className="border-secondary text-nowrap">
                                {new Date(history.updatedAt || history.date).toLocaleString('en-GB')}
                              </td>

                              <td className="border-secondary text-center">
                                <Badge bg={history.percentage === 100 ? 'success' : 'info'}>
                                  {history.percentage}%
                                </Badge>
                              </td>

                              <td
                                className="border-secondary"
                                style={{
                                  wordBreak: 'break-word',
                                  overflowWrap: 'anywhere',
                                  whiteSpace: 'pre-wrap',
                                  lineHeight: '1.4'
                                }}
                              >
                                {history.message}
                              </td>

                              <td className="border-secondary text-warning text-nowrap">
                                {history.updatedBy || 'Staff'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </div>
                  )}
                </Accordion.Body>
              </Accordion.Item>

            </Accordion>
          </Card.Body>
        </Card>

      </div>
    );
  })()}
          </Modal.Body>

        <Modal.Footer className="border-secondary py-2">
          <Button variant="secondary" size="sm" onClick={() => setShowDetailsModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

    </Container>
  );
};


export default Adminstudent;