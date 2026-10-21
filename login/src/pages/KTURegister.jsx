import React, { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { registerStudent } from "../api/ktuApi";
import { Container, Card, Form, Button, Row, Col, Alert } from "react-bootstrap";
import PremiumBackground from "../components/PremiumBackground";
import COLLEGE_LIST from "../constants/colleges";

// Zod Schema
const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().min(1, "Email is required").email("Please enter a valid email address"),
  department: z.string().min(1, "Department is required"),
  semester: z.string().min(1, "Semester is required"),
  college: z.string().min(1, "College is required"),
  phone: z.string().regex(/^[6-9]\d{9}$/, "Mobile No must be a valid 10-digit number starting with 6-9"),
  technologyPreferred: z.enum([
    "AI & Machine Learning",
    "AI & Robotics",
    "AI & Data Science",
    "Web Application Development (Python Django)",
    "Web Development (MERN Stack)",
    "Static Website Development (HTML5, CSS, Bootstrap, JS)",
    "UI / Frontend Development (React.js)",
    "Backend Development (Node.js, Express.js)",
    "Mobile Application Development (Flutter Dart)",
    "Embedded Systems Development",
    "IoT with Python",
    "Digital Marketing"
  ], { required_error: "Please select a technology" }),
  preferredDate: z.string().min(1, "Preferred Date is required"),
  gender: z.enum(["Male", "Female", "Other"], { required_error: "Please select your gender" }),
  examRegistrationNumber: z.string().min(1, "Exam Registration Number is required"),
  academicYear: z.string().optional(),
});

const departmentList = [
  "Computer Science & Engineering (CSE / CS)",
  "Information Technology (IT)",
  "Electronics & Communication Engineering (ECE / EC)",
  "Electrical & Electronics Engineering (EEE / ELE)",
  "Artificial Intelligence & Machine Learning (AI & ML / AI & DS)",
  "Mechanical Engineering (ME)",
  "Civil Engineering (CE)",
  "Biomedical Engineering (BM / BME)",
  "Applied Electronics & Instrumentation (AEL / AEI / IE)",
  "Computer Hardware Maintenance (CHM)",
  "Electronics Engineering (EL / ELE)",
  "Robotics & Automation (RBT)",
  "Polytechnic / Diploma",
  "BCA (Bachelor of Computer Applications)",
  "MCA (Master of Computer Applications)",
  "BSc Computer Science",
  "MSc Computer Science / AI / Electronics",
  "Automobile Engineering",
  "Chemical Engineering",
  "B.Com / General",
  "Other"
];

