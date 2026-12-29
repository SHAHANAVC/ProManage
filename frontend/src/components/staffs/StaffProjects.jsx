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
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedProjectForDetails, setSelectedProjectForDetails] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");

  const [selectedInternshipType, setSelectedInternshipType] = useState("All");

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

  const handleViewDetails = (project) => {
    setSelectedProjectForDetails(project);
    setShowDetailsModal(true);
  };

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
     const studentProgressChanged =
      Number(progressData.percentage) !==
      Number(selectedStudent?.completionPercentage || 0);

     const staffProgressChanged =
      Number(progressData.staffPercentage) !==
      Number(selectedStudent?.staffCompletionPercentage || 0);

  // Student progress changed - Student message required
  if (studentProgressChanged && !progressData.message.trim()) {
    alert("Please enter a Student Progress message before updating.");
    return;
  }

  // Staff progress changed - Staff message required
  if (staffProgressChanged && !progressData.staffMessage.trim()) {
    alert("Please enter a Staff Work/Guidance message before updating.");
    return;
  }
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
  const baseFilteredStudents = students.filter((item) => {
    const term = filterText.toLowerCase();

    // Category strict filtering:
    // "project" -> category === 'project'
    // "internship" -> category === 'internship' (normal internship only, including academic internship)
    // if (categoryFilter === "project" && item.category !== "project") {
    //   return false;
    // }
    // if (categoryFilter === "internship" && item.category !== "internship" && item.category !== "academic internship") {
    //   return false;
    // }
    // Category filtering
if (categoryFilter === "project" && item.category !== "project") {
  return false;
}

if (categoryFilter === "internship") {
  if (
    item.category !== "internship" &&
    item.category !== "academic internship"
  ) {
    return false;
  }

  if (
    selectedInternshipType !== "All" &&
    item.category !== selectedInternshipType
  ) {
    return false;
  }
}

    return (
      (item.name || "").toLowerCase().includes(term) ||
      (item.leaderName || "").toLowerCase().includes(term) ||
      (item.course || "").toLowerCase().includes(term) ||
      (item.projectName || "").toLowerCase().includes(term) ||
      (item.college || "").toLowerCase().includes(term) ||
      (item.department || "").toLowerCase().includes(term) ||
      (item.technology || "").toLowerCase().includes(term) ||
      (item.category || "").toLowerCase().includes(term) ||
      (item.projectStatus || "").toLowerCase().includes(term)
    );
  });

  const filteredStudents = baseFilteredStudents.filter((item) => {
  if (statusFilter === "All") return true;

  return (item.projectStatus || "").toLowerCase() === statusFilter.toLowerCase();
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
          cols={8}
          headers={['Name', categoryFilter === 'internship' ? 'Course' : 'Project Name', 'College', 'Category', 'Completion', 'Status', 'Latest Update', 'Actions']}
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
          font-size: 0.75rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-secondary, #64748b) !important;
          padding: 0.75rem 0.55rem !important;
          border-bottom: 2px solid var(--nav-border, rgba(255, 255, 255, 0.08)) !important;
          white-space: nowrap;
        }
        .projects-table td {
          padding: 0.65rem 0.55rem !important;
          font-size: 0.82rem;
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
          .project-name {
          min-width: 0;
          min-width: 0;
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

      .project-card-header {
        min-width: 0;
        flex: 1;
        }

     .internship-search {
        max-width: 380px;
        min-width: 220px;
      }
      
      .internship-filter-buttons {
        flex-wrap: nowrap;
      }
      
      .internship-filter-buttons .btn {
        white-space: nowrap;
        min-height: 38px;
      }
      
      /* Mobile */
      @media (max-width: 576px) {
        .internship-search {
          max-width: 100%;
          min-width: 100%;
          flex: 0 0 100% !important;
        }
      
        .internship-filter-buttons {
          width: 100%;
          display: flex;
          gap: 6px !important;
        }
      
        .internship-filter-buttons .btn {
          flex: 1;
          min-width: 0;
          padding: 8px 5px !important;
          font-size: 11px;
          white-space: normal;
        }
      }
      
      /* Tablet and laptop */
      @media (min-width: 577px) and (max-width: 1100px) {
        .internship-search {
          max-width: 300px;
        }
      
        .internship-filter-buttons .btn {
          padding-left: 10px !important;
          padding-right: 10px !important;
          font-size: 12px;
        }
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
            
            
          </div>
        </Col>
      </Row>

      <Row className="mb-3">
  {/* Total Projects */}
       <Col xs={6} md={3} className="mb-3">
         <Card
           className="bg-dark text-white border-secondary h-100"
           onClick={() => setStatusFilter(statusFilter === "All" ? "All" : "All")}
           style={{
             cursor: "pointer",
             borderColor: statusFilter === "All" ? "#0d6efd" : ""
           }}
         >
           <Card.Body>
             <div className="d-flex justify-content-between align-items-center">
               <div>
                 <h6 className="card-title text-white">
                   Total {categoryFilter === "internship" ? "Internships" : "Projects"}
                 </h6>
                 <h3 className="mb-0">{baseFilteredStudents.length}</h3>
               </div>
               <i className="bi bi-folder-fill text-primary" style={{ fontSize: "1.5rem" }}></i>
             </div>
           </Card.Body>
         </Card>
       </Col     >

       {/* Completed */}
       <Col xs={6} md={3} className="mb-3">
         <Card
           className="bg-dark text-white border-secondary h-100"
           onClick={() => setStatusFilter(statusFilter === "Completed" ? "All" : "Completed")}
           style={{ cursor: "pointer" }}
         >
           <Card.Body>
             <div className="d-flex justify-content-between align-items-center">
               <div>
                 <h6 className="card-title text-white">Completed</h6>
                 <h3 className="mb-0 text-success">
                  {baseFilteredStudents.filter(item =>
                  (item.projectStatus || "").toLowerCase() === "completed").length}
                 </h3>
               </div>
               <i className="bi bi-check-circle text-success" style={{ fontSize: "1.5rem" }}></i>
             </div>
           </Card.Body>
         </Card>
       </Col     >

       {/* Ongoing */}
       <Col xs={6} md={3} className="mb-3">
         <Card
           className="bg-dark text-white border-secondary h-100"
           onClick={() => setStatusFilter(statusFilter === "Ongoing" ? "All" : "Ongoing")}
           style={{ cursor: "pointer" }}
         >
           <Card.Body>
             <div className="d-flex justify-content-between align-items-center">
               <div>
                 <h6 className="card-title text-white">Ongoing</h6>
                 <h3 className="mb-0 text-info">
                   {baseFilteredStudents.filter(item =>
                    (item.projectStatus || "").toLowerCase() === "ongoing").length}
                 </h3>
               </div>
               <i className="bi bi-arrow-repeat text-info" style={{ fontSize: "1.5rem" }}></i>
             </div>
           </Card.Body>
         </Card>
       </Col     >

       {/* Dropped */}
       <Col xs={6} md={3} className="mb-3">
         <Card
           className="bg-dark text-white border-secondary h-100"
           onClick={() => setStatusFilter(statusFilter === "Dropped" ? "All" : "Dropped")}
           style={{ cursor: "pointer" }}
         >
           <Card.Body>
             <div className="d-flex justify-content-between align-items-center">
               <div>
                 <h6 className="card-title text-white">Dropped</h6>
                 <h3 className="mb-0 text-danger">
                  {baseFilteredStudents.filter(item =>
                    (item.projectStatus || "").toLowerCase() === "dropped").length}
                 </h3>
               </div>
               <i className="bi bi-x-circle text-danger" style={{ fontSize: "1.5rem" }}></i>
             </div>
           </Card.Body>
         </Card>
       </Col>
     </Row>

    {/* Search & Internship Filters */}
     <div className="mb-3">
       {categoryFilter === "project" ? (
         // Project: Only Search Bar
         <div className="search-container mx-auto">
           <i className="bi bi-search"></i>
           <input
             type="text"
             value={filterText}
             onChange={(e) => setFilterText(e.target.value)}
             placeholder="Search by name, course, category..."
             className="form-control search-input"
           />
         </div>
       ) : (
         // Internship: Responsive Search + Filters
         <div className="d-flex align-items-center justify-content-center flex-wrap gap-2">
     
           {/* Search Bar */}
           <div
             className="search-container internship-search"
             style={{ flex: "1 1 250px" }}
           >
             <i className="bi bi-search"></i>
             <input
               type="text"
               value={filterText}
               onChange={(e) => setFilterText(e.target.value)}
               placeholder="Search internships..."
               className="form-control search-input"
             />
           </div>
     
           {/* Filter Buttons */}
           <div className="internship-filter-buttons d-flex align-items-center gap-2">
     
             <Button
               variant={selectedInternshipType === "All" ? "primary" : "outline-secondary"}
               size="sm"
               className="rounded-pill px-3 py-2 fw-semibold"
               onClick={() => setSelectedInternshipType("All")}
             >
               <i className="bi bi-grid me-1"></i>
               All
             </Button>
     
             <Button
               variant={selectedInternshipType === "internship" ? "primary" : "outline-secondary"}
               size="sm"
               className="rounded-pill px-3 py-2 fw-semibold"
               onClick={() => setSelectedInternshipType("internship")}
             >
               <i className="bi bi-briefcase me-1"></i>
               Normal
             </Button>
     
             <Button
               variant={selectedInternshipType === "academic internship" ? "primary" : "outline-secondary"}
               size="sm"
               className="rounded-pill px-3 py-2 fw-semibold"
               onClick={() => setSelectedInternshipType("academic internship")}
             >
               <i className="bi bi-mortarboard me-1"></i>
               Academic
             </Button>
     
           </div>
         </div>
       )}
     </div>

      {/* Desktop View: Projects Table */}
      <div className="d-none d-md-block">
        <Card className="custom-card bg-dark border-secondary overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover table-dark align-middle mb-0 projects-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Project/Course</th>
                  <th>College</th>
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
                    <td colSpan="9" className="text-center py-5 text-muted">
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
                      <tr key={item._id}  onClick={() => handleViewDetails(item)} style={{ cursor: "pointer" }}>
                        <td className="fw-semibold text-truncate" style={{ maxWidth: '130px' }} title={item.category === "internship" || item.category === "academic internship" ? item.name : (item.groupMembers?.[0]?.name || "Group")}>
                          {item.category === "internship" || item.category === "academic internship" ? item.name : (item.groupMembers?.[0]?.name || "Group")}
                        </td>
                        <td className="text-truncate" style={{ maxWidth: '130px' }} title={item.category === "internship" || item.category === "academic internship" ? (item.course || "N/A") : (item.projectName || "N/A")}>
                          {item.category === "internship" || item.category === "academic internship" ? (item.course || "N/A") : (item.projectName || "N/A")}
                        </td>
                        <td>
                          <div className="d-flex align-items-center gap-1.5 text-info" style={{ fontSize: '0.8rem', fontWeight: '500' }}>
                            <i className="bi bi-building flex-shrink-0 text-primary"></i>
                            <span className="text-truncate" style={{ maxWidth: '120px' }} title={item.college || "N/A"}>
                              {item.college || "N/A"}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span className="badge text-uppercase" style={{
                            backgroundColor: isProject ? 'rgba(245, 158, 11, 0.1)' : 'rgba(37, 99, 235, 0.1)',
                            color: isProject ? '#f59e0b' : '#3b82f6',
                            border: isProject ? '1px solid rgba(245, 158, 11, 0.2)' : '1px solid rgba(37, 99, 235, 0.2)',
                            fontSize: '0.65rem',
                            fontWeight: '600',
                            padding: '0.3em 0.55em',
                            borderRadius: '4px'
                          }}>
                            {item.category}
                          </span>
                        </td>
                        {/* Contact Number Column (Leader Phone for Projects, Student Phone for Internships) */}
                        <td className="text-nowrap">
                          {(() => {
                            const contactPhone = isProject 
                              ? (item.groupMembers?.[0]?.phone || item.phone || "")
                              : (item.phone || "");
                            return contactPhone ? (
                              <a href={`tel:${contactPhone}`} className="text-warning text-decoration-none small d-inline-flex align-items-center gap-1" style={{ fontSize: '0.78rem', fontWeight: '500' }}>
                                <i className="bi bi-telephone-fill"></i>
                                {contactPhone}
                              </a>
                            ) : (
                              <span className="text-muted small fst-italic">No phone</span>
                            );
                          })()}
                        </td>
                        <td style={{ width: "105px" }}>
                          <div className="d-flex align-items-center gap-1.5">
                            <span className="fw-bold" style={{ fontSize: '0.78rem', minWidth: '32px' }}>{percent}%</span>
                            <div className="flex-grow-1" style={{ maxWidth: '55px' }}>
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
                            fontSize: '0.68rem',
                            fontWeight: '600',
                            padding: '0.3em 0.6em',
                            borderRadius: '20px'
                          }}>
                            {item.projectStatus || "Pending"}
                          </span>
                        </td>
                        <td style={{ maxWidth: "160px" }}>
                          {item.progressHistory && item.progressHistory.length > 0 && (
                            <small className="text-warning opacity-90 d-block text-truncate mb-0.5" style={{ fontSize: '0.72rem', maxWidth: '150px' }} title={item.progressHistory[item.progressHistory.length - 1].message}>
                              <i className="bi bi-mortarboard me-1"></i>
                              {item.progressHistory[item.progressHistory.length - 1].message}
                            </small>
                          )}
                          {item.staffProgressHistory && item.staffProgressHistory.length > 0 && (
                            <small className="text-info opacity-90 d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '150px' }} title={item.staffProgressHistory[item.staffProgressHistory.length - 1].message}>
                              <i className="bi bi-person-workspace me-1"></i>
                              {item.staffProgressHistory[item.staffProgressHistory.length - 1].message}
                            </small>
                          )}
                          {(!item.progressHistory || item.progressHistory.length === 0) && (!item.staffProgressHistory || item.staffProgressHistory.length === 0) && (
                            <span className="text-muted fst-italic small" style={{ fontSize: '0.72rem' }}>No updates yet</span>
                          )}
                        </td>
                        <td className="text-end text-nowrap" onClick={(e) => e.stopPropagation()}>
                          <div className="d-flex justify-content-end align-items-center gap-1">
                            <Button 
                              variant="outline-info" 
                              size="sm" 
                              className="rounded-pill px-2 py-0.5"
                              style={{ fontSize: '0.72rem', fontWeight: '500' }}
                              onClick={() => handleViewDetails(item)}
                              title="View complete project details"
                            >
                              <i className="bi bi-eye me-1"></i>
                              Details
                            </Button>
                            <Button 
                              variant="outline-primary" 
                              size="sm" 
                              className="rounded-pill px-2 py-0.5"
                              style={{ fontSize: '0.72rem', fontWeight: '500' }}
                              onClick={() => handleUpdateProgress(item)}
                              title="Update progress"
                            >
                              <i className="bi bi-pencil-square me-1"></i>
                              Progress
                            </Button>
                          </div>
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
                <Card key={item._id} 
                  className="custom-card bg-dark border-secondary text-start p-3 shadow-sm rounded-3"
                  onClick={()=>handleViewDetails(item)}
                  style={{cursor:"pointer"}}>
                  <Card.Body className="p-0">
                    {/* Top Row: Name & Category Badge */}
                    <div className="d-flex justify-content-between align-items-start mb-1 gap-2">
                      <div className="project-card-header">
                        <h6 className="fw-bold text-white mb-0 project-name"title={displayName}style={{ fontSize: '0.95rem' }}>{displayName}</h6>
                        <small className="text-light opacity-75 project-name d-block">{displayCourse}</small>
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

                    {/* College Row */}
                    <div className="d-flex align-items-center gap-1.5 mb-2 text-info" style={{ fontSize: '0.8rem' }}>
                      <i className="bi bi-building text-primary"></i>
                      <span className="fw-medium text-truncate" title={item.college || "N/A"}>
                        {item.college || "College: N/A"}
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

                    {/* Action Buttons */}
                    <div className="pt-2 border-top border-secondary border-opacity-20 d-flex gap-2">
                      <Button 
                        variant="outline-info" 
                        size="sm" 
                        className="w-50 py-1.5 rounded-3 fw-semibold d-flex align-items-center justify-content-center gap-1"
                        style={{ fontSize: '0.8rem' }}
                        onClick={(e) => {e.stopPropagation();handleViewDetails(item)}}
                      >
                        <i className="bi bi-eye"></i>
                        Details
                      </Button>
                      <Button 
                        variant="outline-primary" 
                        size="sm" 
                        className="w-50 py-1.5 rounded-3 fw-semibold d-flex align-items-center justify-content-center gap-1"
                        style={{ fontSize: '0.8rem' }}
                        onClick={(e) => {e.stopPropagation();handleUpdateProgress(item)}}
                      >
                        <i className="bi bi-pencil-square"></i>
                        Progress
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
                          setProgressData({ ...progressData, percentage: val,
                            status: val > 0  && val < 100 ? "Ongoing" : progressData.status,
                           });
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
                       if (val >0 && val < 100) {
                        setProgressData({ ...progressData, percentage: val, status: "Ongoing" });
                      }                      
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

      {/* Complete Project Details Modal */}
      <Modal
        show={showDetailsModal}
        onHide={() => setShowDetailsModal(false)}
        centered
        size="xl"
        className="premium-modal text-white"
      >
        <Modal.Header closeButton className="border-secondary">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Modal.Title className="fw-bold text-white fs-5 mb-0">
              <i className="bi bi-folder2-open text-warning me-2"></i>
              {selectedProjectForDetails?.category === "internship" ? "Internship Details" : "Complete Project Details"}
            </Modal.Title>
            {selectedProjectForDetails?.formId && (
              <Badge bg="secondary" className="px-2 py-1" style={{ fontSize: '0.75rem' }}>
                ID: {selectedProjectForDetails.formId}
              </Badge>
            )}
            <Badge bg={selectedProjectForDetails?.institution === 'nexus' ? 'info' : 'primary'} className="text-uppercase" style={{ fontSize: '0.7rem' }}>
              {selectedProjectForDetails?.institution}
            </Badge>
            <Badge bg={selectedProjectForDetails?.isDelivered ? 'success' : (selectedProjectForDetails?.projectStatus === 'dropped' ? 'danger' : 'warning')} className="text-dark" style={{ fontSize: '0.7rem' }}>
              {selectedProjectForDetails?.isDelivered ? 'Delivered' : (selectedProjectForDetails?.projectStatus || 'Ongoing')}
            </Badge>
          </div>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white p-3 p-md-4" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          {selectedProjectForDetails && (
            <div className="d-flex flex-column gap-4">
              {/* Project Main Banner */}
              <div className="p-3 rounded border border-secondary border-opacity-50" style={{ background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8), rgba(15, 23, 42, 0.9))' }}>
                <Row className="align-items-center g-3">
                  <Col md={8}>
                    <h4 className="fw-bold text-white mb-1">
                      {selectedProjectForDetails.category === "internship" 
                        ? (selectedProjectForDetails.course || selectedProjectForDetails.name) 
                        : (selectedProjectForDetails.projectName || "Untitled Project")}
                    </h4>
                    <div className="d-flex flex-wrap align-items-center gap-3 mt-2 text-light opacity-90 small">
                      <span className="d-flex align-items-center gap-1.5 text-warning fw-semibold">
                        <i className="bi bi-building"></i>
                        {selectedProjectForDetails.college || "College Not Specified"}
                      </span>
                      {selectedProjectForDetails.department && (
                        <span className="d-flex align-items-center gap-1 text-info">
                          <i className="bi bi-diagram-3"></i>
                          {selectedProjectForDetails.department}
                        </span>
                      )}
                      {selectedProjectForDetails.technology && (
                        <span className="badge bg-primary text-white">
                          <i className="bi bi-cpu me-1"></i>
                          {selectedProjectForDetails.technology}
                        </span>
                      )}
                    </div>
                  </Col>
                  <Col md={4} className="text-md-end">
                    <div className="d-flex flex-column align-items-md-end gap-1">
                      <span className="text-secondary small">Progress Completion</span>
                      <div className="d-flex align-items-center gap-2">
                        <ProgressBar 
                          now={selectedProjectForDetails.completionPercentage || 0} 
                          variant={selectedProjectForDetails.completionPercentage === 100 ? "success" : "primary"} 
                          style={{ width: '120px', height: '8px', borderRadius: '4px' }}
                        />
                        <span className="fw-bold text-success fs-6">{selectedProjectForDetails.completionPercentage || 0}%</span>
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>

              {/* Core Academic & Project Specs Cards */}
              <Row className="g-3">
                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">College</small>
                    <span className="fw-bold text-white d-block text-wrap-break" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-building text-warning me-1.5"></i>
                      {selectedProjectForDetails.college || "N/A"}
                    </span>
                  </div>
                </Col>
                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">Department</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-diagram-3 text-info me-1.5"></i>
                      {selectedProjectForDetails.department || "N/A"}
                    </span>
                  </div>
                </Col>
                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">Technology / Stack</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-code-slash text-success me-1.5"></i>
                      {selectedProjectForDetails.technology || selectedProjectForDetails.course || "N/A"}
                    </span>
                  </div>
                </Col>
                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">Project Category / Domain</small>
                    <span className="fw-bold text-white d-block text-uppercase" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-tags text-primary me-1.5"></i>
                      {selectedProjectForDetails.pcategory || selectedProjectForDetails.category || "N/A"}
                    </span>
                  </div>
                </Col>

                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">Mode of Course</small>
                    <span className="fw-bold text-white d-block text-capitalize" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-laptop text-info me-1.5"></i>
                      {selectedProjectForDetails.modeOfCourse || "Offline"}
                    </span>
                  </div>
                </Col>
                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">Joining / Start Date</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-calendar-check text-warning me-1.5"></i>
                      {selectedProjectForDetails.dateOfJoining 
                        ? new Date(selectedProjectForDetails.dateOfJoining).toLocaleDateString('en-GB')
                        : "N/A"}
                    </span>
                  </div>
                </Col>
                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">Delivery Status</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.9rem' }}>
                      <i className={`bi ${selectedProjectForDetails.isDelivered ? 'bi-check-circle-fill text-success' : 'bi-hourglass-split text-warning'} me-1.5`}></i>
                      {selectedProjectForDetails.isDelivered ? "Delivered" : "In Development"}
                    </span>
                  </div>
                </Col>
                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">Leader / Primary Contact</small>
                    <span className="fw-bold text-white d-block text-truncate" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-person-badge text-info me-1.5"></i>
                      {selectedProjectForDetails.leaderName || selectedProjectForDetails.groupMembers?.[0]?.name || selectedProjectForDetails.name || "N/A"}
                    </span>
                  </div>
                </Col>
                <Col sm={6} lg={3}>
                  <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-secondary d-block mb-1">Expected Delivery Date</small>
                    <span className="fw-bold text-warning d-block" style={{ fontSize: '0.9rem' }}>
                      <i className="bi bi-clock-history text-warning me-1.5"></i>
                      {selectedProjectForDetails.expectedDeliveryDate 
                        ? new Date(selectedProjectForDetails.expectedDeliveryDate).toLocaleDateString('en-GB')
                        : "Not Set"}
                    </span>
                  </div>
                </Col>
               <Col sm={6} lg={3}>
                 {(() => {
                   const fees = Number(selectedProjectForDetails.fees || 0);
                   const totalPaid = Number(selectedProjectForDetails.paymentInfo?.totalPaid || 0);
                   const totalDiscount = Number(selectedProjectForDetails.paymentInfo?.totalDiscount || 0);
               
                  const paymentPercentage = selectedProjectForDetails.isDelivered? 100
                  : fees > 0 ? Math.min(100, Math.round(((totalPaid + totalDiscount) / fees) * 100)): 0;
               
                   return (
                     <div className="p-3 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                       <small className="text-secondary d-block mb-1">
                         Payment Percentage
                       </small>
               
                       <span className="fw-bold text-danger d-block">
                         {paymentPercentage}%
                       </span>
                       {/* <small className="text-secondary d-block">
                         Status: {selectedProjectForDetails.paymentStatus || "Pending"}
                       </small> */}
                       <Badge bg={paymentPercentage === 100 ? "success" : "warning"} className="text-dark mt-1" style={{ fontSize: '0.7rem' }}>
                        {selectedProjectForDetails.isDelivered? "Completed"
                          : selectedProjectForDetails.paymentStatus || (paymentPercentage === 100 ? "Completed" : "Pending")}
                       </Badge>
                     </div>
                   );
                 })()}
               </Col>
              </Row>

              {/* Description & Additional Modules */}
              {(selectedProjectForDetails.description || selectedProjectForDetails.additionalModules) && (
                <Row className="g-3">
                  {selectedProjectForDetails.description && (
                    <Col md={selectedProjectForDetails.additionalModules ? 6 : 12}>
                      <div className="p-3 rounded bg-dark border border-secondary border-opacity-40 h-100">
                        <h6 className="fw-bold text-warning mb-2" style={{ fontSize: '0.9rem' }}>
                          <i className="bi bi-file-text me-1.5"></i>
                          Project Description
                        </h6>
                        <p className="text-light opacity-90 small mb-0" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                          {selectedProjectForDetails.description}
                        </p>
                      </div>
                    </Col>
                  )}
                  {selectedProjectForDetails.additionalModules && (
                    <Col md={selectedProjectForDetails.description ? 6 : 12}>
                      <div className="p-3 rounded bg-dark border border-secondary border-opacity-40 h-100">
                        <h6 className="fw-bold text-info mb-2" style={{ fontSize: '0.9rem' }}>
                          <i className="bi bi-puzzle me-1.5"></i>
                          Additional Modules / Custom Requirements
                        </h6>
                        <p className="text-light opacity-90 small mb-0" style={{ whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                          {selectedProjectForDetails.additionalModules}
                        </p>
                      </div>
                    </Col>
                  )}
                </Row>
              )}

              {/* Team Members / Group Students */}
              <div className="rounded border border-secondary border-opacity-50 overflow-hidden">
                <div className="p-3 bg-secondary bg-opacity-15 border-bottom border-secondary border-opacity-40 d-flex justify-content-between align-items-center">
                  <h6 className="fw-bold text-white mb-0 d-flex align-items-center gap-2">
                    <i className="bi bi-people-fill text-primary"></i>
                    Project Group Members / Students
                  </h6>
                  <Badge bg="primary" pill>
                    {selectedProjectForDetails.groupMembers?.length || (selectedProjectForDetails.name ? 1 : 0)} Member(s)
                  </Badge>
                </div>
                
                {selectedProjectForDetails.groupMembers && selectedProjectForDetails.groupMembers.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-dark table-hover mb-0 align-middle" style={{ fontSize: '0.85rem' }}>
                      <thead>
                        <tr className="text-secondary" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                          <th className="py-2 px-3">#</th>
                          <th className="py-2 px-3">Student Name</th>
                          <th className="py-2 px-3">University Reg No</th>
                          <th className="py-2 px-3">Phone</th>
                          <th className="py-2 px-3">Email</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedProjectForDetails.groupMembers.map((member, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <td className="py-2 px-3 text-secondary">{idx + 1}</td>
                            <td className="py-2 px-3 fw-semibold text-white">
                              <div className="d-flex align-items-center flex-nowrap gap-2">
                                <span className="text-nowrap">{member.name || "N/A"}</span>
                                {idx === 0 && (<Badge bg="warning"text="dark"className="flex-shrink-0"style={{ fontSize: '0.65rem' }}>Leader</Badge>)}
                              </div>
                            </td>
                            <td className="py-2 px-3 text-info fw-mono">{member.regNumber || "N/A"}</td>
                            <td className="py-2 px-3">
                              {member.phone ? (
                                <div className="d-flex align-items-center gap-2">
                                  <a href={`tel:${member.phone}`} className="badge bg-warning text-dark text-decoration-none">
                                    <i className="bi bi-telephone-fill me-1"></i>
                                    {member.phone}
                                  </a>
                                  <a 
                                    href={`https://wa.me/${member.phone.replace(/[^0-9]/g, '')}`} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    className="badge bg-success text-white text-decoration-none"
                                    title="Chat on WhatsApp"
                                  >
                                    <i className="bi bi-whatsapp"></i>
                                  </a>
                                </div>
                              ) : (
                                <span className="text-secondary fst-italic">No phone</span>
                              )}
                            </td>
                            <td className="py-2 px-3 text-light opacity-75">
                              {member.email ? (
                                <a href={`mailto:${member.email}`} className="text-light text-decoration-none">
                                  <i className="bi bi-envelope me-1 text-secondary"></i>
                                  {member.email}
                                </a>
                              ) : "N/A"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="p-3">
                    <Row className="g-2">
                      <Col sm={4}>
                        <small className="text-secondary d-block">Student Name</small>
                        <span className="fw-semibold">{selectedProjectForDetails.name || "N/A"}</span>
                      </Col>
                      <Col sm={4}>
                        <small className="text-secondary d-block">Phone</small>
                        {selectedProjectForDetails.phone ? (
                          <a href={`tel:${selectedProjectForDetails.phone}`} className="text-warning text-decoration-none fw-semibold">
                            📞 {selectedProjectForDetails.phone}
                          </a>
                        ) : "N/A"}
                      </Col>
                      <Col sm={4}>
                        <small className="text-secondary d-block">Email</small>
                        <span className="text-light opacity-90">{selectedProjectForDetails.email || "N/A"}</span>
                      </Col>
                    </Row>
                  </div>
                )}
              </div>

              {/* Assigned Staff & Mentors */}
              <div className="p-3 rounded bg-dark border border-secondary border-opacity-40">
                <h6 className="fw-bold text-white mb-2 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                  <i className="bi bi-person-workspace text-info"></i>
                  Assigned Staff & Project Mentors
                </h6>
                <div className="d-flex flex-wrap gap-2 mt-2">
                  {selectedProjectForDetails.assignedStaff && selectedProjectForDetails.assignedStaff.length > 0 ? (
                    selectedProjectForDetails.assignedStaff.map((staff, sIdx) => {
                      const phone = staff.staffPhone || staff.staffId?.phone || staff.staffId?.phoneNumber || "";
                      const role = staff.staffRole || staff.staffId?.role || "Staff";
                      return (
                        <div key={sIdx} className="p-2 rounded bg-secondary bg-opacity-20 border border-secondary border-opacity-50 d-flex align-items-center gap-2">
                          <span className={`badge ${role === 'teamlead' ? 'bg-warning text-dark' : 'bg-info text-dark'}`}>
                            {role}
                          </span>
                          <span className="fw-bold text-white small">{staff.staffName}</span>
                          {phone && (
                            <a href={`tel:${phone}`} className="text-warning text-decoration-none small ms-1">
                              📞 {phone}
                            </a>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <span className="text-muted small fst-italic">No staff explicitly tagged</span>
                  )}
                </div>
              </div>

              {/* Progress History View */}
              {((selectedProjectForDetails.progressHistory && selectedProjectForDetails.progressHistory.length > 0) || 
                (selectedProjectForDetails.staffProgressHistory && selectedProjectForDetails.staffProgressHistory.length > 0)) && (
                <div className="p-3 rounded bg-dark border border-secondary border-opacity-40">
                  <h6 className="fw-bold text-white mb-3 d-flex align-items-center gap-2" style={{ fontSize: '0.9rem' }}>
                    <i className="bi bi-clock-history text-warning"></i>
                    Recent Progress Timeline & Updates
                  </h6>
                  <Row className="g-3">
                    {selectedProjectForDetails.progressHistory && selectedProjectForDetails.progressHistory.length > 0 && (
                      <Col md={6}>
                        <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-warning border-opacity-30">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="fw-bold text-warning small">
                              <i className="bi bi-mortarboard me-1"></i>
                              Student Milestones ({selectedProjectForDetails.completionPercentage || 0}%)
                            </span>
                            <Badge bg="warning" text="dark" style={{ fontSize: '0.65rem' }}>
                              {selectedProjectForDetails.progressHistory.length} logs
                            </Badge>
                          </div>
                          <div className="d-flex flex-column gap-2" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                            {selectedProjectForDetails.progressHistory.slice().reverse().map((log, lIdx) => (
                              <div key={lIdx} className="p-2 rounded bg-dark border border-secondary border-opacity-30 small">
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                  <span className="badge bg-warning text-dark" style={{ fontSize: '0.65rem' }}>{log.percentage}%</span>
                                  <small className="text-secondary">{log.updatedAt ? new Date(log.updatedAt).toLocaleDateString('en-GB') : ""}</small>
                                </div>
                                <div className="text-light small">{log.message}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </Col>
                    )}
                    {selectedProjectForDetails.staffProgressHistory && selectedProjectForDetails.staffProgressHistory.length > 0 && (
                      <Col md={6}>
                        <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-info border-opacity-30">
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <span className="fw-bold text-info small">
                              <i className="bi bi-person-workspace me-1"></i>
                              Staff Work Logs ({selectedProjectForDetails.staffCompletionPercentage || 0}%)
                            </span>
                            <Badge bg="info" text="dark" style={{ fontSize: '0.65rem' }}>
                              {selectedProjectForDetails.staffProgressHistory.length} logs
                            </Badge>
                          </div>
                          <div className="d-flex flex-column gap-2" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                            {selectedProjectForDetails.staffProgressHistory.slice().reverse().map((log, lIdx) => (
                              <div key={lIdx} className="p-2 rounded bg-dark border border-secondary border-opacity-30 small">
                                <div className="d-flex justify-content-between align-items-center mb-1">
                                  <span className="badge bg-info text-dark" style={{ fontSize: '0.65rem' }}>{log.percentage}%</span>
                                  <small className="text-secondary">{log.updatedAt ? new Date(log.updatedAt).toLocaleDateString('en-GB') : ""}</small>
                                </div>
                                <div className="text-light small">{log.message}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </Col>
                    )}
                  </Row>
                </div>
              )}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary d-flex justify-content-between">
          <Button variant="secondary" onClick={() => setShowDetailsModal(false)}>
            Close
          </Button>
          <Button 
            variant="primary" 
            onClick={() => {
              setShowDetailsModal(false);
              handleUpdateProgress(selectedProjectForDetails);
            }}
          >
            <i className="bi bi-pencil-square me-1.5"></i>
            Update Progress
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
