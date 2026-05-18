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
    setManualDepartment("");
    setManualGender("male");
    setManualDuration("");
  };

  // Handle ID search - using the same API as payment page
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
      const response = await api.get(`/registrations/names?id=${searchId}`);
      console.log("Full API Response:", response);
      console.log("Response data:", response.data);
      
      const data = response.data.data;

      if (!data || data.length === 0) {
        alert("No data found for this ID");
        setLoading(false);
        return;
      }

      const formData = data[0];
      console.log("Form Data received:", formData);
      
      // Log all available fields to debug
      console.log("Available fields in formData:", Object.keys(formData));
      console.log("Name field:", formData.name);
      console.log("regNumber field:", formData.regNumber);
      console.log("Registration Number field:", formData.registrationNumber);
      console.log("Category:", formData.category);
      console.log("Group Members:", formData.groupMembers);
      
      setFormData(formData);

      // Set manual fields with existing data if available
      if (formData.department) {
        setManualDepartment(formData.department);
      }
      if (formData.gender) {
        setManualGender(formData.gender);
      }
      if (formData.preferredDuration || formData.duration) {
        setManualDuration(formData.preferredDuration || formData.duration);
      }

      // Set group members for projects
      if (formData.category === "project" && formData.groupMembers && formData.groupMembers.length > 0) {
        console.log("Processing group members:", formData.groupMembers);
        const members = formData.groupMembers.map(member => ({
          ...member,
          phone: member.phone || "",
          // Ensure we have proper identifiers
          _id: member._id || member.id || Math.random().toString(),
          regNumber: member.regNumber || member.registrationNumber || "",
          name: member.name || ""
        }));
        setGroupMembers(members);
        // Set first member as default selected
        if (members.length > 0) {
          const firstMember = members[0];
          const memberId = firstMember._id || firstMember.regNumber || firstMember.name;
          console.log("Setting selected member:", memberId);
          setSelectedMember(memberId);
        }
      } else {
        setGroupMembers([]);
        setSelectedMember("");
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
      const member = groupMembers.find(member => 
        member._id === selectedMember || 
        member.regNumber === selectedMember ||
        member.name === selectedMember
      );
      console.log("Selected member data:", member);
      return member;
    }
    return null;
  };

  // Generate certificate data from form data
  const generateCertificateData = () => {
    if (!formData) return null;

    const memberData = getSelectedMemberData();
    
    console.log("Generating certificate data from:");
    console.log("Main form data:", formData);
    console.log("Member data:", memberData);
    
    // Extract name - check multiple possible fields
    const name = memberData?.name || 
                formData.name || 
                formData.studentName || 
                formData.fullName || 
                "";

    // Extract registration number - check multiple possible fields
    const regno = memberData?.regNumber || 
                 memberData?.registrationNumber ||
                 formData.regNumber || 
                 formData.registrationNumber ||
                 formData.regno ||
                 formData.rollNumber ||
                 "";

    // Extract college
    const college = formData.college || 
                   formData.collegeName || 
                   formData.institution || 
                   "";

    // Extract department
    const department = manualDepartment || 
                      memberData?.department || 
                      formData.department || 
                      formData.branch || 
                      "";

    // Extract gender
    const gender = manualGender || 
                  memberData?.gender || 
                  formData.gender || 
                  "male";

    // Extract type/category
    const type = formData.category || 
                formData.type || 
                formData.programType || 
                "";

    // Extract technology title
    const techTitle = formData.projectName || 
                     formData.technology || 
                     formData.course || 
                     formData.projectTitle || 
                     "";

    // Extract duration
    const duration = manualDuration || 
                    formData.preferredDuration || 
                    formData.duration || 
                    formData.period || 
                    "the program duration";

    // For projects, use selected member data, otherwise use main form data
    const certificateData = {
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

    console.log("Final certificate data:", certificateData);
    return certificateData;
  };

  // Generate certificate
  const handleGenerateCertificate = () => {
    if (!formData) {
      alert("Please search and select a valid ID first");
      return;
    }

    if (formData.category === "project" && !selectedMember) {
      alert("Please select a group member for certificate generation");
      return;
    }

    // Validate manual inputs
    if (!manualDepartment.trim()) {
      alert("Please enter department");
      return;
    }

    if (!manualDuration.trim()) {
      alert("Please enter duration");
      return;
    }

    // Validate that we have name
    const certificateData = generateCertificateData();
    if (!certificateData.name.trim()) {
      alert("Error: Student name not found in the data. Please check the API response.");
      return;
    }

    // Only require registration number for projects, not for internships
    if (formData.category === "project" && !certificateData.regno.trim()) {
      alert("Error: Registration number not found in the data for project. Please check the API response.");
      return;
    }

    setShowCertificateModal(true);
    setSuccess("Certificate generated successfully!");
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

      const certificateData = generateCertificateData();
      const namePart = certificateData.name.trim().replace(/\s+/g, "_");
      const regPart = certificateData.regno.trim().replace(/\s+/g, "_") || "no_reg";

      pdf.save(`${namePart}_${regPart}_certificate.pdf`);
    } catch (err) {
      console.error("PDF generation failed", err);
      setError("Error generating PDF");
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

  // Generate unique serial number: formId/MemberNum
  const generateUniqueNumber = () => {
    if (!formData?.formId) return generateSerialNumber();
    
    // For projects with multiple members, we can use the member index
    let memberIndex = 1;
    if (formData.category === "project" && groupMembers.length > 0) {
      const idx = groupMembers.findIndex(m => 
        m._id === selectedMember || 
        m.regNumber === selectedMember || 
        m.name === selectedMember
      );
      if (idx !== -1) memberIndex = idx + 1;
    }
    
    // Format: NEX26002/001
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

  return (
    <Container fluid className="px-3 px-md-4 px-lg-5">
      <Row>
        <Col className="mx-auto">
          <Card className="custom-card">
            <Card.Header className="text-center">
              <h4>Certificate Generation</h4>
            </Card.Header>
            <Card.Body className="p-3 p-md-4">
              {/* Search Section */}
              <Row className="mb-4">
                <Col md={8} lg={6}>
                  <Form.Group>
                    <Form.Label className="labels">Search by ID Number</Form.Label>
                    <InputGroup>
                      <Form.Control
                        type="text"
                        placeholder="Enter project or internship ID..."
                        value={searchId}
                        onChange={(e) => setSearchId(e.target.value.toUpperCase())}
                        onKeyPress={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleSearch();
                          }
                        }}
                        className="custom-input"
                        disabled={loading}
                        style={{
                          background: "rgba(255, 255, 255, 0.1)",
                          border: "1px solid rgba(255, 255, 255, 0.2)",
                          color: "white",
                        }}
                      />
                      <Button
                        variant="outline-light"
                        onClick={handleSearch}
                        disabled={loading || !searchId.trim()}
                        style={{
                          background: "rgba(255, 255, 255, 0.1)",
                          border: "1px solid rgba(255, 255, 255, 0.2)",
                          color: "white",
                        }}
                      >
                        {loading ? (
                          <Spinner animation="border" size="sm" variant="light" />
                        ) : (
                          <i className="bi bi-search me-1"></i>
                        )}
                      </Button>
                    </InputGroup>
                    <Form.Text className="text-secondary">
                      Enter any valid project or internship ID to load student data
                    </Form.Text>
                  </Form.Group>
                </Col>
              </Row>


              {/* Show form data when found */}
              {formData && (
                <>
                  {/* Registration Information */}
                  <Row className="mb-4">
                    <Col>
                      <Card className="bg-dark text-light">
                        <Card.Header>
                          <h6>Registration Information</h6>
                        </Card.Header>
                        <Card.Body>
                          <Row>
                            <Col md={6}>
                              <p><strong>Form ID:</strong> {formData.formId}</p>
                              <p><strong>College:</strong> {formData.college}</p>
                              <p><strong>Institution:</strong> {formData.institution === 'trycode' ? 'TryCode' : 'Nexus'}</p>
                              <p><strong>Type:</strong> {formData.category}</p>
                            </Col>
                            <Col md={6}>
                              <p><strong>Project/Internship:</strong> {formData.projectName || formData.technology || formData.course}</p>
                              <p><strong>Duration:</strong> {formData.preferredDuration || formData.duration}</p>
                              <p><strong>Department:</strong> {formData.department}</p>
                            </Col>
                          </Row>
                        </Card.Body>
                      </Card>
                    </Col>
                  </Row>

                  {/* Group Members Selection for Projects */}
                  {formData.category === "project" && groupMembers.length > 0 && (
                    <Row className="mb-4">
                      <Col md={8} lg={6}>
                        <Form.Group>
                          <Form.Label className="labels">Select Group Member for Certificate</Form.Label>
                          <Form.Select
                            value={selectedMember}
                            onChange={(e) => setSelectedMember(e.target.value)}
                            className="custom-input"
                            style={{
                              background: "#000000",
                              border: "1px solid rgba(255, 255, 255, 0.3)",
                              color: "white",
                            }}
                          >
                            <option value="">Choose a member...</option>
                            {groupMembers.map((member, index) => (
                              <option 
                                key={index} 
                                value={member._id || member.regNumber || member.name}
                              >
                                {member.name || 'No Name'} ({member.regNumber || 'No Reg No'}) - {member.department || "No department"}
                              </option>
                            ))}
                          </Form.Select>
                          <Form.Text className="text-secondary">
                            Select which group member to generate certificate for
                          </Form.Text>
                        </Form.Group>
                      </Col>
                    </Row>
                  )}

                  {/* Manual Input Fields */}
                  <Row className="mb-4">
                    <Col>
                      <Card className="bg-secondary text-light">
                        <Card.Header>
                          <h6>Certificate Details (Manual Input)</h6>
                        </Card.Header>
                        <Card.Body>
                          <Row>
                            <Col md={4}>
                              <Form.Group className="mb-3">
                                <Form.Label className="labels">Department *</Form.Label>
                                <Form.Control
                                  type="text"
                                  placeholder="Enter department"
                                  value={manualDepartment}
                                  onChange={(e) => setManualDepartment(e.target.value)}
                                  className="custom-input"
                                  style={{
                                    background: "#000000",
                                    border: "1px solid rgba(255, 255, 255, 0.3)",
                                    color: "white",
                                  }}
                                  required
                                />
                                <Form.Text className="text-secondary">
                                  Department for certificate
                                </Form.Text>
                              </Form.Group>
                            </Col>
                            <Col md={4}>
                              <Form.Group className="mb-3">
                                <Form.Label className="labels">Gender</Form.Label>
                                <Form.Select
                                  value={manualGender}
                                  onChange={(e) => setManualGender(e.target.value)}
                                  className="custom-input"
                                  style={{
                                    background: "#000000",
                                    border: "1px solid rgba(255, 255, 255, 0.3)",
                                    color: "white",
                                  }}
                                >
                                  <option value="male">Male</option>
                                  <option value="female">Female</option>
                                </Form.Select>
                                <Form.Text className="text-secondary">
                                  Gender for salutation
                                </Form.Text>
                              </Form.Group>
                            </Col>
                            <Col md={4}>
                              <Form.Group className="mb-3">
                                <Form.Label className="labels">Duration *</Form.Label>
                                <Form.Control
                                  type="text"
                                  placeholder="e.g., 3 months, 6 weeks"
                                  value={manualDuration}
                                  onChange={(e) => setManualDuration(e.target.value)}
                                  className="custom-input"
                                  style={{
                                    background: "#000000",
                                    border: "1px solid rgba(255, 255, 255, 0.3)",
                                    color: "white",
                                  }}
                                  required
                                />
                                <Form.Text className="text-secondary">
                                  Program duration for certificate
                                </Form.Text>
                              </Form.Group>
                            </Col>
                          </Row>
                        </Card.Body>
                      </Card>
                    </Col>
                  </Row>

                  {/* Student Information Display */}
                  <Row className="mb-4">
                    <Col>
                      <Card className="bg-secondary text-light">
                        <Card.Header>
                          <h6>Student Information for Certificate</h6>
                        </Card.Header>
                        <Card.Body>
                          {certificateData && (
                            <Row>
                              <Col md={6}>
                                <p><strong>Name:</strong> {certificateData.name || <span style={{color: 'red'}}>NOT FOUND</span>}</p>
                                <p><strong>Registration No:</strong> {certificateData.regno || <span style={{color: formData.category === 'project' ? 'red' : 'orange'}}>{formData.category === 'project' ? 'NOT FOUND' : 'NOT REQUIRED'}</span>}</p>
                                <p><strong>College:</strong> {certificateData.college}</p>
                                <p><strong>Department:</strong> {certificateData.department}</p>
                              </Col>
                              <Col md={6}>
                                <p><strong>Program Type:</strong> {certificateData.type}</p>
                                <p><strong>Technology:</strong> {certificateData.techTitle}</p>
                                <p><strong>Duration:</strong> {certificateData.duration}</p>
                                <p><strong>Gender:</strong> {certificateData.gender}</p>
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
                        <Form.Label className="labels">Certificate Theme</Form.Label>
                        <Form.Select
                          value={theme}
                          onChange={(e) => setTheme(e.target.value)}
                          className="custom-input"
                          style={{
                            background: "#000000",
                            border: "1px solid rgba(255, 255, 255, 0.3)",
                            color: "white",
                          }}
                        >
                          <option value="nexus">Nexus</option>
                          <option value="trycode">TryCode</option>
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
                            (formData.category === "project" && !selectedMember) || 
                            !certificateData?.name || 
                            (formData.category === "project" && !certificateData?.regno)}
                          style={{ minWidth: "180px" }}
                        >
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
        <Modal.Header closeButton>
          <Modal.Title>Certificate Preview - {certificateData?.name || 'Unknown Student'}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-center">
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
                marginLeft: theme === 'trycode' ? '100px' : '10px',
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
                  {salutation} {certificateData?.name || 'STUDENT NAME'}
                </strong>
                {certificateData?.regno && formData?.category === "project" && (
                  <> (Reg.No: {certificateData.regno})</>
                )}
                , a student of{" "}
                <strong>{(certificateData?.department || "").toUpperCase()}</strong> from{" "}
                <strong>{(certificateData?.college || "").toUpperCase()}</strong>, has
                successfully completed a {(certificateData?.type || "").toUpperCase()} in{" "}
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
                  marginTop: theme === 'trycode' ? '160px' : '130px',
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
                bottom: theme === 'trycode' ? "100px" : "90px",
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

          <div className="mt-3">
            <Button
              variant="success"
              onClick={() => handleDownloadCertificate(true)}
              className="me-2"
            >
              Download With Background
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleDownloadCertificate(false)}
            >
              Download Without Background
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </Container>
  );
}

export default CertificateGeneration;