

import React, { useState } from 'react';
import { Modal, Button, Form, Row, Col, InputGroup, Badge, Alert } from 'react-bootstrap';
import api from '../../api';

const StaffRegistrationForm = ({
  show,
  onHide,
  onStaffAdded,
  departments = [],
  designations = [],
  qualifications = []
}) => {
  const [staffData, setStaffData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    address: '',
    phone: '',
    dob: '',
    qualification: '',
    dateOfJoining: '',
    department: '',
    designation: '',
    emergencyContact: { name: '', phone: '', relation: '' },
    status: 'active',
    role: 'staff',
    // documents: []
  });

  const [errors, setErrors] = useState({});
  // const [documentFiles, setDocumentFiles] = useState([]);
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showQualDropdown, setShowQualDropdown] = useState(false);
  const [qualSearch, setQualSearch] = useState('');

  const roles = ['staff', 'admin', 'teamlead', 'administrative'];

  const filteredQualifications = React.useMemo(() => {
    if (!qualSearch) return qualifications;
    return qualifications.filter(q => 
      q.toLowerCase().includes(qualSearch.toLowerCase())
    );
  }, [qualSearch, qualifications]);

  const handleQualSelect = (qual) => {
    setStaffData(prev => ({
      ...prev,
      qualification: qual
    }));
    setQualSearch('');
    setShowQualDropdown(false);
  };

  const handleQualInputChange = (e) => {
    const value = e.target.value;
    setQualSearch(value);
    handleChange(e);
    setShowQualDropdown(true);
  };

  const handleQualInputFocus = () => {
    setShowQualDropdown(true);
    if (staffData.qualification) {
      setQualSearch(staffData.qualification);
    }
  };

  const handleQualInputBlur = () => {
    setTimeout(() => setShowQualDropdown(false), 200);
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    let cleanedValue = value;
    if (name === 'phone' || name === 'emergencyContact.phone') {
      cleanedValue = value.replace(/\D/g, '').slice(0, 10);
    }

    // if (name === 'documents') {
    //   setDocumentFiles(Array.from(files));
    // } else 
    if (name.startsWith('emergencyContact.')) {
      const key = name.split('.')[1]; // name, phone, or relation
      setStaffData(prev => ({
        ...prev,
        emergencyContact: {
          ...prev.emergencyContact,
          [key]: cleanedValue
        }
      }));
    } else {
      setStaffData(prev => ({
        ...prev,
        [name]: cleanedValue
      }));
    }

    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!staffData.name.trim()) newErrors.name = 'Name is required';
    if (!staffData.email.trim()) newErrors.email = 'Email is required';
    if (!staffData.password) newErrors.password = 'Password is required';
    if (!staffData.confirmPassword) newErrors.confirmPassword = 'Please confirm password';
    if (!staffData.address.trim()) newErrors.address = 'Address is required';
    if (!staffData.phone.trim()) newErrors.phone = 'Phone is required';
    if (!staffData.dob) newErrors.dob = 'Date of birth is required';
    if (!staffData.qualification) newErrors.qualification = 'Qualification is required';
    if (!staffData.dateOfJoining) newErrors.dateOfJoining = 'Date of joining is required';
    if (!staffData.department) newErrors.department = 'Department is required';
    if (!staffData.designation) newErrors.designation = 'Designation is required';

    if (staffData.email && !/\S+@\S+\.\S+/.test(staffData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (staffData.phone && !/^\d{10}$/.test(staffData.phone)) {
      newErrors.phone = 'Please enter a valid 10-digit phone number';
    }

    if (staffData.emergencyContact?.phone && !/^\d{10}$/.test(staffData.emergencyContact.phone)) {
      newErrors['emergencyContact.phone'] = 'Please enter a valid 10-digit phone number';
    }

    if (staffData.password && staffData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters long';
    }

    if (staffData.password !== staffData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };


  const handleSubmit = async (e) => {
    e.preventDefault();

    if (validateForm()) {
      const newStaff = {
        ...staffData,
        // documents: documentFiles
      };

      try {
        const reqres = await api.post('/staff/register', newStaff);
        console.log('Staff registered:', reqres.data);

        // ✅ Show success alert first
        alert(reqres.data.message || 'Successfully registered staff');

        // ✅ Then close modal immediately
        if (onStaffAdded) onStaffAdded();
        handleClose();
        resetForm();

      } catch (e) {
        console.error('Error adding staff:', e);

        // ✅ Extract detailed backend message
        const msg =
          e.response?.data?.message ||
          e.response?.data?.error ||
          e.message ||
          'Failed to add staff. Please try again.';

        alert(msg);

        // ✅ Inline field validation for backend errors
        const lowerMsg = msg.toLowerCase();

        setErrors((prev) => ({
          ...prev,
          email: lowerMsg.includes('email') ? msg : prev.email,
          phone: lowerMsg.includes('phone') || lowerMsg.includes('mobile') ? msg : prev.phone,
        }));
      }
    }
  };

  const resetForm = () => {
    setStaffData({
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
      address: '',
      phone: '',
      dob: '',
      qualification: '',
      dateOfJoining: '',
      department: '',
      designation: '',
      emergencyContact: { name: '', phone: '', relation: '' },
      status: 'active',
      role: 'staff',
      // documents: []
    });
    // setDocumentFiles([]);
    setErrors({});
  };

  const handleClose = () => {
    resetForm();
    if (onHide) onHide();
  };

  const getStatusVariant = (status) => {
    switch (status) {
      case 'active': return 'success';
      case 'probation': return 'warning';
      case 'resigned': return 'danger';
      default: return 'secondary';
    }
  };

  return (
    <Modal show={show} onHide={handleClose} size="xl" centered scrollable responsive>
      <Modal.Header closeButton className="bg-dark text-white border-secondary text-white">
        <Modal.Title className="fs-6 fs-md-5">
          <i className="bi bi-person-plus me-2"></i>
          Register New Staff
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-dark text-white p-2 p-md-3">
        {showSuccessAlert && (
          <Alert variant="success" className="d-flex align-items-center py-2 mb-3">
            <i className="bi bi-check-circle-fill me-2"></i>
            <span className="small">Staff member registered successfully!</span>
          </Alert>
        )}

        <Form onSubmit={handleSubmit}>
          <Row className="g-2 g-md-3">
            {/* Name */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="text-light small">Full Name *</Form.Label>
                <Form.Control
                  size="sm"
                  type="text"
                  name="name"
                  value={staffData.name}
                  onChange={handleChange}
                  isInvalid={!!errors.name}
                  className="bg-dark text-white border-secondary"
                  placeholder="Enter full name"
                />
                <Form.Control.Feedback type="invalid" className="small">{errors.name}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {/* Email */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="text-light small">Email Address *</Form.Label>
                <Form.Control
                  size="sm"
                  type="email"
                  name="email"
                  value={staffData.email}
                  onChange={handleChange}
                  isInvalid={!!errors.email}
                  className="bg-dark text-white border-secondary"
                  placeholder="Enter email address"
                />
                <Form.Control.Feedback type="invalid" className="small">{errors.email}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {/* Password */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="text-light small">Password *</Form.Label>
                <InputGroup size="sm">
                  <Form.Control
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={staffData.password}
                    onChange={handleChange}
                    isInvalid={!!errors.password}
                    className="bg-dark text-white border-secondary"
                    placeholder="Enter password"
                  />
                  <InputGroup.Text
                    className="bg-dark text-white border-secondary"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <i className={`bi ${showPassword ? 'bi-eye-slash-fill text-danger' : 'bi-eye-fill text-white'}`}></i>
                  </InputGroup.Text>
                  <Form.Control.Feedback type="invalid" className="small">{errors.password}</Form.Control.Feedback>
                </InputGroup>
              </Form.Group>
            </Col>

            {/* Confirm Password */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="text-light small">Confirm Password *</Form.Label>
                <InputGroup size="sm">
                  <Form.Control
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={staffData.confirmPassword}
                    onChange={handleChange}
                    isInvalid={!!errors.confirmPassword}
                    className="bg-dark text-white border-secondary"
                    placeholder="Confirm password"
                  />
                  <InputGroup.Text
                    className="bg-dark text-white border-secondary"
                    style={{ cursor: 'pointer' }}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    <i className={`bi ${showConfirmPassword ? 'bi-eye-slash-fill text-danger' : 'bi-eye-fill text-white'}`}></i>
                  </InputGroup.Text>
                  <Form.Control.Feedback type="invalid" className="small">{errors.confirmPassword}</Form.Control.Feedback>
                </InputGroup>
              </Form.Group>
            </Col>

            {/* Phone */}
            <Col xl={4} xs={12} md={4}>
              <Form.Group>
                <Form.Label className="text-light small">Phone Number *</Form.Label>
                <InputGroup size="sm">
                  <InputGroup.Text className="bg-dark text-white border-secondary">
                    <i className="bi bi-phone"></i>
                  </InputGroup.Text>
                  <Form.Control
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    name="phone"
                    value={staffData.phone}
                    onChange={handleChange}
                    isInvalid={!!errors.phone}
                    className="bg-dark text-white border-secondary"
                    placeholder="10-digit phone number"
                  />
                </InputGroup>
                <Form.Control.Feedback type="invalid" className="small">{errors.phone}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {/* Date of Birth */}
            <Col xl={4} xs={12} md={4}>
              <Form.Group>
                <Form.Label className="text-light small">Date of Birth *</Form.Label>
                <Form.Control
                  size="sm"
                  type="date"
                  name="dob"
                  value={staffData.dob}
                  onChange={handleChange}
                  isInvalid={!!errors.dob}
                  className="bg-dark text-white border-secondary"
                />
                <Form.Control.Feedback type="invalid" className="small">{errors.dob}</Form.Control.Feedback>
              </Form.Group>
            </Col>
             {/* Role */}
            <Col xl={4} xs={12} md={4}>
              <Form.Group>
                <Form.Label className="text-light small">Role</Form.Label>
                <Form.Select
                  size="sm"
                  name="role"
                  value={staffData.role}
                  onChange={handleChange}
                  className="bg-dark text-white border-secondary"
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role === 'teamlead' ? 'Team Lead' : role.charAt(0).toUpperCase() + role.slice(1)}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Emergency Contact */}
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="text-light small">Emergency Contact</Form.Label>
                <Row className="g-2 mt-1">
                  <Col xs={12} md={4}>
                    <Form.Label className="text-light very-small mb-0">Name</Form.Label>
                    <Form.Control
                      size="sm"
                      type="text"
                      name="emergencyContact.name"
                      value={staffData.emergencyContact.name}
                      onChange={handleChange}
                      className="bg-dark text-white border-secondary"
                      placeholder="Contact Name"
                    />
                  </Col>
                  <Col xs={12} md={4}>
                    <Form.Label className="text-light very-small mb-0">Contact</Form.Label>
                    <Form.Control
                      size="sm"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      name="emergencyContact.phone"
                      value={staffData.emergencyContact.phone}
                      onChange={handleChange}
                      className="bg-dark text-white border-secondary"
                      placeholder="10-digit contact number"
                    />
                  </Col>
                  <Col xs={12} md={4}>
                    <Form.Label className="text-light very-small mb-0">Relation</Form.Label>
                    <Form.Control
                      size="sm"
                      type="text"
                      name="emergencyContact.relation"
                      value={staffData.emergencyContact.relation}
                      onChange={handleChange}
                      className="bg-dark text-white border-secondary"
                      placeholder="Relation (e.g., Father, Spouse)"
                    />
                  </Col>
                </Row>
              </Form.Group>
            </Col>

            {/* Address */}
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="text-light small">Address *</Form.Label>
                <Form.Control
                  size="sm"
                  as="textarea"
                  rows={2}
                  name="address"
                  value={staffData.address}
                  onChange={handleChange}
                  isInvalid={!!errors.address}
                  className="bg-dark text-white border-secondary"
                  placeholder="Enter complete address"
                />
                <Form.Control.Feedback type="invalid" className="small">{errors.address}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {/* Qualification */}
            <Col xs={12} md={6}>
              <Form.Group className="position-relative">
                <Form.Label className="text-light small">Qualification *</Form.Label>
                <Form.Control
                  size="sm"
                  type="text"
                  name="qualification"
                  value={staffData.qualification}
                  onChange={handleQualInputChange}
                  onFocus={handleQualInputFocus}
                  onBlur={handleQualInputBlur}
                  isInvalid={!!errors.qualification}
                  className="bg-dark text-white border-secondary"
                  placeholder="Type to search qualifications..."
                  autoComplete="off"
                />
                {showQualDropdown && (
                  <div 
                    className="position-absolute w-100 bg-dark border border-secondary mt-1 rounded shadow-lg z-3"
                    style={{
                      maxHeight: '200px',
                      overflowY: 'auto',
                      scrollbarWidth: 'none',        
                      msOverflowStyle: 'none',        
                    }}
                  >
                    {filteredQualifications.length > 0 ? (
                      filteredQualifications.map((qual, index) => (
                        <div
                          key={index}
                          className="dropdown-item text-white p-2"
                          style={{ 
                            cursor: 'pointer',
                            borderBottom: '1px solid #444',
                            fontFamily: 'Inter, sans-serif'
                          }}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => handleQualSelect(qual)}
                          onMouseEnter={(e) => e.target.style.backgroundColor = 'rgba(255,255,255,0.1)'}
                          onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                        >
                          {qual}
                        </div>
                      ))
                    ) : (
                      <div className="dropdown-item text-white p-2 text-center">
                        No qualifications found
                      </div>
                    )}
                  </div>
                )}
                <Form.Control.Feedback type="invalid" className="small">{errors.qualification}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {/* Date of Joining */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="text-light small">Date of Joining *</Form.Label>
                <Form.Control
                  size="sm"
                  type="date"
                  name="dateOfJoining"
                  value={staffData.dateOfJoining}
                  onChange={handleChange}
                  isInvalid={!!errors.dateOfJoining}
                  className="bg-dark text-white border-secondary"
                />
                <Form.Control.Feedback type="invalid" className="small">{errors.dateOfJoining}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {/* Department */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="text-light small">Department *</Form.Label>
                <Form.Select
                  size="sm"
                  name="department"
                  value={staffData.department}
                  onChange={handleChange}
                  isInvalid={!!errors.department}
                  className="bg-dark text-white border-secondary"
                >
                  <option value="">Select Department</option>
                  {departments.map((dept, index) => (
                    <option key={index} value={dept}>{dept}</option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid" className="small">{errors.department}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {/* Designation */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="text-light small">Designation *</Form.Label>
                <Form.Control
                  size="sm"
                  type="text"
                  name="designation"
                  value={staffData.designation}
                  onChange={handleChange}
                  isInvalid={!!errors.designation}
                  className="bg-dark text-white border-secondary"
                  placeholder="Enter designation (e.g., Manager, Clerk)"
                />
                <Form.Control.Feedback type="invalid" className="small">{errors.designation}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            {/* Employment Status */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="text-light small">Employment Status</Form.Label>
                <div className="d-flex flex-wrap gap-2">
                  {['active', 'probation', 'resigned'].map((status) => (
                    <Form.Check
                      key={status}
                      inline
                      type="radio"
                      name="status"
                      id={`status-${status}`}
                      value={status}
                      checked={staffData.status === status}
                      onChange={handleChange}
                      label={
                        <span className="text-capitalize small">
                          <Badge bg={getStatusVariant(status)} className="me-1">{status}</Badge>
                        </span>
                      }
                      className="text-light"
                    />
                  ))}
                </div>
              </Form.Group>
            </Col>

            {/* Documents */}
            {/* <Col xs={12}>
              <Form.Group>
                <Form.Label className="text-light small">
                  <i className="bi bi-paperclip me-2"></i>
                  Documents Upload
                </Form.Label>
                <Form.Control
                  size="sm"
                  type="file"
                  name="documents"
                  onChange={handleChange}
                  className="bg-dark text-white border-secondary"
                  multiple
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                />
                <Form.Text className="text-light opacity-75 small">
                  Upload relevant documents (PDF, Word, Images). Max 5 files.
                </Form.Text>

                {documentFiles.length > 0 && (
                  <div className="mt-2 d-flex flex-wrap gap-1">
                    {documentFiles.map((file, index) => (
                      <Badge key={index} bg="secondary" className="d-flex align-items-center">
                        <i className="bi bi-file-earmark me-1"></i>
                        <span className="text-truncate" style={{ maxWidth: '120px' }}>{file.name}</span>
                      </Badge>
                    ))}
                  </div>
                )}
              </Form.Group>
            </Col> */}
          </Row>
        </Form>
      </Modal.Body>

      <Modal.Footer className="bg-dark border-secondary d-flex flex-column flex-sm-row gap-2">
        <Button variant="outline-light" onClick={resetForm} size="sm" className="d-flex align-items-center gap-2 order-2 order-sm-1">
          <i className="bi bi-arrow-clockwise"></i> Reset
        </Button>
        <div className="d-flex gap-2 order-1 order-sm-2">
          <Button variant="secondary" onClick={handleClose} size="sm">Cancel</Button>
          <Button variant="primary" onClick={handleSubmit} className="d-flex align-items-center gap-2" size="sm">
            <i className="bi bi-person-plus"></i> Register
          </Button>
        </div>
      </Modal.Footer>
    </Modal>
  );
};

export default StaffRegistrationForm;
