import React, { useState, useMemo } from 'react';
import { Form, Button, Row, Col, Card, Alert } from 'react-bootstrap';
import api from '../../api';
import { useNavigate } from 'react-router-dom';
import COLLEGE_LIST from '../../constants/colleges';

const ProjectForm = ({ student, onSave, onCancel }) => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    category: 'project',
    pcategory: student?.pcategory || '',
    institution: student?.institution || '',
    college: student?.college || '',
    dateOfJoining: student?.dateOfJoining ? student.dateOfJoining.split("T")[0] : '',
    expectedDeliveryDate: student?.expectedDeliveryDate ? student.expectedDeliveryDate.split("T")[0] : '',
    fees: student?.fees || '',
    technology: student?.technology || '',
    leaderName: student?.leaderName || '',
    projectName: student?.projectName || '',
    department: student?.department || '',
    modeOfCourse: student?.modeOfCourse || '',
    description: student?.description || '',
    projectStatus: student?.projectStatus || 'Joined',
    groupMembers: student?.groupMembers || [
      { name: '', email: '', phone: '', regNumber: '' }
    ]
  });

  const [errors, setErrors] = useState({});
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
  const [collegeSearch, setCollegeSearch] = useState('');
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
  const [departmentSearch, setDepartmentSearch] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [showTechnologyDropdown, setShowTechnologyDropdown] = useState(false);
  const [technologySearch, setTechnologySearch] = useState('');

  const technologyList = [
    "MERN STACK",
    "PYTHON FULL STACK",
    "JAVA FULL STACK",
    "FLUTTER",
    "DATA SCIENCE & AI",
    "CYBER SECURITY",
    "UI/UX DESIGN",
    "EMBEDDED SYSTEMS & IOT",
    "PHP / LARAVEL",
    "REACT NATIVE",
    "DOT NET FULL STACK"
  ];

  // Department list data
  const departmentList = [
    "Computer Science",
    "Computer Science and Engineering",
    "Information Technology",
    "Computer Engineering",
    "Electrical Engineering",
    "Electronics and Communication Engineering",
    "Electronics Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
    "Electronics and Electrical Engineering",
    "Biomedical Engineering",
    "Instrumentation Engineering",
    "Electrical and Electronics Engineering",
    "Artificial Intelligence",
    "Data Science",
    "AI and Data Science",
    "Cyber Security",
    "AI and Machine Learning",
    "Computer Hardware Engineering",
    "Computer Applications",
    "Information Science",
    "Software Engineering",
    "BCA",
    "MCA",
    "Other"
  ];

  // Master college list
  const collegeList = COLLEGE_LIST;

  // Filter colleges based on search input
  const filteredColleges = useMemo(() => {
    if (!collegeSearch) return collegeList;
    return collegeList.filter(college => 
      college.toLowerCase().includes(collegeSearch.toLowerCase())
    );
  }, [collegeSearch, collegeList]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear API error when user starts typing
    if (apiError) setApiError('');
  };

  const handleCollegeSelect = (college) => {
    setFormData(prev => ({
      ...prev,
      college: college
    }));
    setCollegeSearch('');
    setShowCollegeDropdown(false);
  };

  const handleCollegeInputChange = (e) => {
    const value = e.target.value;
    setCollegeSearch(value);
    setFormData(prev => ({
      ...prev,
      college: value
    }));
    setShowCollegeDropdown(true);
  };

  const handleCollegeInputFocus = () => {
    setShowCollegeDropdown(true);
    if (formData.college) {
      setCollegeSearch(formData.college);
    }
  };

  const handleCollegeInputBlur = () => {
    setTimeout(() => setShowCollegeDropdown(false), 200);
  };

  const handleGroupMemberChange = (index, field, value) => {
    let finalVal = value;
    if (field === 'phone') {
      finalVal = value.replace(/\D/g, '').slice(0, 10);
    }
    const updatedMembers = [...formData.groupMembers];
    updatedMembers[index][field] = finalVal;
    setFormData(prev => {
      const nextData = {
        ...prev,
        groupMembers: updatedMembers
      };
      if (index === 0 && field === 'name') {
        nextData.leaderName = finalVal;
      }
      return nextData;
    });
  };

  const addGroupMember = () => {
    setFormData(prev => ({
      ...prev,
      groupMembers: [
        ...prev.groupMembers,
        { name: '', email: '', phone: '', regNumber: '' }
      ]
    }));
  };

  const removeGroupMember = (index) => {
    if (formData.groupMembers.length > 1) {
      const updatedMembers = formData.groupMembers.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        groupMembers: updatedMembers
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.institution) newErrors.institution = 'Institution is required';
    if (!formData.pcategory) newErrors.pcategory = 'Project Category is required';
    if (!formData.college) newErrors.college = 'College name is required';
    if (!formData.dateOfJoining) newErrors.dateOfJoining = 'Date of joining is required';
    if (!formData.fees) newErrors.fees = 'Fees is required';
    if (!formData.modeOfCourse) newErrors.modeOfCourse = 'Mode of course required';
    if (!formData.department) newErrors.department = 'Department is required';

    // Validate group members
    formData.groupMembers.forEach((member, index) => {
      if (!member.name) newErrors[`memberName_${index}`] = `Member ${index + 1} name is required`;
      if (member.email && member.email.trim() && !/\S+@\S+\.\S+/.test(member.email.trim())) {
        newErrors[`memberEmail_${index}`] = `Member ${index + 1} must have a valid email address`;
      }
      
      if (!member.phone) {
        newErrors[`memberPhone_${index}`] = `Member ${index + 1} phone is required`;
      } else if (!/^\d{10}$/.test(member.phone)) {
        newErrors[`memberPhone_${index}`] = `Member ${index + 1} must have a valid 10-digit phone number`;
      }      
      if (!member.regNumber) newErrors[`memberRegno_${index}`] = `Member ${index + 1} Reg No is required`;
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');
    
    const finalLeaderName = formData.groupMembers[0]?.name || '';
    const submissionData = {
      ...formData,
      fees: formData.fees !== '' && formData.fees !== undefined ? Number(formData.fees) : 0,
      leaderName: finalLeaderName
    };
    
    if (validateForm()) {
      setIsLoading(true);
      try {
        let response;

        if (student?._id) {
          response = await api.put(`/registrations/${student._id}`, submissionData);
        } else {
          response = await api.post('/registrations', submissionData);
        }

        alert(response.data.message || 'Registered successfully');
        
        if (onSave) {
          onSave(response.data);
        }
        
      } catch (error) {
        console.error(error);
        setApiError(error.response?.data?.message || "An error occurred!");
      } finally {
        setIsLoading(false);
      }
    }
  };

  const resetForm = () => {
    setIsSubmitted(false);
    setApiError('');
    setErrors({});
    
    if (!student) {
      setFormData({
        category: 'project',
        pcategory: '',
        institution: '',
        college: '',
        dateOfJoining: '',
        expectedDeliveryDate: '',
        leaderName: '',
        fees: '',
        technology: '',
        projectName: '',
        department: '',
        modeOfCourse: '',
        description: '',
        groupMembers: [{ name: '', email: '', phone: '', regNumber: '' }]
      });
    }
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
        {/* API Error Alert */}
        {apiError && (
          <Alert variant="danger" className="mb-3">
            <Alert.Heading>
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              Error
            </Alert.Heading>
            {apiError}
          </Alert>
        )}

        {/* Loading Indicator */}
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
                className="bg-dark text-white"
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

          <Col md={6}>
            <Form.Group className="position-relative">
              <Form.Label>College Name *</Form.Label>
              <Form.Control
                type="text"
                name="college"
                value={formData.college}
                onChange={handleCollegeInputChange}
                onFocus={handleCollegeInputFocus}
                onBlur={handleCollegeInputBlur}
                isInvalid={!!errors.college}
                className="bg-dark text-white"
                placeholder="Type to search colleges..."
                autoComplete="off"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.college}
              </Form.Control.Feedback>
              
              {/* College Dropdown */}
              {showCollegeDropdown && (
                <div 
                  className="position-absolute w-100 bg-dark border border-secondary mt-1 rounded shadow-lg z-3"
                  style={{
                    maxHeight: '200px',
                    overflowY: 'auto',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                >
                  {filteredColleges.length > 0 ? (
                    filteredColleges.map((college, index) => (
                      <div
                        key={index}
                        className="dropdown-item text-white p-2"
                        style={{ 
                          cursor: 'pointer',
                          borderBottom: '1px solid #444',
                          fontFamily: 'Inter, sans-serif'
                        }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => handleCollegeSelect(college)}
                        onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'}
                        onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                      >
                        {college}
                      </div>
                    ))
                  ) : (
                    <div className="dropdown-item text-white p-2 text-center">
                      No colleges found
                    </div>
                  )}
                </div>
              )}
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="position-relative">
              <Form.Label>Department *</Form.Label>
              <Form.Control
                type="text"
                name="department"
                value={formData.department}
                onChange={(e) => {
                  const value = e.target.value;
                  setFormData(prev => ({
                    ...prev,
                    department: value
                  }));
                  setDepartmentSearch(value);
                  setShowDepartmentDropdown(true);
                }}
                onFocus={() => setShowDepartmentDropdown(true)}
                onBlur={() => setTimeout(() => setShowDepartmentDropdown(false), 200)}
                isInvalid={!!errors.department}
                className="bg-dark text-white"
                placeholder="Type to search departments..."
                autoComplete="off"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.department}
              </Form.Control.Feedback>
              
              {/* Department Dropdown */}
              {showDepartmentDropdown && (
                <div 
                  className="position-absolute w-100 bg-dark border border-secondary mt-1 rounded shadow-lg z-3"
                  style={{ 
                    maxHeight: '200px',
                    overflowY: 'auto',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                >
                  {departmentList.filter(dept => 
                    dept.toLowerCase().includes((departmentSearch || '').toLowerCase())
                  ).length > 0 ? (
                    departmentList
                      .filter(dept => 
                        dept.toLowerCase().includes((departmentSearch || '').toLowerCase())
                      )
                      .map((department, index) => (
                        <div
                          key={index}
                          className="dropdown-item text-white p-2"
                          style={{ 
                            cursor: 'pointer',
                            borderBottom: '1px solid #444',
                            fontFamily: 'Inter, sans-serif'
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              department: department
                            }));
                            setDepartmentSearch('');
                            setShowDepartmentDropdown(false);
                          }}
                          onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'}
                          onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                        >
                          {department}
                        </div>
                      ))
                  ) : (
                    <div className="dropdown-item text-white p-2 text-center">
                      No departments found
                    </div>
                  )}
                </div>
              )}
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>Date of Joining *</Form.Label>
              <Form.Control
                type="date"
                name="dateOfJoining"
                value={formData.dateOfJoining}
                onChange={handleChange}
                isInvalid={!!errors.dateOfJoining}
                className="bg-dark text-white"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.dateOfJoining}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>Expected Delivery Date <span className="text-secondary small">(Optional)</span></Form.Label>
              <Form.Control
                type="date"
                name="expectedDeliveryDate"
                value={formData.expectedDeliveryDate}
                onChange={handleChange}
                className="bg-dark text-white"
                disabled={isLoading}
              />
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
                className="bg-dark text-white"
                placeholder="Enter fees amount"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.fees}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group className="position-relative">
              <Form.Label>Technology *</Form.Label>
              <Form.Control
                type="text"
                name="technology"
                value={formData.technology}
                onChange={(e) => {
                  const value = e.target.value;
                  setFormData(prev => ({
                    ...prev,
                    technology: value
                  }));
                  setTechnologySearch(value);
                  setShowTechnologyDropdown(true);
                }}
                onFocus={() => setShowTechnologyDropdown(true)}
                onBlur={() => setTimeout(() => setShowTechnologyDropdown(false), 200)}
                className="bg-dark text-white"
                placeholder="Search or type technology stack..."
                autoComplete="off"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.technology}
              </Form.Control.Feedback>

              {/* Technology Dropdown */}
              {showTechnologyDropdown && (
                <div 
                  className="position-absolute w-100 bg-dark border border-secondary mt-1 rounded shadow-lg z-3"
                  style={{ 
                    maxHeight: '200px',
                    overflowY: 'auto',
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                >
                  {technologyList.filter(tech => 
                    tech.toLowerCase().includes((technologySearch || '').toLowerCase())
                  ).length > 0 ? (
                    technologyList
                      .filter(tech => 
                        tech.toLowerCase().includes((technologySearch || '').toLowerCase())
                      )
                      .map((tech, index) => (
                        <div
                          key={index}
                          className="dropdown-item text-white p-2"
                          style={{ 
                            cursor: 'pointer',
                            borderBottom: '1px solid #444',
                            fontFamily: 'Inter, sans-serif'
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            setFormData(prev => ({
                              ...prev,
                              technology: tech
                            }));
                            setTechnologySearch('');
                            setShowTechnologyDropdown(false);
                          }}
                          onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'}
                          onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                        >
                          {tech}
                        </div>
                      ))
                  ) : (
                    <div className="dropdown-item text-white p-2 text-center">
                      Type custom technology
                    </div>
                  )}
                </div>
              )}
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>Project Category *</Form.Label>
              <Form.Select
                name="pcategory"
                value={formData.pcategory}
                onChange={handleChange}
                isInvalid={!!errors.pcategory}
                className="bg-dark text-white"
                placeholder="Enter project category"
                disabled={isLoading}
              >
                <option value="">Select Project Category</option>
                <option value="cs">CS</option>
                <option value="ec">EC</option>
                <option value="ec+cs">EC+CS</option>
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errors.pcategory}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          <Col md={6}>
            <Form.Group>
              <Form.Label>Project Name *</Form.Label>
              <Form.Control
                type="text"
                name="projectName"
                value={formData.projectName}
                onChange={handleChange}
                className="bg-dark text-white"
                placeholder="Enter project name"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.projectName}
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
                className="bg-dark text-white"
                disabled={isLoading}
              >
                <option value="">Select Mode</option>
                <option value="Detailed">Detailed</option>
                <option value="Fastrack">Fastrack</option>
                <option value="Ready Made">Ready Made</option>
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errors.modeOfCourse}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {student && (
            <Col md={6}>
              <Form.Group>
                <Form.Label>Status *</Form.Label>
                <Form.Select
                  name="projectStatus"
                  value={formData.projectStatus}
                  onChange={handleChange}
                  className="bg-dark text-white"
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

          <Col md={12}>
            <Form.Group>
              <Form.Label>Project Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="bg-dark text-white"
                placeholder="Enter project description"
                disabled={isLoading}
              />
            </Form.Group>
          </Col>
        </Row>

        {/* Group Members Section */}
        <Card className="bg-dark border-secondary mt-3">
          <Card.Header className="d-flex justify-content-between align-items-center">
            <span>Group Members</span>
            <Button 
              variant="outline-success" 
              size="sm" 
              onClick={addGroupMember}
              disabled={isLoading}
            >
              <i className="bi bi-plus-circle"></i> Add Member
            </Button>
          </Card.Header>
          <Card.Body>
            {formData.groupMembers.map((member, index) => (
              <Row key={index} className="g-3 mb-3 border-bottom pb-3">
                <Col md={12}>
                  <h6 className="text-light">Member {index + 1}</h6>
                </Col>
                <Col xl={3} md={5}>
                  <Form.Group>
                    <Form.Label>Name *</Form.Label>
                    <Form.Control
                      type="text"
                      value={member.name}
                      onChange={(e) => handleGroupMemberChange(index, 'name', e.target.value)}
                      isInvalid={!!errors[`memberName_${index}`]}
                      className="bg-dark text-white"
                      placeholder="Full name"
                      disabled={isLoading}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors[`memberName_${index}`]}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                 <Col xl={3} md={5}>
                  <Form.Group>
                    <Form.Label>Reg Number *</Form.Label>
                    <Form.Control
                      type="text"
                      value={member.regNumber}
                      onChange={(e) => handleGroupMemberChange(index, 'regNumber', e.target.value)}
                      isInvalid={!!errors[`memberRegno_${index}`]}
                      className="bg-dark text-white"
                      placeholder="Reg number"
                      disabled={isLoading}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors[`memberRegno_${index}`]}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col xl={3} md={5}>
                  <Form.Group>
                    <Form.Label>Email (Optional)</Form.Label>
                    <Form.Control
                      type="email"
                      value={member.email}
                      onChange={(e) => handleGroupMemberChange(index, 'email', e.target.value)}
                      isInvalid={!!errors[`memberEmail_${index}`]}
                      className="bg-dark text-white"
                      placeholder="Email address"
                      disabled={isLoading}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors[`memberEmail_${index}`]}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
                <Col xl={2} md={5}>
                  <Form.Group>
                    <Form.Label>Phone *</Form.Label>
                    <Form.Control
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={member.phone}
                      onChange={(e) => handleGroupMemberChange(index, 'phone', e.target.value)}
                      isInvalid={!!errors[`memberPhone_${index}`]}
                      className="bg-dark text-white"
                      placeholder="10-digit phone number"
                      disabled={isLoading}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors[`memberPhone_${index}`]}
                    </Form.Control.Feedback>
                  </Form.Group>
                </Col>
               
                <Col xl={1} lg={1}md={4} className="d-flex align-items-end">
                  {formData.groupMembers.length > 1 && (
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => removeGroupMember(index)}
                      disabled={isLoading}
                    >
                      <i className="bi bi-trash"></i>
                    </Button>
                  )}
                </Col>
              </Row>
            ))}
          </Card.Body>
        </Card>

        {Object.keys(errors).length > 0 && (
          <Alert variant="danger" className="mt-3">
            Please fix the errors above before submitting.
          </Alert>
        )}

        <div className="d-flex gap-2 justify-content-end mt-3">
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

export default ProjectForm;