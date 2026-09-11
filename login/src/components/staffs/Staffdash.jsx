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

        // The backend already filters clients based on role (staff sees only theirs, admin/teamlead sees all)
        const myClients = clients;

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

  // Filter pending tasks
  const ongoingTasks = recentTasks.filter(t => t.status?.toLowerCase() === "pending" || t.status?.toLowerCase() === "ongoing");

    if (loading) {
      return (
        <Container fluid>
          <Row className="mb-4 mt-3">
            <Col>
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                <div>
                  <h2 className="mb-1" style={{ fontWeight: "700", color: "var(--text-primary)" }}>
                    Dashboard Overview
                  </h2>
                  <p className="mb-0" style={{ color: "var(--text-secondary)" }}>Loading your data...</p>
                </div>
              </div>
            </Col>
          </Row>
          <SkeletonStatCards count={3} />
          <Row>
            <Col lg={12}>
              <Card className="custom-card mb-4 border-0 shadow-sm">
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
        .custom-card {
          background: var(--nav-bg, #ffffff) !important;
          border: 1px solid var(--nav-border, rgba(0,0,0,0.05)) !important;
          border-radius: 16px !important;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03) !important;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .hover-card-lift {
          cursor: pointer;
        }
        .hover-card-lift:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 24px rgba(99, 102, 241, 0.15) !important;
          border-color: rgba(99, 102, 241, 0.4) !important;
        }
        .stats-card {
          background: linear-gradient(145deg, var(--nav-bg), rgba(99, 102, 241, 0.03)) !important;
        }
        .icon-container {
          box-shadow: 0 4px 10px rgba(0,0,0,0.1);
        }
        .priority-border-high { border-left: 5px solid #ef4444 !important; }
        .priority-border-medium { border-left: 5px solid #f59e0b !important; }
        .priority-border-low { border-left: 5px solid #10b981 !important; }
        .client-border-top { border-top: 4px solid #0ea5e9 !important; }
        
        .style-msg {
          background: var(--input-bg, rgba(0,0,0,0.02));
          border: 1px solid var(--nav-border, rgba(0,0,0,0.05));
        }
        .text-primary-var { color: var(--text-primary, #1e293b) !important; }
        .text-secondary-var { color: var(--text-secondary, #64748b) !important; }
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
              <Card className="custom-card stats-card border-0 h-100">
                <Card.Body className="p-4">
                  <div className="d-flex align-items-center">
                    <div className={`icon-container bg-${stat.color} bg-gradient me-3 d-flex align-items-center justify-content-center rounded-circle`} style={{ width: '48px', height: '48px' }}>
                      <i className={`bi bi-${stat.icon} text-white fs-5`}></i>
                    </div>
                    <div>
                      <h3 className="fw-bold mb-0 text-primary-var" style={{ letterSpacing: '-0.5px' }}>{stat.value}</h3>
                      <small className="text-secondary-var fw-medium">{stat.title}</small>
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
            
            {/* Split layout: Tasks on left, Projects on right */}
            <Row className="mb-4 g-4">
              {/* Ongoing Tasks List Card */}
              <Col lg={6} xs={12}>
                <Card className="custom-card h-100 shadow-sm" style={{ borderTop: "4px solid #f59e0b" }}>
                  <Card.Header className="bg-transparent border-0 pt-3 pb-0">
                    <h5 className="fw-bold mb-0 d-flex align-items-center" style={{ color: "var(--text-primary)", fontSize: '1.05rem' }}>
                      <i className="bi bi-check-square-fill text-warning me-2"></i>
                      Ongoing Tasks
                      <span className="ms-auto badge rounded-pill bg-warning text-dark" style={{ fontSize: '0.7rem' }}>
                        {ongoingTasks.length} Pending
                      </span>
                    </h5>
                  </Card.Header>
                  <Card.Body>
                    {ongoingTasks.length === 0 ? (
                      <p className="text-secondary-var small text-center my-4">No ongoing tasks at the moment.</p>
                    ) : (
                      <Row className="g-3">
                        {ongoingTasks.slice(0, 4).map((task, index) => {
                          const taskPriority = task.priority || "normal";
                          return (
                            <Col xl={6} md={12} key={index}>
                              <div className="p-3 rounded border hover-card-lift cursor-pointer h-100 d-flex flex-column" style={{ backgroundColor: 'var(--nav-bg)', borderColor: 'var(--nav-border)' }} onClick={() => onNavigate && onNavigate("tasks")}>
                                <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                                  <h6 className="fw-bold mb-0 text-primary-var flex-grow-1 min-w-0 text-wrap-break" style={{ fontSize: '0.9rem' }}>{task.taskName || task.title}</h6>
                                  <Badge bg={taskPriority.toLowerCase() === "high" ? "danger" : taskPriority.toLowerCase() === "medium" ? "warning" : "success"} className="text-white py-1 px-2 rounded-pill shadow-sm flex-shrink-0 align-self-start" style={{ fontSize: '0.65rem' }}>
                                    {taskPriority}
                                  </Badge>
                                </div>
                                <p className="text-secondary-var small mb-2 text-wrap-break" style={{ fontSize: '0.8rem' }}>{task.description}</p>
                                <div className="d-flex justify-content-between align-items-center mt-auto">
                                  <span className="text-warning small fw-bold text-capitalize" style={{ fontSize: '0.75rem' }}>{task.status}</span>
                                  <span className="text-secondary-var" style={{ fontSize: '0.75rem' }}><i className="bi bi-calendar-event me-1"></i>{task.dueDate ? new Date(task.dueDate).toLocaleDateString("en-IN") : "No date"}</span>
                                </div>
                              </div>
                            </Col>
                          );
                        })}
                      </Row>
                    )}
                  </Card.Body>
                </Card>
              </Col>

              {/* Recent Student Projects List Card */}
              <Col lg={6} xs={12}>
                <Card className="custom-card h-100 shadow-sm" style={{ borderTop: "4px solid #6366f1" }}>
                  <Card.Header className="bg-transparent border-0 pt-3 pb-0">
                    <h5 className="fw-bold mb-0 d-flex align-items-center" style={{ color: "var(--text-primary)", fontSize: '1.05rem' }}>
                      <i className="bi bi-folder-fill text-primary me-2"></i>
                      Recent Student Projects
                    </h5>
                  </Card.Header>
                  <Card.Body>
                    {recentProjects.length === 0 ? (
                      <p className="text-secondary-var small text-center my-4">No recent student projects assigned.</p>
                    ) : (
                      <Row className="g-3">
                        {recentProjects.slice(0, 4).map((project, index) => (
                          <Col xl={6} md={12} key={index}>
                            <div className="p-3 rounded border hover-card-lift cursor-pointer h-100 d-flex flex-column" style={{ backgroundColor: 'var(--nav-bg)', borderColor: 'var(--nav-border)' }} onClick={() => onNavigate && onNavigate("projects")}>
                              <div className="d-flex justify-content-between align-items-start gap-2 mb-1">
                                <h6 className="fw-bold mb-0 text-primary-var flex-grow-1 min-w-0 text-wrap-break" style={{ fontSize: '0.9rem' }}>{project.category === "internship" ? project.name : project.projectName}</h6>
                                <Badge bg="primary" className="text-white py-1 px-2 text-capitalize rounded-pill shadow-sm flex-shrink-0 align-self-start" style={{ backgroundColor: '#6366f1', fontSize: '0.65rem' }}>
                                  {project.projectStatus}
                                </Badge>
                              </div>
                              <p className="text-secondary-var small mb-2 fw-medium text-wrap-break" style={{ fontSize: '0.75rem' }}>
                                <i className="bi bi-building me-1 text-primary"></i>{project.college || project.institution} • <span className="text-capitalize">{project.category}</span>
                              </p>
                              <div className="d-flex align-items-center gap-2 mt-auto">
                                <div className="flex-grow-1">
                                  <ProgressBar now={project.completionPercentage || 0} variant="success" style={{ height: '5px', borderRadius: '3px' }} />
                                </div>
                                <strong className="text-success small" style={{ fontSize: '0.75rem' }}>{project.completionPercentage || 0}%</strong>
                              </div>
                            </div>
                          </Col>
                        ))}
                      </Row>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            </Row>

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
                        className="custom-card text-start hover-card-lift h-100 client-border-top"
                        onClick={() => onNavigate && onNavigate("clients")}
                      >
                        <Card.Body className="p-3.5 d-flex flex-column h-100">
                          <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <h6 className="fw-bold mb-0 text-primary-var flex-grow-1 min-w-0 text-wrap-break" style={{ fontSize: '0.9rem' }}>
                              {client.projectName}
                            </h6>
                            <Badge bg={client.status === "Ongoing" ? "primary" : client.status === "Completed" ? "success" : "warning"} className="text-white py-1 px-2 text-capitalize rounded-pill shadow-sm flex-shrink-0 align-self-start" style={{ fontSize: '0.65rem' }}>
                              {client.status || "Live"}
                            </Badge>
                          </div>
                          <div className="d-flex flex-column gap-1 mb-3">
                            <span className="text-info small fw-bold text-truncate" style={{ fontSize: '0.8rem' }}>
                              <i className="bi bi-building me-1"></i>{client.clientName}
                            </span>
                            <span className="text-secondary-var small text-truncate" style={{ fontSize: '0.75rem' }}>
                              {client.type || "N/A"} {client.companyAddress ? `• ${client.companyAddress}` : ""}
                            </span>
                          </div>
                          <div className="d-flex justify-content-between align-items-center mt-auto pt-2 border-top" style={{ borderColor: 'var(--nav-border)' }}>
                            <span className="text-success fw-semibold bg-success bg-opacity-10 px-2 py-1 rounded" style={{ fontSize: '0.7rem' }}>
                              <i className="bi bi-person-check-fill me-1"></i>Assigned
                            </span>
                            {client.phoneNumber && (
                              <span className="text-secondary-var fw-medium" style={{ fontSize: '0.75rem' }}>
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

          </Col>
        </Row>
      </Container>
    </>
  );
}

export default Staffdash;
