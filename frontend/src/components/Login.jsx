import React, { useState, useEffect } from 'react'
import { Container, Row, Col, Card, Form, InputGroup, Modal, Button, Spinner, Alert } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { useAuth } from "../context/AuthContext";
import 'bootstrap-icons/font/bootstrap-icons.css'
import ThemeToggle from './ThemeToggle';
import api from '../api';

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [user, setUser] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { auth, login } = useAuth();
  const navigate = useNavigate()

  // Reset password states
  const [showResetModal, setShowResetModal] = useState(false)
  const [resetStep, setResetStep] = useState(1) // 1: Email, 2: OTP, 3: New Password
  const [resetEmail, setResetEmail] = useState('')
  const [resetOTP, setResetOTP] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [resetLoading, setResetLoading] = useState(false)
  const [resetError, setResetError] = useState('')
  const [resetSuccess, setResetSuccess] = useState('')

  const handleOpenResetModal = () => {
    setResetEmail('')
    setResetOTP('')
    setNewPassword('')
    setConfirmPassword('')
    setResetError('')
    setResetSuccess('')
    setResetStep(1)
    setShowResetModal(true)
  }

  const handleSendOTP = async (e) => {
    e.preventDefault()
    setResetError('')
    setResetSuccess('')
    setResetLoading(true)

    try {
      const res = await api.post('/auth/forgot-password', { email: resetEmail })
      if (res.data && res.data.success) {
        setResetSuccess(res.data.message)
        setResetStep(2)
      } else {
        throw new Error(res.data?.message || 'Failed to send verification code')
      }
    } catch (err) {
      console.error(err)
      setResetError(err.response?.data?.message || err.message || 'Failed to send verification code')
    } finally {
      setResetLoading(false)
    }
  }

  const handleVerifyOTP = async (e) => {
    e.preventDefault()
    setResetError('')
    setResetSuccess('')
    setResetLoading(true)

    try {
      const res = await api.post('/auth/verify-otp', { email: resetEmail, otp: resetOTP })
      if (res.data && res.data.success) {
        setResetSuccess(res.data.message)
        setResetStep(3)
      } else {
        throw new Error(res.data?.message || 'Invalid verification code')
      }
    } catch (err) {
      console.error(err)
      setResetError(err.response?.data?.message || err.message || 'Invalid verification code')
    } finally {
      setResetLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    setResetError('')
    setResetSuccess('')

    if (newPassword.length < 6) {
      setResetError('Password must be at least 6 characters long')
      return
    }

    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match')
      return
    }

    setResetLoading(true)

    try {
      const res = await api.post('/auth/reset-password', {
        email: resetEmail,
        otp: resetOTP,
        newPassword
      })
      if (res.data && res.data.success) {
        setResetSuccess(res.data.message)
        setTimeout(() => {
          setShowResetModal(false)
        }, 3000)
      } else {
        throw new Error(res.data?.message || 'Failed to reset password')
      }
    } catch (err) {
      console.error(err)
      setResetError(err.response?.data?.message || err.message || 'Failed to reset password')
    } finally {
      setResetLoading(false)
    }
  }

  // ✅ BEST: Navigate when auth state updates
  useEffect(() => {
    if (auth.user && auth.token) {
      console.log('Auto-navigating based on role:', auth.user.role);
      if (auth.user.role === "superAdmin") {
        navigate("/superadmin");
      } else if (auth.user.role === "admin") {
        navigate("/admin");
      } else if (auth.user.role === "staff") {
        navigate("/staff");
      }
      else if (auth.user.role === "teamlead"){
        navigate("/teamlead")
      }
      else if (auth.user.role === "administrative"){
        navigate("/administrative")
      }
    }
  }, [auth.user, auth.token, navigate]);

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(user, password);
      // ✅ Navigation will happen automatically via useEffect
      // No need to navigate manually here
      console.log('Login request completed');
    } catch (err) {
      console.error('Login error:', err);
      setError(err.response?.data?.message || "Invalid credentials or network error");
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 10 }}>
        <ThemeToggle />
      </div>
      <Container fluid className="h-100">
        <Row className="h-100 justify-content-center align-items-center">
          <Col xs={12} sm={8} md={6} lg={4}>
            <div className="text-center mb-4">
              <h1 className="logo-text">LOGIN</h1>
              <p className="text-white">
                Please sign in to your account
              </p>
            </div>

            <Card className="custom-card w-100">
              <Card.Body className="p-5">
                <Form onSubmit={handleSubmit}>
                  {error && <div className="alert alert-danger text-center">{error}</div>}

                  <Form.Group className="mb-4">
                    <Form.Label className="labels">Email</Form.Label>
                    <InputGroup>
                      <InputGroup.Text className="input-icons">
                        <i className="bi bi-person-fill"></i>
                      </InputGroup.Text>
                      <Form.Control
                        type="email"
                        placeholder="Enter your email"
                        value={user}
                        onChange={(e) => setUser(e.target.value)}
                        required
                        className="inp1"
                      />
                    </InputGroup>
                  </Form.Group>

                  <Form.Group className="mb-4">
                    <Form.Label className="labels">Password</Form.Label>
                    <InputGroup>
                      <Form.Control
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="inp2"
                      />
                      <InputGroup.Text
                        className="input-icons"
                        style={{ cursor: 'pointer' }}
                        onClick={togglePasswordVisibility}
                      >
                        <i className={`bi ${showPassword ? 'bi-eye-slash-fill text-danger' : 'bi-eye-fill text-white'}`}></i>
                      </InputGroup.Text>
                    </InputGroup>
                  </Form.Group>

                  <div className="text-end mb-4" style={{ marginTop: '-10px' }}>
                    <span
                      onClick={handleOpenResetModal}
                      style={{ cursor: 'pointer', color: '#0d6efd', fontSize: '0.85rem', fontWeight: '500', textDecoration: 'underline' }}
                    >
                      Forgot Password?
                    </span>
                  </div>

                  <div className="text-center mt-3">
                    <button
                      type="submit"
                      className="w-50 buttons py-2"
                      disabled={loading}
                    >
                      {loading ? 'Signing In...' : 'Sign In'}
                    </button>
                  </div>
                  <div className="text-center mt-4">
                    <p className="text-white mb-2" style={{ fontFamily: "'Inter', sans-serif", fontSize: '0.9rem' }}>
                      Looking for internship registration?
                    </p>
                    <button
                      type="button"
                      className="w-50 buttons py-2"
                      style={{ backgroundColor: '#28a745', border: 'none', fontWeight: 'bold' }}
                      onClick={() => navigate('/internship-register')}
                    >
                       Registration
                    </button>
                  </div>
                </Form>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>

      <Modal
        show={showResetModal}
        onHide={() => !resetLoading && setShowResetModal(false)}
        centered
        backdrop="static"
        keyboard={!resetLoading}
      >
        <Modal.Header closeButton={!resetLoading} className="border-secondary bg-dark text-white">
          <Modal.Title style={{ fontWeight: '600' }}>
            {resetStep === 1 && 'Reset Password'}
            {resetStep === 2 && 'Verify Code'}
            {resetStep === 3 && 'Create New Password'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white p-4">
          {resetError && <Alert variant="danger" className="text-center py-2">{resetError}</Alert>}
          {resetSuccess && <Alert variant="success" className="text-center py-2">{resetSuccess}</Alert>}

          {resetStep === 1 && (
            <Form onSubmit={handleSendOTP}>
              <p className="small text-light opacity-75 mb-3">
                Enter your registered email address below. We will send you a 6-digit verification code to reset your password.
              </p>
              <Form.Group className="mb-4">
                <Form.Label className="labels">Email Address</Form.Label>
                <Form.Control
                  type="email"
                  placeholder="name@example.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  required
                  className="inp1 text-white"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--card-border)' }}
                />
              </Form.Group>
              <div className="d-flex justify-content-end gap-2">
                <Button 
                  variant="outline-light" 
                  onClick={() => setShowResetModal(false)}
                  disabled={resetLoading}
                >
                  Cancel
                </Button>
                <Button 
                  variant="primary" 
                  type="submit"
                  disabled={resetLoading}
                >
                  {resetLoading ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      Sending...
                    </>
                  ) : 'Send OTP'}
                </Button>
              </div>
            </Form>
          )}

          {resetStep === 2 && (
            <Form onSubmit={handleVerifyOTP}>
              <p className="small text-light opacity-75 mb-3">
                We've sent a 6-digit verification code to <strong>{resetEmail}</strong>. Please enter the code below to verify.
              </p>
              <Form.Group className="mb-4">
                <Form.Label className="labels">Verification Code (OTP)</Form.Label>
                <Form.Control
                  type="text"
                  maxLength="6"
                  pattern="\d{6}"
                  placeholder="123456"
                  value={resetOTP}
                  onChange={(e) => setResetOTP(e.target.value.replace(/\D/g, ''))}
                  required
                  className="inp1 text-white text-center"
                  style={{ 
                    background: 'rgba(255,255,255,0.05)', 
                    border: '1px solid var(--card-border)',
                    fontSize: '1.5rem',
                    letterSpacing: '8px',
                    fontWeight: 'bold'
                  }}
                />
              </Form.Group>
              <div className="d-flex justify-content-between gap-2">
                <Button 
                  variant="outline-light" 
                  onClick={() => setResetStep(1)}
                  disabled={resetLoading}
                >
                  <i className="bi bi-arrow-left me-1"></i> Back
                </Button>
                <Button 
                  variant="primary" 
                  type="submit"
                  disabled={resetLoading}
                >
                  {resetLoading ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      Verifying...
                    </>
                  ) : 'Verify Code'}
                </Button>
              </div>
            </Form>
          )}

          {resetStep === 3 && (
            <Form onSubmit={handleResetPassword}>
              <p className="small text-light opacity-75 mb-3">
                Your email is verified. Please enter a strong new password for your account.
              </p>
              <Form.Group className="mb-3">
                <Form.Label className="labels">New Password</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="inp1 text-white"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--card-border)' }}
                />
              </Form.Group>
              <Form.Group className="mb-4">
                <Form.Label className="labels">Confirm New Password</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="inp1 text-white"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid var(--card-border)' }}
                />
              </Form.Group>
              <div className="d-flex justify-content-end gap-2">
                <Button 
                  variant="primary" 
                  type="submit"
                  disabled={resetLoading}
                  className="w-100 py-2"
                  style={{ fontWeight: 'bold' }}
                >
                  {resetLoading ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      Resetting Password...
                    </>
                  ) : 'Reset Password'}
                </Button>
              </div>
            </Form>
          )}
        </Modal.Body>
      </Modal>
    </div>
  )
}

export default Login