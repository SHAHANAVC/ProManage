import React, { useState, useMemo } from 'react';
import { Form, Button, Row, Col, Alert } from 'react-bootstrap';
import api from '../../api';
import { getTodayISTDateString, toISTDateInputString } from '../../utils/dateUtils';

const InternshipForm = ({ student, category = 'internship', onSave, onCancel }) => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    institution: student?.institution || '',
    name: student?.name || '',
    dob: student?.dob ? toISTDateInputString(student.dob) : '',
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
    modeOfCourse: student?.modeOfCourse || 'offline',
    dateOfJoining: student?.dateOfJoining ? toISTDateInputString(student.dateOfJoining) : getTodayISTDateString(),
    fees: student?.fees || '',
    category: student?.category || category || 'internship',
    preferredDuration: student?.preferredDuration || '',
    projectStatus: student?.projectStatus || 'Joined'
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

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    let { name, value } = e.target;
    if (name === 'phone') {
      value = value.replace(/\D/g, '').slice(0, 10);
    }
    if (name === 'pin') {
      value = value.replace(/\D/g, '').slice(0, 6);
    }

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

      return updated;
    });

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

  const validateForm = () => {
    const newErrors = {};
    const requiredFields = [
      'institution', 'dob', 'age', 'phone', 
      'address', 'city', 'pin', 'district', 'state', 'qualification',
      'course', 'modeOfCourse', 'dateOfJoining', 'fees', 'name', 'preferredDuration'
    ];

    requiredFields.forEach(field => {
      if (!formData[field] && formData[field] !== 0) {
        newErrors[field] = `${field.charAt(0).toUpperCase() + field.slice(1).replace(/([A-Z])/g, ' $1')} is required`;
      }
    });

    if (formData.email && formData.email.trim() && !/\S+@\S+\.\S+/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (formData.phone && !/^[6-9]\d{9}$/.test(formData.phone) && !/^\d{10}$/.test(formData.phone)) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    }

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
        const payload = {
          ...formData,
          fees: formData.fees ? Number(formData.fees) : 0,
          age: formData.age ? Number(formData.age) : undefined
        };

        let response;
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
      modeOfCourse: 'offline',
      dateOfJoining: getTodayISTDateString(),
      fees: '',
      category: category || 'internship',
      name: '',
      preferredDuration: '',
      projectStatus: 'Joined'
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

          {/* Student Name */}
          <Col md={6}>
            <Form.Group>
              <Form.Label>Student Name *</Form.Label>
              <Form.Control
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                isInvalid={!!errors.name}
                placeholder="Full Name"
                className="bg-dark text-white border-secondary"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.name}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Duration */}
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
                placeholder="Search or type duration e.g. 1 Month, 3 Months..."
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

          {/* Date of Birth */}
          <Col md={3}>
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

          {/* Age */}
          <Col md={3}>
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

          {/* Email */}
          <Col md={6}>
            <Form.Group>
              <Form.Label>Email (Optional)</Form.Label>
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

          {/* Phone */}
          <Col md={6}>
            <Form.Group>
              <Form.Label>Phone *</Form.Label>
              <Form.Control
                type="tel"
                inputMode="numeric"
                maxLength={10}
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

          {/* Address */}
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

          {/* City */}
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

          {/* PIN */}
          <Col md={4}>
            <Form.Group>
              <Form.Label>PIN Code *</Form.Label>
              <Form.Control
                type="text"
                name="pin"
                value={formData.pin}
                onChange={handleChange}
                isInvalid={!!errors.pin}
                placeholder="6 digits"
                className="bg-dark text-white border-secondary"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.pin}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* District */}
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

          {/* State */}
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

          {/* Qualification */}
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
                <option value="highschool">High School</option>
                <option value="diploma">Diploma / Polytechnic</option>
                <option value="bachelors">Bachelor's Degree (B.Tech, BCA, BSc, B.Com)</option>
                <option value="masters">Master's Degree (MCA, MSc, M.Tech)</option>
                <option value="other">Other</option>
              </Form.Select>
              <Form.Control.Feedback type="invalid">
                {errors.qualification}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>

          {/* Course / Technology */}
          <Col md={6}>
            <Form.Group style={{ position: 'relative' }}>
              <Form.Label>Course / Technology *</Form.Label>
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

          {/* Date of Joining */}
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

          {/* Fees */}
          <Col md={6}>
            <Form.Group>
              <Form.Label>Fees *</Form.Label>
              <Form.Control
                type="number"
                name="fees"
                value={formData.fees}
                onChange={handleChange}
                isInvalid={!!errors.fees}
                placeholder="Total Fees in ₹"
                className="bg-dark text-white border-secondary"
                min="0"
                disabled={isLoading}
              />
              <Form.Control.Feedback type="invalid">
                {errors.fees}
              </Form.Control.Feedback>
            </Form.Group>
          </Col>
        </Row>

        {/* Action Buttons */}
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
              student ? 'Update Student' : 'Add Student'
            )}
          </Button>
        </div>
      </div>
    </Form>
  );
};

export default InternshipForm;