const KTURegister = () => {
  const [successData, setSuccessData] = useState(null);
  const [serverError, setServerError] = useState("");
  const [internshipOption, setInternshipOption] = useState("");
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
  });

  const collegeValue = watch("college");
  const collegeList = COLLEGE_LIST;

  const filteredColleges = useMemo(() => {
    if (!collegeValue) return collegeList;
    return collegeList.filter(college =>
      college.toLowerCase().includes(collegeValue.toLowerCase())
    );
  }, [collegeValue, collegeList]);

  const handleCollegeSelect = (college) => {
    setValue("college", college, { shouldValidate: true });
    setShowCollegeDropdown(false);
  };

  const departmentValue = watch("department");

  const filteredDepartments = useMemo(() => {
    if (!departmentValue) return departmentList;
    return departmentList.filter(dept =>
      dept.toLowerCase().includes(departmentValue.toLowerCase())
    );
  }, [departmentValue]);

  const handleDepartmentSelect = (dept) => {
    setValue("department", dept, { shouldValidate: true });
    setShowDepartmentDropdown(false);
  };


  const onSubmit = async (data) => {
    try {
      setServerError("");
      const payload = {
        ...data,
        internshipOption,
        academicYear: data.academicYear || "",
        batchYear: data.academicYear || "",
      };

      const res = await registerStudent(payload);
      if (res.success) {
        setSuccessData(res.formId);
        reset();
      }
    } catch (error) {
      setServerError(error?.response?.data?.message || "Something went wrong. Please try again.");
    }
  };

  if (successData) {
    return (
      <Container fluid className="vh-100 d-flex align-items-center justify-content-center p-4" style={{ color: "var(--text-primary)" }}>
        <PremiumBackground />
        <div className="content-wrapper position-relative z-3 w-100 d-flex align-items-center justify-content-center">
        <Card className="shadow text-center p-4 border-top border-success border-4 glass-card-premium" style={{ maxWidth: '400px', width: '100%' }}>
          <Card.Body>
            <div className="d-flex justify-content-center mb-3">
              <div className="bg-success bg-opacity-10 rounded-circle d-flex align-items-center justify-content-center" style={{ width: '60px', height: '60px' }}>
                <i className="bi bi-check-lg text-success fs-1"></i>
              </div>
            </div>
            <Card.Title className="fs-4 fw-bold mb-2">Registration Successful!</Card.Title>
            <Card.Text className="text-muted mb-4">Your application has been submitted successfully.</Card.Text>

            <div className="bg-light p-3 rounded mb-4" style={{ background: "var(--input-bg)", color: "var(--input-text)" }}>
              <div className="small text-muted text-uppercase fw-bold">Your Application ID</div>
              <div className="fs-3 font-monospace fw-bold text-primary mt-1">{successData}</div>
            </div>

            <Button
              variant="primary"
              className="w-100 fw-semibold"
              onClick={() => {
                setSuccessData(null);
                setInternshipOption("");
              }}
            >
              Register Another Student
            </Button>
          </Card.Body>
        </Card>
        </div>
      </Container>
    );
  }

  return (
    <Container fluid className="min-vh-100 py-5 px-3" style={{ color: "var(--text-primary)" }}>
      <PremiumBackground />
      <div className="content-wrapper position-relative z-3">
      <Row className="justify-content-center">
        <Col xs={12} md={10} lg={8}>
          <Card className="shadow-lg border-0 rounded-4 overflow-hidden glass-card-premium">
            <div className="premium-header px-4 py-3 d-flex justify-content-between align-items-center">
              <h4 className="mb-0 text-white fw-bold premium-text-white">
                {internshipOption ? (internshipOption === 'IV' ? 'Industrial Visit (IV) Registration' : `${internshipOption} Internship Registration`) : 'Internship & Industrial Visit Registration'}
              </h4>
              {internshipOption && (
                <Button
                  variant="link"
                  className="text-white text-decoration-none p-0 small premium-text-white"
                  onClick={() => setInternshipOption("")}
                >
                  Change Option
                </Button>
              )}
            </div>

            <Card.Body className="p-4 p-md-5">
              {!internshipOption ? (
                <div className="text-center py-4 py-md-5">
                  <h5 className="fw-semibold mb-4 text-white">Select your registration option:</h5>
                  <Row className="justify-content-center g-3 g-md-4">
                    <Col xs={6} sm={4} md={4} lg className="d-flex">
                      <button 
                        type="button"
                        className="premium-option-btn w-100 py-4 fw-bold fs-5 shadow-sm"
                        onClick={() => setInternshipOption("FYUG")}
                      >
                        <i className="bi bi-book fs-1"></i>
                        <span>FYUG</span>
                      </button>
                    </Col>
                    <Col xs={6} sm={4} md={4} lg className="d-flex">
                      <button 
                        type="button"
                        className="premium-option-btn w-100 py-4 fw-bold fs-5 shadow-sm"
                        onClick={() => setInternshipOption("B.Tech")}
                      >
                        <i className="bi bi-laptop fs-1"></i>
                        <span>B.Tech</span>
                      </button>
                    </Col>
                    <Col xs={6} sm={4} md={4} lg className="d-flex">
                      <button 
                        type="button"
                        className="premium-option-btn w-100 py-4 fw-bold fs-5 shadow-sm"
                        onClick={() => setInternshipOption("KTU")}
                      >
                        <i className="bi bi-mortarboard fs-1"></i>
                        <span>KTU</span>
                      </button>
                    </Col>
                    <Col xs={6} sm={4} md={4} lg className="d-flex">
                      <button 
                        type="button"
                        className="premium-option-btn w-100 py-4 fw-bold fs-5 shadow-sm"
                        onClick={() => setInternshipOption("IV")}
                      >
                        <i className="bi bi-building fs-1"></i>
                        <span>IV</span>
                        <small className="fw-normal opacity-75 d-block" style={{ fontSize: '0.75rem' }}>Industrial Visit</small>
                      </button>
                    </Col>
                    <Col xs={12} sm={4} md={4} lg className="d-flex">
                      <button 
                        type="button"
                        className="premium-option-btn w-100 py-4 fw-bold fs-5 shadow-sm"
                        onClick={() => setInternshipOption("Diploma")}
                      >
                        <i className="bi bi-award fs-1"></i>
                        <span>Diploma</span>
                      </button>
                    </Col>
                  </Row>
                </div>
              ) : (
                <>
                  {serverError && (
                    <Alert variant="danger" className="mb-4">
                      {serverError}
                    </Alert>
                  )}

                  <Form onSubmit={handleSubmit(onSubmit)}>
                    <Row className="g-4">
                      {/* Name */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Name</Form.Label>
                          <Form.Control
                            type="text"
                            {...register("name")}
                            isInvalid={!!errors.name}
                            placeholder="Full Name"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.name?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* Mobile */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Mobile No *</Form.Label>
                          <Form.Control
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            {...register("phone", {
                              onChange: (e) => {
                                e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
                              }
                            })}
                            isInvalid={!!errors.phone}
                            placeholder="10 digit mobile number (e.g. 9876543210)"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.phone?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* Email */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Email Address *</Form.Label>
                          <Form.Control
                            type="email"
                            {...register("email")}
                            isInvalid={!!errors.email}
                            placeholder="e.g. student@gmail.com"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.email?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* College */}
                      <Col xs={12} md={6}>
                        <Form.Group className="position-relative">
                          <Form.Label className="small fw-semibold text-muted">College *</Form.Label>
                          <Form.Control
                            type="text"
                            {...(() => {
                              const { onChange, onBlur, name, ref } = register("college");
                              return {
                                onChange,
                                name,
                                ref,
                                onBlur: (e) => {
                                  onBlur(e);
                                  setTimeout(() => setShowCollegeDropdown(false), 200);
                                }
                              };
                            })()}
                            onFocus={() => setShowCollegeDropdown(true)}
                            isInvalid={!!errors.college}
                            placeholder="Type to search or select college..."
                            autoComplete="off"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.college?.message}
                          </Form.Control.Feedback>

                          {/* College Dropdown */}
                          {showCollegeDropdown && (
                            <div
                              className="position-absolute w-100 mt-1 rounded shadow-lg z-3"
                              style={{
                                background: '#0f172a',
                                border: '1px solid #334155',
                                maxHeight: '220px',
                                overflowY: 'auto',
                                boxShadow: '0 12px 28px rgba(0,0,0,0.6)'
                              }}
                            >
                              {filteredColleges.length > 0 ? (
                                filteredColleges.map((college, index) => (
                                  <div
                                    key={index}
                                    style={{
                                      cursor: 'pointer',
                                      padding: '10px 14px',
                                      color: '#f8fafc',
                                      fontSize: '0.875rem',
                                      borderBottom: index < filteredColleges.length - 1 ? '1px solid #1e293b' : 'none',
                                      transition: 'background 0.15s ease'
                                    }}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleCollegeSelect(college)}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.background = '#2563eb';
                                      e.currentTarget.style.color = '#ffffff';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.background = 'transparent';
                                      e.currentTarget.style.color = '#f8fafc';
                                    }}
                                  >
                                    {college}
                                  </div>
                                ))
                              ) : (
                                <div className="p-3 text-center" style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                                  No matching college. Type to enter manually.
                                </div>
                              )}
                            </div>
                          )}
                        </Form.Group>
                      </Col>

                      {/* Department */}
                      <Col xs={12} md={6}>
                        <Form.Group className="position-relative">
                          <Form.Label className="small fw-semibold text-muted">Department *</Form.Label>
                          <Form.Control
                            type="text"
                            {...(() => {
                              const { onChange, onBlur, name, ref } = register("department");
                              return {
                                onChange,
                                name,
                                ref,
                                onBlur: (e) => {
                                  onBlur(e);
                                  setTimeout(() => setShowDepartmentDropdown(false), 200);
                                }
                              };
                            })()}
                            onFocus={() => setShowDepartmentDropdown(true)}
                            isInvalid={!!errors.department}
                            placeholder="Type to search or select department..."
                            autoComplete="off"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.department?.message}
                          </Form.Control.Feedback>

                          {/* Department Dropdown */}
                          {showDepartmentDropdown && (
                            <div
                              className="position-absolute w-100 mt-1 rounded shadow-lg z-3"
                              style={{
                                background: '#0f172a',
                                border: '1px solid #334155',
                                maxHeight: '220px',
                                overflowY: 'auto',
                                boxShadow: '0 12px 28px rgba(0,0,0,0.6)'
                              }}
                            >
                              {filteredDepartments.length > 0 ? (
                                filteredDepartments.map((dept, index) => (
                                  <div
                                    key={index}
                                    style={{
                                      cursor: 'pointer',
                                      padding: '10px 14px',
                                      color: '#f8fafc',
                                      fontSize: '0.875rem',
                                      borderBottom: index < filteredDepartments.length - 1 ? '1px solid #1e293b' : 'none',
                                      transition: 'background 0.15s ease'
                                    }}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleDepartmentSelect(dept)}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.background = '#2563eb';
                                      e.currentTarget.style.color = '#ffffff';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.background = 'transparent';
                                      e.currentTarget.style.color = '#f8fafc';
                                    }}
                                  >
                                    {dept}
                                  </div>
                                ))
                              ) : (
                                <div className="p-3 text-center" style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
                                  No matching department. Type to enter manually.
                                </div>
                              )}
                            </div>
                          )}
                        </Form.Group>
                      </Col>

                      {/* Semester */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Semester *</Form.Label>
                          <Form.Control
                            type="text"
                            {...register("semester")}
                            isInvalid={!!errors.semester}
                            placeholder="e.g. S6"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.semester?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* Academic Year / Batch */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Academic Year / Batch</Form.Label>
                          <Form.Control
                            type="text"
                            list="batchSuggestions"
                            {...register("academicYear")}
                            isInvalid={!!errors.academicYear}
                            placeholder="e.g. 2026-2029"
                            className="premium-input"
                          />
                          <datalist id="batchSuggestions">
                            <option value="2026-2029" />
                            <option value="2026-2030" />
                            <option value="2025-2029" />
                            <option value="2025-2028" />
                            <option value="2024-2028" />
                            <option value="2024-2027" />
                            <option value="2023-2027" />
                            <option value="2023-2026" />
                            <option value="2022-2026" />
                          </datalist>
                          <Form.Control.Feedback type="invalid">
                            {errors.academicYear?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* Exam Registration Number */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted"> Exam Reg No</Form.Label>
                          <Form.Control
                            type="text"
                            {...register("examRegistrationNumber")}
                            isInvalid={!!errors.examRegistrationNumber}
                            placeholder="Exam Registration Number"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.examRegistrationNumber?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* Technology Preferred */}
                      <Col xs={12}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Technology Preferred</Form.Label>
                          <Form.Select
                            {...register("technologyPreferred")}
                            isInvalid={!!errors.technologyPreferred}
                            className="premium-input"
                          >
                            <option value="">Select Technology</option>
                            <option value="AI & Machine Learning">AI & Machine Learning</option>
                            <option value="AI & Robotics">AI & Robotics</option>
                            <option value="AI & Data Science">AI & Data Science</option>
                            <option value="Web Application Development (Python Django)">Web Application Development (Python Django)</option>
                            <option value="Web Development (MERN Stack)">Web Development (MERN Stack)</option>
                            <option value="Static Website Development (HTML5, CSS, Bootstrap, JS)">Static Website Development (HTML5, CSS, Bootstrap, JS)</option>
                            <option value="UI / Frontend Development (React.js)">UI / Frontend Development (React.js)</option>
                            <option value="Backend Development (Node.js, Express.js)">Backend Development (Node.js, Express.js)</option>
                            <option value="Mobile Application Development (Flutter Dart)">Mobile Application Development (Flutter Dart)</option>
                            <option value="Embedded Systems Development">Embedded Systems Development</option>
                            <option value="IoT with Python">IoT with Python</option>
                            <option value="Digital Marketing">Digital Marketing</option>
                          </Form.Select>
                          <Form.Control.Feedback type="invalid">
                            {errors.technologyPreferred?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* Preferred Date */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Preferred Date</Form.Label>
                          <Form.Control
                            type="date"
                            {...register("preferredDate")}
                            isInvalid={!!errors.preferredDate}
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.preferredDate?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* Gender */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Gender *</Form.Label>
                          <Form.Select
                            {...register("gender")}
                            isInvalid={!!errors.gender}
                            className="premium-input"
                          >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </Form.Select>
                          <Form.Control.Feedback type="invalid">
                            {errors.gender?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>



                    </Row>

                    <hr className="my-4" />

                    <Button
                      type="submit"
                      className="premium-submit-btn w-100 text-white mt-3 premium-text-white"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Submitting...' : 'Register'}
                    </Button>
                  </Form>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
      </div>
    </Container>
  );
};

export default KTURegister;
