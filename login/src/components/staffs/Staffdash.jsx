import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Badge,
  ProgressBar,
} from "react-bootstrap";
import api from "../../api";
import { SkeletonStatCards, SkeletonBox } from "../admin/SkeletonLoader";

function Staffdash({ staffData }) {
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    pendingTasks: 0,
  });
  const [recentProjects, setRecentProjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [projectsRes, tasksRes] = await Promise.all([
          api.get("/staff/projects"),
          api.get("/tasks/dashboard"),
        ]);

        const projects = projectsRes.data.data || [];
        const tasks = tasksRes.data || [];

        setStats({
          totalProjects: projects.length,
          activeProjects: projects.filter(p => ["ongoing", "assigned"].includes(p.projectStatus)).length,
          pendingTasks: tasks.filter(t => t.status === "pending").length,
        });

        setRecentProjects(projects.slice(0, 5));
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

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
      <Container fluid>
        {/* Page Header */}
        <Row className="mb-4">
          <Col>
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
              <div>
                <h2 className="mb-1 text-white" style={{ fontWeight: "600" }}>
                  Dashboard Overview
                </h2>
                <p className="text-light mb-0">
                  Welcome back, {staffData.name}! Here's what's happening today.
                </p>
              </div>
            </div>
          </Col>
        </Row>

        {/* Stats Cards */}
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
              <Card className="custom-card stats-card bg-dark border-secondary">
                <Card.Body className="p-4">
                  <div className="d-flex align-items-center">
                    <div className={`icon-container bg-${stat.color} me-3 d-flex align-items-center justify-content-center rounded`} style={{width: '40px', height: '40px'}}>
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

        {/* Main Content Area */}
        <Row>
          <Col lg={12}>
            {/* Recent Projects */}
            <Card className="custom-card mb-4 bg-dark border-secondary">
              <Card.Body className="p-4">
                <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
                  <h6 className="fw-bold mb-0 text-white">Recent Projects</h6>
                </div>

                {/* Project List */}
                {recentProjects.length === 0 ? (
                  <p className="text-light">No projects assigned yet.</p>
                ) : (
                  recentProjects.map((project, index) => (
                    <div
                      key={index}
                      className={`border-start border-3 border-primary ps-3 mb-4`}
                    >
                      <div className="d-flex justify-content-between align-items-start mb-2 flex-wrap gap-2">
                        <h6 className="fw-bold mb-0 text-white">
                          {project.category === "internship" ? project.name : project.projectName}
                        </h6>
                        <Badge bg="info" className="px-2 badge py-1 text-dark">
                          {project.projectStatus}
                        </Badge>
                      </div>
                      <p className="text-light small mb-2">
                        {project.category} - {project.college}
                      </p>
                      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <small className="text-light">Progress: {project.completionPercentage || 0}%</small>
                        <ProgressBar
                          style={{height: '10px'}}
                        />
                      </div>
                      {project.progressHistory && project.progressHistory.length > 0 && (
                        <div className="mt-2 small text-light opacity-75">
                          <i className="bi bi-chat-left-dots me-1"></i>
                          {project.progressHistory[project.progressHistory.length - 1].message}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Container>
    </>
  );
}

export default Staffdash;
