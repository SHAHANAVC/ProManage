import axios from 'axios';
import React, { useState, useMemo, useEffect } from 'react';
import { Form, Button, Row, Col, Alert, Badge } from 'react-bootstrap';
import api from '../../api';
import { useNavigate } from "react-router-dom";
import COLLEGE_LIST from '../../constants/colleges';

const InternshipForm = ({ student, category = 'internship', onSave, onCancel }) => {
  const navigate = useNavigate();

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    institution: student?.institution || '',
    college: student?.college || '',
    dob: student?.dob ? student.dob.split("T")[0] : '',
    age: student?.age || '',
    email: student?.email || '',
    phone: student?.phone || '',
    address: student?.address || '',
    city: student?.city || '',
    pin: student?.pin || student?.pincode || '',
    district: student?.district || '',
    state: student?.state || '',
    qualification: student?.qualification || '',
    course: student?.course || '',
    modeOfCourse: student?.modeOfCourse || '',
    dateOfJoining: student?.dateOfJoining ? student.dateOfJoining.split("T")[0] : new Date().toISOString().split("T")[0],
    fees: student?.fees || '',
    category: student?.category || category,
    name: student?.name || '',
    preferredDuration: student?.preferredDuration || '',
    projectStatus: student?.projectStatus || 'Joined',
    // Academic Internship fields
    studentCount: student?.studentCount || 1,
    feesPerHead: student?.feesPerHead || 0,
    internshipOption: student?.internshipOption || 'B.Tech',
    semester: student?.semester || '',
    department: student?.department || '',
    groupMembers: student?.groupMembers || []
  });

  const isAcademic = formData.category === 'academic internship';

  // State for online registered students from selected college
  const [registeredCollegeStudents, setRegisteredCollegeStudents] = useState([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  
  // Student Name Autocomplete Search state
  const [nameSearchResults, setNameSearchResults] = useState([]);
  const [showNameDropdown, setShowNameDropdown] = useState(false);
  const [isSearchingName, setIsSearchingName] = useState(false);

  const [manualMembers, setManualMembers] = useState(
    student?.groupMembers && student.groupMembers.length > 0 
      ? student.groupMembers.map(m => ({ name: m.name || '', regNumber: m.regNumber || '', phone: m.phone || '', email: m.email || '' }))
      : []
  );
  const [showManualSection, setShowManualSection] = useState(false);

  // Search registered candidate by name as user types in Student Name field
  useEffect(() => {
    if (!isAcademic || !formData.name || formData.name.trim().length < 2) {
      setNameSearchResults([]);
      return;
    }

    let isMounted = true;
    const searchByName = async () => {
      setIsSearchingName(true);
      try {
        const res = await api.get('/ktu/by-college', {
          params: { search: formData.name.trim() }
        });
        if (isMounted && res.data?.success) {
          setNameSearchResults(res.data.data || []);
        }
      } catch (err) {
        console.error("Error searching student by name:", err);
      } finally {
        if (isMounted) setIsSearchingName(false);
      }
    };

    const timer = setTimeout(searchByName, 300);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [formData.name, isAcademic]);

  const handleSelectStudentFromNameSearch = (stu) => {
    setShowNameDropdown(false);
    setSelectedStudentIds(prev => Array.from(new Set([...prev, stu._id])));
    
    setFormData(prev => {
      const perHead = parseFloat(prev.feesPerHead || 0);
      const newCount = Math.max(1, selectedStudentIds.length + 1);
      return {
        ...prev,
        name: stu.name,
        email: stu.email || prev.email,
        phone: stu.phone || prev.phone,
        college: stu.college || prev.college,
        department: stu.department || prev.department,
        semester: stu.semester || prev.semester,
        course: stu.technologyPreferred || prev.course,
        studentCount: newCount,
        fees: (newCount * perHead).toString()
      };
    });
  };

  const [showCourseDropdown, setShowCourseDropdown] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');

  const courseList = useMemo(() => [
    "AI & MACHINE LEARNING",
    "AI & ROBOTICS",
    "DIGITAL MARKETING",
    "EMBEDDED SYSTEM WITH IOT",
    "PYTHON DJANGO FULL STACK",
    "MERN FULLSTACK",
    "FLUTTER DART MOBILE APP",
    "REACT FRONTEND DEVELOPER"
  ], []);

  const filteredCourses = useMemo(() => {
    if (!courseSearch) return courseList;
    return courseList.filter(c => 
      c.toLowerCase().includes(courseSearch.toLowerCase())
    );
  }, [courseSearch, courseList]);

  // Duration dropdown state
  const [showDurationDropdown, setShowDurationDropdown] = useState(false);
  const [durationSearch, setDurationSearch] = useState('');

  const durationList = useMemo(() => [
    "1 Week",
    "2 Weeks",
    "3 Weeks",
    "1 Month",
    "15 Days",
    "2 Months",
    "3 Months",
    "6 Months"
  ], []);

  const filteredDurations = useMemo(() => {
    if (!durationSearch) return durationList;
    return durationList.filter(d => d.toLowerCase().includes(durationSearch.toLowerCase()));
  }, [durationSearch, durationList]);

  // Department dropdown state
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
  const [departmentSearch, setDepartmentSearch] = useState('');

  const departmentList = useMemo(() => [
    "Computer Science & Engineering",
    "Information Technology",
    "Electronics & Communication",
    "Electrical & Electronics",
    "Mechanical Engineering",
    "Civil Engineering",
    "Artificial Intelligence & Data Science",
    "Master of Computer Applications (MCA)",
    "BSc Computer Science",
    "BCA",
    "B.com"
  ], []);

  const filteredDepartments = useMemo(() => {
    if (!departmentSearch) return departmentList;
    return departmentList.filter(d => d.toLowerCase().includes(departmentSearch.toLowerCase()));
  }, [departmentSearch, departmentList]);

  // College dropdown state
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
  const [collegeSearch, setCollegeSearch] = useState('');
  const collegeList = COLLEGE_LIST;

  const filteredColleges = useMemo(() => {
    if (!collegeSearch) return collegeList;
    return collegeList.filter(c =>
      c.toLowerCase().includes(collegeSearch.toLowerCase())
    );
  }, [collegeSearch, collegeList]);

  const [errors, setErrors] = useState({});

  // Fetch online registered students whenever college changes
  useEffect(() => {
    if (!isAcademic || !formData.college || formData.college.trim().length < 2) {
      setRegisteredCollegeStudents([]);
      return;
    }

    let isMounted = true;
    const fetchCollegeStudents = async () => {
      setIsLoadingStudents(true);
      try {
        const response = await api.get('/ktu/by-college', {
          params: { college: formData.college.trim() }
        });
        if (isMounted && response.data?.success) {
          setRegisteredCollegeStudents(response.data.data || []);
        }
      } catch (err) {
        console.error("Error fetching students by college:", err);
      } finally {
        if (isMounted) setIsLoadingStudents(false);
      }
    };

    const timer = setTimeout(fetchCollegeStudents, 400);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [formData.college, isAcademic]);

  // Filter registered students by live search input
  const filteredRegisteredStudents = useMemo(() => {
    if (!studentSearchTerm) return registeredCollegeStudents;
    const term = studentSearchTerm.toLowerCase();
    return registeredCollegeStudents.filter(s =>
      (s.name || '').toLowerCase().includes(term) ||
      (s.examRegistrationNumber || '').toLowerCase().includes(term) ||
      (s.department || '').toLowerCase().includes(term) ||
      (s.phone || '').includes(term)
    );
  }, [registeredCollegeStudents, studentSearchTerm]);

  // Toggle single student selection
  const handleToggleStudentSelection = (stu) => {
    setSelectedStudentIds(prev => {
      const exists = prev.includes(stu._id);
      const nextIds = exists ? prev.filter(id => id !== stu._id) : [...prev, stu._id];
      
      const totalCount = nextIds.length + manualMembers.filter(m => m.name && m.name.trim()).length;
      const count = Math.max(1, totalCount);
      const perHead = parseFloat(formData.feesPerHead || 0);

      const selectedList = registeredCollegeStudents.filter(s => nextIds.includes(s._id));
      const firstStudent = selectedList[0];

      setFormData(f => ({
        ...f,
        studentCount: count,
        fees: (count * perHead).toString(),
        name: (!f.name || !prev.length) && firstStudent ? firstStudent.name : f.name,
        phone: (!f.phone || !prev.length) && firstStudent ? firstStudent.phone : f.phone,
        department: !f.department && firstStudent?.department ? firstStudent.department : f.department,
        semester: !f.semester && firstStudent?.semester ? firstStudent.semester : f.semester,
        course: !f.course && firstStudent?.technologyPreferred ? firstStudent.technologyPreferred : f.course
      }));

      return nextIds;
    });
  };

  // Select all / Deselect all students
  const handleSelectAllStudents = () => {
    const allFilteredSelected = filteredRegisteredStudents.length > 0 &&
      filteredRegisteredStudents.every(s => selectedStudentIds.includes(s._id));

    let nextIds;
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredRegisteredStudents.map(s => s._id));
      nextIds = selectedStudentIds.filter(id => !filteredSet.has(id));
    } else {
      const combined = new Set([...selectedStudentIds, ...filteredRegisteredStudents.map(s => s._id)]);
      nextIds = Array.from(combined);
    }

    setSelectedStudentIds(nextIds);
    const totalCount = nextIds.length + manualMembers.filter(m => m.name && m.name.trim()).length;
    const count = Math.max(1, totalCount);
    const perHead = parseFloat(formData.feesPerHead || 0);

    const selectedList = registeredCollegeStudents.filter(s => nextIds.includes(s._id));
    const firstStudent = selectedList[0];

    setFormData(f => ({
      ...f,
      studentCount: count,
      fees: (count * perHead).toString(),
      name: !f.name && firstStudent ? firstStudent.name : f.name,
      phone: !f.phone && firstStudent ? firstStudent.phone : f.phone,
      department: !f.department && firstStudent?.department ? firstStudent.department : f.department,
      semester: !f.semester && firstStudent?.semester ? firstStudent.semester : f.semester,
      course: !f.course && firstStudent?.technologyPreferred ? firstStudent.technologyPreferred : f.course
    }));
  };

  // Manual Member Helpers
  const handleAddManualMember = () => {
    setManualMembers(prev => [...prev, { name: '', regNumber: '', phone: '', email: '' }]);
  };

  const handleRemoveManualMember = (index) => {
    setManualMembers(prev => {
      const updated = prev.filter((_, idx) => idx !== index);
      const totalCount = selectedStudentIds.length + updated.filter(m => m.name && m.name.trim()).length;
      const count = Math.max(1, totalCount);
      const perHead = parseFloat(formData.feesPerHead || 0);
      setFormData(f => ({
        ...f,
        studentCount: count,
        fees: (count * perHead).toString()
      }));
      return updated;
    });
  };

  const handleManualMemberChange = (index, field, value) => {
    setManualMembers(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      const totalCount = selectedStudentIds.length + updated.filter(m => m.name && m.name.trim()).length;
      const count = Math.max(1, totalCount);
      const perHead = parseFloat(formData.feesPerHead || 0);
      setFormData(f => ({
        ...f,
        studentCount: count,
        fees: (count * perHead).toString()
      }));
      return updated;
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData(prev => {
      const updated = { ...prev, [name]: value };

      // DOB -> Age calculation
      if (name === 'dob' && value) {
        const birthDate = new Date(value);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
          age--;
        }
        updated.age = age.toString();
      }

      // Auto-calculate Total Fees for Academic Internship
      if (isAcademic && (name === 'studentCount' || name === 'feesPerHead')) {
        const count = parseInt(updated.studentCount || 0, 10);
        const perHead = parseFloat(updated.feesPerHead || 0);
        updated.fees = (count * perHead).toString();
      }

      return updated;
    });

    if (apiError) setApiError('');
  };

  const handleCourseSelect = (course) => {
    setFormData(prev => ({
      ...prev,
      course: course
    }));
    setCourseSearch('');
    setShowCourseDropdown(false);
  };

  const handleCourseInputChange = (e) => {
    const value = e.target.value;
    setCourseSearch(value);
    setFormData(prev => ({ ...prev, course: value }));
    setShowCourseDropdown(true);
  };

  const handleCollegeSelect = (college) => {
    setFormData(prev => ({ ...prev, college }));
    setCollegeSearch('');
    setShowCollegeDropdown(false);
  };

  const handleCollegeInputChange = (e) => {
    const value = e.target.value;
    setCollegeSearch(value);
    setFormData(prev => ({ ...prev, college: value }));
    setShowCollegeDropdown(true);
  };

  const handleDurationSelect = (dur) => {
    setFormData(prev => ({ ...prev, preferredDuration: dur }));
    setDurationSearch('');
    setShowDurationDropdown(false);
  };

  const handleDurationInputChange = (e) => {
    const value = e.target.value;
    setDurationSearch(value);
    setFormData(prev => ({ ...prev, preferredDuration: value }));
    setShowDurationDropdown(true);
  };

  const handleDepartmentSelect = (dept) => {
    setFormData(prev => ({ ...prev, department: dept }));
    setDepartmentSearch('');
    setShowDepartmentDropdown(false);
  };

  const handleDepartmentInputChange = (e) => {
    const value = e.target.value;
    setDepartmentSearch(value);
    setFormData(prev => ({ ...prev, department: value }));
    setShowDepartmentDropdown(true);
  };



  const handleCourseInputFocus = () => {
    setShowCourseDropdown(true);
    if (formData.course) {
      setCourseSearch(formData.course);
    }
  };

  const handleCourseInputBlur = () => {
    setTimeout(() => setShowCourseDropdown(false), 200);
  };

  const validateForm = () => {
    const newErrors = {};

    let requiredFields = [];
    if (isAcademic) {
      requiredFields = [
        'institution', 'name', 'phone', 'college', 'department',
        'semester', 'preferredDuration', 'internshipOption',
        'studentCount', 'feesPerHead', 'course', 'modeOfCourse'
      ];
    } else {
      requiredFields = [
        'institution', 'dob', 'age', 'email', 'phone', 
        'address', 'city', 'pin', 'district', 'state', 'qualification',
        'course', 'modeOfCourse', 'dateOfJoining', 'fees', 'name', 'preferredDuration'
      ];
    }

    requiredFields.forEach(field => {
      if (!formData[field] && formData[field] !== 0) {
        newErrors[field] = `${field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')} is required`;
      }
    });

    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone) && !/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    }

    if (!isAcademic && formData.pin && !/^\d{6}$/.test(formData.pin)) {
      newErrors.pin = 'Please enter a valid 6-digit PIN code';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    
    if (validateForm()) {
      setIsLoading(true);
      try {
        let response;
        const payload = { ...formData };

        // For academic internship, compile groupMembers and calculate fees
        if (isAcademic) {
          const selectedOnlineMembers = registeredCollegeStudents
            .filter(s => selectedStudentIds.includes(s._id))
            .map(s => ({
              name: s.name ? s.name.trim().toUpperCase() : '',
              regNumber: s.examRegistrationNumber ? s.examRegistrationNumber.trim().toUpperCase() : '',
              phone: s.phone || '',
              email: s.email || ''
            }));

          const validManualMembers = manualMembers
            .filter(m => m.name && m.name.trim())
            .map(m => ({
              name: m.name.trim().toUpperCase(),
              regNumber: (m.regNumber || '').trim().toUpperCase(),
              phone: (m.phone || '').trim(),
              email: (m.email || '').trim()
            }));

          const allMembers = [...selectedOnlineMembers, ...validManualMembers];
          payload.groupMembers = allMembers;

          if (allMembers.length > 0) {
            payload.studentCount = allMembers.length;
            if (!payload.name) {
              payload.name = allMembers[0].name;
            }
            if (!payload.phone) {
              payload.phone = allMembers[0].phone;
            }
          }

          payload.fees = (parseInt(payload.studentCount || 0, 10) * parseFloat(payload.feesPerHead || 0)).toString();
        }

        if (student?._id) {
          response = await api.put(`/registrations/${student._id}`, payload);
          alert("Student updated successfully!");
        } else {
          response = await api.post('/registrations', payload);
          alert("Student added successfully!");
        }

        setIsSubmitted(true);
        if (onSave) {
          onSave(response.data);
        }
      } catch (error) {
        console.error("Error submitting student:", error);
        setApiError(error.response?.data?.message || "An error occurred!");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      institution: '',
      college: '',
      dob: '',
      age: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      pin: '',
      district: '',
      state: '',
      qualification: '',
      course: '',
      modeOfCourse: '',
      dateOfJoining: new Date().toISOString().split("T")[0],
      fees: '',
      category: category,
      name: '',
      preferredDuration: '',
      // Academic Internship fields
      studentCount: 1,
      feesPerHead: 0,
      internshipOption: 'B.Tech',
      semester: '',
      department: ''
    });
    setIsSubmitted(false);
    setErrors({});
  };

  if (isSubmitted) {
    return (
      <div className="p-3">
        <Alert variant="success" className="text-center">
          <Alert.Heading>
            <i className="bi bi-check-circle-fill me-2"></i>
            Success!
          </Alert.Heading>
          <p>
            {student ? 'Student updated successfully!' : 'Student added successfully!'}
          </p>
          <div className="d-flex gap-2 justify-content-center">
            <Button variant="outline-success" onClick={resetForm}>
              {student ? 'Edit Again' : 'Add Another Student'}
            </Button>
            {onCancel && (
              <Button variant="secondary" onClick={onCancel}>
                Close
              </Button>
            )}
          </div>
        </Alert>
      </div>
    );
  }

  return (
    <Form onSubmit={handleSubmit}>
      <div className="p-3">
        {apiError && (
          <Alert variant="danger" className="mb-3">
            <Alert.Heading>
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              Error
            </Alert.Heading>
            {apiError}
          </Alert>
        )}

        {isLoading && (
          <Alert variant="info" className="text-center mb-3">
            <i className="bi bi-arrow-repeat spinner me-2"></i>
            {student ? 'Updating student...' : 'Adding student...'}
          </Alert>
        )}

        <Row className="g-3">
          <Col md={6}>
            <Form.Group>
              <Form.Label>Institution *</Form.Label>
              <Form.Select
                name="institution"
                value={formData.institution}
                onChange={handleChange}
                isInvalid={!!errors.institution}
                className="bg-dark text-white border-secondary"
                disabled={isLoading || !!student}
              >
                <option value="">Select Institution</option>
                <option value="nexus">Nexus</option>
                <option value="trycode">Trycode</option>
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errors.institution}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Conditional Rendering of Fields based on Academic Internship Category */}
          {isAcademic ? (
            <>
              {/* Academic Internship Form Fields */}
              <Col md={6}>
                <Form.Group style={{ position: 'relative' }}>
                  <div className="d-flex justify-content-between align-items-center">
                    <Form.Label>Student Name *</Form.Label>
                    {isSearchingName && (
                      <small className="text-info" style={{ fontSize: '0.75rem' }}>
                        <i className="bi bi-arrow-repeat spinner me-1"></i>Searching candidates...
                      </small>
                    )}
                  </div>
                  <Form.Control
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={(e) => {
                      handleChange(e);
                      setShowNameDropdown(true);
                    }}
                    onFocus={() => setShowNameDropdown(true)}
                    onBlur={() => setTimeout(() => setShowNameDropdown(false), 250)}
                    placeholder="Search candidate name or type directly..."
                    isInvalid={!!errors.name}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                    autoComplete="off"
                  />
                  {showNameDropdown && nameSearchResults.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1060,
                      background: '#1e293b',
                      border: '1px solid #475569',
                      borderRadius: '6px',
                      maxHeight: '220px',
                      overflowY: 'auto',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
                    }}>
                      <div className="px-3 py-1.5 bg-dark text-muted border-bottom border-secondary small fw-semibold" style={{ fontSize: '0.72rem' }}>
                        ONLINE REGISTERED CANDIDATES ({nameSearchResults.length})
                      </div>
                      {nameSearchResults.map((stu, idx) => (
                        <div
                          key={idx}
                          onMouseDown={() => handleSelectStudentFromNameSearch(stu)}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            color: '#e2e8f0',
                            fontSize: '0.82rem',
                            borderBottom: idx < nameSearchResults.length - 1 ? '1px solid #334155' : 'none'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#334155'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <div className="d-flex justify-content-between align-items-center">
                            <span className="fw-bold text-white">{stu.name}</span>
                            <span className="badge bg-primary" style={{ fontSize: '0.65rem' }}>{stu.formId || 'KTU'}</span>
                          </div>
                          <div className="text-light opacity-75 small d-flex gap-2 mt-0.5" style={{ fontSize: '0.75rem' }}>
                            <span><i className="bi bi-building me-1"></i>{stu.college}</span>
                            {stu.examRegistrationNumber && <span>• Reg: {stu.examRegistrationNumber}</span>}
                            {stu.phone && <span>• Ph: {stu.phone}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <Form.Control.Feedback type="invalid">
                    {errors.name}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Phone Number *</Form.Label>
                  <Form.Control
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    isInvalid={!!errors.phone}
                    placeholder="10 digit mobile number"
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.phone}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Email Address</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    isInvalid={!!errors.email}
                    placeholder="e.g. student@gmail.com"
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.email}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group style={{ position: 'relative' }}>
                  <Form.Label>College Name *</Form.Label>
                  <Form.Control
                    type="text"
                    name="college"
                    value={showCollegeDropdown ? collegeSearch : formData.college}
                    onChange={handleCollegeInputChange}
                    onFocus={() => { setCollegeSearch(''); setShowCollegeDropdown(true); }}
                    onBlur={() => setTimeout(() => setShowCollegeDropdown(false), 200)}
                    placeholder="Search or type college name..."
                    isInvalid={!!errors.college}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                    autoComplete="off"
                  />
                  {showCollegeDropdown && filteredColleges.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1050,
                      background: '#1e293b',
                      border: '1px solid #475569',
                      borderRadius: '6px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
                    }}>
                      {filteredColleges.map((col, idx) => (
                        <div
                          key={idx}
                          onMouseDown={() => handleCollegeSelect(col)}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            color: '#e2e8f0',
                            fontSize: '0.875rem',
                            borderBottom: idx < filteredColleges.length - 1 ? '1px solid #334155' : 'none'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#334155'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          {col}
                        </div>
                      ))}
                    </div>
                  )}
                  <Form.Control.Feedback type="invalid">
                    {errors.college}
                  </Form.Control.Feedback>
                  <Form.Text style={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                    <i className="bi bi-info-circle me-1"></i>
                    Not in the list? Just type your college name directly.
                  </Form.Text>
                </Form.Group>
              </Col>


              <Col md={6}>
                <Form.Group style={{ position: 'relative' }}>
                  <Form.Label>Department *</Form.Label>
                  <Form.Control
                    type="text"
                    name="department"
                    value={showDepartmentDropdown ? departmentSearch : formData.department}
                    onChange={handleDepartmentInputChange}
                    onFocus={() => { setDepartmentSearch(''); setShowDepartmentDropdown(true); }}
                    onBlur={() => setTimeout(() => setShowDepartmentDropdown(false), 200)}
                    placeholder="Search or type department name..."
                    isInvalid={!!errors.department}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                    autoComplete="off"
                  />
                  {showDepartmentDropdown && filteredDepartments.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1050,
                      background: '#1e293b',
                      border: '1px solid #475569',
                      borderRadius: '6px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
                    }}>
                      {filteredDepartments.map((dept, idx) => (
                        <div
                          key={idx}
                          onMouseDown={() => handleDepartmentSelect(dept)}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            color: '#e2e8f0',
                            fontSize: '0.875rem',
                            borderBottom: idx < filteredDepartments.length - 1 ? '1px solid #334155' : 'none'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#334155'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          {dept}
                        </div>
                      ))}
                    </div>
                  )}
                  <Form.Control.Feedback type="invalid">
                    {errors.department}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Semester *</Form.Label>
                  <Form.Control
                    type="text"
                    name="semester"
                    value={formData.semester}
                    onChange={handleChange}
                    isInvalid={!!errors.semester}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.semester}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group style={{ position: 'relative' }}>
                  <Form.Label>Duration *</Form.Label>
                  <Form.Control
                    type="text"
                    name="preferredDuration"
                    value={showDurationDropdown ? durationSearch : formData.preferredDuration}
                    onChange={handleDurationInputChange}
                    onFocus={() => { setDurationSearch(''); setShowDurationDropdown(true); }}
                    onBlur={() => setTimeout(() => setShowDurationDropdown(false), 200)}
                    placeholder="Search or type duration e.g. 1 Week, 1 Month..."
                    isInvalid={!!errors.preferredDuration}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                    autoComplete="off"
                  />
                  {showDurationDropdown && filteredDurations.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1050,
                      background: '#1e293b',
                      border: '1px solid #475569',
                      borderRadius: '6px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
                    }}>
                      {filteredDurations.map((dur, idx) => (
                        <div
                          key={idx}
                          onMouseDown={() => handleDurationSelect(dur)}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            color: '#e2e8f0',
                            fontSize: '0.875rem',
                            borderBottom: idx < filteredDurations.length - 1 ? '1px solid #334155' : 'none'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#334155'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          {dur}
                        </div>
                      ))}
                    </div>
                  )}
                  <Form.Control.Feedback type="invalid">
                    {errors.preferredDuration}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Type of Internship *</Form.Label>
                  <Form.Select
                    name="internshipOption"
                    value={formData.internshipOption}
                    onChange={handleChange}
                    isInvalid={!!errors.internshipOption}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  >
                    <option value="">Select Option</option>
                    <option value="Diploma">Diploma</option>
                    <option value="FYUG">FYUG</option>
                    <option value="B.Tech">B.Tech</option>
                    <option value="KTU">KTU</option>
                    <option value="MCA">MCA</option>
                    <option value="M.Tech">M.Tech</option>
                    <option value="Others">Others</option>
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {errors.internshipOption}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group style={{ position: 'relative' }}>
                  <Form.Label>Technology / Course *</Form.Label>
                  <Form.Control
                    type="text"
                    name="course"
                    value={showCourseDropdown ? courseSearch : formData.course}
                    onChange={handleCourseInputChange}
                    onFocus={handleCourseInputFocus}
                    onBlur={handleCourseInputBlur}
                    isInvalid={!!errors.course}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                    placeholder="Search or type e.g. MERN STACK, Python..."
                    autoComplete="off"
                  />
                  {showCourseDropdown && filteredCourses.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      zIndex: 1050,
                      background: '#1e293b',
                      border: '1px solid #475569',
                      borderRadius: '6px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.4)'
                    }}>
                      {filteredCourses.map((c, idx) => (
                        <div
                          key={idx}
                          onMouseDown={() => handleCourseSelect(c)}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            color: '#e2e8f0',
                            fontSize: '0.875rem',
                            borderBottom: idx < filteredCourses.length - 1 ? '1px solid #334155' : 'none'
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = '#334155'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          {c}
                        </div>
                      ))}
                    </div>
                  )}
                  <Form.Control.Feedback type="invalid">
                    {errors.course}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Mode of Course *</Form.Label>
                  <Form.Select
                    name="modeOfCourse"
                    value={formData.modeOfCourse}
                    onChange={handleChange}
                    isInvalid={!!errors.modeOfCourse}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  >
                    <option value="">Select Mode</option>
                    <option value="online">Online</option>
                    <option value="offline">Offline</option>
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {errors.modeOfCourse}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label>Count of Students *</Form.Label>
                  <Form.Control
                    type="number"
                    name="studentCount"
                    value={formData.studentCount}
                    onChange={handleChange}
                    isInvalid={!!errors.studentCount}
                    className="bg-dark text-white border-secondary"
                    min="1"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.studentCount}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label>Fees Per Head *</Form.Label>
                  <Form.Control
                    type="number"
                    name="feesPerHead"
                    value={formData.feesPerHead}
                    onChange={handleChange}
                    isInvalid={!!errors.feesPerHead}
                    className="bg-dark text-white border-secondary"
                    min="0"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.feesPerHead}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label>Total Fees (Calculated)</Form.Label>
                  <Form.Control
                    type="text"
                    name="fees"
                    value={formData.fees}
                    className="bg-dark text-white border-secondary fw-bold text-success"
                    disabled
                    readOnly
                  />
                </Form.Group>
              </Col>

              {/* Online Registered Students Selection Section */}
              <Col md={12}>
                <div className="p-3 rounded-3 border border-secondary border-opacity-50 mt-2" style={{ background: 'rgba(15, 23, 42, 0.65)' }}>
                  <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                    <div>
                      <h6 className="fw-bold text-white mb-0 d-flex align-items-center gap-2" style={{ fontSize: '0.95rem' }}>
                        <i className="bi bi-mortarboard-fill text-primary"></i>
                        Online Registered Students from College
                      </h6>
                      <small className="text-light opacity-75">
                        {formData.college ? `Showing candidates registered for "${formData.college}"` : 'Select a college above to automatically load registered students'}
                      </small>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      {formData.college && (
                        <Badge bg="primary" pill style={{ fontSize: '0.75rem' }}>
                          {registeredCollegeStudents.length} Found
                        </Badge>
                      )}
                      <Badge bg="success" pill style={{ fontSize: '0.75rem' }}>
                        {selectedStudentIds.length} Selected
                      </Badge>
                    </div>
                  </div>

                  {/* Search within registered students */}
                  {registeredCollegeStudents.length > 0 && (
                    <div className="mb-3 d-flex justify-content-between align-items-center gap-2 flex-wrap">
                      <div style={{ position: 'relative', maxWidth: '320px', width: '100%' }}>
                        <i className="bi bi-search" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}></i>
                        <input
                          type="text"
                          placeholder="Search by name, reg no, department..."
                          value={studentSearchTerm}
                          onChange={e => setStudentSearchTerm(e.target.value)}
                          className="form-control form-control-sm bg-dark text-white border-secondary ps-4"
                          style={{ fontSize: '0.8rem', borderRadius: '6px' }}
                        />
                      </div>
                      <Button
                        variant="outline-info"
                        size="sm"
                        className="py-1 px-3 rounded-pill fw-semibold"
                        style={{ fontSize: '0.75rem' }}
                        onClick={handleSelectAllStudents}
                      >
                        <i className={`bi ${filteredRegisteredStudents.length > 0 && filteredRegisteredStudents.every(s => selectedStudentIds.includes(s._id)) ? 'bi-dash-square' : 'bi-check-all'} me-1`}></i>
                        {filteredRegisteredStudents.length > 0 && filteredRegisteredStudents.every(s => selectedStudentIds.includes(s._id)) ? 'Deselect All' : 'Select All'}
                      </Button>
                    </div>
                  )}

                  {/* Registered Students Table / Feedback */}
                  {isLoadingStudents ? (
                    <div className="text-center py-4 text-light opacity-75">
                      <i className="bi bi-arrow-repeat spinner me-2 fs-5"></i>
                      Loading registered candidates from {formData.college}...
                    </div>
                  ) : !formData.college ? (
                    <div className="text-center py-4 text-muted small border border-secondary border-dashed rounded-3">
                      <i className="bi bi-building-exclamation fs-3 d-block mb-1 opacity-50 text-warning"></i>
                      Please type or select a <strong>College Name</strong> above to automatically load registered students.
                    </div>
                  ) : registeredCollegeStudents.length === 0 ? (
                    <div className="text-center py-4 text-muted small border border-secondary border-dashed rounded-3">
                      <i className="bi bi-people fs-3 d-block mb-1 opacity-50"></i>
                      No online registrations found for "{formData.college}".
                      <div className="mt-1 text-light opacity-75">
                        You can manually enter the count above or add student members below.
                      </div>
                    </div>
                  ) : (
                    <div className="table-responsive rounded-3 border border-secondary border-opacity-40" style={{ maxHeight: '250px', overflowY: 'auto' }}>
                      <table className="table table-dark table-hover align-middle mb-0" style={{ fontSize: '0.8rem' }}>
                        <thead className="table-dark text-uppercase sticky-top" style={{ fontSize: '0.7rem', letterSpacing: '0.5px' }}>
                          <tr>
                            <th style={{ width: '40px' }} className="text-center">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={filteredRegisteredStudents.length > 0 && filteredRegisteredStudents.every(s => selectedStudentIds.includes(s._id))}
                                onChange={handleSelectAllStudents}
                              />
                            </th>
                            <th>Student Name</th>
                            <th>Exam Reg No</th>
                            <th>Phone</th>
                            <th>Department</th>
                            <th>Semester</th>
                            <th>Preferred Tech</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredRegisteredStudents.map(stu => {
                            const isChecked = selectedStudentIds.includes(stu._id);
                            return (
                              <tr
                                key={stu._id}
                                onClick={() => handleToggleStudentSelection(stu)}
                                style={{ cursor: 'pointer', background: isChecked ? 'rgba(37, 99, 235, 0.15)' : 'transparent' }}
                              >
                                <td className="text-center" onClick={e => e.stopPropagation()}>
                                  <input
                                    type="checkbox"
                                    className="form-check-input"
                                    checked={isChecked}
                                    onChange={() => handleToggleStudentSelection(stu)}
                                  />
                                </td>
                                <td className="fw-bold text-white">
                                  {stu.name}
                                  {stu.formId && (
                                    <span className="badge bg-secondary ms-1.5" style={{ fontSize: '0.65rem' }}>
                                      {stu.formId}
                                    </span>
                                  )}
                                </td>
                                <td>
                                  {stu.examRegistrationNumber ? (
                                    <span className="badge bg-dark border border-secondary text-warning" style={{ fontSize: '0.7rem' }}>
                                      {stu.examRegistrationNumber}
                                    </span>
                                  ) : (
                                    <span className="text-muted fst-italic">-</span>
                                  )}
                                </td>
                                <td>
                                  {stu.phone ? (
                                    <span className="text-info">
                                      <i className="bi bi-telephone me-1"></i>
                                      {stu.phone}
                                    </span>
                                  ) : (
                                    <span className="text-muted">-</span>
                                  )}
                                </td>
                                <td>{stu.department || '-'}</td>
                                <td>{stu.semester || '-'}</td>
                                <td>
                                  <span className="badge bg-primary bg-opacity-20 text-primary border border-primary border-opacity-30" style={{ fontSize: '0.68rem' }}>
                                    {stu.technologyPreferred || 'General'}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Manual / Extra Members section */}
                  <div className="mt-3 pt-3 border-top border-secondary border-opacity-40">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 text-decoration-none text-info d-flex align-items-center gap-1"
                        style={{ fontSize: '0.8rem' }}
                        onClick={() => setShowManualSection(!showManualSection)}
                      >
                        <i className={`bi ${showManualSection ? 'bi-chevron-up' : 'bi-chevron-down'}`}></i>
                        {showManualSection ? 'Hide Extra Student Members' : '+ Add / Edit Extra Student Members Manually'}
                        {manualMembers.length > 0 && (
                          <Badge bg="secondary" className="ms-1">{manualMembers.length}</Badge>
                        )}
                      </Button>
                      {showManualSection && (
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="py-0.5 px-2"
                          style={{ fontSize: '0.75rem' }}
                          onClick={handleAddManualMember}
                        >
                          <i className="bi bi-plus me-1"></i>Add Row
                        </Button>
                      )}
                    </div>

                    {showManualSection && (
                      <div className="d-flex flex-column gap-2 mt-2">
                        {manualMembers.map((member, idx) => (
                          <div key={idx} className="p-2 rounded bg-dark border border-secondary border-opacity-40 d-flex gap-2 align-items-center flex-wrap">
                            <span className="text-muted small fw-bold" style={{ width: '20px' }}>#{idx + 1}</span>
                            <div style={{ flex: '1 1 180px' }}>
                              <input
                                type="text"
                                placeholder="Student Name *"
                                value={member.name}
                                onChange={e => handleManualMemberChange(idx, 'name', e.target.value)}
                                className="form-control form-control-sm bg-dark text-white border-secondary"
                              />
                            </div>
                            <div style={{ flex: '1 1 140px' }}>
                              <input
                                type="text"
                                placeholder="Exam Reg No"
                                value={member.regNumber}
                                onChange={e => handleManualMemberChange(idx, 'regNumber', e.target.value)}
                                className="form-control form-control-sm bg-dark text-white border-secondary"
                              />
                            </div>
                            <div style={{ flex: '1 1 130px' }}>
                              <input
                                type="tel"
                                placeholder="Phone"
                                value={member.phone}
                                onChange={e => handleManualMemberChange(idx, 'phone', e.target.value)}
                                className="form-control form-control-sm bg-dark text-white border-secondary"
                              />
                            </div>
                            <Button
                              variant="outline-danger"
                              size="sm"
                              className="py-1 px-2"
                              onClick={() => handleRemoveManualMember(idx)}
                            >
                              <i className="bi bi-trash"></i>
                            </Button>
                          </div>
                        ))}
                        {manualMembers.length === 0 && (
                          <div className="text-center py-2 text-muted small">
                            No manual members added. Click "+ Add Row" if you wish to add extra students manually.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Col>
            </>
          ) : (
            <>
              {/* Standard Internship Form Fields */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Name *</Form.Label>
                  <Form.Control
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    isInvalid={!!errors.name}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.name}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Duration *</Form.Label>
                  <Form.Control
                    type="text"
                    name="preferredDuration"
                    value={formData.preferredDuration}
                    onChange={handleChange}
                    isInvalid={!!errors.preferredDuration}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.preferredDuration}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Date of Birth *</Form.Label>
                  <Form.Control
                    type="date"
                    name="dob"
                    value={formData.dob}
                    onChange={handleChange}
                    isInvalid={!!errors.dob}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.dob}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Age *</Form.Label>
                  <Form.Control
                    type="number"
                    name="age"
                    value={formData.age}
                    onChange={handleChange}
                    isInvalid={!!errors.age}
                    className="bg-dark text-white border-secondary"
                    readOnly
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.age}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Email *</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    isInvalid={!!errors.email}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.email}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Phone *</Form.Label>
                  <Form.Control
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    isInvalid={!!errors.phone}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.phone}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={12}>
                <Form.Group>
                  <Form.Label>Address *</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    isInvalid={!!errors.address}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.address}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label>City *</Form.Label>
                  <Form.Control
                    type="text"
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    isInvalid={!!errors.city}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.city}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label>PIN Code *</Form.Label>
                  <Form.Control
                    type="text"
                    name="pin"
                    value={formData.pin}
                    onChange={handleChange}
                    isInvalid={!!errors.pin}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.pin}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={4}>
                <Form.Group>
                  <Form.Label>District *</Form.Label>
                  <Form.Control
                    type="text"
                    name="district"
                    value={formData.district}
                    onChange={handleChange}
                    isInvalid={!!errors.district}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.district}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>State *</Form.Label>
                  <Form.Control
                    type="text"
                    name="state"
                    value={formData.state}
                    onChange={handleChange}
                    isInvalid={!!errors.state}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.state}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Qualification *</Form.Label>
                  <Form.Select
                    name="qualification"
                    value={formData.qualification}
                    onChange={handleChange}
                    isInvalid={!!errors.qualification}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  >
                    <option value="">Select Qualification</option>
                    <option value="B.Tech">B.Tech</option>
                    <option value="M.Tech">M.Tech</option>
                    <option value="BachelorsDegree">Bachelors Degree</option>
                    <option value="MastersDegree">Masters Degree</option>
                    <option value="Diploma">Diploma</option>
                    <option value="Hse">HSE</option>
                    <option value="Other">Other</option>
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {errors.qualification}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group className="position-relative">
                  <Form.Label>Course *</Form.Label>
                  <Form.Control
                    type="text"
                    name="course"
                    value={formData.course}
                    onChange={handleCourseInputChange}
                    onFocus={handleCourseInputFocus}
                    onBlur={handleCourseInputBlur}
                    isInvalid={!!errors.course}
                    className="bg-dark text-white border-secondary"
                    placeholder="Type to search courses..."
                    autoComplete="off"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.course}
                  </Form.Control.Feedback>

                  {showCourseDropdown && (
                    <div 
                      className="position-absolute w-100 bg-dark border border-secondary mt-1 rounded shadow-lg z-3"
                      style={{
                        maxHeight: '200px',
                        overflowY: 'auto',
                        scrollbarWidth: 'none',        
                        msOverflowStyle: 'none',        
                      }}
                    >
                      {filteredCourses.length > 0 ? (
                        filteredCourses.map((c, index) => (
                          <div
                            key={index}
                            className="dropdown-item text-white p-2"
                            style={{ 
                              cursor: 'pointer',
                              borderBottom: '1px solid #444',
                              fontFamily: 'Inter, sans-serif'
                            }}
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => handleCourseSelect(c)}
                            onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'}
                            onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                          >
                            {c}
                          </div>
                        ))
                      ) : (
                        <div className="dropdown-item text-white p-2 text-center">
                          No courses found
                        </div>
                      )}
                    </div>
                  )}
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Mode of Course *</Form.Label>
                  <Form.Select
                    name="modeOfCourse"
                    value={formData.modeOfCourse}
                    onChange={handleChange}
                    isInvalid={!!errors.modeOfCourse}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  >
                    <option value="">Select Mode</option>
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {errors.modeOfCourse}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>

              <Col md={6}>
                <Form.Group>
                  <Form.Label>Fees *</Form.Label>
                  <Form.Control
                    type="number"
                    name="fees"
                    value={formData.fees}
                    onChange={handleChange}
                    isInvalid={!!errors.fees}
                    className="bg-dark text-white border-secondary"
                    disabled={isLoading}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.fees}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
            </>
          )}

          {student && (
            <Col md={6}>
              <Form.Group>
                <Form.Label>Status *</Form.Label>
                <Form.Select
                  name="projectStatus"
                  value={formData.projectStatus}
                  onChange={handleChange}
                  className="bg-dark text-white border-secondary"
                  disabled={isLoading}
                >
                  <option value="Joined">Joined</option>
                  <option value="ongoing">Ongoing</option>
                  <option value="completed">Completed</option>
                  <option value="dropped">Dropped</option>
                </Form.Select>
              </Form.Group>
            </Col>
          )}

          <Col md={6}>
            <Form.Group>
              <Form.Label>Date of Joining *</Form.Label>
              <Form.Control
                type="date"
                name="dateOfJoining"
                value={formData.dateOfJoining}
                onChange={handleChange}
                isInvalid={!!errors.dateOfJoining}
                className="bg-dark text-white border-secondary"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.dateOfJoining}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>
        </Row>

        {Object.keys(errors).length > 0 && (
          <Alert variant="danger" className="mt-3">
            Please fix the errors above before submitting.
          </Alert>
        )}

        <div className="d-flex gap-2 justify-content-end mt-4">
          <Button 
            variant="secondary" 
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button 
            variant="primary" 
            type="submit"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <i className="bi bi-arrow-repeat spinner me-2"></i>
                {student ? 'Updating...' : 'Adding...'}
              </>
            ) : (
              student ? 'Update Student' : 'Add Student'
            )}
          </Button>
        </div>
      </div>
    </Form>
  );
};

export default InternshipForm;