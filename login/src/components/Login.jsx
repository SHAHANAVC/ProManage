
import React, { useState, useEffect } from 'react'
import { Container, Row, Col, Card, Form, InputGroup } from 'react-bootstrap'
import { useNavigate } from 'react-router-dom'
import { useAuth } from "../context/AuthContext";
import 'bootstrap-icons/font/bootstrap-icons.css'

function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [user, setUser] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { auth, login } = useAuth();
  const navigate = useNavigate()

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
    </div>
  )
}

export default Login