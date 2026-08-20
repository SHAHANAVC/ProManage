import axios from 'axios';
import React, { useState, useMemo } from 'react';
import { Form, Button, Row, Col, Alert } from 'react-bootstrap';
import api from '../../api';
import { useNavigate } from "react-router-dom";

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
    department: student?.department || ''
  });

  const isAcademic = formData.category === 'academic internship';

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

  const collegeList = useMemo(() => {
    const list = [
      // Thiruvananthapuram
      "College of Engineering Thiruvananthapuram",
      "Government Engineering College Barton Hill",
      "TKM College of Engineering",
      "Mar Baselios College of Engineering and Technology",
      "Sree Buddha College of Engineering",
      "Rajiv Gandhi Institute of Technology Kottayam",
      "Government College of Engineering Kannur",
      "Government Engineering College Thrissur",
      "NSS College of Engineering Palakkad",
      "Government Engineering College Wayanad",
      "LBS College of Engineering Kasaragod",
      "MES College of Engineering Kuttippuram",
      "Muthoot Institute of Technology and Science",
      "Saintgits College of Engineering",
      "Mangalam College of Engineering",
      "Toc H Institute of Science and Technology",
      "Viswajyothi College of Engineering",
      "Federal Institute of Science and Technology",
      "SCMS School of Engineering and Technology",
      "Adi Shankara Institute of Engineering and Technology",
      "Mahatma Gandhi University",
      "Kerala Technological University",
      "APJ Abdul Kalam Technological University",
      "University of Kerala",
      "University of Calicut",
      "Cochin University of Science and Technology",
      "Kerala University of Fisheries and Ocean Studies",
      "Kerala Agricultural University",
      "Central University of Kerala",
      "National Institute of Technology Calicut",
      "National Institute of Technology Tiruchirappalli",
      "Indian Institute of Information Technology Kottayam",
      "Indian Institute of Science Education and Research Thiruvananthapuram",
      "College of Engineering Kidangoor",
      "Model Engineering College",
      "RIT College of Engineering",
      "Amal Jyothi College of Engineering",
      "BMS College of Engineering",
      "Jyothi Engineering College",
      "MEA Engineering College",
      "Malabar College of Engineering and Technology",
      "Travancore Engineering College",
      "Ilahia College of Engineering and Technology",
      "Excel Engineering College",
      "Ahalia School of Engineering and Technology",
      "AWH Engineering College",
      "KMCT College of Engineering",
      "Parisutham Institute of Technology and Science",
      "Sri Vellappally Natesan College of Engineering",
      "Albertian Institute of Science and Technology",
      "Providence College of Engineering",
      "DePaul Institute of Science and Technology",
      "Younus College of Engineering and Technology",
      "College of Engineering Munnar",
      "Nirmala College of Engineering",
      "Sree Narayana Gurukulam College of Engineering",
      "Government Polytechnic College Thiruvananthapuram",
      "Government Polytechnic College Kalamassery",
      "Government Polytechnic College Shoranur",
      "Government Polytechnic College Kozhikode",
      "SAFI College",
      "KGPTC",
      "VEDAVYASA COLLEGE KARADPARAMBA",
      "Other"
    ];
    return [...list].sort((a, b) => {
      if (a.trim().toLowerCase() === "other") return 1;
      if (b.trim().toLowerCase() === "other") return -1;
      return a.localeCompare(b, undefined, { sensitivity: 'base' });
    });
  }, []);

  const filteredColleges = useMemo(() => {
    if (!collegeSearch) return collegeList;
    return collegeList.filter(c =>
      c.toLowerCase().includes(collegeSearch.toLowerCase())
    );
  }, [collegeSearch, collegeList]);

  const [errors, setErrors] = useState({});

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

    if (!isAcademic && formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (formData.phone && !/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid 10-digit phone number';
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

        // For academic internship, calculate total fees on submit to be extra safe
        if (isAcademic) {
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
                <Form.Group>
                  <Form.Label>Student Name *</Form.Label>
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
                  <Form.Label>Phone Number *</Form.Label>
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