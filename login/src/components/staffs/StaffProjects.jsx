import React, { useEffect, useState } from "react";
import { Modal, Button, Form, ProgressBar, Container, Row, Col, Card, Badge, Accordion } from "react-bootstrap";
import api from "../../api";
import { SkeletonBox, SkeletonTable } from "../admin/SkeletonLoader";

export default function StaffProjects({ categoryFilter = "project" }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterText, setFilterText] = useState("");
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [progressData, setProgressData] = useState({
    percentage: 0,
    message: "",
    staffPercentage: 0,
    staffMessage: "",
    status: "",
  });

  const fetchProjects = async () => {
    try {
      const response = await api.get("/staff/projects");
      setStudents(response.data.data || []);
    } catch (err) {
      console.log(err);
      setError("Failed to load assigned registrations");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleUpdateProgress = (student) => {
    setSelectedStudent(student);
    setProgressData({
      percentage: student.completionPercentage || 0,
      message: "",
      staffPercentage: student.staffCompletionPercentage || 0,
      staffMessage: "",
      status: student.projectStatus || "",
    });
    setShowProgressModal(true);
  };

  const saveProgress = async () => {
    try {
      await api.put(`/registrations/${selectedStudent._id}/progress`, progressData);
      setShowProgressModal(false);
      fetchProjects();
      alert("Progress updated successfully!");
    } catch (err) {
      console.error(err);
      alert("Failed to update progress");
    }
  };

  // ✅ Filtering safely even if fields don't exist
  const filteredStudents = students.filter((item) => {
    const term = filterText.toLowerCase();

    // Category strict filtering:
    // "project" -> category === 'project'
    // "internship" -> category === 'internship' (normal internship only, excluding academic internship)
    if (categoryFilter === "project" && item.category !== "project") {
      return false;
    }
    if (categoryFilter === "internship" && item.category !== "internship") {
      return false;
    }

    return (
      (item.name || "").toLowerCase().includes(term) ||
      (item.course || "").toLowerCase().includes(term) ||
      (item.projectName || "").toLowerCase().includes(term) ||
      (item.category || "").toLowerCase().includes(term) ||
      (item.projectStatus || "").toLowerCase().includes(term)
    );
  });

  const pageTitle = categoryFilter === "internship" ? "Internship" : "Projects";
  const pageSubtitle = categoryFilter === "internship" 
    ? "Track internship progress updates and manage active registrations" 
    : "Track project progress updates and manage active registrations";

  if (loading) {
    return (
      <div className="p-3 text-white">
        <h2 className="mb-3" style={{ fontSize: "22px", fontWeight: "bold" }}>
          {pageTitle}
        </h2>
        <SkeletonBox width="300px" height="38px" className="mb-3" />
        <SkeletonTable
          rows={5}
          cols={7}
          headers={['Name', categoryFilter === 'internship' ? 'Course' : 'Project Name', 'Category', 'Completion', 'Status', 'Latest Update', 'Actions']}
        />
      </div>
    );
  }
  if (error) return <div className="text-danger p-3">{error}</div>;

  return (
    <Container fluid className="px-0">
      <style>{`
        .projects-table th {
          font-weight: 600;
          font-size: 0.8rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-secondary, #64748b) !important;
          padding: 1rem 1.25rem !important;
          border-bottom: 2px solid var(--nav-border, rgba(255, 255, 255, 0.08)) !important;
        }
        .projects-table td {
          padding: 1rem 1.25rem !important;
          font-size: 0.875rem;
          color: var(--text-primary, #ffffff) !important;
          border-bottom: 1px solid var(--nav-border, rgba(255, 255, 255, 0.06)) !important;
        }
        .projects-table .progress,
        .custom-card .progress {
          background-color: rgba(255, 255, 255, 0.15) !important;
          border-radius: 4px !important;
        }
        .projects-table .progress-bar,
        .custom-card .progress-bar {
          background: linear-gradient(90deg, #1e40af, #2563eb) !important;
          border-radius: 4px !important;
        }
        .projects-table .progress-bar.bg-success,
        .custom-card .progress-bar.bg-success {
          background: linear-gradient(90deg, #065f46, #059669) !important;
        }
        .search-container {
          position: relative;
          max-width: 320px;
          width: 100%;
        }
        @media (max-width: 576px) {
          .search-container {
            max-width: 100% !important;
          }
        }
        .search-container i {
          position: absolute;
          left: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--text-secondary, #64748b);
        }
        .search-input {
          padding-left: 36px !important;
          border-radius: 8px !important;
          background-color: var(--input-bg) !important;
          border: 1px solid var(--input-border) !important;
          color: var(--input-text) !important;
        }
        .search-input::placeholder {
          color: var(--text-secondary) !important;
        }
        .search-input:focus {
          border-color: #2563eb !important;
          box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.15) !important;
        }
        .premium-modal {
          z-index: 1200 !important;
        }
        .modal-backdrop {
          z-index: 1190 !important;
        }
        .premium-modal .modal-content {
          background: var(--nav-bg, #1e293b) !important;
          backdrop-filter: blur(24px) !important;
          border: 1px solid var(--nav-border, rgba(255, 255, 255, 0.1)) !important;
          border-radius: 16px !important;
          color: var(--text-primary, #ffffff) !important;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45) !important;
          position: relative;
          z-index: 1205 !important;
        }
        .premium-modal .modal-header {
          border-bottom: 1px solid var(--nav-border, rgba(255, 255, 255, 0.08)) !important;
          padding: 1.25rem 1.5rem !important;
        }
        .premium-modal .modal-footer {
          border-top: 1px solid var(--nav-border, rgba(255, 255, 255, 0.08)) !important;
          padding: 1.25rem 1.5rem !important;
        }
        .premium-modal .modal-body {
          padding: 1.5rem !important;
        }
      `}</style>

      {/* Page Header */}
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div>
              <h2 className="mb-1 text-white fw-bold" style={{ fontWeight: '700', letterSpacing: '-0.5px' }}>
                {pageTitle}
              </h2>
              <p className="text-light mb-0 opacity-75 small">
                {pageSubtitle}
              </p>
            </div>
            
            {/* Filter Search Input */}
            <div className="search-container">
              <i className="bi bi-search"></i>
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Search by name, course, category..."
                className="form-control search-input"
              />
            </div>
          </div>
        </Col>
      </Row>

      {/* Desktop View: Projects Table */}
      <div className="d-none d-md-block">
        <Card className="custom-card bg-dark border-secondary overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover table-dark align-middle mb-0 projects-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Project/Course</th>
                  <th>Category</th>
                  <th>Contact Number</th>
                  <th>Completion</th>
                  <th>Status</th>
                  <th>Latest Update</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="text-center py-5 text-muted">
                      <i className="bi bi-folder-x display-4 d-block mb-3 opacity-50"></i>
                      No matches found
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((item) => {
                    const percent = item.completionPercentage || 0;
                    const isProject = item.category === 'project';
                    
                    // Clean status variants
                    const status = (item.projectStatus || "").toLowerCase();
                    const statusColor = 
                      status === 'completed' ? '#10b981' : 
                      status === 'ongoing' ? '#2563eb' : 
                      status === 'dropped' ? '#ef4444' : '#64748b';

                    return (
                      <tr key={item._id}>
                        <td className="fw-semibold">
                          {item.category === "internship" || item.category === "academic internship" ? item.name : (item.groupMembers?.[0]?.name || "Group")}
                        </td>
                        <td>
                          {item.category === "internship" || item.category === "academic internship" ? (item.course || "N/A") : (item.projectName || "N/A")}
                        </td>
                        <td>
                          <span className="badge text-uppercase" style={{
                            backgroundColor: isProject ? 'rgba(245, 158, 11, 0.1)' : 'rgba(37, 99, 235, 0.1)',
                            color: isProject ? '#f59e0b' : '#3b82f6',
                            border: isProject ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid rgba(37, 99, 235, 0.2)',
                            fontSize: '0.65rem',
                            fontWeight: '600',
                            padding: '0.35em 0.65em',
                            borderRadius: '4px'
                          }}>
                            {item.category}
                          </span>
                        </td>
                        {/* Contact Number Column (Leader Phone for Projects, Student Phone for Internships) */}
                        <td>
                          {(() => {
                            const contactPhone = isProject 
                              ? (item.groupMembers?.[0]?.phone || item.phone || "")
                              : (item.phone || "");
                            return contactPhone ? (
                              <a href={`tel:${contactPhone}`} className="text-warning text-decoration-none small d-inline-flex align-items-center gap-1" style={{ fontSize: '0.8rem', fontWeight: '500' }}>
                                <i className="bi bi-telephone-fill"></i>
                                {contactPhone}
                              </a>
                            ) : (
                              <span className="text-muted small fst-italic">No phone</span>
                            );
                          })()}
                        </td>
                        <td style={{ minWidth: "150px" }}>
                          <div className="d-flex align-items-center gap-2">
                            <span className="fw-bold" style={{ fontSize: '0.8rem', minWidth: '35px' }}>{percent}%</span>
                            <div className="flex-grow-1" style={{ maxWidth: '100px' }}>
                              <ProgressBar 
                                now={percent} 
                                variant={percent === 100 ? "success" : "primary"}
                                style={{ height: '4px', borderRadius: '2px' }} 
                              />
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge text-capitalize" style={{
                            backgroundColor: `${statusColor}1A`,
                            color: statusColor,
                            border: `1px solid ${statusColor}33`,
                            fontSize: '0.7rem',
                            fontWeight: '600',
                            padding: '0.35em 0.65em',
                            borderRadius: '20px'
                          }}>
                            {item.projectStatus || "Pending"}
                          </span>
                        </td>
                        <td style={{ maxWidth: "240px" }}>
                          {item.progressHistory && item.progressHistory.length > 0 && (
                            <small className="text-warning opacity-90 d-block text-truncate mb-0.5" style={{ fontSize: '0.75rem', maxWidth: '220px' }} title={item.progressHistory[item.progressHistory.length - 1].message}>
                              <i className="bi bi-mortarboard me-1"></i>
                              {item.progressHistory[item.progressHistory.length - 1].message}
                            </small>
                          )}
                          {item.staffProgressHistory && item.staffProgressHistory.length > 0 && (
                            <small className="text-info opacity-90 d-block text-truncate" style={{ fontSize: '0.72rem', maxWidth: '220px' }} title={item.staffProgressHistory[item.staffProgressHistory.length - 1].message}>
                              <i className="bi bi-person-workspace me-1"></i>
                              {item.staffProgressHistory[item.staffProgressHistory.length - 1].message}
                            </small>
                          )}
                          {(!item.progressHistory || item.progressHistory.length === 0) && (!item.staffProgressHistory || item.staffProgressHistory.length === 0) && (
                            <span className="text-muted fst-italic small">No updates yet</span>
                          )}
                        </td>
                        <td className="text-end">
                          <Button 
                            variant="outline-primary" 
                            size="sm" 
                            className="rounded-pill px-3 py-1"
                            style={{ fontSize: '0.75rem', fontWeight: '500' }}
                            onClick={() => handleUpdateProgress(item)}
                          >
                            <i className="bi bi-pencil-square me-1"></i>
                            Update Progress
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Mobile View: Cards Layout */}
      <div className="d-block d-md-none">
        {filteredStudents.length === 0 ? (
          <Card className="custom-card bg-dark border-secondary p-4 text-center">
            <i className="bi bi-folder-x display-4 d-block mb-3 opacity-50 text-muted"></i>
            <p className="text-muted mb-0">No matches found</p>
          </Card>
        ) : (
          <div className="d-flex flex-column gap-3">
            {filteredStudents.map((item) => {
              const percent = item.completionPercentage || 0;
              const isProject = item.category === 'project';
              const displayName = item.category === "internship" || item.category === "academic internship" ? item.name : (item.groupMembers?.[0]?.name || "Group");
              const displayCourse = item.category === "internship" || item.category === "academic internship" ? (item.course || "N/A") : (item.projectName || "N/A");
              const latestMsg = item.progressHistory && item.progressHistory.length > 0 ? item.progressHistory[item.progressHistory.length - 1].message : null;
              const latestStaffMsg = item.staffProgressHistory && item.staffProgressHistory.length > 0 ? item.staffProgressHistory[item.staffProgressHistory.length - 1].message : null;
              
              const status = (item.projectStatus || "").toLowerCase();
              const statusColor = 
                status === 'completed' ? '#10b981' : 
                status === 'ongoing' ? '#2563eb' : 
                status === 'dropped' ? '#ef4444' : '#64748b';

              return (
                <Card key={item._id} className="custom-card bg-dark border-secondary text-start p-3 shadow-sm rounded-3">
                  <Card.Body className="p-0">
                    {/* Top Row: Name & Category Badge */}
                    <div className="d-flex justify-content-between align-items-start mb-2 gap-2">
                      <div>
                        <h6 className="fw-bold text-white mb-0" style={{ fontSize: '0.95rem' }}>{displayName}</h6>
                        <small className="text-light opacity-75">{displayCourse}</small>
                      </div>
                      <span className="badge text-uppercase flex-shrink-0" style={{
                        backgroundColor: isProject ? 'rgba(245, 158, 11, 0.15)' : 'rgba(37, 99, 235, 0.15)',
                        color: isProject ? '#f59e0b' : '#3b82f6',
                        border: isProject ? '1px solid rgba(245, 158, 11, 0.3)' : '1px solid rgba(37, 99, 235, 0.3)',
                        fontSize: '0.65rem',
                        fontWeight: '600',
                        padding: '0.35em 0.65em',
                        borderRadius: '4px'
                      }}>
                        {item.category}
                      </span>
                    </div>

                    {/* Status & Completion Row */}
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <span className="badge text-capitalize" style={{
                        backgroundColor: `${statusColor}1A`,
                        color: statusColor,
                        border: `1px solid ${statusColor}33`,
                        fontSize: '0.7rem',
                        fontWeight: '600',
                        padding: '0.35em 0.75em',
                        borderRadius: '20px'
                      }}>
                        {item.projectStatus || "Pending"}
                      </span>

                      <div className="d-flex align-items-center gap-2" style={{ width: '48%' }}>
                        <span className="fw-bold text-light small me-1">{percent}%</span>
                        <div className="flex-grow-1">
                          <ProgressBar 
                            now={percent} 
                            variant={percent === 100 ? "success" : "primary"}
                            style={{ height: '5px', borderRadius: '3px' }} 
                          />
                        </div>
                      </div>
                    </div>

                    {/* Student / Leader Phone Number */}
                    {(() => {
                      const isProj = item.category === 'project';
                      const contactPhone = isProj 
                        ? (item.groupMembers?.[0]?.phone || item.phone || "")
                        : (item.phone || "");
                      const label = isProj ? "Leader Phone" : "Student Phone";
                      if (!contactPhone) return null;
                      return (
                        <div className="mb-2 p-2 rounded bg-secondary bg-opacity-10 d-flex justify-content-between align-items-center" style={{ fontSize: '0.75rem' }}>
                          <span className="text-light opacity-75">
                            <i className="bi bi-telephone text-warning me-1"></i>
                            {label}:
                          </span>
                          <a href={`tel:${contactPhone}`} className="badge bg-warning text-dark text-decoration-none fw-bold">
                            📞 {contactPhone}
                          </a>
                        </div>
                      );
                    })()}

                    {/* Latest Progress Update Messages (Student & Staff) */}
                    {latestMsg && (
                      <div className="p-2 mb-2 rounded bg-secondary bg-opacity-10 border border-warning border-opacity-30" style={{ fontSize: '0.75rem' }}>
                        <i className="bi bi-mortarboard-fill text-warning me-1.5"></i>
                        <span className="text-light opacity-90">{latestMsg}</span>
                      </div>
                    )}
                    {latestStaffMsg && (
                      <div className="p-2 mb-3 rounded bg-secondary bg-opacity-10 border border-info border-opacity-30" style={{ fontSize: '0.75rem' }}>
                        <i className="bi bi-person-workspace text-info me-1.5"></i>
                        <span className="text-light opacity-90">{latestStaffMsg}</span>
                      </div>
                    )}

                    {/* Action Button */}
                    <div className="pt-2 border-top border-secondary border-opacity-20">
                      <Button 
                        variant="outline-primary" 
                        size="sm" 
                        className="w-100 py-1.5 rounded-3 fw-semibold"
                        style={{ fontSize: '0.8rem' }}
                        onClick={() => handleUpdateProgress(item)}
                      >
                        <i className="bi bi-pencil-square me-1.5"></i>
                        Update Progress
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Progress Update Modal */}
      <Modal 
        show={showProgressModal} 
        onHide={() => setShowProgressModal(false)} 
        centered
        size={categoryFilter === "project" ? "lg" : undefined}
        className="premium-modal text-white"
      >
        <Modal.Header closeButton className="border-secondary">
          <Modal.Title className="fw-bold text-white fs-5">
            <i className="bi bi-sliders text-info me-2"></i>
            {categoryFilter === "project" ? "Update Project Status" : "Update Internship Progress"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white p-3 p-md-4">
          {/* Project Leader / Student Contact Banner */}
          {(() => {
            const isProj = selectedStudent?.category === 'project';
            const contactPhone = isProj
              ? (selectedStudent?.groupMembers?.[0]?.phone || selectedStudent?.phone || "")
              : (selectedStudent?.phone || "");
            const contactName = isProj
              ? (selectedStudent?.leaderName || selectedStudent?.groupMembers?.[0]?.name || selectedStudent?.projectName || "Leader")
              : (selectedStudent?.name || "Student");
            const label = isProj ? "Project Group Leader Contact" : "Student Contact";

            return (
              <div className="p-3 mb-3 rounded bg-dark border border-secondary border-opacity-60 d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                  <small className="text-muted d-block text-uppercase fw-semibold" style={{ fontSize: '0.65rem' }}>
                    <i className="bi bi-telephone-fill me-1 text-warning"></i>
                    {label}
                  </small>
                  <span className="fw-semibold text-white me-2">{contactName}</span>
                </div>
                {contactPhone ? (
                  <a href={`tel:${contactPhone}`} className="btn btn-sm btn-outline-warning rounded-pill px-3 py-1 fw-bold d-inline-flex align-items-center gap-1" style={{ fontSize: '0.8rem' }}>
                    <i className="bi bi-telephone-fill"></i>
                    {contactPhone}
                  </a>
                ) : (
                  <span className="text-muted small fst-italic">No phone recorded</span>
                )}
              </div>
            );
          })()}

          <Form>
            {categoryFilter === "project" ? (
              <Row className="g-3">
                <Col md={6}>
                  {/* Section 1: Student Status */}
                  <div className="p-3 h-100 rounded border border-warning border-opacity-30 bg-warning bg-opacity-10">
                    <h6 className="text-warning fw-bold mb-3 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-mortarboard-fill"></i>
                      Student Status (Progress)
                    </h6>
                    <Form.Group className="mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <Form.Label className="mb-0 text-white small fw-semibold" style={{ fontSize: '0.75rem' }}>Completion %</Form.Label>
                        <span className="badge bg-warning text-dark" style={{ fontSize: '0.7rem' }}>{progressData.percentage}%</span>
                      </div>
                      <Form.Range
                        value={progressData.percentage}
                        onChange={(e) => {
                          let val = parseInt(e.target.value);
                          const currentProgress = selectedStudent?.completionPercentage || 0;
                          if (val < currentProgress) val = currentProgress;
                          if (val === 100 && selectedStudent?.paymentStatus !== 'completed') val = 99;
                          setProgressData({ ...progressData, percentage: val });
                        }}
                        min={selectedStudent?.completionPercentage || 0}
                        max="100"
                      />
                    </Form.Group>
                    <Form.Group>
                      <Form.Label className="text-white small fw-semibold" style={{ fontSize: '0.75rem' }}>
                        Message <span className="text-danger fw-bold">*</span>
                      </Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={3}
                        placeholder="Describe student's progress..."
                        value={progressData.message}
                        onChange={(e) => setProgressData({ ...progressData, message: e.target.value })}
                        className="bg-dark text-white border-secondary small"
                        style={{ fontSize: '0.8rem' }}
                      />
                    </Form.Group>
                  </div>
                </Col>

                <Col md={6}>
                  {/* Section 2: Staff Status */}
                  <div className="p-3 h-100 rounded border border-info border-opacity-30 bg-info bg-opacity-10">
                    <h6 className="text-info fw-bold mb-3 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-person-workspace"></i>
                      Staff Status (Work/Guidance)
                    </h6>
                    <Form.Group className="mb-3">
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <Form.Label className="mb-0 text-white small fw-semibold" style={{ fontSize: '0.75rem' }}>Completion %</Form.Label>
                        <span className="badge bg-info text-dark" style={{ fontSize: '0.7rem' }}>{progressData.staffPercentage}%</span>
                      </div>
                      <Form.Range
                        value={progressData.staffPercentage}
                        onChange={(e) => {
                          let val = parseInt(e.target.value);
                          const currentStaffProgress = selectedStudent?.staffCompletionPercentage || 0;
                          if (val < currentStaffProgress) val = currentStaffProgress;
                          setProgressData({ ...progressData, staffPercentage: val });
                        }}
                        min={selectedStudent?.staffCompletionPercentage || 0}
                        max="100"
                      />
                    </Form.Group>
                    <Form.Group>
                      <Form.Label className="text-white small fw-semibold" style={{ fontSize: '0.75rem' }}>
                        Message <span className="text-danger fw-bold">*</span>
                      </Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={3}
                        placeholder="Describe staff work..."
                        value={progressData.staffMessage}
                        onChange={(e) => setProgressData({ ...progressData, staffMessage: e.target.value })}
                        className="bg-dark text-white border-secondary small"
                        style={{ fontSize: '0.8rem' }}
                      />
                    </Form.Group>
                  </div>
                </Col>
              </Row>
            ) : (
              <>
                <Form.Group className="mb-4">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <Form.Label className="mb-0 text-white font-medium">Completion Percentage</Form.Label>
                    <span className="badge bg-primary fs-6">{progressData.percentage}%</span>
                  </div>
                  <Form.Range
                    value={progressData.percentage}
                    onChange={(e) => {
                      let val = parseInt(e.target.value);
                      const currentProgress = selectedStudent?.completionPercentage || 0;
                      if (val < currentProgress) val = currentProgress;
                      if (val === 100 && selectedStudent?.paymentStatus !== 'completed') val = 99;
                      setProgressData({ ...progressData, percentage: val });
                    }}
                    min={selectedStudent?.completionPercentage || 0}
                    max="100"
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="text-white small fw-semibold">
                    Status Message <span className="text-danger fw-bold">*</span>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="Describe current progress, updates or milestones completed..."
                    value={progressData.message}
                    onChange={(e) => setProgressData({ ...progressData, message: e.target.value })}
                    className="bg-dark text-white border-secondary small"
                  />
                </Form.Group>
              </>
            )}
          </Form>

          {/* Progress Update History Accordion (Collapsed by Default) */}
          <div className="mt-4 pt-3 border-top border-secondary">
            <h6 className="fw-bold text-white mb-3 d-flex align-items-center justify-content-between" style={{ fontSize: '0.9rem' }}>
              <span>
                <i className="bi bi-clock-history text-info me-2"></i>
                Progress Update History
              </span>
            </h6>

            <Accordion className="custom-dark-accordion">
              {/* Item 0: Student Progress Updates */}
              <Accordion.Item eventKey="0" className="bg-dark text-white border-secondary mb-2">
                <Accordion.Header>
                  <div className="d-flex justify-content-between align-items-center w-100 me-2">
                    <span className="fw-semibold text-warning" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-mortarboard-fill me-2"></i>
                      Student Update History
                    </span>
                    <Badge bg="warning" text="dark" style={{ fontSize: '0.7rem' }}>
                      {selectedStudent?.progressHistory?.length || 0} Update(s)
                    </Badge>
                  </div>
                </Accordion.Header>
                <Accordion.Body className="bg-dark text-white p-2">
                  {!selectedStudent?.progressHistory || selectedStudent.progressHistory.length === 0 ? (
                    <div className="text-center py-3 text-muted small">
                      No student progress updates recorded yet.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {selectedStudent.progressHistory.slice().reverse().map((item, idx) => (
                        <div key={idx} className="p-2 rounded bg-dark border border-secondary border-opacity-50">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="badge bg-warning text-dark" style={{ fontSize: '0.65rem' }}>
                              {item.percentage}% Complete
                            </span>
                            <small className="text-light opacity-75" style={{ fontSize: '0.7rem' }}>
                              {item.updatedAt ? new Date(item.updatedAt).toLocaleString() : ''}
                            </small>
                          </div>
                          <p className="text-light mb-1 small" style={{ fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>{item.message}</p>
                          {item.updatedBy && (
                            <small className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
                              <i className="bi bi-person me-1"></i>Updated by: {item.updatedBy}
                            </small>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Accordion.Body>
              </Accordion.Item>

              {/* Item 1: Staff Guidance / Work Updates */}
              <Accordion.Item eventKey="1" className="bg-dark text-white border-secondary mb-2">
                <Accordion.Header>
                  <div className="d-flex justify-content-between align-items-center w-100 me-2">
                    <span className="fw-semibold text-info" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-person-workspace me-2"></i>
                      Staff Update History
                    </span>
                    <Badge bg="info" text="dark" style={{ fontSize: '0.7rem' }}>
                      {selectedStudent?.staffProgressHistory?.length || 0} Update(s)
                    </Badge>
                  </div>
                </Accordion.Header>
                <Accordion.Body className="bg-dark text-white p-2">
                  {!selectedStudent?.staffProgressHistory || selectedStudent.staffProgressHistory.length === 0 ? (
                    <div className="text-center py-3 text-muted small">
                      No staff guidance updates recorded yet.
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {selectedStudent.staffProgressHistory.slice().reverse().map((item, idx) => (
                        <div key={idx} className="p-2 rounded bg-dark border border-secondary border-opacity-50">
                          <div className="d-flex justify-content-between align-items-center mb-1">
                            <span className="badge bg-info text-dark" style={{ fontSize: '0.65rem' }}>
                              {item.percentage}% Complete
                            </span>
                            <small className="text-light opacity-75" style={{ fontSize: '0.7rem' }}>
                              {item.updatedAt ? new Date(item.updatedAt).toLocaleString() : ''}
                            </small>
                          </div>
                          <p className="text-light mb-1 small" style={{ fontSize: '0.8rem', whiteSpace: 'pre-wrap' }}>{item.message}</p>
                          {item.updatedBy && (
                            <small className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
                              <i className="bi bi-person me-1"></i>Updated by: {item.updatedBy}
                            </small>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </Accordion.Body>
              </Accordion.Item>
            </Accordion>
          </div>
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button variant="secondary" onClick={() => setShowProgressModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={saveProgress}>
            <i className="bi bi-save me-1"></i>
            Save Changes
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
