import React, { useState, useMemo, useEffect } from 'react';
import { Form, Button, Row, Col, Alert, Badge } from 'react-bootstrap';
import api from '../../api';
import COLLEGE_LIST from '../../constants/colleges';
import { getTodayISTDateString, toISTDateInputString } from '../../utils/dateUtils';

const AcademicInternshipForm = ({ student, onSave, onCancel }) => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    institution: student?.institution || '',
    name: student?.name || '',
    phone: student?.phone || '',
    email: student?.email || '',
    college: student?.college || '',
    department: student?.department || '',
    semester: student?.semester || '',
    internshipOption: student?.internshipOption || 'B.Tech',
    course: student?.course || '',
    modeOfCourse: student?.modeOfCourse || 'offline',
    preferredDuration: student?.preferredDuration || '',
    dateOfJoining: student?.dateOfJoining ? toISTDateInputString(student.dateOfJoining) : getTodayISTDateString(),
    studentCount: student?.studentCount || 1,
    feesPerHead: student?.feesPerHead || 0,
    fees: student?.fees || '0',
    category: 'academic internship',
    projectStatus: student?.projectStatus || 'Joined',
    groupMembers: student?.groupMembers || []
  });

  // State for online registered students from selected college
  const [registeredCollegeStudents, setRegisteredCollegeStudents] = useState([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [studentDepartmentFilter, setStudentDepartmentFilter] = useState('all');
  const [studentSemesterFilter, setStudentSemesterFilter] = useState('all');

  // Student Name Autocomplete Search state
  const [nameSearchResults, setNameSearchResults] = useState([]);
  const [showNameDropdown, setShowNameDropdown] = useState(false);
  const [isSearchingName, setIsSearchingName] = useState(false);

  // Manual Members
  const [manualMembers, setManualMembers] = useState(
    student?.groupMembers && student.groupMembers.length > 0
      ? student.groupMembers.map(m => ({
          name: m.name || '',
          regNumber: m.regNumber || '',
          phone: m.phone || '',
          email: m.email || ''
        }))
      : []
  );
  const [showManualSection, setShowManualSection] = useState(false);

  // Course dropdown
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
    return courseList.filter(c => c.toLowerCase().includes(courseSearch.toLowerCase()));
  }, [courseSearch, courseList]);

  // Duration dropdown
  const [showDurationDropdown, setShowDurationDropdown] = useState(false);
  const [durationSearch, setDurationSearch] = useState('');
  const durationList = useMemo(() => [
    "1 Week",
    "2 Weeks",
    "3 Weeks",
    "15 Days",
    "1 Month",
    "2 Months",
    "3 Months",
    "6 Months"
  ], []);

  const filteredDurations = useMemo(() => {
    if (!durationSearch) return durationList;
    return durationList.filter(d => d.toLowerCase().includes(durationSearch.toLowerCase()));
  }, [durationSearch, durationList]);

  // Department dropdown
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

  // College dropdown
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
  const [collegeSearch, setCollegeSearch] = useState('');
  const collegeList = COLLEGE_LIST;

  const filteredColleges = useMemo(() => {
    if (!collegeSearch) return collegeList;
    return collegeList.filter(c => c.toLowerCase().includes(collegeSearch.toLowerCase()));
  }, [collegeSearch, collegeList]);

  const [errors, setErrors] = useState({});

  // Search candidate by name autocomplete
  useEffect(() => {
    if (!formData.name || formData.name.trim().length < 2) {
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
  }, [formData.name]);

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

  // Fetch registered students when college changes
  useEffect(() => {
    if (!formData.college || formData.college.trim().length < 2) {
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
  }, [formData.college]);

  const hasAutoMatchedRef = React.useRef(false);

  // Auto-match registered online students in edit mode
  useEffect(() => {
    if (!registeredCollegeStudents || registeredCollegeStudents.length === 0) return;
    if (!student) return;
    if (hasAutoMatchedRef.current) return;

    const existingGroup = student.groupMembers || [];
    const matchedIds = [];
    const unmatchedManualMembers = [];

    // 1. Check existing group members against online candidates
    existingGroup.forEach(m => {
      const match = registeredCollegeStudents.find(s => {
        const idMatch = m._id && String(s._id) === String(m._id);
        const regMatch = m.regNumber && (
          (s.examRegistrationNumber && s.examRegistrationNumber.trim().toUpperCase() === m.regNumber.trim().toUpperCase()) ||
          (s.formId && s.formId.trim().toUpperCase() === m.regNumber.trim().toUpperCase())
        );
        const phoneMatch = m.phone && s.phone && s.phone.replace(/\D/g, '') === m.phone.replace(/\D/g, '');
        const namePhoneMatch = m.name && s.name &&
          m.name.trim().toUpperCase() === s.name.trim().toUpperCase() &&
          m.phone && s.phone &&
          s.phone.replace(/\D/g, '') === m.phone.replace(/\D/g, '');
        const nameRegMatch = m.name && s.name &&
          m.name.trim().toUpperCase() === s.name.trim().toUpperCase() &&
          m.regNumber && s.examRegistrationNumber &&
          s.examRegistrationNumber.trim().toUpperCase() === m.regNumber.trim().toUpperCase();

        return idMatch || regMatch || phoneMatch || namePhoneMatch || nameRegMatch;
      });

      if (match) {
        matchedIds.push(match._id);
      } else if (m.name && m.name.trim()) {
        unmatchedManualMembers.push({
          name: m.name || '',
          regNumber: m.regNumber || '',
          phone: m.phone || '',
          email: m.email || ''
        });
      }
    });

    // 2. Also check if primary student matches any online candidate
    registeredCollegeStudents.forEach(s => {
      if (!matchedIds.includes(s._id)) {
        const phoneMatch = student.phone && s.phone && s.phone.replace(/\D/g, '') === s.phone.replace(/\D/g, '');
        const nameMatch = student.name && s.name && student.name.trim().toUpperCase() === s.name.trim().toUpperCase();
        const regMatch = student.examRegistrationNumber && s.examRegistrationNumber &&
          student.examRegistrationNumber.trim().toUpperCase() === s.examRegistrationNumber.trim().toUpperCase();
        if ((phoneMatch && nameMatch) || (regMatch && nameMatch) || (phoneMatch && !existingGroup.length)) {
          matchedIds.push(s._id);
        }
      }
    });

    if (matchedIds.length > 0) {
      const uniqueMatchedIds = Array.from(new Set(matchedIds));
      setSelectedStudentIds(uniqueMatchedIds);
      setManualMembers(unmatchedManualMembers);
      hasAutoMatchedRef.current = true;
    }
  }, [registeredCollegeStudents, student]);

  // Extract unique departments & semesters from registeredCollegeStudents for filter dropdowns
  const availableDepartments = useMemo(() => {
    const deps = new Set(registeredCollegeStudents.map(s => s.department?.trim()).filter(Boolean));
    return Array.from(deps).sort();
  }, [registeredCollegeStudents]);

  const availableSemesters = useMemo(() => {
    const sems = new Set(registeredCollegeStudents.map(s => s.semester?.trim()).filter(Boolean));
    return Array.from(sems).sort();
  }, [registeredCollegeStudents]);

  const filteredRegisteredStudents = useMemo(() => {
    return registeredCollegeStudents.filter(s => {
      const term = studentSearchTerm.toLowerCase().trim();
      const matchesSearch = !term ||
        (s.name || '').toLowerCase().includes(term) ||
        (s.examRegistrationNumber || '').toLowerCase().includes(term) ||
        (s.formId || '').toLowerCase().includes(term) ||
        (s.department || '').toLowerCase().includes(term) ||
        (s.semester || '').toLowerCase().includes(term) ||
        (s.technologyPreferred || '').toLowerCase().includes(term) ||
        (s.phone || '').includes(term);

      const matchesDept = studentDepartmentFilter === 'all' ||
        (s.department && s.department.toLowerCase().trim() === studentDepartmentFilter.toLowerCase().trim());

      const matchesSem = studentSemesterFilter === 'all' ||
        (s.semester && s.semester.toLowerCase().trim() === studentSemesterFilter.toLowerCase().trim());

      return matchesSearch && matchesDept && matchesSem;
    });
  }, [registeredCollegeStudents, studentSearchTerm, studentDepartmentFilter, studentSemesterFilter]);

  // Toggle single student selection
  const handleToggleStudentSelection = (stu) => {
    setSelectedStudentIds(prev => {
      const exists = prev.includes(stu._id);
      const nextIds = exists ? prev.filter(id => id !== stu._id) : [...prev, stu._id];

      const validManuals = manualMembers.filter(m => m.name && m.name.trim());
      const totalCount = nextIds.length + validManuals.length;
      const count = Math.max(1, totalCount);
      const perHead = parseFloat(formData.feesPerHead || 0);

      const selectedList = registeredCollegeStudents.filter(s => nextIds.includes(s._id));
      // When newly checking stu, prioritize stu's details; otherwise use the first in selectedList or validManuals
      const activeStu = !exists ? stu : (selectedList[0] || (validManuals[0] ? { name: validManuals[0].name, phone: validManuals[0].phone } : null));

      setFormData(f => ({
        ...f,
        studentCount: count,
        fees: (count * perHead).toString(),
        name: activeStu?.name || f.name,
        phone: activeStu?.phone || f.phone,
        email: activeStu?.email || f.email,
        department: activeStu?.department || f.department,
        semester: activeStu?.semester || f.semester,
        course: activeStu?.technologyPreferred || f.course
      }));

      return nextIds;
    });
  };

  // Select all / Deselect all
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
    const validManuals = manualMembers.filter(m => m.name && m.name.trim());
    const totalCount = nextIds.length + validManuals.length;
    const count = Math.max(1, totalCount);
    const perHead = parseFloat(formData.feesPerHead || 0);

    const selectedList = registeredCollegeStudents.filter(s => nextIds.includes(s._id));
    const firstStudent = filteredRegisteredStudents[0] || selectedList[0] || (validManuals[0] ? { name: validManuals[0].name, phone: validManuals[0].phone } : null);

    setFormData(f => ({
      ...f,
      studentCount: count,
      fees: (count * perHead).toString(),
      name: firstStudent?.name || f.name,
      phone: firstStudent?.phone || f.phone,
      email: firstStudent?.email || f.email,
      department: (studentDepartmentFilter !== 'all' ? studentDepartmentFilter : (firstStudent?.department || f.department)),
      semester: (studentSemesterFilter !== 'all' ? studentSemesterFilter : (firstStudent?.semester || f.semester)),
      course: firstStudent?.technologyPreferred || f.course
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
    let finalValue = value;
    if (field === 'phone') {
      finalValue = value.replace(/\D/g, '').slice(0, 10);
    }

    setManualMembers(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: finalValue };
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

    if (errors[`memberName_${index}`] || errors[`memberPhone_${index}`] || errors[`memberEmail_${index}`]) {
      setErrors(prev => {
        const copy = { ...prev };
        delete copy[`memberName_${index}`];
        delete copy[`memberPhone_${index}`];
        delete copy[`memberEmail_${index}`];
        return copy;
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let finalValue = value;
    if (name === 'phone') {
      finalValue = value.replace(/\D/g, '').slice(0, 10);
    }

    setFormData(prev => {
      const updated = { ...prev, [name]: finalValue };

      if (name === 'studentCount' || name === 'feesPerHead') {
        const count = parseInt(updated.studentCount || 0, 10);
        const perHead = parseFloat(updated.feesPerHead || 0);
        updated.fees = (count * perHead).toString();
      }

      return updated;
    });

    if (errors[name]) {
      setErrors(prev => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }

    if (apiError) setApiError('');
  };

  const handleCourseSelect = (course) => {
    setFormData(prev => ({ ...prev, course }));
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

  const handleDurationSelect = (preferredDuration) => {
    setFormData(prev => ({ ...prev, preferredDuration }));
    setDurationSearch('');
    setShowDurationDropdown(false);
  };

  const handleDurationInputChange = (e) => {
    const value = e.target.value;
    setDurationSearch(value);
    setFormData(prev => ({ ...prev, preferredDuration: value }));
    setShowDurationDropdown(true);
  };

  const handleDepartmentSelect = (department) => {
    setFormData(prev => ({ ...prev, department }));
    setDepartmentSearch('');
    setShowDepartmentDropdown(false);
  };

  const handleDepartmentInputChange = (e) => {
    const value = e.target.value;
    setDepartmentSearch(value);
    setFormData(prev => ({ ...prev, department: value }));
    setShowDepartmentDropdown(true);
  };

  const validateForm = () => {
    const newErrors = {};
    const requiredFields = [
      'institution', 'name', 'phone', 'college', 'department',
      'semester', 'preferredDuration', 'internshipOption',
      'studentCount', 'feesPerHead', 'course', 'modeOfCourse'
    ];

    requiredFields.forEach(field => {
      if (!formData[field] && formData[field] !== 0) {
        newErrors[field] = `${field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')} is required`;
      }
    });

    // Email is OPTIONAL (only check format if provided)
    if (formData.email && formData.email.trim() && !/\S+@\S+\.\S+/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Phone is MANDATORY & must be 10 digits
    if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone) && !/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    }

    // Validate manual extra members if added
    manualMembers.forEach((member, index) => {
      const hasAnyData = member.name?.trim() || member.regNumber?.trim() || member.phone?.trim() || member.email?.trim();
      if (hasAnyData || manualMembers.length > 0) {
        if (!member.name || !member.name.trim()) {
          newErrors[`memberName_${index}`] = `Member ${index + 1} Name is required`;
        }

        const phoneVal = (member.phone || '').trim();
        if (!phoneVal) {
          newErrors[`memberPhone_${index}`] = `Member ${index + 1} Phone Number is required`;
        } else if (!/^[6-9]\d{9}$/.test(phoneVal) && !/^\d{10}$/.test(phoneVal)) {
          newErrors[`memberPhone_${index}`] = `Member ${index + 1} must have a valid 10-digit mobile number`;
        }

        const emailVal = (member.email || '').trim();
        if (emailVal && !/\S+@\S+\.\S+/.test(emailVal)) {
          newErrors[`memberEmail_${index}`] = `Member ${index + 1} email is invalid`;
        }
      }
    });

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

        const selectedOnlineMembers = registeredCollegeStudents
          .filter(s => selectedStudentIds.includes(s._id))
          .map(s => ({
            name: s.name ? s.name.trim().toUpperCase() : '',
            regNumber: s.examRegistrationNumber ? s.examRegistrationNumber.trim().toUpperCase() : (s.formId ? s.formId.trim().toUpperCase() : ''),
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
          if (!payload.name) payload.name = allMembers[0].name;
          if (!payload.phone) payload.phone = allMembers[0].phone;
        }

        payload.fees = parseInt(payload.studentCount || 0, 10) * parseFloat(payload.feesPerHead || 0);
        payload.feesPerHead = parseFloat(payload.feesPerHead || 0);
        payload.studentCount = parseInt(payload.studentCount || 1, 10);

        if (student?._id) {
          response = await api.put(`/registrations/${student._id}`, payload);
          alert("Academic Internship updated successfully!");
        } else {
          response = await api.post('/registrations', payload);
          alert("Academic Internship registered successfully!");
        }

        setIsSubmitted(true);
        if (onSave) {
          onSave(response.data);
        }
      } catch (error) {
        console.error("Error submitting academic internship:", error);
        const msg = error.response?.data?.message ||
          (error.response?.data?.errors && error.response.data.errors.map(e => e.message).join(', ')) ||
          error.message ||
          "An error occurred!";
        setApiError(msg);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      institution: '',
      name: '',
      phone: '',
      email: '',
      college: '',
      department: '',
      semester: '',
      internshipOption: 'B.Tech',
      course: '',
      modeOfCourse: 'offline',
      preferredDuration: '',
      dateOfJoining: getTodayISTDateString(),
      studentCount: 1,
      feesPerHead: 0,
      fees: '0',
      category: 'academic internship',
      projectStatus: 'Joined',
      groupMembers: []
    });
    setSelectedStudentIds([]);
    setManualMembers([]);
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
            {student ? 'Academic Internship updated successfully!' : 'Academic Internship registered successfully!'}
          </p>
          <div className="d-flex gap-2 justify-content-center">
            <Button variant="outline-success" onClick={resetForm}>
              {student ? 'Edit Again' : 'Add Another Group / Student'}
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
            {student ? 'Updating academic internship...' : 'Registering academic internship...'}
          </Alert>
        )}

        <Row className="g-3">
          {/* Institution */}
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

          {/* Student Name with Autocomplete */}
          <Col md={6}>
            <Form.Group style={{ position: 'relative' }}>
              <div className="d-flex justify-content-between align-items-center">
                <Form.Label>Student / Leader Name *</Form.Label>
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

          {/* Phone Number */}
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

          {/* Email */}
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

          {/* College Name Searchable */}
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
                Not in list? Type directly to save custom college.
              </Form.Text>
            </Form.Group>
          </Col>

          {/* Department Searchable */}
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

          {/* Semester */}
          <Col md={6}>
            <Form.Group>
              <Form.Label>Semester *</Form.Label>
              <Form.Control
                type="text"
                name="semester"
                value={formData.semester}
                onChange={handleChange}
                isInvalid={!!errors.semester}
                placeholder="e.g. S4, S6, S8"
                className="bg-dark text-white border-secondary"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.semester}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Preferred Duration */}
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
                placeholder="Search or type duration e.g. 15 Days, 1 Month..."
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

          {/* Type of Internship Option */}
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
                <option value="Diploma">Diploma / Polytechnic</option>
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

          {/* Technology / Course */}
          <Col md={6}>
            <Form.Group style={{ position: 'relative' }}>
              <Form.Label>Technology / Course *</Form.Label>
              <Form.Control
                type="text"
                name="course"
                value={showCourseDropdown ? courseSearch : formData.course}
                onChange={handleCourseInputChange}
                onFocus={() => { setCourseSearch(formData.course || ''); setShowCourseDropdown(true); }}
                onBlur={() => setTimeout(() => setShowCourseDropdown(false), 200)}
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

          {/* Mode of Course */}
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
                <option value="offline">Offline</option>
                <option value="online">Online</option>
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errors.modeOfCourse}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Student Count */}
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

          {/* Fees Per Head */}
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

          {/* Total Fees */}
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

              {/* Search & Filter Controls within registered students */}
              {registeredCollegeStudents.length > 0 && (
                <div className="mb-3 d-flex flex-wrap align-items-center gap-2">
                  {/* Search Input */}
                  <div style={{ position: 'relative', minWidth: '170px', flex: '1 1 180px' }}>
                    <i className="bi bi-search" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}></i>
                    <input
                      type="text"
                      placeholder="Search name, reg no, phone..."
                      value={studentSearchTerm}
                      onChange={e => setStudentSearchTerm(e.target.value)}
                      className="form-control form-control-sm bg-dark text-white border-secondary ps-4"
                      style={{ fontSize: '0.8rem', borderRadius: '6px' }}
                    />
                  </div>

                  {/* Department Filter */}
                  <div style={{ minWidth: '150px', flex: '1 1 150px' }}>
                    <select
                      value={studentDepartmentFilter}
                      onChange={e => {
                        const val = e.target.value;
                        setStudentDepartmentFilter(val);
                        if (val !== 'all') {
                          setFormData(f => ({ ...f, department: val }));
                        }
                      }}
                      className="form-select form-select-sm bg-dark text-white border-secondary"
                      style={{ fontSize: '0.8rem', borderRadius: '6px' }}
                    >
                      <option value="all">All Departments ({registeredCollegeStudents.length})</option>
                      {availableDepartments.map((dept, idx) => {
                        const count = registeredCollegeStudents.filter(s => s.department?.trim() === dept).length;
                        return (
                          <option key={idx} value={dept}>
                            {dept} ({count})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Semester Filter */}
                  <div style={{ minWidth: '120px', flex: '1 1 120px' }}>
                    <select
                      value={studentSemesterFilter}
                      onChange={e => {
                        const val = e.target.value;
                        setStudentSemesterFilter(val);
                        if (val !== 'all') {
                          setFormData(f => ({ ...f, semester: val }));
                        }
                      }}
                      className="form-select form-select-sm bg-dark text-white border-secondary"
                      style={{ fontSize: '0.8rem', borderRadius: '6px' }}
                    >
                      <option value="all">All Semesters</option>
                      {availableSemesters.map((sem, idx) => {
                        const count = registeredCollegeStudents.filter(s => s.semester?.trim() === sem).length;
                        return (
                          <option key={idx} value={sem}>
                            {sem.toUpperCase()} ({count})
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* Clear Filter Button */}
                  {(studentSearchTerm || studentDepartmentFilter !== 'all' || studentSemesterFilter !== 'all') && (
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      className="py-1 px-2 text-white border-secondary d-flex align-items-center gap-1"
                      style={{ fontSize: '0.75rem', borderRadius: '6px' }}
                      onClick={() => {
                        setStudentSearchTerm('');
                        setStudentDepartmentFilter('all');
                        setStudentSemesterFilter('all');
                      }}
                      title="Clear Filters"
                    >
                      <i className="bi bi-arrow-counterclockwise"></i>
                      <span>Clear</span>
                    </Button>
                  )}

                  {/* Select All / Deselect All Button */}
                  <Button
                    variant="outline-info"
                    size="sm"
                    className="py-1 px-3 rounded-pill fw-semibold ms-auto"
                    style={{ fontSize: '0.75rem' }}
                    onClick={handleSelectAllStudents}
                  >
                    <i className={`bi ${filteredRegisteredStudents.length > 0 && filteredRegisteredStudents.every(s => selectedStudentIds.includes(s._id)) ? 'bi-dash-square' : 'bi-check-all'} me-1`}></i>
                    {filteredRegisteredStudents.length > 0 && filteredRegisteredStudents.every(s => selectedStudentIds.includes(s._id)) ? 'Deselect Filtered' : `Select Filtered (${filteredRegisteredStudents.length})`}
                  </Button>
                </div>
              )}

              {/* Registered Students Table */}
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

              {/* Manual Members Section */}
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
                      <div key={idx} className="p-2 rounded bg-dark border border-secondary border-opacity-40">
                        <div className="d-flex gap-2 align-items-center flex-wrap">
                          <span className="text-muted small fw-bold" style={{ width: '20px' }}>#{idx + 1}</span>
                          <div style={{ flex: '1 1 180px' }}>
                            <input
                              type="text"
                              placeholder="Student Name *"
                              value={member.name}
                              onChange={e => handleManualMemberChange(idx, 'name', e.target.value)}
                              className={`form-control form-control-sm bg-dark text-white border-secondary ${errors[`memberName_${idx}`] ? 'is-invalid' : ''}`}
                            />
                            {errors[`memberName_${idx}`] && (
                              <div className="invalid-feedback d-block" style={{ fontSize: '0.7rem' }}>
                                {errors[`memberName_${idx}`]}
                              </div>
                            )}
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
                          <div style={{ flex: '1 1 140px' }}>
                            <input
                              type="tel"
                              placeholder="Phone * (10 Digits)"
                              maxLength={10}
                              value={member.phone}
                              onChange={e => handleManualMemberChange(idx, 'phone', e.target.value)}
                              className={`form-control form-control-sm bg-dark text-white border-secondary ${errors[`memberPhone_${idx}`] ? 'is-invalid' : ''}`}
                            />
                            {errors[`memberPhone_${idx}`] && (
                              <div className="invalid-feedback d-block" style={{ fontSize: '0.7rem' }}>
                                {errors[`memberPhone_${idx}`]}
                              </div>
                            )}
                          </div>
                          <div style={{ flex: '1 1 160px' }}>
                            <input
                              type="email"
                              placeholder="Email (Optional)"
                              value={member.email}
                              onChange={e => handleManualMemberChange(idx, 'email', e.target.value)}
                              className={`form-control form-control-sm bg-dark text-white border-secondary ${errors[`memberEmail_${idx}`] ? 'is-invalid' : ''}`}
                            />
                            {errors[`memberEmail_${idx}`] && (
                              <div className="invalid-feedback d-block" style={{ fontSize: '0.7rem' }}>
                                {errors[`memberEmail_${idx}`]}
                              </div>
                            )}
                          </div>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            className="py-0 px-2"
                            onClick={() => handleRemoveManualMember(idx)}
                          >
                            <i className="bi bi-trash"></i>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Col>
        </Row>

        {/* Buttons */}
        <div className="d-flex justify-content-end gap-2 mt-4 pt-3 border-top border-secondary">
          {onCancel && (
            <Button
              variant="outline-secondary"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
          )}
          <Button
            variant="primary"
            type="submit"
            disabled={isLoading}
            className="px-4 fw-semibold"
          >
            {isLoading ? (
              <>
                <i className="bi bi-arrow-repeat spinner me-2"></i>
                Saving...
              </>
            ) : (
              student ? 'Update Academic Internship' : 'Register Academic Internship'
            )}
          </Button>
        </div>
      </div>
    </Form>
  );
};

export default AcademicInternshipForm;
