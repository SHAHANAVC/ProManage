import React, { useState } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Alert,
  Spinner,
  InputGroup,
  Modal,
} from "react-bootstrap";
import api from "../../api";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { QRCodeCanvas } from "qrcode.react";

function CertificateGeneration() {
  // State management
  const [searchId, setSearchId] = useState("");
  const [formData, setFormData] = useState(null);
  const [groupMembers, setGroupMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [theme, setTheme] = useState("nexus");
  const [searchAttempted, setSearchAttempted] = useState(false);
  
  // Manual input states
  const [manualStudentName, setManualStudentName] = useState("");
  const [manualRegNumber, setManualRegNumber] = useState("");
  const [manualDepartment, setManualDepartment] = useState("");
  const [manualGender, setManualGender] = useState("male");
  const [manualDuration, setManualDuration] = useState("");

  // Reset form function
  const resetForm = () => {
    setSearchId("");
    setFormData(null);
    setGroupMembers([]);
    setSelectedMember("");
    setSearchAttempted(false);
    setError("");
    setSuccess("");
    setManualStudentName("");
    setManualRegNumber("");
    setManualDepartment("");
    setManualGender("male");
    setManualDuration("");
  };

  // Helper when selecting a group member for project registrations
  const handleMemberSelect = (memberId, membersList = groupMembers) => {
    setSelectedMember(memberId);
    const member = membersList.find(
      m => m._id === memberId || m.regNumber === memberId || m.name === memberId
    );
    if (member) {
      setManualStudentName(member.name || "");
      setManualRegNumber(member.regNumber || member.registrationNumber || "");
      if (member.department) {
        setManualDepartment(member.department);
      }
    }
  };

  // Handle ID search
  const handleSearch = async () => {
    setSearchAttempted(true);
    
    if (!searchId.trim()) {
      alert("Please enter an ID to search");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      console.log("Searching for ID:", searchId);
      const response = await api.get(`/registrations/names?id=${searchId.trim()}`);
      
      const data = response.data.data;

      if (!data || data.length === 0) {
        alert("No data found for this ID");
        setLoading(false);
        return;
      }

      const form = data[0];
      console.log("Form Data received:", form);
      setFormData(form);

      // Pre-fill manual fields from fetched registration data
      setManualStudentName(form.name || form.studentName || "");
      setManualRegNumber(form.regNumber || form.examRegistrationNumber || "");
      setManualDepartment(form.category === "internship" ? "" : (form.department || ""));
      setManualGender(form.gender || "male");
      setManualDuration(form.preferredDuration || form.duration || "");

      // Set group members for project registrations
      if (form.category === "project" && form.groupMembers && form.groupMembers.length > 0) {
        const members = form.groupMembers.map(member => ({
          ...member,
          phone: member.phone || "",
          _id: member._id || member.id || Math.random().toString(),
          regNumber: member.regNumber || member.registrationNumber || "",
          name: member.name || ""
        }));
        setGroupMembers(members);
        
        // Default select first group member
        if (members.length > 0) {
          const firstMember = members[0];
          const memberId = firstMember._id || firstMember.regNumber || firstMember.name;
          handleMemberSelect(memberId, members);
        }
      } else {
        setGroupMembers([]);
        setSelectedMember("");
        if (form.category === "academic internship") {
          setManualStudentName("");
          setManualRegNumber("");
        }
      }

    } catch (err) {
      console.error("Search error:", err);
      alert(err.response?.data?.message || "Failed to fetch data. Please check the ID and try again.");
    } finally {
      setLoading(false);
    }
  };

  // Get current selected member data
  const getSelectedMemberData = () => {
    if (formData?.category === "project" && selectedMember) {
      return groupMembers.find(member => 
        member._id === selectedMember || 
        member.regNumber === selectedMember ||
        member.name === selectedMember
      ) || null;
    }
    return null;
  };

  // Generate certificate data object from form data & inputs
  const generateCertificateData = () => {
    if (!formData) return null;

    const memberData = getSelectedMemberData();
    
    // Extract student name
    const name = manualStudentName.trim() || 
                memberData?.name || 
                formData.name || 
                formData.studentName || 
                "";

    // Extract registration number
    const regno = manualRegNumber.trim() ||
                 memberData?.regNumber || 
                 memberData?.registrationNumber ||
                 formData.regNumber || 
                 "";

    // Extract college (omit for normal internship)
    const college = formData.category === "internship" ? "" : (formData.college || "");

    // Extract department (omit for normal internship)
    const department = formData.category === "internship" 
      ? "" 
      : (manualDepartment.trim() || memberData?.department || formData.department || "");

    // Extract gender
    const gender = manualGender || "male";

    // Extract type/category
    const type = formData.category || "";

    // Extract technology / course title
    const techTitle = formData.projectName || 
                     formData.technology || 
                     formData.course || 
                     "";

    // Extract duration
    const duration = manualDuration.trim() || 
                    formData.preferredDuration || 
                    formData.duration || 
                    "the program duration";

    return {
      name: name,
      regno: regno,
      college: college,
      department: department,
      gender: gender,
      type: type,
      techTitle: techTitle,
      duration: duration,
      startDate: formData.dateOfJoining || "",
      endDate: "",
      institution: formData.institution || "nexus"
    };
  };

  // Generate certificate modal trigger
  const handleGenerateCertificate = () => {
    if (!formData) {
      alert("Please search and select a valid ID first");
      return;
    }

    const category = formData.category;

    if (category === "project" && !selectedMember) {
      alert("Please select a group member for certificate generation");
      return;
    }

    const certificateData = generateCertificateData();

    // Student Name check
    if (!certificateData || !certificateData.name.trim()) {
      alert("Please enter Student Name");
      return;
    }

    // Registration Number check for Project & Academic Internship
    if ((category === "project" || category === "academic internship") && !certificateData.regno.trim()) {
      alert("Please enter Registration Number for the student");
      return;
    }

    // Department check for Project & Academic Internship (NOT required for Internship)
    if ((category === "project" || category === "academic internship") && !certificateData.department.trim()) {
      alert("Please enter Department for the student");
      return;
    }

    // Duration check for all
    if (!certificateData.duration.trim()) {
      alert("Please enter Duration (e.g., 3 months, 6 weeks)");
      return;
    }

    setShowCertificateModal(true);
    setSuccess("Certificate preview generated successfully!");
  };

  // Download certificate as PDF
  const handleDownloadCertificate = async (withBackground = true) => {
    const element = document.getElementById("certificate-preview");
    if (!element) return;

    const bgImage = element.querySelector(".bg-image");

    if (bgImage) {
      bgImage.style.display = withBackground ? "block" : "none";
      if (!bgImage.complete) {
        await new Promise((resolve) => (bgImage.onload = resolve));
      }
    }

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("portrait", "px", [635, 898]);

      pdf.addImage(imgData, "PNG", 0, 0, 635, 898);

      const certData = generateCertificateData();
      const namePart = (certData?.name || "student").trim().replace(/\s+/g, "_");
      const regPart = (certData?.regno || "").trim().replace(/\s+/g, "_") || "no_reg";

      pdf.save(`${namePart}_${regPart}_certificate.pdf`);
    } catch (err) {
      console.error("PDF generation failed", err);
      setError("Error generating PDF certificate");
    } finally {
      if (bgImage) bgImage.style.display = "block";
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-GB").replace(/\//g, ".");
  };

  // Generate unique QR code ID: FormID/MemberNum
  const generateUniqueNumber = () => {
    if (!formData?.formId) return generateSerialNumber();
    
    let memberIndex = 1;
    if (formData.category === "project" && groupMembers.length > 0) {
      const idx = groupMembers.findIndex(m => 
        m._id === selectedMember || 
        m.regNumber === selectedMember || 
        m.name === selectedMember
      );
      if (idx !== -1) memberIndex = idx + 1;
    }
    
    return `${formData.formId}/${String(memberIndex).padStart(3, "0")}`;
  };

  const generateSerialNumber = () => {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substr(2, 5).toUpperCase();
    return `CERT-${timestamp}-${random}`;
  };

  const certificateData = generateCertificateData();
  const salutation = certificateData?.gender === "male" ? "Mr." : "Mrs.";
  const pronoun = certificateData?.gender === "male" ? "he" : "she";

  const isProject = formData?.category === "project";
  const isAcademic = formData?.category === "academic internship";
  const isInternship = formData?.category === "internship";

  return (
    <Container fluid className="px-3 px-md-4 px-lg-5 py-3">
      <Row>
        <Col className="mx-auto">
          <Card className="custom-card bg-dark text-white border-secondary">
            <Card.Header className="text-center bg-secondary bg-opacity-25 border-secondary py-3">
              <h4 className="mb-0 fw-bold">Certificate Generation</h4>
            </Card.Header>
            <Card.Body className="p-3 p-md-4">
              {/* Search Section */}
              <Row className="mb-4">
                <Col md={8} lg={6}>
                  <Form.Group>
                    <Form.Label className="labels fw-bold">Search by Form ID / Phone</Form.Label>
                    <InputGroup>
                      <Form.Control
                        type="text"
                        placeholder="Enter Project, Internship, or Academic ID (e.g. TRY27001)"
                        value={searchId}
                        onChange={(e) => setSearchId(e.target.value.toUpperCase())}
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSearch();
                          }
                        }}
                        className="custom-input bg-dark text-white border-secondary"
                        disabled={loading}
                      />
                      <Button
                        variant="primary"
                        onClick={handleSearch}
                        disabled={loading || !searchId.trim()}
                      >
                        {loading ? (
                          <Spinner animation="border" size="sm" variant="light" />
                        ) : (
                          <>
                            <i className="bi bi-search me-1"></i> Search
                          </>
                        )}
                      </Button>
                    </InputGroup>
                    <Form.Text className="text-light opacity-75">
                      Enter any valid registration ID to load student data
                    </Form.Text>
                  </Form.Group>
                </Col>
              </Row>

              {/* Show form data when found */}
              {formData && (
                <>
                  {/* Registration Information Summary */}
                  <Row className="mb-4">
                    <Col>
                      <Card className="bg-dark text-light border-secondary">
                        <Card.Header className="bg-secondary bg-opacity-25 border-secondary d-flex justify-content-between align-items-center">
                          <h6 className="mb-0 text-info fw-bold">
                            Registration Details ({formData.category.toUpperCase()})
                          </h6>
                          <span className="badge bg-primary text-uppercase">{formData.category}</span>
                        </Card.Header>
                        <Card.Body>
                          <Row>
                            <Col md={6}>
                              <p className="mb-2"><strong>Form ID:</strong> {formData.formId}</p>
                              {!isInternship && (
                                <p className="mb-2"><strong>College:</strong> {formData.college || "N/A"}</p>
                              )}
                              <p className="mb-2"><strong>Institution:</strong> {formData.institution === "trycode" ? "TryCode" : "Nexus"}</p>
                            </Col>
                            <Col md={6}>
                              <p className="mb-2"><strong>Technology / Course:</strong> {formData.projectName || formData.technology || formData.course || "N/A"}</p>
                              <p className="mb-2"><strong>Duration:</strong> {formData.preferredDuration || formData.duration || "N/A"}</p>
                              {!isInternship && (
                                <p className="mb-2"><strong>Department:</strong> {formData.department || "N/A"}</p>
                              )}
                            </Col>
                          </Row>
                        </Card.Body>
                      </Card>
                    </Col>
                  </Row>

                  {/* Note for Academic Internship */}
                  {isAcademic && (
                    <Alert variant="info" className="mb-4 bg-dark text-info border-info">
                      <i className="bi bi-info-circle-fill me-2"></i>
                      <strong>Academic Internship Registration:</strong> Details (College, Technology, Department, Duration) have been loaded. Please enter the student's <strong>Name</strong> and <strong>Registration Number</strong> below to generate their certificate.
                    </Alert>
                  )}

                  {/* Group Members Selection for Projects */}
                  {isProject && groupMembers.length > 0 && (
                    <Row className="mb-4">
                      <Col md={8} lg={6}>
                        <Form.Group>
                          <Form.Label className="labels text-white fw-bold">
                            Select Group Member for Certificate *
                          </Form.Label>
                          <Form.Select
                            value={selectedMember}
                            onChange={(e) => handleMemberSelect(e.target.value)}
                            className="custom-input bg-dark text-white border-secondary"
                          >
                            <option value="">Choose a group member...</option>
                            {groupMembers.map((member, index) => (
                              <option 
                                key={index} 
                                value={member._id || member.regNumber || member.name}
                              >
                                {index + 1}. {member.name || "No Name"} {member.regNumber ? `(Reg No: ${member.regNumber})` : "(No Reg No)"}
                              </option>
                            ))}
                          </Form.Select>
                          <Form.Text className="text-light opacity-75">
                            Select which group member to generate certificate for
                          </Form.Text>
                        </Form.Group>
                      </Col>
                    </Row>
                  )}

                  {/* Manual Input Fields for Certificate */}
                  <Row className="mb-4">
                    <Col>
                      <Card className="bg-dark text-light border-secondary">
                        <Card.Header className="bg-secondary bg-opacity-25 border-secondary">
                          <h6 className="mb-0 text-white fw-bold">Student Certificate Information</h6>
                        </Card.Header>
                        <Card.Body>
                          <Row className="g-3">
                            {/* Student Name */}
                            <Col md={4} sm={6}>
                              <Form.Group>
                                <Form.Label className="labels">
                                  Student Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                  type="text"
                                  placeholder="Enter Student Name"
                                  value={manualStudentName}
                                  onChange={(e) => setManualStudentName(e.target.value)}
                                  className="custom-input bg-dark text-white border-secondary"
                                  required
                                />
                                <Form.Text className="text-light opacity-75">
                                  Full name of the student
                                </Form.Text>
                              </Form.Group>
                            </Col>

                            {/* Registration Number */}
                            <Col md={4} sm={6}>
                              <Form.Group>
                                <Form.Label className="labels">
                                  Registration No { (isProject || isAcademic) && <span className="text-danger">*</span> }
                                </Form.Label>
                                <Form.Control
                                  type="text"
                                  placeholder="Enter Registration No"
                                  value={manualRegNumber}
                                  onChange={(e) => setManualRegNumber(e.target.value)}
                                  className="custom-input bg-dark text-white border-secondary"
                                  required={isProject || isAcademic}
                                />
                                <Form.Text className="text-light opacity-75">
                                  {isInternship ? "Optional for Internship" : "Student's registration number"}
                                </Form.Text>
                              </Form.Group>
                            </Col>

                            {/* Gender / Salutation */}
                            <Col md={4} sm={6}>
                              <Form.Group>
                                <Form.Label className="labels">Salutation / Gender <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                  value={manualGender}
                                  onChange={(e) => setManualGender(e.target.value)}
                                  className="custom-input bg-dark text-white border-secondary"
                                >
                                  <option value="male">Male (Mr.)</option>
                                  <option value="female">Female (Mrs. / Ms.)</option>
                                </Form.Select>
                                <Form.Text className="text-light opacity-75">
                                  Select for Mr. or Mrs.
                                </Form.Text>
                              </Form.Group>
                            </Col>

                            {/* Department (Only for Project & Academic Internship) */}
                            {!isInternship && (
                              <Col md={6} sm={6}>
                                <Form.Group>
                                  <Form.Label className="labels">
                                    Department <span className="text-danger">*</span>
                                  </Form.Label>
                                  <Form.Control
                                    type="text"
                                    placeholder="Enter Department (e.g. Computer Science)"
                                    value={manualDepartment}
                                    onChange={(e) => setManualDepartment(e.target.value)}
                                    className="custom-input bg-dark text-white border-secondary"
                                    required
                                  />
                                  <Form.Text className="text-light opacity-75">
                                    Department for certificate
                                  </Form.Text>
                                </Form.Group>
                              </Col>
                            )}

                            {/* Duration */}
                            <Col md={isInternship ? 12 : 6} sm={6}>
                              <Form.Group>
                                <Form.Label className="labels">Duration <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                  type="text"
                                  placeholder="e.g., 3 months, 6 weeks"
                                  value={manualDuration}
                                  onChange={(e) => setManualDuration(e.target.value)}
                                  className="custom-input bg-dark text-white border-secondary"
                                  required
                                />
                                <Form.Text className="text-light opacity-75">
                                  Program duration for certificate
                                </Form.Text>
                              </Form.Group>
                            </Col>
                          </Row>
                        </Card.Body>
                      </Card>
                    </Col>
                  </Row>

                  {/* Live Preview Summary */}
                  <Row className="mb-4">
                    <Col>
                      <Card className="bg-dark text-light border-secondary">
                        <Card.Header className="bg-secondary bg-opacity-25 border-secondary">
                          <h6 className="mb-0 text-success fw-bold">Live Certificate Preview Summary</h6>
                        </Card.Header>
                        <Card.Body>
                          {certificateData && (
                            <Row>
                              <Col md={6}>
                                <p className="mb-2"><strong>Student Name:</strong> {certificateData.name ? `${salutation} ${certificateData.name}` : <span className="text-danger">ENTER NAME ABOVE</span>}</p>
                                <p className="mb-2">
                                  <strong>Registration No:</strong> {certificateData.regno ? certificateData.regno : ((isProject || isAcademic) ? <span className="text-danger">REQUIRED</span> : <span className="text-muted">N/A</span>)}
                                </p>
                                {!isInternship && (
                                  <>
                                    <p className="mb-2"><strong>College:</strong> {certificateData.college || "N/A"}</p>
                                    <p className="mb-2">
                                      <strong>Department:</strong> {certificateData.department || <span className="text-warning">REQUIRED</span>}
                                    </p>
                                  </>
                                )}
                              </Col>
                              <Col md={6}>
                                <p className="mb-2"><strong>Program Type:</strong> <span className="text-uppercase">{certificateData.type}</span></p>
                                <p className="mb-2"><strong>Technology / Course:</strong> {certificateData.techTitle || "N/A"}</p>
                                <p className="mb-2"><strong>Duration:</strong> {certificateData.duration || <span className="text-warning">ENTER DURATION ABOVE</span>}</p>
                                <p className="mb-2"><strong>Salutation:</strong> {salutation}</p>
                              </Col>
                            </Row>
                          )}
                        </Card.Body>
                      </Card>
                    </Col>
                  </Row>

                  {/* Theme Selection */}
                  <Row className="mb-4">
                    <Col md={8} lg={6}>
                      <Form.Group>
                        <Form.Label className="labels text-white fw-bold">Certificate Theme / Template</Form.Label>
                        <Form.Select
                          value={theme}
                          onChange={(e) => setTheme(e.target.value)}
                          className="custom-input bg-dark text-white border-secondary"
                        >
                          <option value="nexus">Nexus Theme</option>
                          <option value="trycode">TryCode Theme</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>
                  </Row>

                  {/* Action Buttons */}
                  <Row className="mb-3">
                    <Col>
                      <div className="d-flex flex-wrap gap-2">
                        <Button
                          variant="success"
                          onClick={handleGenerateCertificate}
                          disabled={loading || 
                            !manualStudentName.trim() ||
                            ((isProject || isAcademic) && !manualRegNumber.trim()) || 
                            ((isProject || isAcademic) && !manualDepartment.trim()) ||
                            !manualDuration.trim()}
                          style={{ minWidth: "180px" }}
                        >
                          <i className="bi bi-file-earmark-check me-2"></i>
                          Generate Certificate
                        </Button>
                        <Button
                          variant="outline-light"
                          onClick={resetForm}
                          disabled={loading}
                        >
                          Clear Form
                        </Button>
                      </div>
                    </Col>
                  </Row>
                </>
              )}

              {/* Show message when no data is found */}
              {searchAttempted && !formData && !loading && searchId && (
                <Alert variant="warning" className="text-dark mt-3">
                  No data found for ID: <strong>{searchId}</strong>. Please check the ID and try again.
                </Alert>
              )}

              {/* Success Message */}
              {success && (
                <Alert variant="success" className="mt-3">
                  {success}
                </Alert>
              )}

              {/* Error Message */}
              {error && (
                <Alert variant="danger" className="mt-3">
                  {error}
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Certificate Preview Modal */}
      <Modal 
        show={showCertificateModal} 
        onHide={() => setShowCertificateModal(false)}
        size="xl"
        centered
      >
        <Modal.Header closeButton className="bg-dark text-white border-secondary py-2">
          <Modal.Title className="fs-6">Certificate Preview - {certificateData?.name || "Student"}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-secondary bg-opacity-10 text-center py-4">
          <div
            id="certificate-preview"
            style={{
              width: theme === "trycode" ? "750px" : "635px",
              height: theme === "trycode" ? "950px" : "898px",
              padding: "40px",
              margin: "auto",
              position: "relative",
              overflow: "hidden",
              border: "1px solid #ccc",
              color: "#000",
              backgroundColor: "#fff",
              boxShadow: "0 10px 25px rgba(0,0,0,0.3)"
            }}
          >
            <img
              src={theme === "nexus" ? "/images/nexus.jpeg" : "/images/trycode.jpg"}
              alt="Certificate Background"
              className="bg-image"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                zIndex: 0,
              }}
            />

            <div
              style={{
                position: "relative",
                zIndex: 1,
                width: "530px",
                margin: "auto",
                marginTop: "100px",
                marginLeft: theme === "trycode" ? "100px" : "10px",
              }}
            >
              <div
                style={{
                  fontSize: "16px",
                  marginBottom: "50px",
                  marginTop: "150px",
                  textAlign: "end",
                  fontFamily: "'Times New Roman', Times, serif",
                  fontStyle: "normal",
                }}
              >
                Date: {formatDate(new Date())}
              </div>
              
              {/* Centered "TO WHOM IT MAY CONCERN" heading */}
              <div style={{ textAlign: "center", marginBottom: "80px" }}>
                <h4
                  style={{
                    fontSize: "18px",
                    borderBottom: "1px solid black",
                    display: "inline-block",
                    paddingBottom: "5px",
                  }}
                >
                  TO WHOM IT MAY CONCERN
                </h4>
              </div>

              <p
                style={{
                  fontSize: "16px",
                  textAlign: "justify",
                  marginTop: "20px",
                }}
              >
                This is to certify that{" "}
                <strong>
                  {salutation} {certificateData?.name || "STUDENT NAME"}
                </strong>
                {certificateData?.regno ? (
                  <> (Reg.No: {certificateData.regno})</>
                ) : null}
                {formData?.category !== "internship" && (certificateData?.college || certificateData?.department) ? (
                  <>
                    , a student{" "}
                    {certificateData?.department ? (
                      <>of <strong>{(certificateData.department).toUpperCase()}</strong> </>
                    ) : null}
                    {certificateData?.college ? (
                      <>from <strong>{(certificateData.college).toUpperCase()}</strong></>
                    ) : null}
                  </>
                ) : null}
                , has successfully completed a {(certificateData?.type || "").toUpperCase()} in{" "}
                <strong>{(certificateData?.techTitle || "").toUpperCase()}</strong> under the
                guidance of our senior developers during the period{" "}
                <strong>{certificateData?.duration}</strong>.
              </p>
              <p
                style={{
                  fontSize: "16px",
                  marginTop: "20px",
                  textAlign: "justify",
                }}
              >
                During this period, {pronoun} was found to be hardworking,
                punctual, and efficient. We wish {pronoun} a successful
                future.
              </p>
              <p
                style={{
                  textAlign: "left",
                  marginTop: theme === "trycode" ? "160px" : "130px",
                  fontWeight: "bold",
                }}
              >
                Technical Head
              </p>
            </div>

            {/* QR Code containing the unique ID */}
            <div
              style={{
                position: "absolute",
                bottom: theme === "trycode" ? "100px" : "90px",
                right: "40px",
                zIndex: 2,
                textAlign: "center",
              }}
            >
              <div 
                style={{ 
                  backgroundColor: "white",
                  padding: "5px",
                  display: "inline-block",
                  border: "1px solid #000"
                }}
              >
                <QRCodeCanvas 
                  value={generateUniqueNumber()} 
                  size={70}
                  level="H"
                  includeMargin={false}
                />
              </div>
            </div>
          </div>

          <div className="mt-4 d-flex justify-content-center gap-2">
            <Button
              variant="success"
              onClick={() => handleDownloadCertificate(true)}
            >
              <i className="bi bi-download me-1"></i> Download With Background
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleDownloadCertificate(false)}
            >
              <i className="bi bi-file-earmark me-1"></i> Download Without Background
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </Container>
  );
}

export default CertificateGeneration;