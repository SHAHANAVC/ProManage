import React, { useState, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { registerStudent } from "../api/ktuApi";
import { Container, Card, Form, Button, Row, Col, Alert } from "react-bootstrap";
import PremiumBackground from "../components/PremiumBackground";

// Zod Schema
const schema = z.object({
  name: z.string().min(1, "Name is required"),
  department: z.string().min(1, "Department is required"),
  semester: z.string().min(1, "Semester is required"),
  college: z.string().min(1, "College is required"),
  phone: z.string().regex(/^\d{10}$/, "Mobile No must be exactly 10 digits"),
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
  laptopAvailable: z.enum(["Yes", "No"], { required_error: "Please select an option" }),
  examRegistrationNumber: z.string().min(1, "Exam Registration Number is required"),
});

const KTURegister = () => {
  const [successData, setSuccessData] = useState(null);
  const [serverError, setServerError] = useState("");
  const [internshipOption, setInternshipOption] = useState("");
  const [showCollegeDropdown, setShowCollegeDropdown] = useState(false);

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

  const collegeList = useMemo(() => {
    const list = [
      "AWH ENGG KUTTIKKATTOOR", "KMCT ENGG KALLANTHODE", "MANIYOOR ENGG", "UNIVERSITY ENGG", "MDIT ULLIYERI",
      "VEDAVYASA KARAD", "KMCT WOMENS KALLANTHODE", "GEC CALICUT WESTHILL", "MGM VALANCHERY", "EKC MANJERY",
      "MEA PERINTHALMANNA", "MES KUTTIPPURAM", "GEC WAYANAD", "GEC IDUKKI", "THEJUS", "IES CHITTILAPPILI",
      "AXIS", "UNIVERSAL VALLIVATTOM", "MALABAR PALLUR", "JYOTHI CHERUTHURUTHI", "NIRMALA COLLEGE KUNNAPPILLI",
      "SAHRDAYA KODAKARA", "MET MALA", "FOCUS POOMALA", "ICCS NADIPPARA", "HOLY GRACE THIRUVILLAMALA",
      "CHRIST IRINGALAKKUDA", "CYRIX", "SCMS KARUKUTTY", "VIDHYA", "NEHRU THRISSUR", "GEC THRISSUR",
      "ROYAL ENGG", "IMT POTTORE", "SREE ERNAKULATHAPPAN COLLEGE", "GEC KANNUR", "LBS KAZARGOD",
      "THRIKKARIPUR ENGG", "THALASSERY ENGG", "MIT ANJARAKKANDI", "VIMAL JYOTHI", "NSS PALAKKAD",
      "GEC PALAKKAD", "AL AMEEN", "AMMINI", "ARYANET", "AHALYA", "JAWAHARLAL COLLEGE", "PRIME COLLEGE",
      "SREEPATHI PATAMBI", "IHRD KOOTHPARAMBA", "IHRD PINARAY", "IHRD NERUVAMBRAM", "IHRD PATTUVAM",
      "IHRD MANANTHAVADI", "IHRD CHEEMENI", "IHRD MANJESWARAM", "THALIPARAMB ARTS", "OUR COLLEGE",
      "FAROOK COLLEGE", "PROVIDENCE COLLEGE", "DEVAGIRI MEDICAL COLLEGE", "SNDP KOLLAM", "SD SABOO VELLANNOOR",
      "AWH SPECIAL KALLAI", "SALAFI MEPPAYYUR", "MES VADAKARA", "DAYAPURAM MUKKAM", "MET NADAPURAM", "SAFI College","KGPTC","VEDAVYASA COLLEGE KARADPARAMBA",
      "SN COLLEGE VADAKARA", "BAITHUL IZA NARIKKUNI", "MHES CHERANDATHUR", "JDT VELLIMADUKUNN", "MES MUKKOM",
      "NATIONAL PULIYAV", "DARUL HUDA NADAPURAM", "SILVER ARTS PERAMBRA", "PEE KEY NALLALAM", "MALABAR MOODADI",
      "IHRD NADAPURAM", "IHRD MUKKOM", "IHRD THAMARASSERY", "HI-TECH NADAPURAM", "SMI ARTS & SCIENCE CHOMBALA",
      "GURUDEV KOYILANDI", "CCSIT VADAKARA", "MAPS VADAKARA", "ILAHIYA KOYILANDI", "MES PONNANI",
      "MARTHOMA CHUNGATHARA", "UNITY MANJERY", "MES KAVEEYAM VALANCHERY", "EMEA KONDOTTY", "SULLAMUSSALAM ARECODE",
      "AMAL COLLEGE NILAMBUR", "MAJILIS VALANCHERY", "SNDP PERINTHALMANNA", "HM MANJEY", "REGIONAL COLLEGE KUZHIMANNA",
      "JAMIYA NADAWIYA EDAVANNA", "GRACE VALLEY KADAMPUZHA", "ASSABAH VALAYAMKULAM", "KHIDMATH THIRUNAVAYA",
      "GEMS PERINTHALMANNA", "SAFA EDAYUR", "IDEAL KUTTIPPURAM", "AL JAMIA PATTIKKAD", "ST MARYS ANGADIPURAM",
      "BLOSSOM PULIKAL", "NOBLE WOMENS MANJERI", "PRIYADARSHINI MELMURI", "MIC VALLUVAMBRAM", "NASRA THIRURKAD",
      "ISS PERINTHALMANNA", "TANUR ARTS MALAPPURAM", "SAHYA ARTS WANDOOR", "PANAKKAD POOKOYA THANGAL MEMORIAL VENGARA",
      "MALABAR, MANUR, CHEGANUR ROAD", "EXTER COLLEGE MANJERI", "MAULANA COLLEGE TIRUR", "FATHIMA ARTS NILAMBUR",
      "IHRD - MALAPPURAM", "IHRD -EDAPAL", "IHRD - VAZHAKKAD", "IHRD MUTHUVALLUR", "BYK PUTHANATHANI",
      "KR SREENARAYANA VALANCHERI", "MODEL IHRD PARAPPANANGADI", "MALABAR VENGARA", "NMSM COLLEGE KALPETTA",
      "ST MARYS BATHERY", "WMO MUTTIL", "DONBOSCO BATHERY", "CM PANAMARAM", "SNDP PULPALLY", "ALPHONSA BATHERY",
      "IHRD - MEENANGADI", "LIZA KAITHAPPOYIL", "GREEN MOUNT PADINHARATHARA", "GOV VICTORIA COLLEGE ,PALAKKAD",
      "GOV COLLEGE , CHITTUR", "NSS COLLEGE ,OTTAPPALAM", "GLOBAL", "BHARATH", "MERCY COLLEGE PALAKKAD",
      "NSS COLLEGE NENMARA", "MES KALADI", "SREEKRISHNAPURAM BTB", "VV COLLEGE KANJIKODE", "THUNCHATH EZHUTHACHAN CLG",
      "YUVAKSHETHRA INSTITUTE", "MOUNT SEENA COLLEGE OTTAPALAM", "IDEAL CHERPULASSERY", "CHERPULASSERY COLLEGE KARALMANNA",
      "ASPIRE THRITHALA", "SADANAM KUMARAN MANKARA", "SNES KALLYANI OTTAPPALAM", "NETHAJI MEMORIAL NENMARA",
      "SREENARAYANA GURU COLLEGE ALATHUR", "KSHM EDATHANATTUKARA", "NAJATH NELLIPPUZHA", "UNIVERSAL COLLEGE MANNARKKAD",
      "BARATHAMATHA KOZHINJAMPARA", "LEMENT PATAMBI", "LIONS ALATHUR", "IHRD VADAKKANCHERY", "IHRD MALAMBUZHA",
      "IHRD KOTTAYI", "IHRD ATTAPPADI", "IHRD AVALUR", "SRI ATHUTHAMENON KUTTANELLUR", "ST THOMAS", "ASPIRE PATTAMBI",
      "VIMALA COLLEGE", "ST MARRYS", "SREEKERALA VARMA", "LITTLE FLOWER GURUVAYOOR", "ST JOSEPH IRINGALAKKUDA",
      "CHRIST IRINGALAKKUDA", "MES ASMABI VEMBALLOOR", "CARMEL MALA", "MAR DIONYSIUS PAZHANJI", "NAIPUNYA KORATTY",
      "MOTHER ARTS AND SCIENCE , POOVATHUR", "ICA THOZHIYUR", "ANSAR PERUMBILAV", "DONBOSCO MANNUTHY", "SN NATTIKA",
      "THRANANELLUR ARTS AND SCIENCE IRINGALAKKUDA", "PARAMEKKAV AYYANTHOLE", "MAR OSTHATHEOUS PERUMBILAV",
      "ELIMS COLLEGE", "NIRMALA COLLEGE KUNNAPPILLY", "MET KURIVILLASERY MALA", "IHRD NATTIKA", "IHRD KODUNGALLUR",
      "IHRD CHELAKKARA", "Other"
    ];
    return [...rawList].sort((a, b) => {
      if (a.toLowerCase() === "other") return 1;
      if (b.toLowerCase() === "other") return -1;
      return a.localeCompare(b, undefined, { sensitivity: 'base' });
    });
  }, []);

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


  const onSubmit = async (data) => {
    try {
      setServerError("");
      // Convert "Yes"/"No" to boolean
      const payload = {
        ...data,
        laptopAvailable: data.laptopAvailable === "Yes",
        internshipOption,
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
              <h4 className="mb-0 text-white fw-bold premium-text-white"> Internship Registration</h4>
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
                <div className="text-center py-5">
                  <h5 className="fw-semibold mb-4">Select your internship option:</h5>
                  <Row className="justify-content-center g-4">
                    <Col xs={12} sm={4}>
                      <button 
                        className="premium-option-btn w-100 py-4 fw-bold fs-5 shadow-sm"
                        onClick={() => setInternshipOption("Diploma")}
                      >
                        <i className="bi bi-award fs-1"></i>
                        Diploma
                      </button>
                    </Col>
                    <Col xs={12} sm={4}>
                      <button 
                        className="premium-option-btn w-100 py-4 fw-bold fs-5 shadow-sm"
                        onClick={() => setInternshipOption("FYUG")}
                      >
                        <i className="bi bi-book fs-1"></i>
                        FYUG
                      </button>
                    </Col>
                    <Col xs={12} sm={4}>
                      <button 
                        className="premium-option-btn w-100 py-4 fw-bold fs-5 shadow-sm"
                        onClick={() => setInternshipOption("B.Tech")}
                      >
                        <i className="bi bi-laptop fs-1"></i>
                        B.Tech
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
                          <Form.Label className="small fw-semibold text-muted">Mobile No</Form.Label>
                          <Form.Control
                            type="text"
                            {...register("phone")}
                            isInvalid={!!errors.phone}
                            placeholder="10 digit mobile number"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.phone?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* College */}
                      <Col xs={12} md={6}>
                        <Form.Group className="position-relative">
                          <Form.Label className="small fw-semibold text-muted">College</Form.Label>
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
                            placeholder="Type to search or enter manually..."
                            autoComplete="off"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.college?.message}
                          </Form.Control.Feedback>

                          {/* College Dropdown */}
                          {showCollegeDropdown && (
                            <div
                              className="position-absolute w-100 bg-white border border-secondary mt-1 rounded shadow-lg z-3"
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
                                    className="dropdown-item text-dark p-2 border-bottom"
                                    style={{ cursor: 'pointer' }}
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => handleCollegeSelect(college)}
                                    onMouseEnter={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                                    onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}
                                  >
                                    {college}
                                  </div>
                                ))
                              ) : (
                                <div className="dropdown-item text-muted p-2 text-center bg-light">
                                  Type to add manually
                                </div>
                              )}
                            </div>
                          )}
                        </Form.Group>
                      </Col>

                      {/* Department */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Department</Form.Label>
                          <Form.Control
                            type="text"
                            {...register("department")}
                            isInvalid={!!errors.department}
                            placeholder="e.g. Computer Science"
                            className="premium-input"
                          />
                          <Form.Control.Feedback type="invalid">
                            {errors.department?.message}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>

                      {/* Semester */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted">Semester</Form.Label>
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

                      {/* Laptop Available */}
                      <Col xs={12} md={6}>
                        <Form.Group>
                          <Form.Label className="small fw-semibold text-muted d-block">Do you have a Laptop?</Form.Label>
                          <div className="d-flex gap-4 mt-2">
                            <Form.Check
                              type="radio"
                              id="laptop-yes"
                              label="Yes"
                              value="Yes"
                              {...register("laptopAvailable")}
                              isInvalid={!!errors.laptopAvailable}
                            />
                            <Form.Check
                              type="radio"
                              id="laptop-no"
                              label="No"
                              value="No"
                              {...register("laptopAvailable")}
                              isInvalid={!!errors.laptopAvailable}
                            />
                          </div>
                          {errors.laptopAvailable && (
                            <div className="small text-danger mt-1">
                              {errors.laptopAvailable.message}
                            </div>
                          )}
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
