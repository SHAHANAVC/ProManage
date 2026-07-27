import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Badge,
  ProgressBar,
} from "react-bootstrap";
import api from "../../api";
import { SkeletonStatCards, SkeletonBox } from "../admin/SkeletonLoader";

function Staffdash({ staffData, onNavigate }) {
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    pendingTasks: 0,
  });
  const [recentProjects, setRecentProjects] = useState([]);
  const [assignedClients, setAssignedClients] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [projectsRes, tasksRes, clientsRes] = await Promise.allSettled([
          api.get("/staff/projects"),
          api.get("/tasks/dashboard"),
          api.get("/clients"),
        ]);

        const projects = (projectsRes.status === "fulfilled" && projectsRes.value?.data?.data) || [];
        const tasks = (tasksRes.status === "fulfilled" && tasksRes.value?.data) || [];
        const clients = (clientsRes.status === "fulfilled" && Array.isArray(clientsRes.value?.data)) ? clientsRes.value.data : [];

        const currentUserId = staffData?._id || staffData?.id;

        // Filter clients assigned to current user
        const myClients = clients.filter(c => {
          if (!c.assignedTo) return false;
          if (Array.isArray(c.assignedTo)) {
            return c.assignedTo.some(s => {
              const assignedId = typeof s === 'object' ? s._id : s;
              return !currentUserId || String(assignedId) === String(currentUserId);
            });
          }
          const assignedId = typeof c.assignedTo === 'object' ? c.assignedTo._id : c.assignedTo;
          return !currentUserId || String(assignedId) === String(currentUserId);
        });

        const activeStudentProjects = projects.filter(p => ["ongoing", "assigned"].includes(p.projectStatus?.toLowerCase())).length;
        const activeClients = myClients.filter(c => ["ongoing", "active"].includes(c.status?.toLowerCase())).length;

        setStats({
          totalProjects: projects.length + myClients.length,
          activeProjects: activeStudentProjects + activeClients,
          pendingTasks: tasks.filter(t => t.status?.toLowerCase() === "pending").length,
        });

        setRecentProjects(projects.slice(0, 5));
        setAssignedClients(myClients);
        setRecentTasks(tasks.slice(0, 10)); // fetch slightly more to filter ongoing
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [staffData]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 16) return "Good Afternoon";
    return "Good Evening";
  };

  const getTodayDateString = () => {
    return new Date().toLocaleDateString("en-US", {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Only show tasks that are not completed (i.e. status is "pending")
  const ongoingTasks = recentTasks.filter(t => t.status?.toLowerCase() === "pending" || t.status?.toLowerCase() === "ongoing");

  if (loading) {
    return (
      <Container fluid>
        <Row className="mb-4 mt-3">
          <Col>
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
              <div>
                <h2 className="mb-1 text-white" style={{ fontWeight: "600" }}>
                  Dashboard Overview
                </h2>
                <p className="text-light mb-0">Loading your data...</p>
              </div>
            </div>
          </Col>
        </Row>
        <SkeletonStatCards count={3} />
        <Row>
          <Col lg={12}>
            <Card className="custom-card mb-4 bg-dark border-secondary">
              <Card.Body className="p-4">
                <SkeletonBox height="200px" />
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    );
  }

  return (
    <>
      <style>{`
        .hover-card-lift {
          transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer;
        }
        .hover-card-lift:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 24px rgba(37, 99, 235, 0.12) !important;
          border-color: rgba(37, 99, 235, 0.3) !important;
        }
        .priority-border-high {
          border-left: 4px solid #ef4444 !important;
        }
        .priority-border-medium {
          border-left: 4px solid #f59e0b !important;
        }
        .priority-border-low {
          border-left: 4px solid #10b981 !important;
        }
        .dark-green-progress .progress-bar {
          background-color: #14532d !important; /* Dark green */
        }
      `}</style>

      <Container fluid className="px-0">
        
        {/* Dynamic Welcome Greeting Header */}
        <Row className="mb-4 align-items-center">
          <Col xs={12} md={7}>
            <h2 className="mb-1 fw-bold" style={{ fontWeight: "700", letterSpacing: "-0.5px", color: "var(--text-primary)" }}>
              {getGreeting()}, {staffData?.name || "Shahana"} 
            </h2>
            <p className="mb-0 opacity-75 small" style={{ color: "var(--text-secondary)" }}>
              Here is a summary of your workspace operations today.
            </p>
          </Col>
          <Col xs={12} md={5} className="text-md-end mt-3 mt-md-0 d-flex gap-2 justify-content-md-end flex-wrap">
            <Badge bg="primary" className="p-2 d-flex align-items-center gap-1.5" style={{ borderRadius: '8px', fontSize: '0.75rem' }}>
              <i className="bi bi-calendar3"></i>
              {getTodayDateString()}
            </Badge>
            <Badge bg="warning" className="p-2 text-dark d-flex align-items-center gap-1.5" style={{ borderRadius: '8px', fontSize: '0.75rem' }}>
              <i className="bi bi-clock-history"></i>
              {stats.pendingTasks} Active Tasks
            </Badge>
          </Col>
        </Row>

        {/* Stats Summary Cards */}
        <Row className="mb-4">
          {[
            {
              title: "Assigned Projects",
              value: stats.totalProjects,
              icon: "folder",
              color: "primary",
            },
            {
              title: "Active Projects",
              value: stats.activeProjects,
              icon: "activity",
              color: "success",
            },
            {
              title: "Pending Tasks",
              value: stats.pendingTasks,
              icon: "clock",
              color: "warning",
            },
          ].map((stat, index) => (
            <Col xl={4} lg={4} md={6} className="mb-3" key={index}>
              <Card className="custom-card stats-card bg-dark border-secondary h-100">
                <Card.Body className="p-4">
                  <div className="d-flex align-items-center">
                    <div className={`icon-container bg-${stat.color} me-3 d-flex align-items-center justify-content-center rounded`} style={{ width: '40px', height: '40px' }}>
                      <i className={`bi bi-${stat.icon} text-white`}></i>
                    </div>
                    <div>
                      <h4 className="fw-bold mb-0 text-white">{stat.value}</h4>
                      <small className="text-light">{stat.title}</small>
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>

        {/* Main Work Area */}
        <Row>
          <Col xs={12}>
            
            {/* 1. Ongoing Tasks section (Each task is a separate card) */}
            <div className="mb-4">
              <h5 className="fw-bold mb-3 d-flex align-items-center" style={{ color: "var(--text-primary)", fontSize: '1.05rem' }}>
                <i className="bi bi-check-square-fill text-warning me-2"></i>
                Ongoing Tasks
                <span className="ms-2 badge rounded-pill bg-warning text-dark" style={{ fontSize: '0.7rem' }}>{ongoingTasks.length}</span>
              </h5>

              {ongoingTasks.length === 0 ? (
                <Card className="custom-card bg-dark border-secondary p-4 text-center">
                  <p className="text-light mb-0 opacity-75 small">No ongoing tasks at the moment.</p>
                </Card>
              ) : (
                <Row className="g-3">
                  {ongoingTasks.map((task, index) => {
                    const taskPriority = task.priority || "normal";
                    const isHigh = taskPriority.toLowerCase() === "high";
                    const isMedium = taskPriority.toLowerCase() === "medium";
                    const priorityClass = isHigh ? "priority-border-high" : isMedium ? "priority-border-medium" : "priority-border-low";

                    return (
                      <Col xl={3} lg={4} md={6} xs={12} key={index}>
                        <Card 
                          className={`custom-card bg-dark border-secondary text-start hover-card-lift h-100 ${priorityClass}`}
                          onClick={() => onNavigate && onNavigate("tasks")}
                          style={{ overflow: 'hidden' }}
                        >
                          <Card.Body className="p-3.5 d-flex flex-column h-100">
                            <div className="d-flex justify-content-between align-items-start mb-1.5">
                              <h6 className="fw-bold mb-0 text-white text-truncate" style={{ maxWidth: '75%', fontSize: '0.875rem' }}>{task.taskName || task.title}</h6>
                              <Badge bg="warning" className="text-dark py-0.5 px-1.5 text-capitalize" style={{ fontSize: '0.6rem' }}>{task.status}</Badge>
                            </div>
                            <p className="text-light small mb-2.5 opacity-75 text-truncate" style={{ fontSize: '0.75rem' }}>
                              {task.description || "No description provided."}
                            </p>
                            <div className="d-flex justify-content-between align-items-center mt-auto pt-1.5 border-top border-secondary-opacity" style={{ fontSize: '0.7rem' }}>
                              <span className="text-light">
                                Priority: <strong className={`text-capitalize text-${taskPriority.toLowerCase() === "high" ? "danger" : taskPriority.toLowerCase() === "medium" ? "warning" : "success"}`}>{taskPriority}</strong>
                              </span>
                              <span className="text-muted">
                                Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString("en-IN") : "No due date"}
                              </span>
                            </div>
                          </Card.Body>
                        </Card>
                      </Col>
                    );
                  })}
                </Row>
              )}
            </div>

            {/* 2. Live Client Projects Section (Assigned Clients) */}
            {assignedClients.length > 0 && (
              <div className="mt-4 mb-4">
                <h5 className="fw-bold mb-3 d-flex align-items-center" style={{ color: "var(--text-primary)", fontSize: '1.05rem' }}>
                  <i className="bi bi-building-fill text-info me-2"></i>
                  Live Client Projects
                  <span className="ms-2 badge rounded-pill bg-info text-dark" style={{ fontSize: '0.7rem' }}>
                    {assignedClients.length} Live
                  </span>
                </h5>

                <Row className="g-3">
                  {assignedClients.map((client, index) => (
                    <Col xl={3} lg={4} md={6} xs={12} key={client._id || index}>
                      <Card 
                        className="custom-card bg-dark border-secondary text-start hover-card-lift h-100"
                        onClick={() => onNavigate && onNavigate("clients")}
                        style={{ borderLeft: "4px solid #0ea5e9" }}
                      >
                        <Card.Body className="p-3.5 d-flex flex-column h-100">
                          <div className="d-flex justify-content-between align-items-start mb-1.5">
                            <h6 className="fw-bold mb-0 text-white text-truncate" style={{ maxWidth: '75%', fontSize: '0.875rem' }}>
                              {client.projectName}
                            </h6>
                            <Badge bg={client.status === "Ongoing" ? "primary" : client.status === "Completed" ? "success" : "warning"} className="text-dark py-0.5 px-1.5 text-capitalize" style={{ fontSize: '0.6rem' }}>
                              {client.status || "Live"}
                            </Badge>
                          </div>
                          <p className="text-info small mb-1.5 fw-bold text-truncate" style={{ fontSize: '0.8rem' }}>
                            <i className="bi bi-building me-1"></i>Client: {client.clientName}
                          </p>
                          <p className="text-light small mb-2.5 opacity-75 text-truncate" style={{ fontSize: '0.75rem' }}>
                            Type: {client.type || "N/A"} {client.companyAddress ? `• ${client.companyAddress}` : ""}
                          </p>
                          <div className="d-flex justify-content-between align-items-center mt-auto pt-2 border-top border-secondary-opacity" style={{ fontSize: '0.7rem' }}>
                            <span className="text-success fw-semibold">
                              <i className="bi bi-person-check-fill me-1"></i>Assigned to You
                            </span>
                            {client.phoneNumber && (
                              <span className="text-light opacity-75">
                                <i className="bi bi-telephone me-1"></i>{client.phoneNumber}
                              </span>
                            )}
                          </div>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </div>
            )}

            {/* 3. Recent Student Projects section */}
            <div className="mt-4">
              <h5 className="fw-bold mb-3 d-flex align-items-center" style={{ color: "var(--text-primary)", fontSize: '1.05rem' }}>
                <i className="bi bi-folder-fill text-primary me-2"></i>
                Latest Assigned Student Projects
              </h5>

              {recentProjects.length === 0 && assignedClients.length === 0 ? (
                <Card className="custom-card bg-dark border-secondary p-4 text-center">
                  <p className="text-light mb-0 opacity-75 small">No projects or clients assigned yet.</p>
                </Card>
              ) : recentProjects.length === 0 ? null : (
                <Row className="g-3">
                  {recentProjects.map((project, index) => (
                    <Col xl={3} lg={4} md={6} xs={12} key={index}>
                      <Card 
                        className="custom-card bg-dark border-secondary text-start hover-card-lift h-100"
                        onClick={() => onNavigate && onNavigate("projects")}
                      >
                        <Card.Body className="p-3.5 d-flex flex-column h-100">
                          <div className="d-flex justify-content-between align-items-start mb-1.5">
                            <h6 className="fw-bold mb-0 text-white text-truncate" style={{ maxWidth: '80%', fontSize: '0.875rem' }}>
                              {project.category === "internship" ? project.name : project.projectName}
                            </h6>
                            <Badge bg="info" className="text-dark py-0.5 px-1.5 text-capitalize" style={{ fontSize: '0.6rem' }}>
                              {project.projectStatus}
                            </Badge>
                          </div>
                          <p className="text-light small mb-2.5 opacity-75 text-truncate" style={{ fontSize: '0.75rem' }}>
                            {project.category} - {project.institution || project.college}
                          </p>
                          <div className="mb-2.5" style={{ fontSize: '0.75rem' }}>
                            <span className="text-light">Completion: <strong>{project.completionPercentage || 0}%</strong></span>
                          </div>
                          {project.progressHistory && project.progressHistory.length > 0 && (
                            <div className="mt-2 p-1.5 rounded style-msg text-truncate" style={{ fontSize: '0.7rem' }} title={project.progressHistory[project.progressHistory.length - 1].message}>
                              <i className="bi bi-chat-left-dots-fill me-1 text-info"></i>
                              <span className="text-light opacity-75">{project.progressHistory[project.progressHistory.length - 1].message}</span>
                            </div>
                          )}
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              )}
            </div>

          </Col>
        </Row>
      </Container>
    </>
  );
}

export default Staffdash;
