import React from 'react';
import { Container, Row, Col, Card, Button, ProgressBar, Badge } from 'react-bootstrap';
import useSWR from 'swr';
import { fetcher } from '../../api';
import { useAuth } from '../../context/AuthContext';

const TLDashboard = ({ onNavigate }) => {
  const { auth } = useAuth();
  const userData = auth?.user || {};

  // Fetch students, tasks, and client data using SWR
  const { data: studentsData } = useSWR('/registrations', fetcher);
  const { data: tasksData } = useSWR('/tasks/my-tasks', fetcher);
  const { data: clientsData } = useSWR('/clients', fetcher);

  const students = studentsData?.data || [];
  const tasks = tasksData?.data || tasksData || [];

  const totalStudents = students.length;
  const projectStudents = students.filter(s => s.category === 'project');
  const internshipStudents = students.filter(s => s.category === 'internship');
  const academicStudents = students.filter(s => s.category === 'academic internship' || s.category === 'academic');

  const pendingTasks = Array.isArray(tasks) ? tasks.filter(t => t.status !== 'completed') : [];

  // Dynamic time-based greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Title Case formatting for User Name
  const formattedName = userData.name 
    ? userData.name.trim().toLowerCase().replace(/(?:^|\s|-)\S/g, c => c.toUpperCase())
    : 'Team Lead';

  return (
    <Container fluid className="px-1 px-sm-3 py-2 py-sm-4">
      {/* Welcome Hero Banner */}
      <Card 
        className="hero-banner mb-4 border-0 shadow-lg overflow-hidden position-relative"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #1e293b 100%)',
          borderRadius: '16px',
          border: '1px solid rgba(99, 102, 241, 0.25)',
          boxShadow: '0 15px 35px rgba(15, 23, 42, 0.4), 0 0 20px rgba(99, 102, 241, 0.12)'
        }}
      >
        <Card.Body className="p-4">
          <Row className="align-items-center">
            <Col md={8}>
              <div className="d-flex align-items-center gap-3">
                <div 
                  className="rounded-circle d-flex align-items-center justify-content-center fw-bold fs-3 shadow-sm flex-shrink-0 force-text-white"
                  style={{ 
                    width: '56px', 
                    height: '56px', 
                    background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                    border: '2px solid rgba(255, 255, 255, 0.25)',
                    boxShadow: '0 4px 12px rgba(99, 102, 241, 0.4)',
                    color: '#ffffff'
                  }}
                >
                  {userData.name ? userData.name.charAt(0).toUpperCase() : 'TL'}
                </div>
                <div>
                  <h2 className="mb-1 fw-bold fs-3 force-text-white" style={{ letterSpacing: '-0.3px', color: '#ffffff' }}>
                    {getGreeting()}, {formattedName}! ☀️
                  </h2>
                  <p className="mb-0 small force-text-white" style={{ color: '#cbd5e1', opacity: 0.9 }}>
                    {userData.department ? `${userData.department} Department • ` : ''}Team Lead Workspace
                  </p>
                </div>
              </div>
            </Col>
            <Col md={4} className="text-md-end mt-3 mt-md-0">
              <Button 
                variant="primary"
                size="sm"
                className="fw-bold px-3.5 py-2 border-0 shadow-sm force-text-white"
                style={{ 
                  borderRadius: '10px', 
                  background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                  boxShadow: '0 4px 14px rgba(99, 102, 241, 0.35)',
                  color: '#ffffff'
                }}
                onClick={() => onNavigate && onNavigate('adminstudent')}
              >
                <i className="bi bi-people-fill me-2"></i>View All Students
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>


      {/* Metrics Cards Grid */}
      <Row className="g-3 mb-4">
        {/* Total Students */}
        <Col xs={6} lg={3}>
          <Card 
            className="h-100 border-0 shadow-sm"
            style={{
              background: 'var(--card-bg, rgba(30, 41, 59, 0.85))',
              borderRadius: '14px',
              border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
            }}
          >
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="text-secondary small mb-1" style={{ fontSize: '0.75rem' }}>Total Students</div>
                  <h3 className="mb-0 fw-bold fs-4 text-primary">{totalStudents}</h3>
                </div>
                <div 
                  className="rounded-circle d-flex align-items-center justify-content-center"
                  style={{ width: '42px', height: '42px', background: 'rgba(99, 102, 241, 0.15)', color: '#6366f1' }}
                >
                  <i className="bi bi-people fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Project Students */}
        <Col xs={6} lg={3}>
          <Card 
            className="h-100 border-0 shadow-sm"
            style={{
              background: 'var(--card-bg, rgba(30, 41, 59, 0.85))',
              borderRadius: '14px',
              border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
            }}
          >
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="text-secondary small mb-1" style={{ fontSize: '0.75rem' }}>Projects</div>
                  <h3 className="mb-0 fw-bold fs-4 text-warning">{projectStudents.length}</h3>
                </div>
                <div 
                  className="rounded-circle d-flex align-items-center justify-content-center"
                  style={{ width: '42px', height: '42px', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}
                >
                  <i className="bi bi-folder2-open fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Internship Students */}
        <Col xs={6} lg={3}>
          <Card 
            className="h-100 border-0 shadow-sm"
            style={{
              background: 'var(--card-bg, rgba(30, 41, 59, 0.85))',
              borderRadius: '14px',
              border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
            }}
          >
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="text-secondary small mb-1" style={{ fontSize: '0.75rem' }}>Internships</div>
                  <h3 className="mb-0 fw-bold fs-4 text-info">{internshipStudents.length}</h3>
                </div>
                <div 
                  className="rounded-circle d-flex align-items-center justify-content-center"
                  style={{ width: '42px', height: '42px', background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}
                >
                  <i className="bi bi-mortarboard fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Academic Internship Students */}
        <Col xs={6} lg={3}>
          <Card 
            className="h-100 border-0 shadow-sm"
            style={{
              background: 'var(--card-bg, rgba(30, 41, 59, 0.85))',
              borderRadius: '14px',
              border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
            }}
          >
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <div className="text-secondary small mb-1" style={{ fontSize: '0.75rem' }}>Academic Internships</div>
                  <h3 className="mb-0 fw-bold fs-4" style={{ color: '#a855f7' }}>{academicStudents.length}</h3>
                </div>
                <div 
                  className="rounded-circle d-flex align-items-center justify-content-center"
                  style={{ width: '42px', height: '42px', background: 'rgba(168, 85, 247, 0.15)', color: '#a855f7' }}
                >
                  <i className="bi bi-journal-bookmark fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Main Overview Row */}
      <Row className="g-3">
        {/* Project Progress Tracker */}
        <Col lg={7}>
          <Card 
            className="h-100 border-0 shadow-sm"
            style={{
              background: 'var(--card-bg, rgba(30, 41, 59, 0.85))',
              borderRadius: '14px',
              border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
            }}
          >
            <Card.Header className="bg-transparent border-secondary py-3 d-flex justify-content-between align-items-center">
              <h5 className="mb-0 fw-bold fs-6">
                <i className="bi bi-graph-up-arrow me-2 text-warning"></i>Project Progress Overview
              </h5>
              <Button 
                variant="outline-secondary" 
                size="sm" 
                style={{ fontSize: '0.75rem', borderRadius: '6px' }}
                onClick={() => onNavigate && onNavigate('projects')}
              >
                View Projects
              </Button>
            </Card.Header>
            <Card.Body className="p-3.5 p-md-4">
              {projectStudents.length === 0 ? (
                <div className="text-center py-4 text-muted">
                  <i className="bi bi-folder-x fs-1 opacity-50 d-block mb-2"></i>
                  No active projects found.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {projectStudents.slice(0, 5).map((student, idx) => (
                    <div 
                      key={student._id || idx} 
                      className="rounded border border-secondary border-opacity-25 shadow-sm" 
                      style={{ 
                        padding: '14px 18px',
                        background: 'var(--input-bg, rgba(255, 255, 255, 0.04))',
                        borderRadius: '12px'
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <div className="flex-grow-1 min-w-0 me-2">
                          <span className="fw-semibold d-block text-wrap-break" style={{ fontSize: '0.925rem', lineHeight: '1.35' }}>
                            {student.projectName || student.name || 'Project'}
                          </span>
                          <small className="text-secondary opacity-85 d-block mt-1 text-wrap-break" style={{ fontSize: '0.75rem' }}>
                            Lead: {student.groupMembers?.[0]?.name || student.leaderName || 'N/A'} • <span className="text-uppercase">{student.pcategory || 'CS'}</span>
                          </small>
                        </div>
                        <Badge 
                          bg={student.completionPercentage === 100 ? 'success' : 'primary'} 
                          className="px-2.5 py-1.5 ms-2 flex-shrink-0 align-self-start"
                          style={{ fontSize: '0.75rem', borderRadius: '6px' }}
                        >
                          {student.completionPercentage || 0}%
                        </Badge>
                      </div>
                      <ProgressBar 
                        now={student.completionPercentage || 0} 
                        variant={student.completionPercentage === 100 ? 'success' : 'info'}
                        style={{ height: '8px', borderRadius: '4px' }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Pending Tasks & Quick Actions */}
        <Col lg={5}>
          <div className="d-flex flex-column gap-3 h-100">
            {/* Quick Actions */}
            <Card 
              className="border-0 shadow-sm"
              style={{
                background: 'var(--card-bg, rgba(30, 41, 59, 0.85))',
                borderRadius: '14px',
                border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
              }}
            >
              <Card.Header className="bg-transparent border-secondary py-3">
                <h5 className="mb-0 fw-bold fs-6">
                  <i className="bi bi-lightning-charge-fill me-2 text-info"></i>Quick Shortcuts
                </h5>
              </Card.Header>
              <Card.Body className="p-3">
                <Row className="g-2">
                  <Col xs={6}>
                    <Button 
                      variant="outline-primary" 
                      className="w-100 text-start p-3 d-flex align-items-center gap-2 border-secondary"
                      style={{ borderRadius: '10px', fontSize: '0.825rem' }}
                      onClick={() => onNavigate && onNavigate('adminstudent')}
                    >
                      <i className="bi bi-people fs-5 text-primary"></i>
                      <span>Student List</span>
                    </Button>
                  </Col>
                  <Col xs={6}>
                    <Button 
                      variant="outline-warning" 
                      className="w-100 text-start p-3 d-flex align-items-center gap-2 border-secondary"
                      style={{ borderRadius: '10px', fontSize: '0.825rem' }}
                      onClick={() => onNavigate && onNavigate('mytasks')}
                    >
                      <i className="bi bi-check2-square fs-5 text-warning"></i>
                      <span>My Tasks</span>
                    </Button>
                  </Col>
                  <Col xs={6}>
                    <Button 
                      variant="outline-info" 
                      className="w-100 text-start p-3 d-flex align-items-center gap-2 border-secondary"
                      style={{ borderRadius: '10px', fontSize: '0.825rem' }}
                      onClick={() => onNavigate && onNavigate('clients')}
                    >
                      <i className="bi bi-building fs-5 text-info"></i>
                      <span>Client Projects</span>
                    </Button>
                  </Col>
                  <Col xs={6}>
                    <Button 
                      variant="outline-success" 
                      className="w-100 text-start p-3 d-flex align-items-center gap-2 border-secondary"
                      style={{ borderRadius: '10px', fontSize: '0.825rem' }}
                      onClick={() => onNavigate && onNavigate('calendar')}
                    >
                      <i className="bi bi-calendar3 fs-5 text-success"></i>
                      <span>Calendar</span>
                    </Button>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* My Tasks Summary */}
            <Card 
              className="border-0 shadow-sm flex-grow-1"
              style={{
                background: 'var(--card-bg, rgba(30, 41, 59, 0.85))',
                borderRadius: '14px',
                border: '1px solid var(--border-color, rgba(255, 255, 255, 0.1))'
              }}
            >
              <Card.Header className="bg-transparent border-secondary py-3 d-flex justify-content-between align-items-center">
                <h5 className="mb-0 fw-bold fs-6">
                  <i className="bi bi-list-task me-2 text-primary"></i>My Assigned Tasks
                </h5>
                <Badge bg="danger">{pendingTasks.length} Pending</Badge>
              </Card.Header>
              <Card.Body className="p-3">
                {pendingTasks.length === 0 ? (
                  <div className="text-center py-3 text-muted small">
                    <i className="bi bi-check-circle fs-2 text-success d-block mb-1 opacity-75"></i>
                    All assigned tasks completed!
                  </div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {pendingTasks.slice(0, 3).map((task, idx) => (
                      <div key={task._id || idx} className="p-2.5 rounded border border-secondary border-opacity-25 small" style={{ background: 'var(--input-bg, rgba(255, 255, 255, 0.03))' }}>
                        <div className="fw-semibold text-wrap-break">{task.title}</div>
                        <div className="d-flex justify-content-between text-muted mt-1" style={{ fontSize: '0.7rem' }}>
                          <span>Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}</span>
                          <span className="text-capitalize text-warning">{task.status || 'Pending'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card.Body>
            </Card>
          </div>
        </Col>
      </Row>
    </Container>
  );
};

export default TLDashboard;

