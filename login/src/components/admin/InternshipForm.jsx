

import axios from 'axios';
import React, { useState } from 'react';
import { Form, Button, Row, Col, Alert } from 'react-bootstrap';
import api from '../../api';
import { useNavigate } from "react-router-dom";
import  { useMemo } from 'react';

const InternshipForm = ({ student, onSave, onCancel }) => {
  const navigate = useNavigate();

  const [isSubmitted, setIsSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  console.log(student);
  
  const [formData, setFormData] = useState({
    institution: student?.institution || '',
    college: student?.college || '',
    // dob: student?.dob || '',
    dob: student?.dob ? student.dob.split("T")[0] : '',
    age: student?.age || '',
    email: student?.email || '',
    phone: student?.phone || '',
    address: student?.address || '',
    city: student?.city || '',
    pin: student?.pin || student?.pincode|| '',
    district: student?.district || '',
    state: student?.state || '',
    qualification: student?.qualification || '',
    course: student?.course || '',
    modeOfCourse: student?.modeOfCourse || '',
    // dateOfJoining: student?.dateOfJoining || '',
    dateOfJoining: student?.dateOfJoining ? student.dateOfJoining.split("T")[0] : '',
    fees: student?.fees || '',
    category:'internship',
    name: student?.name || '',
    preferredDuration : student?.preferredDuration || '',
  });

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

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear API error when user starts typing
    if (apiError) setApiError('');

    // Auto-calculate age if DOB is changed
    if (name === 'dob' && value) {
      const birthDate = new Date(value);
      const today = new Date();
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      
      setFormData(prev => ({
        ...prev,
        age: age.toString()
      }));
    }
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
    setFormData(prev => ({
      ...prev,
      course: value
    }));
    setShowCourseDropdown(true);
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

    // Required fields validation
    const requiredFields = [
      'institution', 'dob', 'age', 'email', 'phone', 
      'address', 'city', 'pin', 'district', 'state', 'qualification',
      'course', 'modeOfCourse', 'dateOfJoining', 'fees', 'name', 'preferredDuration'
    ];

    requiredFields.forEach(field => {
      if (!formData[field]) {
        newErrors[field] = `${field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')} is required`;
      }
    });

    // Email validation
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Phone validation
    if (formData.phone && !/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid 10-digit phone number';
    }

    // PIN validation
    if (formData.pin && !/^\d{6}$/.test(formData.pin)) {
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

        if (student?._id) {
          // 👇 Update existing student
          response = await api.put(`/registrations/${student._id}`, formData);
          console.log(response);
          alert("Student updated successfully!");
        } else {
          // 👇 Create new student
          response = await api.post('/registrations', formData);
          console.log(response);
          alert("Student added successfully!");
        }

        setIsSubmitted(true);
        
        // Optional: Call onSave callback if provided by parent
        if (onSave) {
          onSave(response.data);
        }
        
      } catch (error) {
        console.error("Error:", error);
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
    
    // Reset form data if you want to allow adding another student
    if (!student) {
      setCourseSearch('');
      setShowCourseDropdown(false);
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
        dateOfJoining: '',
        fees: '',
        category: 'internship',
        name: '',
        preferredDuration: '',
      });
    }
  };

  // Show success message if submitted successfully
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
            <Form.Group>
              <Form.Label>Name *</Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                isInvalid={!!errors.name}
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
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
                className="bg-dark text-white"
                placeholder="Type to search courses..."
                autoComplete="off"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.course}
              </Form.Control.Feedback>

              {/* Course Dropdown */}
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
                className="bg-dark text-white"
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
              <Form.Label>Fees *</Form.Label>
              <Form.Control
                type="number"
                name="fees"
                value={formData.fees}
                onChange={handleChange}
                isInvalid={!!errors.fees}
                className="bg-dark text-white"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.fees}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>
        </Row>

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

export default InternshipForm;