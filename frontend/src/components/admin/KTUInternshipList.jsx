import React, { useState, useMemo } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Badge, ProgressBar, Dropdown } from 'react-bootstrap';
import * as XLSX from 'xlsx';
import api, { fetcher } from '../../api';
import useSWR from 'swr';
import { useTheme } from '../../context/ThemeContext';

const KTUInternshipList = () => {
  // Fetch up to 1000 registrations for comprehensive client-side filtering & export
  const { data, mutate, isLoading } = useSWR('/ktu/registrations?limit=1000', fetcher);
  const students = data?.registrations || [];

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCollege, setSelectedCollege] = useState('all');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedSemester, setSelectedSemester] = useState('all');
  const [selectedBatch, setSelectedBatch] = useState('all');
  const [selectedOption, setSelectedOption] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedStudentForDetails, setSelectedStudentForDetails] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editData, setEditData] = useState({
    registrationStatus: 'pending',
    fees: 0,
    course: '',
    modeOfCourse: '',
    academicYear: '',
    internshipOption: '',
    semester: '',
    department: '',
    college: ''
  });

  const fetchKTUStudents = () => mutate();

  const handleRefresh = () => {
  window.location.reload();
};

  // Dynamic filter dropdown options
  const uniqueColleges = useMemo(() => {
    const set = new Set(students.map(s => s.college).filter(Boolean));
    return Array.from(set).sort();
  }, [students]);

  const uniqueDepartments = useMemo(() => {
    const set = new Set(students.map(s => s.department).filter(Boolean));
    return Array.from(set).sort();
  }, [students]);

  const uniqueSemesters = useMemo(() => {
    const set = new Set(students.map(s => s.semester).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }, [students]);

  const uniqueBatches = useMemo(() => {
    const set = new Set();
    students.forEach(s => {
      // 1. Explicit batch / academicYear if entered
      const b = (s.academicYear || s.batchYear || '').trim();
      if (b) {
        set.add(b);
      } else if (s.preferredDate) {
        // 2. Fallback to year from preferredDate in the table
        const d = new Date(s.preferredDate);
        if (!isNaN(d.getTime())) {
          set.add(String(d.getFullYear()));
        }
      } else if (s.dateOfJoining) {
        const d = new Date(s.dateOfJoining);
        if (!isNaN(d.getTime())) {
          set.add(String(d.getFullYear()));
        }
      } else if (s.createdAt) {
        const d = new Date(s.createdAt);
        if (!isNaN(d.getTime())) {
          set.add(String(d.getFullYear()));
        }
      }
    });
    return Array.from(set).sort().reverse();
  }, [students]);

  const uniqueOptions = useMemo(() => {
    const set = new Set(['FYUG', 'B.Tech', 'KTU', 'IV', 'Diploma']);
    students.forEach(s => {
      if (s.internshipOption) set.add(s.internshipOption);
    });
    return Array.from(set);
  }, [students]);

  // Comprehensive filtered list
  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      // 1. Search term match
      if (searchTerm.trim()) {
        const term = searchTerm.trim().toLowerCase();
        const batch = (student.academicYear || student.batchYear || '').toLowerCase();
        const matches =
          student.name?.toLowerCase().includes(term) ||
          student.college?.toLowerCase().includes(term) ||
          student.department?.toLowerCase().includes(term) ||
          student.semester?.toLowerCase().includes(term) ||
          batch.includes(term) ||
          student.gender?.toLowerCase().includes(term) ||
          student.examRegistrationNumber?.toLowerCase().includes(term) ||
          student.technologyPreferred?.toLowerCase().includes(term) ||
          student.course?.toLowerCase().includes(term) ||
          student.internshipOption?.toLowerCase().includes(term) ||
          student.formId?.toLowerCase().includes(term) ||
          student.phone?.toLowerCase().includes(term) ||
          student.email?.toLowerCase().includes(term);
        if (!matches) return false;
      }

      // 2. College filter
      if (selectedCollege !== 'all') {
        if ((student.college || '').toLowerCase() !== selectedCollege.toLowerCase()) {
          return false;
        }
      }

      // 3. Department filter
      if (selectedDepartment !== 'all') {
        if ((student.department || '').toLowerCase() !== selectedDepartment.toLowerCase()) {
          return false;
        }
      }

      // 4. Semester filter
      if (selectedSemester !== 'all') {
        if ((student.semester || '').toLowerCase() !== selectedSemester.toLowerCase()) {
          return false;
        }
      }

      // 5. Batch / Academic Year / Date filter (supports manual typing e.g. 2025-2030 or selection)
      if (selectedBatch && selectedBatch !== 'all' && selectedBatch.trim() !== '') {
        const query = selectedBatch.trim().toLowerCase();
        const studentBatch = (student.academicYear || student.batchYear || '').trim().toLowerCase();
        
        const dateValues = [];
        if (student.preferredDate) {
          const d = new Date(student.preferredDate);
          if (!isNaN(d.getTime())) {
            dateValues.push(String(d.getFullYear()));
            dateValues.push(d.toLocaleDateString('en-GB'));
            dateValues.push(d.toISOString().split('T')[0]);
          }
        }
        if (student.dateOfJoining) {
          const d = new Date(student.dateOfJoining);
          if (!isNaN(d.getTime())) {
            dateValues.push(String(d.getFullYear()));
          }
        }
        if (student.createdAt) {
          const d = new Date(student.createdAt);
          if (!isNaN(d.getTime())) {
            dateValues.push(String(d.getFullYear()));
          }
        }

        const matchesBatch =
          studentBatch.includes(query) ||
          dateValues.some(val => val.toLowerCase().includes(query)) ||
          (student.formId || '').toLowerCase().includes(query);

        if (!matchesBatch) {
          return false;
        }
      }

      // 6. Internship Option filter
      if (selectedOption !== 'all') {
        if ((student.internshipOption || '').toLowerCase() !== selectedOption.toLowerCase()) {
          return false;
        }
      }

      // 7. Status filter
      if (statusFilter !== 'all') {
        if ((student.registrationStatus || 'pending').toLowerCase() !== statusFilter.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [students, searchTerm, selectedCollege, selectedDepartment, selectedSemester, selectedBatch, selectedOption, statusFilter]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedCollege !== 'all' ||
    selectedDepartment !== 'all' ||
    selectedSemester !== 'all' ||
    (selectedBatch !== 'all' && selectedBatch.trim() !== '') ||
    selectedOption !== 'all' ||
    statusFilter !== 'all';

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedCollege('all');
    setSelectedDepartment('all');
    setSelectedSemester('all');
    setSelectedBatch('all');
    setSelectedOption('all');
    setStatusFilter('all');
  };

  // Excel Export Handler
  const handleExportExcel = () => {
    if (!filteredStudents.length) {
      alert('No student records found to export with the current filters.');
      return;
    }

    const excelRows = filteredStudents.map((s, index) => ({
      'Sl No': index + 1,
      'Form ID': s.formId || 'N/A',
      'Student Name': s.name || 'N/A',
      'Exam Reg No': s.examRegistrationNumber || 'N/A',
      'College': s.college || 'N/A',
      'Department': s.department || 'N/A',
      'Semester': s.semester || 'N/A',
      'Academic / Batch Year': s.academicYear || s.batchYear || (s.preferredDate ? new Date(s.preferredDate).getFullYear().toString() : 'N/A'),
      'Option': s.internshipOption || 'N/A',
      'Preferred Technology': s.technologyPreferred || s.course || 'N/A',
      'Mobile No': s.phone || s.phoneNumber || 'N/A',
      'Email Address': s.email || 'N/A',
      'Gender': s.gender ? (s.gender.charAt(0).toUpperCase() + s.gender.slice(1)) : 'N/A',
      'Preferred Date': s.preferredDate ? new Date(s.preferredDate).toLocaleDateString('en-GB') : 'N/A',
      'Status': (s.registrationStatus || 'pending').toUpperCase(),
      'Fees (₹)': s.fees || 0,
      'Registration Date': s.createdAt ? new Date(s.createdAt).toLocaleDateString('en-GB') : 'N/A',
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelRows);

    // Auto-fit column widths
    worksheet['!cols'] = [
      { wch: 7 },   // Sl No
      { wch: 16 },  // Form ID
      { wch: 22 },  // Student Name
      { wch: 16 },  // Exam Reg No
      { wch: 28 },  // College
      { wch: 26 },  // Department
      { wch: 10 },  // Semester
      { wch: 22 },  // Academic / Batch Year
      { wch: 14 },  // Option
      { wch: 30 },  // Technology
      { wch: 15 },  // Mobile
      { wch: 26 },  // Email
      { wch: 12 },  // Gender
      { wch: 15 },  // Preferred Date
      { wch: 12 },  // Status
      { wch: 10 },  // Fees
      { wch: 16 },  // Registration Date
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');

    // Dynamic filename based on applied filters
    const dateStr = new Date().toISOString().split('T')[0];
    const nameParts = ['Students'];
    if (selectedOption !== 'all') nameParts.push(selectedOption.replace(/[^a-zA-Z0-9]/g, '_'));
    if (selectedBatch !== 'all') nameParts.push(selectedBatch.replace(/[^a-zA-Z0-9]/g, '_'));
    if (selectedSemester !== 'all') nameParts.push(selectedSemester.replace(/[^a-zA-Z0-9]/g, '_'));
    if (selectedCollege !== 'all') nameParts.push(selectedCollege.slice(0, 15).replace(/[^a-zA-Z0-9]/g, '_'));
    nameParts.push(dateStr);

    XLSX.writeFile(workbook, `${nameParts.join('_')}.xlsx`);
  };

  const handleViewDetails = (student) => {
    setSelectedStudentForDetails(student);
    setShowDetailsModal(true);
  };

  const handleEditClick = (student) => {
    setSelectedStudent(student);
    setEditData({
      registrationStatus: student.registrationStatus || 'pending',
      fees: student.fees || 0,
      course: student.course || student.technologyPreferred || '',
      modeOfCourse: student.modeOfCourse || '',
      academicYear: student.academicYear || student.batchYear || '',
      internshipOption: student.internshipOption || 'FYUG',
      semester: student.semester || '',
      department: student.department || '',
      college: student.college || ''
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedStudent) return;
    try {
      const payload = {
        registrationStatus: editData.registrationStatus,
        fees: Number(editData.fees),
        course: editData.course,
        modeOfCourse: editData.modeOfCourse,
        academicYear: editData.academicYear,
        batchYear: editData.academicYear,
        internshipOption: editData.internshipOption,
        semester: editData.semester,
        department: editData.department,
        college: editData.college
      };
      await api.put(`/registrations/${selectedStudent._id}`, payload);
      alert('Details updated successfully!');
      setShowEditModal(false);
      setSelectedStudent(null);
      fetchKTUStudents();
    } catch (error) {
      console.error('Error updating KTU student details:', error);
      alert('Failed to update details');
    }
  };

  const getOptionBadge = (option) => {
    switch ((option || '').toUpperCase()) {
      case 'FYUG':
        return <Badge bg="primary">{option}</Badge>;
      case 'B.TECH':
        return <Badge bg="info" text="dark">{option}</Badge>;
      case 'KTU':
        return <Badge bg="success">{option}</Badge>;
      case 'IV':
        return <Badge bg="warning" text="dark">IV</Badge>;
      case 'DIPLOMA':
        return <Badge bg="secondary">{option}</Badge>;
      default:
        return <Badge bg="info">{option || 'N/A'}</Badge>;
    }
  };

  const MobileStudentCard = ({ student }) => (
    <Card 
      className="bg-dark text-white mb-2 border-secondary"
      style={{ cursor: 'pointer' }}
      onClick={() => handleViewDetails(student)}
    >
      <Card.Body className="p-2 p-sm-3">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div className="d-flex align-items-center flex-grow-1 me-2" style={{minWidth: 0}}>
            <div 
              className="rounded-circle d-flex align-items-center justify-content-center me-2 flex-shrink-0"
              style={{ width: '36px', height: '36px', background: 'rgba(255,255,255,0.1)', fontSize: '0.875rem' }}
            >
              <i className="bi bi-person-fill"></i>
            </div>
            <div className="flex-grow-1" style={{minWidth: 0}}>
              <h6 className="mb-0 fw-bold text-truncate small capitalize">{student.name}</h6>
              <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.7rem'}}>
                {student.formId} | Reg No: {student.examRegistrationNumber || 'N/A'}
              </small>
            </div>
          </div>
          <div className="flex-shrink-0">
            {getOptionBadge(student.internshipOption)}
          </div>
        </div>

        <div className="mb-2">
          <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Technology / Domain:</small>
          <div className="fw-bold text-truncate" style={{fontSize: '0.8rem'}}>{student.technologyPreferred || student.course || 'N/A'}</div>
        </div>

        <div className="row g-1 mb-2 mx-0">
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>College</small>
            <div className="text-truncate capitalize" style={{fontSize: '0.75rem'}}>{student.college || 'N/A'}</div>
          </Col>
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Batch / Sem</small>
            <div className="text-truncate" style={{fontSize: '0.75rem'}}>
              {student.academicYear || student.batchYear || (student.preferredDate ? new Date(student.preferredDate).getFullYear().toString() : 'N/A')} {student.semester ? `(${student.semester})` : ''}
            </div>
          </Col>
        </div>

        <div className="row g-1 mx-0 pt-1 border-top border-secondary border-opacity-25">
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Department</small>
            <div className="text-truncate capitalize" style={{fontSize: '0.75rem'}}>{student.department || 'N/A'}</div>
          </Col>
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Contact</small>
            <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.phone || student.phoneNumber || 'N/A'}</div>
          </Col>
        </div>
      </Card.Body>
    </Card>
  );

  const DesktopTableRow = ({ student }) => (
    <tr className="align-middle cursor-pointer" style={{ cursor: 'pointer' }} onClick={() => handleViewDetails(student)}>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
        <code className="small">{student.formId}</code>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)', maxWidth: '200px'}}>
        <div className="d-flex align-items-center">
          <div className="rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0" style={{ width: '36px', height: '36px', background: 'rgba(255,255,255,0.1)', fontSize: '0.875rem' }}>
            <i className={`bi ${student.gender === 'female' ? 'bi-gender-female text-danger' : student.gender === 'male' ? 'bi-gender-male text-primary' : 'bi-person-fill'}`}></i>
          </div>
          <div className="min-w-0" style={{maxWidth: '160px'}}>
            <div className="fw-bold text-truncate small capitalize" title={student.name || ""}>{student.name}</div>
            <small className="text-light opacity-75 d-none d-md-block text-truncate" style={{fontSize: '0.7rem'}} title={student.examRegistrationNumber || student.regNumber || 'N/A'}>
              {student.examRegistrationNumber || student.regNumber || 'N/A'}
            </small>
          </div>
        </div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
        <div className="text-truncate capitalize" style={{maxWidth: '140px'}} title={student.college || 'N/A'}>{student.college || 'N/A'}</div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
        {getOptionBadge(student.internshipOption)}
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-md-table-cell">
        <div className="fw-semibold small">
          {student.academicYear || student.batchYear || (student.preferredDate ? new Date(student.preferredDate).getFullYear().toString() : 'N/A')}
        </div>
        {student.semester && <small className="badge bg-secondary opacity-75" style={{fontSize: '0.65rem'}}>{student.semester}</small>}
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
        <div className="text-truncate small" style={{maxWidth: '140px'}}>{student.technologyPreferred || student.course || 'N/A'}</div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-md-table-cell">
        <div className="small text-truncate" style={{maxWidth: '130px'}}>{student.phone || student.phoneNumber || 'N/A'}</div>
        {student.email && <small className="text-light opacity-75 d-block text-truncate" style={{fontSize: '0.7rem', maxWidth: '130px'}}>{student.email}</small>}
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
        <div className="text-truncate small capitalize" style={{maxWidth: '120px'}} title={student.department || 'N/A'}>{student.department || 'N/A'}</div>
      </td>
    </tr>
  );

  return (
    <Container fluid className="py-2">
      {/* Top Header */}
      <Row className="mb-2 mb-md-3">
        <Col>
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
            <div className="text-center text-sm-start">
              <h2 className="text-white mb-1 fs-5 fs-sm-4 fs-md-3">Internship Registrations</h2>
              <p className="text-light mb-0 d-none d-md-block small">Manage and filter internship registrations from website</p>
            </div>
            <div className='d-flex gap-2 w-100 w-sm-auto justify-content-sm-end flex-wrap'>
              <Button 
                variant="success" 
                size="sm" 
                className="d-flex align-items-center shadow-sm fw-semibold" 
                onClick={handleExportExcel}
                disabled={filteredStudents.length === 0}
                title="Download filtered students as Excel (.xlsx)"
              >
                <i className="bi bi-file-earmark-excel-fill pe-1 pe-sm-2"></i>
                <span>Export to Excel ({filteredStudents.length})</span>
              </Button>
              <Button 
                variant="outline-light" 
                className="bg-transparent border-white text-white d-flex align-items-center" 
                // onClick={fetchKTUStudents} 
                onClick={handleRefresh}
                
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
      <Row className="mb-3 g-2 g-md-3">
        <Col xs={6} sm={4}>
          <Card className="bg-dark text-white h-100" style={{border: '1px solid rgba(255,255,255,0.1)'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">{students.length}</h4>
                  <small className="text-light opacity-75" style={{fontSize: '0.75rem'}}>Total Registrations</small>
                </div>
                <i className="bi bi-people text-primary fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={4}>
          <Card className="bg-dark text-white h-100" style={{border: '1px solid rgba(255,255,255,0.1)'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {uniqueColleges.length}
                  </h4>
                  <small className="text-light opacity-75" style={{fontSize: '0.75rem'}}>Unique Colleges</small>
                </div>
                <i className="bi bi-building text-success fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={12} sm={4}>
          <Card className="bg-dark text-white h-100" style={{border: '1px solid rgba(255,255,255,0.1)'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {new Set(students.map(s => s.technologyPreferred).filter(Boolean)).size}
                  </h4>
                  <small className="text-light opacity-75" style={{fontSize: '0.75rem'}}>Technologies</small>
                </div>
                <i className="bi bi-cpu text-info fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Filter Section */}
      <Card className="bg-dark text-white mb-3 border-secondary border-opacity-50 shadow-sm">
        <Card.Body className="p-3">
          {/* Row 1: Search & Quick Reset */}
    
<Row className="g-2 mb-2 align-items-center">

  {/* Search */}
  <Col xs={8} md={6}>
   
  </Col>

  {/* Student Count & Reset */}
  <Col xs={4} md={6}
    className="d-flex justify-content-end align-items-center gap-2">

    <span className="small text-light opacity-75 text-nowrap"
      style={{ fontSize: '11px' }}>
      Showing <strong className="text-white">
        {filteredStudents.length}
      </strong> of {students.length}
    </span>

    {hasActiveFilters && (
      <Button
        variant="outline-danger"
        size="sm"
        onClick={handleResetFilters}
        className="py-0 px-2 d-flex align-items-center gap-1"
        style={{ fontSize: '0.75rem' }}
      >
        <i className="bi bi-arrow-counterclockwise"></i>
        <span className="d-none d-md-inline">Reset Filters</span>
      </Button>
    )}
  </Col>

</Row>


          {/* Row 2: Comprehensive Dropdown Filters */}
          <Row className="g-3 align-items-end">
            <Col xs={12} sm={6} md={4} lg={4} xl={2}>
            <div>  <InputGroup size="sm">
      <InputGroup.Text className="bg-dark text-light border-secondary">
        <i className="bi bi-search"></i>
      </InputGroup.Text>

      <Form.Control
        type="text"
        placeholder="Search name, college, dept, phone, reg no, form id..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="bg-dark text-white border-secondary"
        style={{ fontSize: '0.85rem', minWidth: 0 }}
      />

      {searchTerm && (
        <Button
          variant="outline-secondary"
          size="sm"
          className="border-secondary text-light"
          onClick={() => setSearchTerm('')}
        >
          <i className="bi bi-x"></i>
        </Button>
      )}
    </InputGroup></div>
            </Col>
           
          
            {/* Option */}
            <Col xs={12} sm={6} md={4} lg={4} xl={2}>
              <Form.Group style={{ minWidth: 0, width: "100%" }}>
                <Form.Label className="filter-label">
                  <i className="bi bi-tag text-primary me-1"></i>
                  Option
                </Form.Label>
          
                <Dropdown className="w-100">
                  <Dropdown.Toggle
                    size="sm"
                    variant={isLight ? "light" : "dark"}
                    className="filter-toggle w-100"
                    style={{
                      minWidth: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "6px"
                    }}
                  >
                    <span style={{
                      flex: 1,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      textAlign: "center"
                    }}>
                      {selectedOption === "all" ? "All Options" : selectedOption}
                    </span>
                  </Dropdown.Toggle>
          
                  <Dropdown.Menu
                    data-bs-theme={isLight ? "light" : "dark"}
                    style={{
                      width: "max(100%, min(220px, 85vw))",
                      minWidth: 0,
                      maxWidth: "calc(100vw - 24px)",
                      maxHeight: "min(45vh, 300px)",
                      overflowY: "auto",
                      overflowX: "hidden",
                      padding: "5px",
                      borderRadius: "10px",
                      boxSizing: "border-box"
                    }}
                  >
                    <Dropdown.Item
                      active={selectedOption === "all"}
                      onClick={() => setSelectedOption("all")}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "11px 12px",
                        borderRadius: "6px",
                        fontWeight: 600
                      }}
                    >
                      All Options
                      {selectedOption === "all" && (
                        <i className="bi bi-check-circle-fill text-success"></i>
                      )}
                    </Dropdown.Item>
          
                    <Dropdown.Divider />
          
                    {uniqueOptions.map((opt) => (
                      <Dropdown.Item
                        key={opt}
                        active={selectedOption === opt}
                        onClick={() => setSelectedOption(opt)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                          whiteSpace: "normal",
                          overflowWrap: "anywhere",
                          padding: "11px 12px",
                          minHeight: "44px",
                          borderRadius: "6px",
                          fontSize: "14px",
                          lineHeight: 1.4
                        }}
                      >
                        <span style={{ flex: 1, minWidth: 0 }}>{opt}</span>
                        {selectedOption === opt && (
                          <i
                            className="bi bi-check-circle-fill text-success"
                            style={{ flexShrink: 0 }}
                          ></i>
                        )}
                      </Dropdown.Item>
                    ))}
                  </Dropdown.Menu>
                </Dropdown>
              </Form.Group>
            </Col>
          
            {/* Batch / Year */}
            <Col xs={12} sm={6} md={4} lg={4} xl={2}>
              <Form.Group style={{ minWidth: 0, width: "100%" }}>
                <Form.Label className="filter-label">
                  <i className="bi bi-calendar3 text-warning me-1"></i>
                  Batch / Year
                </Form.Label>
          
                <InputGroup size="sm">
                  <Form.Control
                    type="text"
                    placeholder="Select batch..."
                    value={selectedBatch === "all" ? "" : selectedBatch}
                    onChange={(e) => setSelectedBatch(e.target.value || "all")}
                    list="batch-filter-datalist"
                    className="filter-input"
                    style={{ minWidth: 0 }}
                  />
          
                  <datalist id="batch-filter-datalist">
                    {uniqueBatches.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
          
                  <Dropdown align="end">
                    <Dropdown.Toggle
                      variant={isLight ? "outline-secondary" : "outline-secondary"}
                      size="sm"
                      className="border-secondary px-2"
                      id="batch-dropdown-toggle"
                      title="Select batch from table records"
                    />
          
                    <Dropdown.Menu
                      data-bs-theme={isLight ? "light" : "dark"}
                      style={{
                        maxHeight: "min(45vh, 280px)",
                        overflowY: "auto",
                        overflowX: "hidden",
                        minWidth: "170px",
                        maxWidth: "calc(100vw - 24px)",
                        borderRadius: "10px",
                        padding: "5px"
                      }}
                    >
                      <Dropdown.Item
                        active={selectedBatch === "all" || !selectedBatch}
                        onClick={() => setSelectedBatch("all")}
                        style={{ padding: "10px 12px" }}
                      >
                        All Batches
                        {(selectedBatch === "all" || !selectedBatch) && (
                          <i className="bi bi-check-circle-fill text-success ms-2"></i>
                        )}
                      </Dropdown.Item>
          
                      <Dropdown.Divider />
          
                      {uniqueBatches.length === 0 ? (
                        <Dropdown.Item disabled className="text-muted small">
                          No batches found in table
                        </Dropdown.Item>
                      ) : (
                        uniqueBatches.map((b) => (
                          <Dropdown.Item
                            key={b}
                            active={selectedBatch === b}
                            onClick={() => setSelectedBatch(b)}
                            style={{
                              padding: "10px 12px",
                              whiteSpace: "normal",
                              overflowWrap: "anywhere"
                            }}
                          >
                            <span>{b}</span>
                            {selectedBatch === b && (
                              <i className="bi bi-check-circle-fill text-success ms-2"></i>
                            )}
                          </Dropdown.Item>
                        ))
                      )}
                    </Dropdown.Menu>
                  </Dropdown>
                </InputGroup>
              </Form.Group>
            </Col>
          
            {/* Semester */}
            <Col xs={12} sm={6} md={4} lg={4} xl={2}>
              <Form.Group style={{ minWidth: 0, width: "100%" }}>
                <Form.Label className="filter-label">
                  <i className="bi bi-mortarboard text-info me-1"></i>
                  Semester
                </Form.Label>
          
                <Dropdown className="w-100">
                  <Dropdown.Toggle
                    size="sm"
                    variant={isLight ? "light" : "dark"}
                    className="filter-toggle w-100"
                    style={{
                      minWidth: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "6px"
                    }}
                  >
                    <span style={{
                      flex: 1,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      textAlign: "center"
                    }}>
                      {selectedSemester === "all" ? "All Semesters" : selectedSemester}
                    </span>
                  </Dropdown.Toggle>
          
                  <Dropdown.Menu
                    data-bs-theme={isLight ? "light" : "dark"}
                    style={{
                      width: "max(100%, 170px)",
                      maxWidth: "calc(100vw - 24px)",
                      maxHeight: "min(45vh, 300px)",
                      overflowY: "auto",
                      overflowX: "hidden",
                      padding: "5px",
                      borderRadius: "10px",
                      boxSizing: "border-box"
                    }}
                  >
                    <Dropdown.Item
                      active={selectedSemester === "all"}
                      onClick={() => setSelectedSemester("all")}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "11px 12px",
                        borderRadius: "6px",
                        fontWeight: 600
                      }}
                    >
                      All Semesters
                      {selectedSemester === "all" && (
                        <i className="bi bi-check-circle-fill text-success"></i>
                      )}
                    </Dropdown.Item>
          
                    <Dropdown.Divider />
          
                    {uniqueSemesters.map((sem) => (
                      <Dropdown.Item
                        key={sem}
                        active={selectedSemester === sem}
                        onClick={() => setSelectedSemester(sem)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                          whiteSpace: "normal",
                          padding: "11px 12px",
                          minHeight: "44px",
                          borderRadius: "6px",
                          fontSize: "14px",
                          lineHeight: 1.4
                        }}
                      >
                        <span style={{ flex: 1, minWidth: 0 }}>{sem}</span>
          
                        {selectedSemester === sem && (
                          <i
                            className="bi bi-check-circle-fill text-success"
                            style={{ flexShrink: 0 }}
                          ></i>
                        )}
                      </Dropdown.Item>
                    ))}
                  </Dropdown.Menu>
                </Dropdown>
              </Form.Group>
            </Col>
          
            {/* College */}
            <Col xs={12} sm={6} md={4} lg={4} xl={2}>
              <Form.Group style={{ minWidth: 0, width: "100%" }}>
                <Form.Label className="filter-label">
                  <i className="bi bi-building text-success me-1"></i>
                  College
                  <span className="ms-1 opacity-75">
                    ({uniqueColleges.length})
                  </span>
                </Form.Label>
          
                <Dropdown className="w-100">
                  <Dropdown.Toggle
                    size="sm"
                    variant={isLight ? "light" : "dark"}
                    className="filter-toggle w-100"
                    style={{
                      minWidth: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      overflow: "hidden"
                    }}
                  >
                    <span style={{
                      flex: 1,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      textAlign: "center"
                    }}>
                      {selectedCollege === "all" ? "All Colleges" : selectedCollege}
                    </span>
                  </Dropdown.Toggle>
          
                  <Dropdown.Menu
                    data-bs-theme={isLight ? "light" : "dark"}
                    style={{
                      width: "max(100%, min(300px, 85vw))",
                      minWidth: 0,
                      maxWidth: "calc(100vw - 24px)",
                      maxHeight: "min(45vh, 300px)",
                      overflowY: "auto",
                      overflowX: "hidden",
                      padding: "5px",
                      borderRadius: "10px",
                      boxSizing: "border-box"
                    }}
                  >
                    <Dropdown.Item
                      active={selectedCollege === "all"}
                      onClick={() => setSelectedCollege("all")}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        whiteSpace: "normal",
                        padding: "11px 12px",
                        borderRadius: "6px",
                        fontSize: "14px",
                        fontWeight: 600
                      }}
                    >
                      <span>All Colleges ({uniqueColleges.length})</span>
                      {selectedCollege === "all" && (
                        <i className="bi bi-check-circle-fill text-success"></i>
                      )}
                    </Dropdown.Item>
          
                    <Dropdown.Divider />
          
                    {uniqueColleges.map((c) => (
                      <Dropdown.Item
                        key={c}
                        active={selectedCollege === c}
                        onClick={() => setSelectedCollege(c)}
                        title={c}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                          whiteSpace: "normal",
                          overflowWrap: "anywhere",
                          padding: "11px 12px",
                          minHeight: "44px",
                          borderRadius: "6px",
                          fontSize: "14px",
                          lineHeight: 1.4,
                          fontWeight: selectedCollege === c ? 600 : 500,
                          boxSizing: "border-box"
                        }}
                      >
                        <span style={{ flex: 1, minWidth: 0 }}>{c}</span>
          
                        {selectedCollege === c && (
                          <i
                            className="bi bi-check-circle-fill text-success"
                            style={{ flexShrink: 0 }}
                          ></i>
                        )}
                      </Dropdown.Item>
                    ))}
                  </Dropdown.Menu>
                </Dropdown>
              </Form.Group>
            </Col>
          
            {/* Department */}
            <Col xs={12} sm={6} md={4} lg={4} xl={2}>
              <Form.Group style={{ minWidth: 0, width: "100%" }}>
                <Form.Label className="filter-label">
                  <i className="bi bi-diagram-3 text-danger me-1"></i>
                  Department
                  <span className="ms-1 opacity-75">
                    ({uniqueDepartments.length})
                  </span>
                </Form.Label>
          
                <Dropdown className="w-100">
                  <Dropdown.Toggle
                    size="sm"
                    variant={isLight ? "light" : "dark"}
                    className="filter-toggle w-100"
                    style={{
                      minWidth: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px",
                      overflow: "hidden"
                    }}
                  >
                    <span style={{
                      flex: 1,
                      minWidth: 0,
                      textAlign: "center",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap"
                    }}>
                      {selectedDepartment === "all"
                        ? "All Departments"
                        : selectedDepartment}
                    </span>
                  </Dropdown.Toggle>
          
                  <Dropdown.Menu
                    data-bs-theme={isLight ? "light" : "dark"}
                    style={{
                      width: "max(100%, min(280px, 85vw))",
                      minWidth: 0,
                      maxWidth: "calc(100vw - 24px)",
                      maxHeight: "min(45vh, 300px)",
                      overflowY: "auto",
                      overflowX: "hidden",
                      padding: "5px",
                      borderRadius: "10px",
                      boxSizing: "border-box"
                    }}
                  >
                    <Dropdown.Item
                      active={selectedDepartment === "all"}
                      onClick={() => setSelectedDepartment("all")}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        padding: "11px 12px",
                        borderRadius: "6px",
                        fontSize: "14px",
                        fontWeight: 600
                      }}
                    >
                      <span>All Departments ({uniqueDepartments.length})</span>
                      {selectedDepartment === "all" && (
                        <i className="bi bi-check-circle-fill text-success"></i>
                      )}
                    </Dropdown.Item>
          
                    <Dropdown.Divider />
          
                    {uniqueDepartments.map((d) => (
                      <Dropdown.Item
                        key={d}
                        active={selectedDepartment === d}
                        onClick={() => setSelectedDepartment(d)}
                        title={d}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                          whiteSpace: "normal",
                          overflowWrap: "anywhere",
                          padding: "11px 12px",
                          minHeight: "44px",
                          borderRadius: "6px",
                          fontSize: "14px",
                          lineHeight: 1.4,
                          fontWeight: selectedDepartment === d ? 600 : 500,
                          boxSizing: "border-box"
                        }}
                      >
                        <span style={{ flex: 1, minWidth: 0 }}>{d}</span>
          
                        {selectedDepartment === d && (
                          <i
                            className="bi bi-check-circle-fill text-success"
                            style={{ flexShrink: 0 }}
                          ></i>
                        )}
                      </Dropdown.Item>
                    ))}
                  </Dropdown.Menu>
                </Dropdown>
              </Form.Group>
            </Col>
          
          </Row>

          {/* Active Filter Badges */}
          {hasActiveFilters && (
            <div className="d-flex flex-wrap align-items-center gap-1 mt-2 pt-2 border-top border-secondary border-opacity-25">
              <span className="small text-light opacity-60 me-1" style={{ fontSize: '0.72rem' }}>Active filters:</span>
              {selectedOption !== 'all' && (
                <Badge bg="primary" className="cursor-pointer" onClick={() => setSelectedOption('all')}>
                  Option: {selectedOption} <i className="bi bi-x"></i>
                </Badge>
              )}
              {selectedBatch !== 'all' && selectedBatch.trim() !== '' && (
                <Badge bg="warning" text="dark" className="cursor-pointer" onClick={() => setSelectedBatch('all')}>
                  Batch / Year: {selectedBatch} <i className="bi bi-x"></i>
                </Badge>
              )}
              {selectedSemester !== 'all' && (
                <Badge bg="info" text="dark" className="cursor-pointer" onClick={() => setSelectedSemester('all')}>
                  Sem: {selectedSemester} <i className="bi bi-x"></i>
                </Badge>
              )}
              {selectedCollege !== 'all' && (
                <Badge bg="success" className="cursor-pointer" onClick={() => setSelectedCollege('all')}>
                  College: {selectedCollege.slice(0, 15)}... <i className="bi bi-x"></i>
                </Badge>
              )}
              {selectedDepartment !== 'all' && (
                <Badge bg="secondary" className="cursor-pointer" onClick={() => setSelectedDepartment('all')}>
                  Dept: {selectedDepartment.slice(0, 15)}... <i className="bi bi-x"></i>
                </Badge>
              )}
              {statusFilter !== 'all' && (
                <Badge bg="light" text="dark" className="cursor-pointer" onClick={() => setStatusFilter('all')}>
                  Status: {statusFilter} <i className="bi bi-x"></i>
                </Badge>
              )}
              {searchTerm && (
                <Badge bg="dark" className="border border-secondary cursor-pointer" onClick={() => setSearchTerm('')}>
                  Search: "{searchTerm}" <i className="bi bi-x"></i>
                </Badge>
              )}
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Mobile Card View */}
      <div className="d-block d-md-none">
        <Row>
          <Col>
            {filteredStudents.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-people fs-1 text-light opacity-50"></i>
                <h5 className="text-light mt-2 fs-6">No registrations match your filter</h5>
                {hasActiveFilters && (
                  <Button variant="outline-primary" size="sm" onClick={handleResetFilters} className="mt-2">
                    Clear Filters
                  </Button>
                )}
              </div>
            ) : (
              <div>
                {filteredStudents.map((student) => (
                  <MobileStudentCard key={student.formId} student={student} />
                ))}
              </div>
            )}
          </Col>
        </Row>
      </div>

      {/* Desktop Table View */}
      <div className="d-none d-md-block">
        <Row>
          <Col>
            <Card className="bg-dark text-white border-0 shadow-sm">
              <Card.Body className="p-0">
                {filteredStudents.length === 0 ? (
                  <div className="text-center py-5">
                    <i className="bi bi-people display-4 text-light opacity-50"></i>
                    <h5 className="text-light mt-2">No registrations found</h5>
                    <p className="text-light opacity-75 small">No records match the applied filters.</p>
                    {hasActiveFilters && (
                      <Button variant="outline-primary" size="sm" onClick={handleResetFilters}>
                        Clear All Filters
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="table-responsive">
                    <Table hover variant="dark" className="mb-0" style={{border: 'none', fontSize: '0.875rem'}}>
                      <thead style={{position: 'sticky', top: 0, zIndex: 1}} className="table-dark">
                        <tr>
                          <th className="border-secondary py-2 small d-none d-lg-table-cell">Form ID</th>
                          <th className="border-secondary py-2 small">Name / Reg No</th>
                          <th className="border-secondary py-2 small d-none d-lg-table-cell">College</th>
                          <th className="border-secondary py-2 small d-none d-sm-table-cell">Option</th>
                          <th className="border-secondary py-2 small d-none d-md-table-cell">Batch / Sem</th>
                          <th className="border-secondary py-2 small">Technology</th>
                          <th className="border-secondary py-2 small d-none d-md-table-cell">Contact</th>
                          <th className="border-secondary py-2 small d-none d-xl-table-cell">Department</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStudents.map((student) => (
                          <DesktopTableRow key={student.formId} student={student} />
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
        contentClassName="bg-dark text-white border-secondary"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Modal.Title className="fs-5 fw-bold text-white mb-0 d-flex align-items-center gap-2">
              <i className="bi bi-person-badge text-primary"></i>
              Student Registration Details
            </Modal.Title>
            {selectedStudentForDetails?.formId && (
              <Badge bg="secondary" className="px-2 py-1 font-monospace" style={{ fontSize: '0.75rem' }}>
                {selectedStudentForDetails.formId}
              </Badge>
            )}
            <Badge bg={selectedStudentForDetails?.institution === 'nexus' ? 'info' : 'primary'} className="text-uppercase" style={{ fontSize: '0.7rem' }}>
              {selectedStudentForDetails?.institution}
            </Badge>
            <Badge bg="info" text="dark" className="text-capitalize" style={{ fontSize: '0.7rem' }}>
              {selectedStudentForDetails?.internshipOption || 'Internship'}
            </Badge>
            <Badge bg={selectedStudentForDetails?.registrationStatus === 'approved' ? 'success' : selectedStudentForDetails?.registrationStatus === 'rejected' ? 'danger' : 'warning'} text={selectedStudentForDetails?.registrationStatus === 'pending' ? 'dark' : 'white'} className="text-capitalize" style={{ fontSize: '0.7rem' }}>
              {selectedStudentForDetails?.registrationStatus || 'pending'}
            </Badge>
          </div>
        </Modal.Header>

        <Modal.Body className="bg-dark text-white p-3 p-md-4">
          {selectedStudentForDetails && (
            <div className="d-flex flex-column gap-4">
              {/* Hero Banner */}
              <div 
                className="p-3 rounded border border-secondary border-opacity-50"
                style={{ background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8), rgba(15, 23, 42, 0.95))' }}
              >
                <Row className="align-items-center g-3">
                  <Col md={8}>
                    <h4 className="fw-bold text-white mb-1">
                      {selectedStudentForDetails.name || 'N/A'}
                    </h4>
                    <div className="d-flex flex-wrap align-items-center gap-3 mt-2 text-light opacity-90 small">
                      <span className="d-flex align-items-center gap-1 text-warning fw-semibold">
                        <i className="bi bi-building"></i>
                        {selectedStudentForDetails.college || selectedStudentForDetails.qualification || 'College Not Specified'}
                      </span>
                      {selectedStudentForDetails.department && (
                        <span className="d-flex align-items-center gap-1 text-info">
                          <i className="bi bi-diagram-3"></i>
                          {selectedStudentForDetails.department}
                        </span>
                      )}
                      {(selectedStudentForDetails.course || selectedStudentForDetails.technologyPreferred) && (
                        <span className="badge bg-primary text-white">
                          <i className="bi bi-cpu me-1"></i>
                          {selectedStudentForDetails.course || selectedStudentForDetails.technologyPreferred}
                        </span>
                      )}
                      {selectedStudentForDetails.semester && (
                        <span className="badge bg-secondary">
                          Sem: {selectedStudentForDetails.semester}
                        </span>
                      )}
                      {(selectedStudentForDetails.academicYear || selectedStudentForDetails.batchYear) && (
                        <span className="badge bg-warning text-dark">
                          Batch: {selectedStudentForDetails.academicYear || selectedStudentForDetails.batchYear}
                        </span>
                      )}
                    </div>
                  </Col>
                  <Col md={4} className="text-md-end">
                    <div className="d-flex flex-column align-items-md-end gap-1">
                      <span className="text-secondary small">Completion Progress</span>
                      <div className="d-flex align-items-center gap-2">
                        <ProgressBar 
                          now={selectedStudentForDetails.completionPercentage || 0} 
                          variant={selectedStudentForDetails.completionPercentage === 100 ? "success" : "primary"} 
                          style={{ width: '120px', height: '8px', borderRadius: '4px' }}
                        />
                        <span className="fw-bold text-success fs-6">{selectedStudentForDetails.completionPercentage || 0}%</span>
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>

              {/* Basic Academic Info */}
              <Row className="g-2">
                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>College</small>
                    <span className="fw-bold text-white d-block text-wrap-break" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-building text-warning me-1"></i>
                      {selectedStudentForDetails.college || selectedStudentForDetails.qualification || 'N/A'}
                    </span>
                  </div>
                </Col>
                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Course / Stream</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-mortarboard text-info me-1"></i>
                      {selectedStudentForDetails.course || selectedStudentForDetails.technologyPreferred || 'N/A'}
                    </span>
                  </div>
                </Col>
                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Batch / Academic Year</small>
                    <span className="fw-bold text-warning d-block font-monospace" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-calendar3 me-1"></i>
                      {selectedStudentForDetails.academicYear || selectedStudentForDetails.batchYear || (selectedStudentForDetails.preferredDate ? new Date(selectedStudentForDetails.preferredDate).getFullYear().toString() : 'N/A')}
                    </span>
                  </div>
                </Col>
                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Exam Reg No</small>
                    <span className="fw-bold text-info d-block font-monospace" style={{ fontSize: '0.85rem' }}>
                      {selectedStudentForDetails.examRegistrationNumber || 'N/A'}
                    </span>
                  </div>
                </Col>
                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Date of Joining</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-calendar-check text-success me-1"></i>
                      {selectedStudentForDetails.dateOfJoining 
                        ? new Date(selectedStudentForDetails.dateOfJoining).toLocaleDateString('en-GB')
                        : (selectedStudentForDetails.createdAt ? new Date(selectedStudentForDetails.createdAt).toLocaleDateString('en-GB') : 'N/A')}
                    </span>
                  </div>
                </Col>

                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Fees</small>
                    <span className="fw-bold text-success d-block" style={{ fontSize: '0.9rem' }}>
                      ₹{selectedStudentForDetails.fees || 0}
                    </span>
                  </div>
                </Col>
                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Phone</small>
                    <div className="fw-bold text-white d-block" style={{ fontSize: '0.85rem' }}>
                      {selectedStudentForDetails.phone ? (
                        <a href={`tel:${selectedStudentForDetails.phone}`} className="text-warning text-decoration-none">
                          <i className="bi bi-telephone-fill me-1"></i>{selectedStudentForDetails.phone}
                        </a>
                      ) : <span className="text-secondary fst-italic">No phone</span>}
                    </div>
                  </div>
                </Col>
                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Email</small>
                    <div className="fw-bold text-white d-block text-truncate" style={{ fontSize: '0.85rem' }}>
                      {selectedStudentForDetails.email ? (
                        <a href={`mailto:${selectedStudentForDetails.email}`} className="text-info text-decoration-none">
                          {selectedStudentForDetails.email}
                        </a>
                      ) : <span className="text-secondary fst-italic">N/A</span>}
                    </div>
                  </div>
                </Col>
                <Col xl={3} sm={6} md={3}>
                  <div className="p-2 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Gender</small>
                    <span className="fw-bold text-white d-block text-capitalize" style={{ fontSize: '0.85rem' }}>
                      <i className={`bi ${selectedStudentForDetails.gender === 'female' ? 'bi-gender-female text-danger' : selectedStudentForDetails.gender === 'male' ? 'bi-gender-male text-primary' : 'bi-gender-ambiguous text-info'} me-1`}></i>
                      {selectedStudentForDetails.gender ? (selectedStudentForDetails.gender.charAt(0).toUpperCase() + selectedStudentForDetails.gender.slice(1)) : 'N/A'}
                    </span>
                  </div>
                </Col>
              </Row>
            </div>
          )}
        </Modal.Body>

        <Modal.Footer className="border-secondary d-flex justify-content-between">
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
          <Button 
            variant="primary" 
            size="sm" 
            onClick={() => {
              const s = selectedStudentForDetails;
              setShowDetailsModal(false);
              handleEditClick(s);
            }}
          >
            <i className="bi bi-pencil me-1"></i>
            Edit Details
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Modal */}
      <Modal 
        show={showEditModal} 
        onHide={() => setShowEditModal(false)}
        centered
        size="lg"
        contentClassName="bg-dark text-white border-secondary"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
          <Modal.Title className="fs-6">
            <i className="bi bi-gear me-2"></i>
            Update Registration Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white">
          <Form>
            <Row className="g-3">
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">Status</Form.Label>
                  <Form.Select
                    className="bg-dark text-white border-secondary"
                    value={editData.registrationStatus}
                    onChange={(e) => setEditData({...editData, registrationStatus: e.target.value})}
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">Option</Form.Label>
                  <Form.Select
                    className="bg-dark text-white border-secondary"
                    value={editData.internshipOption}
                    onChange={(e) => setEditData({...editData, internshipOption: e.target.value})}
                  >
                    <option value="FYUG">FYUG</option>
                    <option value="B.Tech">B.Tech</option>
                    <option value="KTU">KTU</option>
                    <option value="IV">IV (Industrial Visit)</option>
                    <option value="Diploma">Diploma</option>
                    <option value="MCA">MCA</option>
                    <option value="M.Tech">M.Tech</option>
                    <option value="Others">Others</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">Academic Year / Batch</Form.Label>
                  <Form.Control
                    type="text"
                    list="modalBatchList"
                    className="bg-dark text-white border-secondary"
                    placeholder="e.g. 2026-2029"
                    value={editData.academicYear}
                    onChange={(e) => setEditData({...editData, academicYear: e.target.value})}
                  />
                  <datalist id="modalBatchList">
                    {uniqueBatches.map(b => <option key={b} value={b} />)}
                  </datalist>
                </Form.Group>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">Semester</Form.Label>
                  <Form.Control
                    type="text"
                    className="bg-dark text-white border-secondary"
                    placeholder="e.g. S6"
                    value={editData.semester}
                    onChange={(e) => setEditData({...editData, semester: e.target.value})}
                  />
                </Form.Group>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">College</Form.Label>
                  <Form.Control
                    type="text"
                    className="bg-dark text-white border-secondary"
                    value={editData.college}
                    onChange={(e) => setEditData({...editData, college: e.target.value})}
                  />
                </Form.Group>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">Department</Form.Label>
                  <Form.Control
                    type="text"
                    className="bg-dark text-white border-secondary"
                    value={editData.department}
                    onChange={(e) => setEditData({...editData, department: e.target.value})}
                  />
                </Form.Group>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">Fees (₹)</Form.Label>
                  <Form.Control
                    type="number"
                    className="bg-dark text-white border-secondary"
                    value={editData.fees}
                    onChange={(e) => setEditData({...editData, fees: e.target.value})}
                  />
                </Form.Group>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">Course / Technology</Form.Label>
                  <Form.Control
                    type="text"
                    className="bg-dark text-white border-secondary"
                    value={editData.course}
                    onChange={(e) => setEditData({...editData, course: e.target.value})}
                  />
                </Form.Group>
              </Col>

              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-light">Mode of Course</Form.Label>
                  <Form.Select
                    className="bg-dark text-white border-secondary"
                    value={editData.modeOfCourse}
                    onChange={(e) => setEditData({...editData, modeOfCourse: e.target.value})}
                  >
                    <option value="">Select Mode</option>
                    <option value="Detailed">Detailed</option>
                    <option value="Fastrack">Fastrack</option>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
          </Form>

          <div className="d-flex justify-content-end gap-2 mt-4 pt-2 border-top border-secondary border-opacity-50">
            <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </Container>
  );
};

export default KTUInternshipList;
