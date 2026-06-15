import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Form, Button, Modal, Alert, Badge } from 'react-bootstrap';
import api from '../../api';

function SuperAdminProfile({ userData }) {
  const [details, setDetails] = useState({});
  const staffID = userData.id;

  const fetchDetails = async () => {
    try {
      const response = await api.get(`/staff/staffalldata/${staffID}`);
      setDetails(response.data.StaffDetails);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, []);

  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [alert, setAlert] = useState({ show: false, message: '', type: '' });

  const handleChangePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setAlert({ show: true, message: 'Please fill all fields', type: 'danger' });
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setAlert({ show: true, message: 'New passwords do not match', type: 'danger' });
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setAlert({ show: true, message: 'Password must be at least 6 characters', type: 'danger' });
      return;
    }
    try {
      const res = await api.put(`/staff/${staffID}/change-password`, passwordData);
      setAlert({ show: true, message: 'Password changed successfully!', type: 'success' });
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setShowChangePassword(false), 3000);
    } catch (e) {
      setAlert({ show: true, message: e.response?.data?.message || 'Error while updating password', type: 'danger' });
    }
  };

  const getStatusVariant = (status) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'inactive':
        return 'secondary';
      case 'suspended':
        return 'danger';
      default:
        return 'primary';
    }
  };

  if (!details) {
    return (
      <Container fluid>
        <div className="text-center text-white py-5">
          <p>Loading profile data...</p>
        </div>
      </Container>
    );
  }

  return (
    <Container fluid>
      {/* Header */}
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <h2 className="mb-1 text-white" style={{ fontWeight: '600' }}>My Profile</h2>
              <p className="text-light mb-0">View and manage your personal information</p>
            </div>
            <Button className="d-flex p-2 button align-items-center gap-2" onClick={() => setShowChangePassword(true)}>
              <i className="bi bi-key" /> Change Password
            </Button>
          </div>
        </Col>
      </Row>

      <Row className="g-4">
        {/* Personal Information */}
        <Col lg={6}>
          <Card className="custom-card h-100">
            <Card.Body className="p-4">
              <div className="d-flex align-items-center mb-4">
                <div className="rounded-circle d-flex align-items-center justify-content-center me-3" style={{ width: '60px', height: '60px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontSize: '1.5rem', fontWeight: '600', color: 'white' }}>
                  {details.name?.charAt(0) || 'A'}
                </div>
                <div>
                  <h4 className="text-white mb-1">{details.name}</h4>
                  <Badge bg={getStatusVariant(details.status)} className="text-capitalize">{details.status}</Badge>
                </div>
              </div>

              <h5 className="text-white mb-3 border-bottom pb-2" style={{ borderColor: 'rgba(255,255,255,0.1)' }}>Personal Information</h5>
              <Row className="g-3">
                <Col sm={6}>
                  <div><small className="text-white">Name</small><p className="text-white mb-0 fw-semibold">{details.name}</p></div>
                </Col>
                <Col sm={6}>
                  <div><small className="text-white">Email</small><p className="text-white mb-0 fw-semibold">{details.email}</p></div>
                </Col>
                <Col sm={6}>
                  <div><small className="text-white">Phone</small><p className="text-white mb-0 fw-semibold">{details.phone}</p></div>
                </Col>
                <Col sm={6}>
                  <div><small className="text-white">Role</small><p className="text-white mb-0 fw-semibold text-capitalize">{details.role}</p></div>
                </Col>
                <Col sm={6}>
                  <div><small className="text-white">Status</small><p className="text-white mb-0 fw-semibold">{details.status}</p></div>
                </Col>
                <Col sm={12}>
                  <div><small className="text-white">Address</small><p className="text-white mb-0 fw-semibold">{details.address}</p></div>
                </Col>
                <Col sm={12}>
                  <div><small className="text-white">Qualification</small><p className="text-white mb-0 fw-semibold">{details.qualification}</p></div>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>

        {/* Optional: other sections could be added here */}
      </Row>

      {/* Change Password Modal */}
      <Modal show={showChangePassword} onHide={() => setShowChangePassword(false)} centered>
        <Modal.Header closeButton className="bg-dark text-white">
          <Modal.Title>Change Password</Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark">
          {alert.show && (
            <Alert variant={alert.type} className="mb-3">{alert.message}</Alert>
          )}
          <Form>
            <Form.Group className="mb-3">
              <Form.Label className="text-white">Current Password</Form.Label>
              <Form.Control type="password" value={passwordData.currentPassword} onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })} className="custom-input" placeholder="Enter current password" />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="text-white">New Password</Form.Label>
              <Form.Control type="password" value={passwordData.newPassword} onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })} className="custom-input" placeholder="Enter new password" />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label className="text-white">Confirm New Password</Form.Label>
              <Form.Control type="password" value={passwordData.confirmPassword} onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })} className="custom-input" placeholder="Confirm new password" />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer className="bg-dark">
          <Button variant="secondary" onClick={() => setShowChangePassword(false)}>Cancel</Button>
          <Button className="button" onClick={handleChangePassword}>Change Password</Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}

export default SuperAdminProfile;
