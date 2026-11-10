import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  Badge,
  Table,
  Nav
} from "react-bootstrap";
import api from "../../api";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { QRCodeSVG } from "qrcode.react";
import BulkCertificateTab from "./BulkCertificateTab";

function CertificateGeneration() {
  // Helper to format date as DD/MM/YYYY
  const getTodayFormatted = () => {
    const d = new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  };

  // Format date helper from Date / string to readable form (e.g. 18th May 2026)
  const formatReadableDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const day = date.getDate();
    const month = date.toLocaleString('default', { month: 'long' });
    const year = date.getFullYear();
    const suffix = (day % 10 === 1 && day !== 11) ? 'st' : (day % 10 === 2 && day !== 12) ? 'nd' : (day % 10 === 3 && day !== 13) ? 'rd' : 'th';
    return `${day}${suffix} ${month} ${year}`;
  };

  // Navigation tab: 'generate' or 'history'
  const [activeTab, setActiveTab] = useState("generate");

  // Certificate Template Preset: "fyugp" | "diploma_ktu" | "project" | "normal"
  const [certTemplate, setCertTemplate] = useState("diploma_ktu");

  // Search and registration state
  const [searchId, setSearchId] = useState("");
  const [formData, setFormData] = useState(null);
  const [groupMembers, setGroupMembers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [certMode, setCertMode] = useState("individual"); // "individual" | "group"
  
  // Loading & notification states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [isSavingCert, setIsSavingCert] = useState(false);

  // Certificate customization fields
  const [customIssueDate, setCustomIssueDate] = useState(getTodayFormatted());
  const [manualStudentName, setManualStudentName] = useState("");
  const [manualRegNumber, setManualRegNumber] = useState("");
  const [manualCollege, setManualCollege] = useState("");
  const [manualDepartment, setManualDepartment] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [programTitle, setProgramTitle] = useState("INTERNSHIP TRAINING");
  const [techCourse, setTechCourse] = useState("");
  const [periodText, setPeriodText] = useState("");
  const [manualDuration, setManualDuration] = useState("60 Hours");
  const [manualGender, setManualGender] = useState("male");
  const [signatoryName, setSignatoryName] = useState("NIKHIL P");
  const [signatoryRole, setSignatoryRole] = useState("Technical Head");
  const [theme, setTheme] = useState("trycode");
  const [signatoryMarginTop, setSignatoryMarginTop] = useState(175);
  const [generatedCertId, setGeneratedCertId] = useState("");

  // History state
  const [certificateHistory, setCertificateHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [historyInstitution, setHistoryInstitution] = useState("all");

  // Reset generator form
  const resetForm = () => {
    setSearchId("");
    setFormData(null);
    setGroupMembers([]);
    setSelectedMemberId("");
    setCertMode("individual");
    setCertTemplate("diploma_ktu");
    setSearchAttempted(false);
    setError("");
    setSuccess("");
    setCustomIssueDate(getTodayFormatted());
    setManualStudentName("");
    setManualRegNumber("");
    setManualCollege("");
    setManualDepartment("");
    setProjectTitle("");
    setProgramTitle("INTERNSHIP TRAINING");
    setTechCourse("");
    setPeriodText("");
    setManualDuration("60 Hours");
    setManualGender("male");
    setSignatoryName("NIKHIL P");
    setSignatoryRole("Technical Head");
    setSignatoryMarginTop(175);
    setGeneratedCertId("");
  };

  // Helper to format group members string: "Student1 (RegNo), Student2 (RegNo)..."
  const getFormattedGroupNames = useCallback((members) => {
    if (!members || members.length === 0) return "";
    return members
      .map(m => {
        const name = (m.name || "").trim();
        const reg = (m.regNumber || m.registrationNumber || "").trim();
        if (name && reg) return `${name} (${reg})`;
        if (name) return name;
        if (reg) return `(${reg})`;
        return "";
      })
      .filter(Boolean)
      .join(", ");
  }, []);

  // Update member selection in Individual mode
  const handleMemberSelect = (memberId, membersList = groupMembers) => {
    setSelectedMemberId(memberId);
    const member = membersList.find(
      m => String(m._id) === String(memberId) || m.regNumber === memberId || m.name === memberId
    );
    if (member) {
      setManualStudentName(member.name || "");
      setManualRegNumber(member.regNumber || member.registrationNumber || "");
      if (member.department) {
        setManualDepartment(member.department);
      }
    }
  };

  // Switch between Individual and Group certificate modes
  const handleModeChange = (mode) => {
    setCertMode(mode);
    if (mode === "group") {
      const groupStr = getFormattedGroupNames(groupMembers);
      setManualStudentName(groupStr || formData?.name || "");
      setManualRegNumber("");
    } else {
      if (groupMembers.length > 0) {
        const first = groupMembers[0];
        handleMemberSelect(first._id || first.regNumber || first.name, groupMembers);
      } else {
        setManualStudentName(formData?.name || formData?.studentName || "");
        setManualRegNumber(formData?.regNumber || formData?.examRegistrationNumber || "");
      }
    }
  };

  // Apply a template preset
  const applyTemplatePreset = (presetKey, currentForm = formData) => {
    setCertTemplate(presetKey);

    if (presetKey === "project") {
      setProgramTitle("INTERNSHIP AND ACADEMIC PROJECT");
      setProjectTitle(currentForm?.projectName || projectTitle || "");
      setSignatoryRole("Project Manager");
      setSignatoryName("NIKHIL P");
    } else if (presetKey === "fyugp") {
      setProgramTitle("FYUGP Internship Training");
      setSignatoryRole("Technical Head");
      setSignatoryName("Nikhil P");
    } else if (presetKey === "diploma_ktu") {
      setProgramTitle("INTERNSHIP TRAINING");
      setSignatoryRole("Technical Head");
      setSignatoryName("NIKHIL P");
    } else if (presetKey === "normal") {
      setProgramTitle("INTERNSHIP");
      setSignatoryRole("Technical Head");
      setSignatoryName("NIKHIL P");
    }
  };

  // Search Form ID / Phone
  const handleSearch = async () => {
    setSearchAttempted(true);
    if (!searchId.trim()) {
      setError("Please enter a valid Form ID or Phone to search");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await api.get(`/registrations/names?id=${searchId.trim()}`);
      const data = response.data.data;

      if (!data || data.length === 0) {
        setError(`No registration found for "${searchId.trim()}". Please check the ID.`);
        setFormData(null);
        setGroupMembers([]);
        setLoading(false);
        return;
      }

      const form = data[0];
      setFormData(form);

      // Auto-set theme based on institution
      if (form.institution === "nexus") {
        setTheme("nexus");
        setSignatoryMarginTop(90);
      } else {
        setTheme("trycode");
        setSignatoryMarginTop(175);
      }

      setManualCollege(form.college || "");
      setManualDepartment(form.department || "");
      setTechCourse(form.technology || form.course || form.technologyPreferred || "");
      setProjectTitle(form.projectName || "");
      setManualDuration(form.preferredDuration || form.duration || "60 Hours");
      setManualGender(form.gender || "male");

      // Auto-detect template preset
      if (form.category === "project" || form.projectName) {
        applyTemplatePreset("project", form);
      } else if (form.internshipOption === "FYUG") {
        applyTemplatePreset("fyugp", form);
      } else if (form.category === "academic internship" || ["Diploma", "KTU", "B.Tech"].includes(form.internshipOption)) {
        applyTemplatePreset("diploma_ktu", form);
      } else {
        applyTemplatePreset("normal", form);
      }

      // Format Period Text
      if (form.dateOfJoining) {
        const startStr = formatReadableDate(form.dateOfJoining);
        setPeriodText(startStr);
      }

      // Group members handling
      let members = [];
      if (form.groupMembers && form.groupMembers.length > 0) {
        members = form.groupMembers.map((m, idx) => ({
          ...m,
          _id: m._id || `mem-${idx}`,
          name: m.name || "",
          regNumber: m.regNumber || m.registrationNumber || "",
          phone: m.phone || "",
          department: m.department || form.department || ""
        }));
      } else if (form.name || form.studentName) {
        members = [{
          _id: form._id || "single-mem",
          name: form.name || form.studentName || "",
          regNumber: form.regNumber || form.examRegistrationNumber || "",
          phone: form.phone || "",
          department: form.department || ""
        }];
      }

      setGroupMembers(members);

      if (members.length > 1) {
        if (form.category === "project") {
          setCertMode("group");
          setManualStudentName(getFormattedGroupNames(members));
          setManualRegNumber("");
        } else {
          setCertMode("individual");
          const first = members[0];
          setSelectedMemberId(first._id);
          setManualStudentName(first.name);
          setManualRegNumber(first.regNumber);
        }
      } else {
        setCertMode("individual");
        setSelectedMemberId(members[0]?._id || "");
        setManualStudentName(form.name || form.studentName || "");
        setManualRegNumber(form.regNumber || form.examRegistrationNumber || "");
      }

      setSuccess(`Registration found for ${form.formId} (${form.category.toUpperCase()})`);
    } catch (err) {
      console.error("Search error:", err);
      setError(err.response?.data?.message || "Failed to fetch data. Please check the ID and try again.");
      setFormData(null);
    } finally {
      setLoading(false);
    }
  };

  // Generate unique Certificate ID
  const computeCertificateId = useCallback(() => {
    if (!formData?.formId) return `CERT-${Date.now().toString(36).toUpperCase()}`;
    
    if (certMode === "group") {
      return `CERT-${formData.formId.toUpperCase()}-GRP`;
    }

    let memberIndex = 1;
    if (groupMembers.length > 0) {
      const idx = groupMembers.findIndex(m => String(m._id) === String(selectedMemberId));
      if (idx !== -1) memberIndex = idx + 1;
    }
    return `CERT-${formData.formId.toUpperCase()}-${String(memberIndex).padStart(3, "0")}`;
  }, [formData, certMode, groupMembers, selectedMemberId]);

  // Open certificate preview modal (Does NOT save to DB yet)
  const handleGenerateCertificate = () => {
    if (!formData) {
      setError("Please search and select a valid registration first");
      return;
    }

    if (!manualStudentName.trim()) {
      alert("Please enter Student Name");
      return;
    }

    const uniqueId = computeCertificateId();
    setGeneratedCertId(uniqueId);
    setShowCertificateModal(true);
  };

  // Download PDF & Store to Database on download
  const handleDownloadCertificate = async (withBackground = true) => {
    if (isSavingCert) return;
    const element = document.getElementById("certificate-preview");
    if (!element) return;

    setIsSavingCert(true);
    setError("");

    const bgImage = element.querySelector(".bg-image");
    if (bgImage) {
      bgImage.style.display = withBackground ? "block" : "none";
      if (!bgImage.complete) {
        await new Promise((resolve) => (bgImage.onload = resolve));
      }
    }

    try {
      // 1. Record certificate in database on download
      try {
        await api.post("/certificates/generate", {
          studentId: formData._id,
          formId: formData.formId,
          category: formData.category,
          certificateType: certMode,
          studentName: manualStudentName.trim(),
          regNumber: certMode === "individual" ? manualRegNumber.trim() : "",
          gender: manualGender,
          department: manualDepartment || formData.department || "",
          duration: manualDuration.trim(),
          theme: theme,
          institution: formData.institution || "trycode",
          certificateId: generatedCertId,
        });
        setSuccess(`Certificate ${generatedCertId} saved to database and downloaded successfully!`);
      } catch (dbErr) {
        console.warn("Could not record certificate in DB:", dbErr);
      }

      // Wait for any DOM updates / layout to stabilize
      await new Promise((resolve) => setTimeout(resolve, 150));

      const pdfWidth = theme === "trycode" ? 750 : 635;
      const pdfHeight = theme === "trycode" ? 950 : 898;

      // 2. Generate Canvas & PDF
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        scrollX: 0,
        scrollY: 0,
        windowWidth: element.offsetWidth,
        windowHeight: element.offsetHeight,
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("portrait", "px", [pdfWidth, pdfHeight]);
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);

      const namePart = manualStudentName.trim().slice(0, 20).replace(/[^a-zA-Z0-9]/g, "_");
      const certIdPart = generatedCertId.replace(/[^a-zA-Z0-9]/g, "_");
      pdf.save(`${namePart}_${certIdPart}_certificate.pdf`);
    } catch (err) {
      console.error("PDF generation failed", err);
      setError("Error generating PDF certificate");
    } finally {
      if (bgImage) bgImage.style.display = "block";
      setIsSavingCert(false);
    }
  };

  // Fetch certificate history
  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const params = {};
      if (historySearch.trim()) params.search = historySearch.trim();
      if (historyInstitution !== "all") params.institution = historyInstitution;
      
      const res = await api.get("/certificates/history", { params });
      if (res.data?.success) {
        setCertificateHistory(res.data.data || []);
      }
    } catch (err) {
      console.error("Error fetching certificate history:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [historySearch, historyInstitution]);

  useEffect(() => {
    if (activeTab === "history") {
      fetchHistory();
    }
  }, [activeTab, fetchHistory]);

  // QR Code Value: Certificate ID | Form ID | Year
  const qrCodeValue = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const certId = generatedCertId || computeCertificateId();
    const fId = formData?.formId || searchId || "N/A";
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const verifyUrl = `${origin}/verify-certificate/${encodeURIComponent(certId)}`;
    return `Certificate ID: ${certId}\nForm ID: ${fId}\nYear: ${currentYear}\nVerify: ${verifyUrl}`;
  }, [generatedCertId, computeCertificateId, formData, searchId]);

  const pronoun = manualGender === "male" ? "he" : "she";
  const possessive = manualGender === "male" ? "his" : "her";
  const objective = manualGender === "male" ? "him" : "her";

  return (
    <Container fluid className="px-2 px-md-4 py-3">
      {/* Top Header & Tab Navigation */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-4 pb-2 border-bottom border-secondary">
        <div>
          <h4 className="fw-bold text-white mb-1 d-flex align-items-center gap-2">
            <i className="bi bi-award-fill text-warning"></i>
            Certificate Generation & History
          </h4>
          <p className="text-light opacity-75 small mb-0">
            Generate certificates for FYUGP, Diploma & KTU, Projects, and Internships with dynamic templates and custom dates.
          </p>
        </div>

        <Nav variant="pills" className="bg-dark p-1 rounded-3 border border-secondary">
          <Nav.Item>
            <Nav.Link
              active={activeTab === "generate"}
              onClick={() => setActiveTab("generate")}
              className={`py-1 px-3 ${activeTab === "generate" ? "bg-primary text-white" : "text-light"}`}
              style={{ fontSize: "0.85rem", cursor: "pointer" }}
            >
              <i className="bi bi-file-earmark-plus me-1"></i> Generate Certificate
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link
              active={activeTab === "bulk"}
              onClick={() => setActiveTab("bulk")}
              className={`py-1 px-3 ${activeTab === "bulk" ? "bg-primary text-white" : "text-light"}`}
              style={{ fontSize: "0.85rem", cursor: "pointer" }}
            >
              <i className="bi bi-file-earmark-spreadsheet me-1"></i> Bulk Excel Generator
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link
              active={activeTab === "history"}
              onClick={() => setActiveTab("history")}
              className={`py-1 px-3 ${activeTab === "history" ? "bg-primary text-white" : "text-light"}`}
              style={{ fontSize: "0.85rem", cursor: "pointer" }}
            >
              <i className="bi bi-clock-history me-1"></i> Issuance History
            </Nav.Link>
          </Nav.Item>
        </Nav>
      </div>

      {/* GENERATE TAB */}
      {activeTab === "generate" && (
        <Card className="custom-card bg-dark text-white border-secondary mb-4">
          <Card.Body className="p-3 p-md-4">
            {/* Search Bar */}
            <Row className="mb-4">
              <Col md={8} lg={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold">Search Form ID / Phone</Form.Label>
                  <InputGroup>
                    <Form.Control
                      type="text"
                      placeholder="Enter ID (e.g. TRY26001, NEX26001, phone)..."
                      value={searchId}
                      onChange={(e) => setSearchId(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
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
                </Form.Group>
              </Col>
            </Row>

            {/* Error / Success Alerts */}
            {error && <Alert variant="danger" onClose={() => setError("")} dismissible>{error}</Alert>}
            {success && <Alert variant="success" onClose={() => setSuccess("")} dismissible>{success}</Alert>}

            {/* Registration Details Found */}
            {formData && (
              <>
                {/* Certificate Template Switcher Pills */}
                <Card className="bg-dark text-light border-secondary mb-4" style={{ background: "rgba(30, 41, 59, 0.5)" }}>
                  <Card.Header className="bg-secondary bg-opacity-25 border-secondary py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <h6 className="mb-0 text-info fw-bold d-flex align-items-center gap-2">
                      <i className="bi bi-file-earmark-text-fill"></i>
                      Select Certificate Format Template
                    </h6>
                    <Badge bg="primary" className="text-uppercase">{formData.category}</Badge>
                  </Card.Header>
                  <Card.Body className="p-3">
                    <div className="d-flex flex-wrap gap-2">
                      <Button
                        variant={certTemplate === "diploma_ktu" ? "info" : "outline-secondary"}
                        size="sm"
                        className={certTemplate === "diploma_ktu" ? "text-dark fw-bold" : "text-light"}
                        onClick={() => applyTemplatePreset("diploma_ktu")}
                      >
                        <i className="bi bi-mortarboard me-1"></i> Diploma & KTU Internship
                      </Button>
                      <Button
                        variant={certTemplate === "project" ? "warning" : "outline-secondary"}
                        size="sm"
                        className={certTemplate === "project" ? "text-dark fw-bold" : "text-light"}
                        onClick={() => applyTemplatePreset("project")}
                      >
                        <i className="bi bi-kanban me-1"></i> Academic Project / Project
                      </Button>
                      <Button
                        variant={certTemplate === "fyugp" ? "success" : "outline-secondary"}
                        size="sm"
                        className={certTemplate === "fyugp" ? "text-white fw-bold" : "text-light"}
                        onClick={() => applyTemplatePreset("fyugp")}
                      >
                        <i className="bi bi-book me-1"></i> FYUGP Internship Training
                      </Button>
                      <Button
                        variant={certTemplate === "normal" ? "primary" : "outline-secondary"}
                        size="sm"
                        className={certTemplate === "normal" ? "text-white fw-bold" : "text-light"}
                        onClick={() => applyTemplatePreset("normal")}
                      >
                        <i className="bi bi-briefcase me-1"></i> Normal Internship
                      </Button>
                    </div>
                  </Card.Body>
                </Card>

                {/* Group Members Section */}
                {groupMembers.length > 0 && (
                  <Card className="bg-dark text-light border-secondary mb-4">
                    <Card.Header className="bg-secondary bg-opacity-25 border-secondary d-flex justify-content-between align-items-center py-2">
                      <h6 className="mb-0 text-warning fw-bold d-flex align-items-center gap-2">
                        <i className="bi bi-people-fill"></i>
                        Group / Batch Members ({groupMembers.length})
                      </h6>
                      
                      {/* Certificate Mode Selector */}
                      <div className="d-flex align-items-center gap-2">
                        <span className="small text-light opacity-75 d-none d-sm-inline">Certificate Type:</span>
                        <div className="btn-group btn-group-sm" role="group">
                          <button
                            type="button"
                            className={`btn ${certMode === "individual" ? "btn-primary" : "btn-outline-secondary text-white"}`}
                            onClick={() => handleModeChange("individual")}
                          >
                            <i className="bi bi-person-fill me-1"></i> Individual
                          </button>
                          <button
                            type="button"
                            className={`btn ${certMode === "group" ? "btn-success" : "btn-outline-secondary text-white"}`}
                            onClick={() => handleModeChange("group")}
                          >
                            <i className="bi bi-people-fill me-1"></i> Group Certificate
                          </button>
                        </div>
                      </div>
                    </Card.Header>
                    <Card.Body className="p-2 p-md-3">
                      {certMode === "group" ? (
                        <Alert variant="success" className="bg-dark text-success border-success mb-3 py-2 small">
                          <i className="bi bi-check-circle-fill me-2"></i>
                          <strong>Group Certificate:</strong> Single certificate listing all <strong>{groupMembers.length}</strong> group members: <em>{manualStudentName}</em>
                        </Alert>
                      ) : (
                        <p className="small text-light opacity-75 mb-2">
                          Select a member from the list below to generate their individual certificate:
                        </p>
                      )}

                      <div className="table-responsive rounded border border-secondary border-opacity-50">
                        <Table hover variant="dark" className="align-middle mb-0" style={{ fontSize: "0.82rem" }}>
                          <thead>
                            <tr className="table-secondary text-dark" style={{ fontSize: "0.75rem" }}>
                              {certMode === "individual" && <th style={{ width: "40px" }} className="text-center">Select</th>}
                              <th>#</th>
                              <th>Member Name</th>
                              <th>Registration No</th>
                              <th>Phone</th>
                              {certMode === "individual" && <th>Action</th>}
                            </tr>
                          </thead>
                          <tbody>
                            {groupMembers.map((member, idx) => {
                              const isSelected = String(member._id) === String(selectedMemberId);
                              return (
                                <tr
                                  key={member._id || idx}
                                  className={isSelected && certMode === "individual" ? "table-primary text-dark" : ""}
                                  style={{ cursor: certMode === "individual" ? "pointer" : "default" }}
                                  onClick={() => {
                                    if (certMode === "individual") handleMemberSelect(member._id);
                                  }}
                                >
                                  {certMode === "individual" && (
                                    <td className="text-center">
                                      <input
                                        type="radio"
                                        name="selectedMember"
                                        checked={isSelected}
                                        onChange={() => handleMemberSelect(member._id)}
                                        className="form-check-input"
                                      />
                                    </td>
                                  )}
                                  <td>{idx + 1}</td>
                                  <td className="fw-bold">{member.name || "N/A"}</td>
                                  <td>{member.regNumber ? <Badge bg="secondary">{member.regNumber}</Badge> : <span className="text-muted">N/A</span>}</td>
                                  <td>{member.phone || "N/A"}</td>
                                  {certMode === "individual" && (
                                    <td>
                                      <Button
                                        variant={isSelected ? "light" : "outline-primary"}
                                        size="sm"
                                        className="py-0 px-2"
                                        style={{ fontSize: "0.75rem" }}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleMemberSelect(member._id);
                                        }}
                                      >
                                        {isSelected ? "Selected" : "Select"}
                                      </Button>
                                    </td>
                                  )}
                                </tr>
                              );
                            })}
                          </tbody>
                        </Table>
                      </div>
                    </Card.Body>
                  </Card>
                )}

                {/* Certificate Customization Form */}
                <Card className="bg-dark text-light border-secondary mb-4">
                  <Card.Header className="bg-secondary bg-opacity-25 border-secondary py-2">
                    <h6 className="mb-0 text-white fw-bold">
                      <i className="bi bi-pencil-square me-2"></i>
                      Certificate Details ({certMode === "group" ? "Group Certificate" : "Individual Certificate"})
                    </h6>
                  </Card.Header>
                  <Card.Body className="p-3">
                    <Row className="g-3">
                      {/* Custom Issue Date */}
                      <Col md={4} sm={6}>
                        <Form.Group>
                          <Form.Label className="labels">
                            <i className="bi bi-calendar-event me-1 text-info"></i>
                            Date on Certificate (Top Right) *
                          </Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g. 23/05/2026 or 30.01.2026"
                            value={customIssueDate}
                            onChange={(e) => setCustomIssueDate(e.target.value)}
                            className="custom-input bg-dark text-white border-secondary"
                            required
                          />
                        </Form.Group>
                      </Col>

                      {/* Student Name / Group Names */}
                      <Col md={certMode === "group" ? 8 : 4} sm={6}>
                        <Form.Group>
                          <Form.Label className="labels">
                            {certMode === "group" ? "Group Student Names (with Reg Nos) *" : "Student Name *"}
                          </Form.Label>
                          {certMode === "group" ? (
                            <Form.Control
                              as="textarea"
                              rows={2}
                              value={manualStudentName}
                              onChange={(e) => setManualStudentName(e.target.value)}
                              className="custom-input bg-dark text-white border-secondary"
                              placeholder="e.g. AMEGH K K (2501080044), MUHAMMED HAMRAS K (DVAXBCA043)..."
                              required
                            />
                          ) : (
                            <Form.Control
                              type="text"
                              placeholder="Enter Student Name"
                              value={manualStudentName}
                              onChange={(e) => setManualStudentName(e.target.value)}
                              className="custom-input bg-dark text-white border-secondary"
                              required
                            />
                          )}
                        </Form.Group>
                      </Col>

                      {/* Registration Number (Individual Mode) */}
                      {certMode === "individual" && (
                        <Col md={4} sm={6}>
                          <Form.Group>
                            <Form.Label className="labels">
                              Registration No (Exam Reg No)
                            </Form.Label>
                            <Form.Control
                              type="text"
                              placeholder="e.g. 2501080044 or DVAXBCA043"
                              value={manualRegNumber}
                              onChange={(e) => setManualRegNumber(e.target.value)}
                              className="custom-input bg-dark text-white border-secondary"
                            />
                          </Form.Group>
                        </Col>
                      )}

                      {/* College Name */}
                      {certTemplate !== "normal" && (
                        <Col md={6}>
                          <Form.Group>
                            <Form.Label className="labels">College / Institution Name</Form.Label>
                            <Form.Control
                              type="text"
                              placeholder="e.g. GOVERNMENT POLYTECHNIC COLLEGE, MATTANNUR"
                              value={manualCollege}
                              onChange={(e) => setManualCollege(e.target.value)}
                              className="custom-input bg-dark text-white border-secondary"
                            />
                          </Form.Group>
                        </Col>
                      )}

                      {/* Department Name */}
                      {certTemplate === "diploma_ktu" && (
                        <Col md={6}>
                          <Form.Group>
                            <Form.Label className="labels">Department (student in ...)</Form.Label>
                            <Form.Control
                              type="text"
                              placeholder="e.g. INSTRUMENTATION ENGINEERING"
                              value={manualDepartment}
                              onChange={(e) => setManualDepartment(e.target.value)}
                              className="custom-input bg-dark text-white border-secondary"
                            />
                          </Form.Group>
                        </Col>
                      )}

                      {/* Project Title (Entitled) */}
                      {certTemplate === "project" && (
                        <Col md={6}>
                          <Form.Group>
                            <Form.Label className="labels">Project Title (entitled ...)</Form.Label>
                            <Form.Control
                              type="text"
                              placeholder="e.g. CAB SHARING, SMART ATTENDANCE"
                              value={projectTitle}
                              onChange={(e) => setProjectTitle(e.target.value)}
                              className="custom-input bg-dark text-white border-secondary"
                            />
                          </Form.Group>
                        </Col>
                      )}

                      {/* Program Title */}
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label className="labels">Program / Training Title</Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g. INTERNSHIP TRAINING or INTERNSHIP AND ACADEMIC PROJECT"
                            value={programTitle}
                            onChange={(e) => setProgramTitle(e.target.value)}
                            className="custom-input bg-dark text-white border-secondary"
                            required
                          />
                        </Form.Group>
                      </Col>

                      {/* Technology / Course */}
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label className="labels">Technology / Domain *</Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g. AI AND MACHINE LEARNING, PYTHON DJANGO"
                            value={techCourse}
                            onChange={(e) => setTechCourse(e.target.value)}
                            className="custom-input bg-dark text-white border-secondary"
                            required
                          />
                        </Form.Group>
                      </Col>

                      {/* Period Text */}
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label className="labels">Period (during the period ...)</Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g. 18th May 2026 to 23rd May 2026 or September 2025 to January 2026"
                            value={periodText}
                            onChange={(e) => setPeriodText(e.target.value)}
                            className="custom-input bg-dark text-white border-secondary"
                          />
                        </Form.Group>
                      </Col>

                      {/* Duration (For FYUGP) */}
                      {certTemplate === "fyugp" && (
                        <Col md={6}>
                          <Form.Group>
                            <Form.Label className="labels">Duration (e.g. 60 Hours)</Form.Label>
                            <Form.Control
                              type="text"
                              placeholder="e.g. 60 Hours, 2 Weeks"
                              value={manualDuration}
                              onChange={(e) => setManualDuration(e.target.value)}
                              className="custom-input bg-dark text-white border-secondary"
                            />
                          </Form.Group>
                        </Col>
                      )}

                      {/* Gender (For Pronouns) */}
                      <Col md={certTemplate === "fyugp" ? 6 : 6}>
                        <Form.Group>
                          <Form.Label className="labels">Gender (Pronoun: he/she)</Form.Label>
                          <Form.Select
                            value={manualGender}
                            onChange={(e) => setManualGender(e.target.value)}
                            className="custom-input bg-dark text-white border-secondary"
                          >
                            <option value="male">Male (he / his / him)</option>
                            <option value="female">Female (she / her / her)</option>
                          </Form.Select>
                        </Form.Group>
                      </Col>

                      {/* Signatory Name */}
                      <Col md={4}>
                        <Form.Group>
                          <Form.Label className="labels">Signatory Name</Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g. NIKHIL P"
                            value={signatoryName}
                            onChange={(e) => setSignatoryName(e.target.value)}
                            className="custom-input bg-dark text-white border-secondary"
                          />
                        </Form.Group>
                      </Col>

                      {/* Signatory Role */}
                      <Col md={4}>
                        <Form.Group>
                          <Form.Label className="labels">Signatory Role</Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g. Technical Head or Project Manager"
                            value={signatoryRole}
                            onChange={(e) => setSignatoryRole(e.target.value)}
                            className="custom-input bg-dark text-white border-secondary"
                          />
                        </Form.Group>
                      </Col>

                      {/* Signatory Position */}
                      <Col md={4}>
                        <Form.Group>
                          <Form.Label className="labels">Signatory Position (px)</Form.Label>
                          <Form.Control
                            type="number"
                            min="60"
                            max="260"
                            step="5"
                            value={signatoryMarginTop}
                            onChange={(e) => setSignatoryMarginTop(Number(e.target.value))}
                            className="custom-input bg-dark text-white border-secondary"
                            title="Adjust vertical distance below paragraph"
                          />
                        </Form.Group>
                      </Col>

                      {/* Theme */}
                      <Col md={12}>
                        <Form.Group>
                          <Form.Label className="labels">Certificate Theme / Template</Form.Label>
                          <Form.Select
                            value={theme}
                            onChange={(e) => {
                              const newTheme = e.target.value;
                              setTheme(newTheme);
                              setSignatoryMarginTop(newTheme === "nexus" ? 90 : 175);
                            }}
                            className="custom-input bg-dark text-white border-secondary"
                          >
                            <option value="trycode">TryCode Theme (Margin: 140px)</option>
                            <option value="nexus">Nexus Theme (Margin: 65px)</option>
                          </Form.Select>
                        </Form.Group>
                      </Col>
                    </Row>
                  </Card.Body>
                </Card>

                {/* Action Buttons */}
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <Button
                    variant="success"
                    onClick={handleGenerateCertificate}
                    disabled={loading || !manualStudentName.trim()}
                    className="py-2 px-4 fw-bold"
                  >
                    <i className="bi bi-eye me-2"></i>
                    Preview & Generate {certMode === "group" ? "Group" : "Individual"} Certificate
                  </Button>
                  <Button variant="outline-light" onClick={resetForm} disabled={loading}>
                    Clear Form
                  </Button>
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      )}

      {/* BULK EXCEL GENERATOR TAB */}
      {activeTab === "bulk" && <BulkCertificateTab />}

      {/* HISTORY TAB */}
      {activeTab === "history" && (
        <Card className="custom-card bg-dark text-white border-secondary">
          <Card.Header className="bg-secondary bg-opacity-25 border-secondary d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 py-3">
            <h5 className="mb-0 fw-bold text-white d-flex align-items-center gap-2">
              <i className="bi bi-clock-history text-info"></i>
              Certificate Issuance History ({certificateHistory.length})
            </h5>

            {/* Filter controls */}
            <div className="d-flex flex-wrap align-items-center gap-2">
              <input
                type="text"
                placeholder="Search Form ID, student, cert ID..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="form-control form-control-sm bg-dark text-white border-secondary"
                style={{ width: "220px", fontSize: "0.8rem" }}
              />
              <select
                value={historyInstitution}
                onChange={(e) => setHistoryInstitution(e.target.value)}
                className="form-select form-select-sm bg-dark text-white border-secondary"
                style={{ width: "130px", fontSize: "0.8rem" }}
              >
                <option value="all">All Inst.</option>
                <option value="nexus">Nexus</option>
                <option value="trycode">TryCode</option>
              </select>
              <Button
                variant="outline-info"
                size="sm"
                onClick={fetchHistory}
                disabled={isLoadingHistory}
              >
                <i className="bi bi-arrow-repeat"></i>
              </Button>
            </div>
          </Card.Header>

          <Card.Body className="p-0">
            {isLoadingHistory ? (
              <div className="text-center py-5 text-light opacity-75">
                <Spinner animation="border" size="sm" className="me-2" />
                Loading certificate issuance records...
              </div>
            ) : certificateHistory.length === 0 ? (
              <div className="text-center py-5 text-muted">
                <i className="bi bi-file-earmark-x fs-2 d-block mb-2 opacity-50"></i>
                No certificate issuance records found.
              </div>
            ) : (
              <div className="table-responsive">
                <Table hover variant="dark" className="align-middle mb-0" style={{ fontSize: "0.83rem" }}>
                  <thead className="table-secondary text-dark text-uppercase" style={{ fontSize: "0.72rem" }}>
                    <tr>
                      <th>#</th>
                      <th>Cert ID & QR</th>
                      <th>Form ID</th>
                      <th>Student Name(s)</th>
                      <th>Type</th>
                      <th>College & Domain</th>
                      <th>Date on Cert</th>
                      <th>Issued By</th>
                      <th className="text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {certificateHistory.map((cert, idx) => (
                      <tr key={cert._id || idx}>
                        <td>{idx + 1}</td>
                        <td>
                          <Badge bg="primary" className="fw-mono" style={{ fontSize: "0.75rem" }}>
                            {cert.certificateId}
                          </Badge>
                        </td>
                        <td>
                          <span className="fw-bold text-info">{cert.formId}</span>
                        </td>
                        <td style={{ maxWidth: "250px" }} className="text-truncate">
                          <strong className="text-white">{cert.studentName}</strong>
                          {cert.regNumber && <small className="text-muted d-block">Reg: {cert.regNumber}</small>}
                        </td>
                        <td>
                          <Badge bg={cert.certificateType === "group" ? "success" : "secondary"}>
                            {cert.certificateType || "individual"}
                          </Badge>
                        </td>
                        <td>
                          <div>{cert.studentId?.college || cert.college || "N/A"}</div>
                          <small className="text-light opacity-75">
                            {cert.studentId?.projectName || cert.studentId?.technology || cert.studentId?.course || cert.course || cert.department || "N/A"}
                          </small>
                        </td>
                        <td>
                          <div>{cert.issueDate ? new Date(cert.issueDate).toLocaleDateString("en-GB") : "N/A"}</div>
                        </td>
                        <td>
                          <small className="text-light opacity-75">
                            {cert.generatedBy?.name || "System"}
                          </small>
                        </td>
                        <td className="text-center">
                          <Button
                            variant="outline-info"
                            size="sm"
                            className="py-1 px-2"
                            style={{ fontSize: "0.75rem" }}
                            onClick={() => {
                              // Load into preview
                              setFormData(cert.studentId || {
                                _id: cert.studentId?._id || cert.studentId || "bulk",
                                formId: cert.formId || cert.regNumber,
                                category: cert.category || "internship",
                                college: cert.studentId?.college || cert.college || "",
                                department: cert.department,
                                projectName: cert.studentId?.projectName || cert.projectTitle,
                                technology: cert.studentId?.technology || cert.course,
                                course: cert.studentId?.course || cert.course,
                                institution: cert.institution || "trycode"
                              });
                              setCertMode(cert.certificateType || "individual");
                              setManualStudentName(cert.studentName);
                              setManualRegNumber(cert.regNumber || "");
                              setManualCollege(cert.studentId?.college || cert.college || "");
                              setManualDepartment(cert.department || "");
                              setManualDuration(cert.duration || "60 Hours");
                              setManualGender(cert.gender || "male");
                              setTheme(cert.theme || "trycode");
                              setGeneratedCertId(cert.certificateId);
                              setShowCertificateModal(true);
                            }}
                          >
                            <i className="bi bi-eye me-1"></i> Preview
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card.Body>
        </Card>
      )}

      {/* CERTIFICATE PREVIEW MODAL */}
      <Modal 
        show={showCertificateModal} 
        onHide={() => setShowCertificateModal(false)}
        size="xl"
        centered
      >
        <Modal.Header closeButton className="bg-dark text-white border-secondary py-2">
          <Modal.Title className="fs-6 d-flex align-items-center gap-2">
            <i className="bi bi-award-fill text-warning"></i>
            Certificate Preview: {generatedCertId} ({certMode === "group" ? "Group" : "Individual"})
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-secondary bg-opacity-10 text-center py-4">
          {/* Live Signatory Position Adjuster */}
          <div className="d-inline-flex align-items-center justify-content-center gap-2 mb-3 px-3 py-2 bg-dark rounded shadow-sm border border-secondary text-white">
            <span className="small text-light">
              <i className="bi bi-pen-fill text-warning me-1"></i>
              <strong>Signatory Vertical Position:</strong>
            </span>
            <Button 
              variant="outline-light" 
              size="sm" 
              className="py-0 px-2"
              onClick={() => setSignatoryMarginTop(prev => Math.max(40, prev - 5))}
              title="Move Up"
            >
              <i className="bi bi-arrow-up"></i> Move Up (5px)
            </Button>
            <span className="badge bg-primary px-2 py-1 font-monospace">{signatoryMarginTop}px</span>
            <Button 
              variant="outline-light" 
              size="sm" 
              className="py-0 px-2"
              onClick={() => setSignatoryMarginTop(prev => Math.min(320, prev + 5))}
              title="Move Down"
            >
              <i className="bi bi-arrow-down"></i> Move Down (5px)
            </Button>
            <small className="text-secondary ms-2 d-none d-md-inline">
              (Adjust if signature overlaps NIKHIL P)
            </small>
          </div>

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
              color: "#000000",
              backgroundColor: "#ffffff",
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
              {/* Top Right Date */}
              <div
                style={{
                  fontSize: "16px",
                  marginBottom: "50px",
                  marginTop: "135px",
                  textAlign: "end",
                  fontFamily: "'Times New Roman', Times, serif",
                  color: "#000000",
                  fontWeight: "normal"
                }}
              >
                Date : {customIssueDate || getTodayFormatted()}
              </div>
              
              {/* Centered Heading */}
              <div style={{ textAlign: "center", marginBottom: "65px" }}>
                <div
                  className="cert-heading"
                  style={{
                    fontSize: "18px",
                    fontWeight: "bold",
                    color: "#000000",
                    borderBottom: "2px solid #000000",
                    display: "inline-block",
                    paddingBottom: "4px",
                    letterSpacing: "1.5px",
                    textTransform: "uppercase",
                    fontFamily: "'Times New Roman', Times, serif"
                  }}
                >
                  TO WHOM IT MAY CONCERN
                </div>
              </div>

              {/* DIPLOMA & KTU / ACADEMIC INTERNSHIP TEMPLATE */}
              {certTemplate === "diploma_ktu" && (
                <>
                  <p
                    style={{
                      fontSize: "15.5px",
                      textAlign: "justify",
                      marginTop: "20px",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    This is to certify that{" "}
                    <strong>
                      {manualStudentName || "STUDENT NAME"}
                      {certMode === "individual" && manualRegNumber ? ` (${manualRegNumber.trim().toUpperCase()})` : ""}
                    </strong>{" "}
                    {certMode === "group" ? "students in " : "student in "}
                    {manualDepartment ? <strong>{manualDepartment.toUpperCase()}</strong> : null}{" "}
                    {manualCollege ? <>from <strong>{manualCollege.toUpperCase()}</strong></> : null}{" "}
                    has successfully completed {certMode === "group" ? "their" : possessive}{" "}
                    <strong>{(programTitle || "INTERNSHIP TRAINING").toUpperCase()}</strong> in{" "}
                    <strong>{(techCourse || formData?.technology || formData?.course || "").toUpperCase()}</strong> under the
                    guidance of our senior developers during the period{" "}
                    <strong>{periodText || "the period"}</strong>.
                  </p>

                  <p
                    style={{
                      fontSize: "15.5px",
                      marginTop: "16px",
                      textAlign: "justify",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    During this period, {certMode === "group" ? "they were" : `${pronoun} was`} found hardworking, punctual and efficient. We
                    wish {certMode === "group" ? "them" : objective} a successful future.
                  </p>
                </>
              )}

              {/* ACADEMIC PROJECT / PROJECT TEMPLATE */}
              {certTemplate === "project" && (
                <>
                  <p
                    style={{
                      fontSize: "15.5px",
                      textAlign: "justify",
                      marginTop: "20px",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    This is to certify{" "}
                    <strong>
                      {manualStudentName || "STUDENTS"}
                      {certMode === "individual" && manualRegNumber ? ` (${manualRegNumber.trim().toUpperCase()})` : ""}
                    </strong>{" "}
                    {certMode === "group" ? "students " : "student of "}
                    {manualCollege ? <strong>{manualCollege.toUpperCase()}</strong> : null}{" "}
                    {certMode === "group" ? "have " : "has "}successfully completed their{" "}
                    <strong>{(programTitle || "INTERNSHIP AND ACADEMIC PROJECT").toUpperCase()}</strong>
                    {projectTitle ? <> entitled <strong>“{projectTitle.toUpperCase()}”</strong></> : null} in{" "}
                    <strong>{(techCourse || formData?.technology || formData?.course || "").toUpperCase()}</strong> under the
                    guidance of our senior developers during the period{" "}
                    <strong>{periodText || "the period"}</strong>.
                  </p>

                  <p
                    style={{
                      fontSize: "15.5px",
                      marginTop: "16px",
                      textAlign: "justify",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    During this period {certMode === "group" ? "they were" : `${pronoun} was`} found hardworking, punctual and efficient. We
                    wish {certMode === "group" ? "them" : objective} a successful future.
                  </p>
                </>
              )}

              {/* FYUGP INTERNSHIP TEMPLATE */}
              {certTemplate === "fyugp" && (
                <>
                  <p
                    style={{
                      fontSize: "15.5px",
                      textAlign: "justify",
                      marginTop: "20px",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    This is to certify that{" "}
                    <strong>
                      {manualStudentName || "STUDENT NAME"}
                      {certMode === "individual" && manualRegNumber ? ` (${manualRegNumber.trim().toUpperCase()})` : ""}
                    </strong>{" "}
                    {manualCollege ? <>from <strong>{manualCollege.toUpperCase()}</strong></> : null}{" "}
                    has successfully completed the{" "}
                    <strong>{(programTitle || "FYUGP Internship Training")}</strong> in{" "}
                    <strong>{(techCourse || formData?.technology || formData?.course || "").toUpperCase()}</strong> at our organization for a duration{" "}
                    <strong>{manualDuration || "60 Hours"}</strong>.
                  </p>

                  <p
                    style={{
                      fontSize: "15.5px",
                      marginTop: "16px",
                      textAlign: "justify",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    The internship was carried out from <strong>{periodText || "the period"}</strong>. During this period, the student demonstrated sincere effort,
                    good technical understanding, and active participation in all assigned tasks.
                  </p>

                  <p
                    style={{
                      fontSize: "15.5px",
                      marginTop: "16px",
                      textAlign: "justify",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    We wish {certMode === "group" ? "them" : objective} all the best for {certMode === "group" ? "their" : possessive} future endeavors.
                  </p>
                </>
              )}

              {/* NORMAL INTERNSHIP TEMPLATE */}
              {certTemplate === "normal" && (
                <>
                  <p
                    style={{
                      fontSize: "15.5px",
                      textAlign: "justify",
                      marginTop: "20px",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    This is to certify that{" "}
                    <strong>
                      {manualStudentName || "STUDENT NAME"}
                      {certMode === "individual" && manualRegNumber ? ` (${manualRegNumber.trim().toUpperCase()})` : ""}
                    </strong>{" "}
                    has successfully completed an{" "}
                    <strong>{(programTitle || "INTERNSHIP").toUpperCase()}</strong> in{" "}
                    <strong>{(techCourse || formData?.technology || formData?.course || "").toUpperCase()}</strong> under the
                    guidance of our senior developers during the period{" "}
                    <strong>{periodText || manualDuration || "the program duration"}</strong>.
                  </p>

                  <p
                    style={{
                      fontSize: "15.5px",
                      marginTop: "16px",
                      textAlign: "justify",
                      lineHeight: "1.65",
                      color: "#000000",
                      fontFamily: "'Times New Roman', Times, serif"
                    }}
                  >
                    During this period, {certMode === "group" ? "they were" : `${pronoun} was`} found hardworking, punctual and efficient. We
                    wish {certMode === "group" ? "them" : objective} a successful future.
                  </p>
                </>
              )}

              {/* Signatory Details */}
              <div
                style={{
                  textAlign: "left",
                  marginTop: `${signatoryMarginTop ?? (theme === "nexus" ? 90 : 175)}px`,
                  color: "#000000",
                  fontFamily: "'Times New Roman', Times, serif"
                }}
              >
                <div style={{ fontWeight: "bold", fontSize: "16px", marginBottom: "2px" }}>
                  {signatoryName || "NIKHIL P"}
                </div>
                <div style={{ fontSize: "15px", fontWeight: "normal" }}>
                  {signatoryRole || "Technical Head"}
                </div>
              </div>
            </div>

            {/* QR Code containing the verification ID, Form ID, Year */}
            <div
              style={{
                position: "absolute",
                bottom: theme === "trycode" ? "90px" : "80px",
                right: "40px",
                zIndex: 10,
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
                <QRCodeSVG 
                  value={qrCodeValue} 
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
              disabled={isSavingCert}
            >
              {isSavingCert ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Saving & Downloading...
                </>
              ) : (
                <>
                  <i className="bi bi-download me-1"></i> Download With Background
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleDownloadCertificate(false)}
              disabled={isSavingCert}
            >
              {isSavingCert ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Downloading...
                </>
              ) : (
                <>
                  <i className="bi bi-file-earmark me-1"></i> Download Without Background
                </>
              )}
            </Button>
          </div>
        </Modal.Body>
      </Modal>
    </Container>
  );
}

export default CertificateGeneration;