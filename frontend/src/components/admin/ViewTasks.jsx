import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Badge,
  Modal,
  Alert,
  Spinner,
  ListGroup,
} from "react-bootstrap";
import api from "../../api";
import { SkeletonStatCards, SkeletonCardGrid } from "./SkeletonLoader";

function ViewTasks({ userData }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [alert, setAlert] = useState({ show: false, message: "", type: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Update form state
  const [updateForm, setUpdateForm] = useState({
    message: "",
    status: "Ongoing"
  });

  // Edit update modal state (24-hour edit window)
  const [showEditUpdateModal, setShowEditUpdateModal] = useState(false);
  const [editingUpdate, setEditingUpdate] = useState(null);
  const [editForm, setEditForm] = useState({
    message: "",
    status: "Ongoing"
  });
  const [isEditingSubmitting, setIsEditingSubmitting] = useState(false);

  const canEditUpdate = (update) => {
    if (!update) return false;
    const currentUserId = (userData?._id || userData?.id)?.toString();
    const authorId = (update.updatedBy?._id || update.updatedBy || selectedTask?.assignedTo?._id || selectedTask?.assignedTo)?.toString();
    const isAuthor = currentUserId && authorId && currentUserId === authorId;
    const isSuperAdmin = userData?.role === "superAdmin";
    if (!isAuthor && !isSuperAdmin) return false;

    const updateTime = new Date(update.date || update.timestamp).getTime();
    if (isNaN(updateTime)) return false;
    const diffHours = (Date.now() - updateTime) / (1000 * 60 * 60);
    return diffHours <= 24;
  };

  const getEditTimeRemaining = (dateString) => {
    if (!dateString) return "";
    const updateTime = new Date(dateString).getTime();
    if (isNaN(updateTime)) return "";
    const diffMs = (24 * 60 * 60 * 1000) - (Date.now() - updateTime);
    if (diffMs <= 0) return "24h edit window expired";
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) return `${hours}h ${mins}m left to edit`;
    return `${mins}m left to edit`;
  };

  const getShortRemainingTime = (dateString) => {
    if (!dateString) return "";
    const updateTime = new Date(dateString).getTime();
    if (isNaN(updateTime)) return "";
    const diffMs = (24 * 60 * 60 * 1000) - (Date.now() - updateTime);
    if (diffMs <= 0) return "Expired";
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    if (hours > 0) return `${hours}h left`;
    return `${mins}m left`;
  };

  const openEditUpdateModal = (update) => {
    setEditingUpdate(update);
    setEditForm({
      message: update.message || "",
      status: update.status || "Ongoing"
    });
    setShowEditUpdateModal(true);
  };

  const handleEditUpdateSubmit = async (e) => {
    e.preventDefault();
    if (!selectedTask || !editingUpdate || isEditingSubmitting) return;

    if (!editForm.message.trim()) {
      showAlert("Update message cannot be empty", "danger");
      return;
    }

    try {
      setIsEditingSubmitting(true);
      const updateId = editingUpdate._id || editingUpdate.id || (editingUpdate.date && new Date(editingUpdate.date).getTime().toString());
      const res = await api.put(`/tasks/${selectedTask._id}/update/${updateId}`, {
        message: editForm.message.trim(),
        status: editForm.status
      });

      showAlert("Update modified successfully!", "success");
      setShowEditUpdateModal(false);
      setEditingUpdate(null);

      // Update selectedTask state in-place so modal updates immediately
      if (res.data?.task) {
        setSelectedTask(res.data.task);
      }
      fetchTasks();
    } catch (error) {
      console.error("Error editing update:", error);
      showAlert(error.response?.data?.message || "Failed to edit update", "danger");
    } finally {
      setIsEditingSubmitting(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [userData]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/tasks/staff/${userData.id}`);
      console.log("Staff tasks:", response.data);
      setTasks(response.data);
    } catch (error) {
      console.error("Error fetching staff tasks:", error);
      showAlert("Failed to load tasks", "danger");
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (message, type) => {
    setAlert({ show: true, message, type });
    setTimeout(() => setAlert({ show: false, message: "", type: "" }), 5000);
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    if (!selectedTask || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const updateData = {
        message: updateForm.message,
        status: updateForm.status,
        timestamp: new Date().toISOString()
      };

      // Send update to the task
      await api.put(`/tasks/${selectedTask._id}/update`, updateData);
      
      showAlert("Task updated successfully!", "success");
      setShowUpdateModal(false);
      setUpdateForm({ message: "", status: "Ongoing" });
      setSelectedTask(null);
      fetchTasks(); // Refresh the task list
    } catch (error) {
      console.error("Error updating task:", error);
      showAlert(error.response?.data?.message || "Failed to update task", "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const openUpdateModal = (task) => {
    setSelectedTask(task);
    setUpdateForm({
      message: "",
      status: task.status || "Ongoing"
    });
    setShowUpdateModal(true);
  };

  const openDetailsModal = (task) => {
    setSelectedTask(task);
    setShowDetailsModal(true);
  };

  const getStatusBadge = (status) => {
    const variants = {
      "Not Started": "secondary",
      "Ongoing": "primary",
      "Completed": "success",
      "Blocked": "danger",
      "Overdue": "warning"
    };
    return <Badge bg={variants[status]}>{status}</Badge>;
  };

  const isOverdue = (deadline, status) => {
    if (!deadline || status === "Completed") return false;
    const due = new Date(deadline);
    if (isNaN(due.getTime())) return false;

    let year = due.getFullYear();
    let month = due.getMonth();
    let date = due.getDate();

    if (typeof deadline === "string" && /^\d{4}-\d{2}-\d{2}/.test(deadline)) {
      const parts = deadline.substring(0, 10).split("-").map(Number);
      year = parts[0];
      month = parts[1] - 1;
      date = parts[2];
    }

    const endOfDueDay = new Date(year, month, date, 23, 59, 59, 999);
    return new Date() > endOfDueDay;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return (
      date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      }) +
      " at " +
      date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    );
  };

  const getHeaderBarColor = (status, overdue) => {
    if (overdue) return "#ffc107"; // Yellow for overdue
    switch (status) {
      case "Completed": return "#198754"; // Green
      case "Ongoing": return "#0d6efd"; // Blue
      case "Blocked": return "#dc3545"; // Red
      case "Not Started": return "#6c757d"; // Grey
      default: return "#6c757d";
    }
  };

  if (loading) {
    return (
      <Container fluid>
        {/* Header Section Skeleton */}
        <Row className="mb-4">
          <Col>
            <div className="d-flex justify-content-between align-items-center flex-wrap">
              <div>
                <h2 className="text-white mb-1">My Tasks</h2>
                <p className="text-light mb-0">View and update your assigned tasks</p>
              </div>
            </div>
          </Col>
        </Row>
        
        {/* Stats Cards Skeleton */}
        <SkeletonStatCards count={4} />

        {/* Tasks Grid Skeleton */}
        <SkeletonCardGrid count={4} />
      </Container>
    );
  }

  return (
    <Container fluid className="py-2">
      <style>{`
        .task-card {
          background: var(--card-bg);
          backdrop-filter: blur(15px);
          -webkit-backdrop-filter: blur(15px);
          border: 1px solid var(--card-border);
          border-radius: 16px;
          transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.25s ease, border-color 0.25s ease;
          overflow: hidden;
        }
        .task-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12);
          border-color: var(--card-border);
        }
        .task-card-header-bar {
          height: 5px;
          width: 100%;
        }
        .task-card-body {
          padding: 20px;
        }
        .task-title {
          font-size: 1.1rem;
          font-weight: 700;
          color: var(--text-primary);
          letter-spacing: 0.3px;
        }
        .task-desc {
          font-size: 0.88rem;
          color: var(--text-secondary);
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          line-height: 1.5;
          margin-bottom: 16px;
          min-height: 3.9em;
        }
        .task-stat-label {
          font-size: 0.7rem;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: var(--text-secondary);
          opacity: 0.7;
          font-weight: 700;
          margin-bottom: 2px;
        }
        .task-stat-value {
          font-size: 0.85rem;
          font-weight: 600;
          color: var(--text-primary);
        }
        .latest-update-box {
          background: rgba(13, 202, 240, 0.05);
          border-left: 3px solid #0dcaf0;
          padding: 10px 12px;
          border-radius: 4px 8px 8px 4px;
          margin-top: auto;
        }
        .stat-card-glass {
          background: var(--card-bg);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid var(--card-border);
          border-radius: 16px;
          transition: border-color 0.2s ease, transform 0.2s ease;
        }
        .stat-card-glass:hover {
          border-color: var(--card-border);
          transform: translateY(-2px);
        }
        .modal-content-custom {
          background: var(--modal-bg) !important;
          border: 1px solid var(--card-border) !important;
          border-radius: 20px !important;
          box-shadow: 0 15px 40px rgba(0, 0, 0, 0.25) !important;
        }
        .modal-header-custom {
          border-bottom: 1px solid var(--card-border) !important;
        }
        .modal-footer-custom {
          border-top: 1px solid var(--card-border) !important;
        }
        .btn-custom-action {
          border-radius: 10px;
          font-size: 0.85rem;
          font-weight: 600;
          padding: 8px 16px;
          transition: all 0.2s ease;
        }
      `}</style>

      {/* Alert */}
      {alert.show && (
        <Alert variant={alert.type} className="mb-3 py-2 border-0 shadow-sm">
          {alert.message}
        </Alert>
      )}

      {/* Header Section */}
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h2 className="text-white mb-1 fs-3 fw-bold">My Tasks</h2>
              <p className="text-light mb-0 small">View and update your assigned tasks</p>
            </div>
            <div>
              <Badge bg="primary" className="fs-6 px-3 py-2" style={{ borderRadius: '10px' }}>
                <i className="bi bi-list-task me-1"></i>
                {tasks.length} Task(s) Assigned
              </Badge>
            </div>
          </div>
        </Col>
      </Row>

      {/* Stats Cards */}
      <Row className="mb-4">
        <Col xs={6} md={3} className="mb-3">
          <Card className="stat-card-glass text-white h-100">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <small className="text-muted d-block text-uppercase mb-1" style={{ fontSize: '0.65rem', letterSpacing: '0.5px' }}>Total Tasks</small>
                  <h4 className="mb-0 fw-bold">{tasks.length}</h4>
                </div>
                <div className="p-2 rounded-circle" style={{ background: "rgba(13, 110, 253, 0.12)" }}>
                  <i className="bi bi-list-task text-primary fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3} className="mb-3">
          <Card className="stat-card-glass text-white h-100">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <small className="text-muted d-block text-uppercase mb-1" style={{ fontSize: '0.65rem', letterSpacing: '0.5px' }}>Completed</small>
                  <h4 className="mb-0 fw-bold text-success">
                    {tasks.filter(t => t.status === "Completed").length}
                  </h4>
                </div>
                <div className="p-2 rounded-circle" style={{ background: "rgba(25, 135, 84, 0.12)" }}>
                  <i className="bi bi-check-circle text-success fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3} className="mb-3">
          <Card className="stat-card-glass text-white h-100">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <small className="text-muted d-block text-uppercase mb-1" style={{ fontSize: '0.65rem', letterSpacing: '0.5px' }}>Overdue</small>
                  <h4 className="mb-0 fw-bold text-warning">
                    {tasks.filter(t => isOverdue(t.dueDate, t.status)).length}
                  </h4>
                </div>
                <div className="p-2 rounded-circle" style={{ background: "rgba(255, 193, 7, 0.12)" }}>
                  <i className="bi bi-exclamation-triangle text-warning fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3} className="mb-3">
          <Card className="stat-card-glass text-white h-100">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <small className="text-muted d-block text-uppercase mb-1" style={{ fontSize: '0.65rem', letterSpacing: '0.5px' }}>In Progress</small>
                  <h4 className="mb-0 fw-bold text-info">
                    {tasks.filter(t => t.status === "Ongoing").length}
                  </h4>
                </div>
                <div className="p-2 rounded-circle" style={{ background: "rgba(13, 202, 240, 0.12)" }}>
                  <i className="bi bi-arrow-repeat text-info fs-5"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Tasks Grid */}
      <Row>
        {tasks.length === 0 ? (
          <Col>
            <Card className="bg-dark text-white border-secondary text-center py-5">
              <Card.Body>
                <i className="bi bi-inbox display-1 text-white d-block mb-3"></i>
                <h4 className="text-white">No Tasks Assigned</h4>
                <p className="text-light mb-0">You don't have any tasks assigned to you yet.</p>
              </Card.Body>
            </Card>
          </Col>
        ) : (
          tasks.map((task) => {
            const overdue = isOverdue(task.dueDate, task.status);
            return (
              <Col key={task._id} xs={12} md={6} lg={4} className="mb-4">
                <Card className="task-card h-100">
                  <div 
                    className="task-card-header-bar" 
                    style={{ backgroundColor: getHeaderBarColor(task.status, overdue) }}
                  />
                  <Card.Body className="task-card-body d-flex flex-column h-100">
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h5 className="task-title text-truncate mb-0" style={{ maxWidth: '70%' }} title={task.title}>
                        {task.title}
                      </h5>
                      <div className="d-flex gap-1 align-items-center">
                        {overdue && (
                          <Badge bg="danger" className="text-uppercase" style={{ fontSize: '0.6rem', padding: '4px 6px' }}>
                            Overdue
                          </Badge>
                        )}
                        <Badge bg={task.priority?.toLowerCase() === "high" ? "danger" : task.priority?.toLowerCase() === "medium" ? "warning" : task.priority?.toLowerCase() === "low" ? "info" : "success"} className="text-capitalize" style={{ fontSize: '0.65rem' }}>
                          {task.priority || "normal"}
                        </Badge>
                        {userData?.role === "superAdmin" && task.department && (
                          <Badge 
                            bg={task.department === "Marketing" ? "warning" : "info"} 
                            text={task.department === "Marketing" ? "dark" : "white"}
                            style={{ fontSize: '0.65rem' }}
                          >
                            {task.department}
                          </Badge>
                        )}
                        {getStatusBadge(task.status)}
                      </div>
                    </div>
                    
                    <p className="task-desc" title={task.description}>
                      {task.description}
                    </p>
                    
                    <Row className="g-2 mb-3 pt-2 border-top border-secondary border-opacity-25">
                      <Col xs={6}>
                        <div className="task-stat-label">Deadline</div>
                        <div className={`task-stat-value ${overdue ? "text-warning fw-bold" : ""}`} style={{ fontSize: '0.78rem' }}>
                          <i className="bi bi-calendar-event me-1"></i>
                          {formatDate(task.dueDate)}
                        </div>
                      </Col>
                      <Col xs={6}>
                        <div className="task-stat-label">Assigned By</div>
                        <div className="task-stat-value text-truncate" style={{ fontSize: '0.78rem' }} title={task.assignedBy?.email || "Admin"}>
                          <i className="bi bi-person me-1"></i>
                          {task.assignedBy?.name || task.assignedBy?.email?.split('@')[0] || "Admin"}
                        </div>
                      </Col>
                    </Row>

                    {task.progressUpdates && task.progressUpdates.length > 0 && (
                      <div className="latest-update-box mb-3">
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <small className="fw-bold text-info" style={{ fontSize: '0.68rem', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                            <i className="bi bi-chat-left-text me-1"></i>Latest Update
                          </small>
                          <small className="text-light opacity-50" style={{ fontSize: '0.62rem' }}>
                            {formatDateTime(task.progressUpdates[task.progressUpdates.length - 1].date)}
                          </small>
                        </div>
                        <div className="text-light text-truncate" style={{ fontSize: '0.78rem', fontStyle: 'italic' }}>
                          "{task.progressUpdates[task.progressUpdates.length - 1].message}"
                        </div>
                      </div>
                    )}

                    <div className="d-flex gap-2 mt-auto pt-2">
                      <Button
                        variant="outline-info"
                        size="sm"
                        onClick={() => openDetailsModal(task)}
                        className="btn-custom-action flex-fill"
                      >
                        <i className="bi bi-eye me-1"></i>
                        View Details
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => openUpdateModal(task)}
                        className="btn-custom-action flex-fill"
                      >
                        <i className="bi bi-pencil-square me-1"></i>
                        Update
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })
        )}
      </Row>

      {/* Update Task Modal */}
      <Modal
        show={showUpdateModal}
        onHide={() => {
          setShowUpdateModal(false);
          setSelectedTask(null);
        }}
        centered
        contentClassName="modal-content-custom"
        className="text-white"
      >
        <Modal.Header closeButton closeVariant="white" className="modal-header-custom">
          <Modal.Title className="text-white h6">
            <i className="bi bi-pencil-square me-2"></i>
            Update Task: {selectedTask?.title}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleUpdateTask}>
          <Modal.Body className="bg-transparent">
            {selectedTask && (
              <>
                <div className="mb-3 p-3 bg-secondary bg-opacity-25 rounded" style={{ border: "1px solid rgba(255,255,255,0.05)" }}>
                  <h6 className="text-white fw-bold mb-2">Task Details</h6>
                  <p className="mb-2 text-light small">{selectedTask.description}</p>
                  <div className="d-flex justify-content-between align-items-center small text-muted">
                    <span>
                      Deadline: {formatDate(selectedTask.dueDate)}
                    </span>
                    <span className="d-flex align-items-center gap-1">
                      Priority: <Badge bg={selectedTask.priority?.toLowerCase() === "high" ? "danger" : selectedTask.priority?.toLowerCase() === "medium" ? "warning" : selectedTask.priority?.toLowerCase() === "low" ? "info" : "success"} className="text-capitalize">{selectedTask.priority || "normal"}</Badge>
                    </span>
                    <span>
                      Status: {getStatusBadge(selectedTask.status)}
                    </span>
                  </div>
                </div>

                <Form.Group className="mb-3">
                  <Form.Label className="text-white small">Update Status</Form.Label>
                  <Form.Select
                    value={updateForm.status}
                    onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                    className="bg-dark border-secondary text-white small py-2"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Blocked">Blocked</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="text-white small">
                    Today's Update Message
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    value={updateForm.message}
                    onChange={(e) => setUpdateForm({ ...updateForm, message: e.target.value })}
                    placeholder="Describe your progress, challenges, or completion details..."
                    required
                    className="bg-dark border-secondary text-white small"
                  />
                  <Form.Text className="text-muted small">
                    This update will be added to the task's history.
                  </Form.Text>
                </Form.Group>

                {selectedTask.progressUpdates && selectedTask.progressUpdates.length > 0 && (
                  <div>
                    <h6 className="text-white mb-2 small fw-bold">Previous Updates</h6>
                    <div style={{ maxHeight: "170px", overflowY: "auto" }} className="pe-1">
                      {selectedTask.progressUpdates.slice().reverse().map((update, index) => (
                        <div key={index} className="bg-secondary bg-opacity-10 p-2 rounded mb-2 border border-secondary border-opacity-25">
                          <div className="d-flex justify-content-between align-items-start mb-1">
                            <div className="d-flex align-items-center gap-1.5 flex-wrap">
                              <Badge bg={
                                update.status === "Completed" ? "success" :
                                update.status === "Ongoing" ? "primary" :
                                update.status === "Blocked" ? "danger" : "secondary"
                              } style={{ fontSize: '0.6rem' }}>
                                {update.status}
                              </Badge>
                              {update.isEdited && (
                                <span className="badge bg-secondary bg-opacity-75 text-light" style={{ fontSize: '0.6rem' }}>
                                  Edited
                                </span>
                              )}
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <small className="text-muted" style={{ fontSize: '0.68rem' }}>
                                {formatDateTime(update.date)}
                              </small>
                              {canEditUpdate(update) && (
                                <Button
                                  variant="outline-warning"
                                  size="sm"
                                  className="py-0 px-2"
                                  style={{ fontSize: '0.68rem' }}
                                  onClick={() => openEditUpdateModal(update)}
                                  title={getEditTimeRemaining(update.date)}
                                >
                                  <i className="bi bi-pencil-square me-1"></i>Edit
                                </Button>
                              )}
                            </div>
                          </div>
                          <p className="mb-1 text-light small" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>{update.message}</p>
                          {update.updatedByName && (
                            <small className="text-muted d-block" style={{ fontSize: '0.68rem' }}>
                              <i className="bi bi-person me-1"></i>By {update.updatedByName}
                            </small>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </Modal.Body>
          <Modal.Footer className="modal-footer-custom bg-transparent">
            <Button 
              variant="secondary" 
              onClick={() => {
                setShowUpdateModal(false);
                setSelectedTask(null);
              }}
              size="sm"
              className="py-2 px-3"
              style={{ borderRadius: '8px' }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              variant="primary" 
              type="submit"
              size="sm"
              className="py-2 px-3"
              style={{ borderRadius: '8px' }}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Updating...
                </>
              ) : (
                <>
                  <i className="bi bi-send me-1"></i>
                  Submit Update
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Task Details Modal */}
      <Modal
        show={showDetailsModal}
        onHide={() => {
          setShowDetailsModal(false);
          setSelectedTask(null);
        }}
        size="lg"
        centered
        contentClassName="modal-content-custom"
        className="text-white"
      >
        <Modal.Header closeButton closeVariant="white" className="modal-header-custom">
          <Modal.Title className="text-white h6">
            <i className="bi bi-eye me-2"></i>
            Task Details: {selectedTask?.title}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-transparent">
          {selectedTask && (
            <>
              <Row className="mb-4">
                <Col>
                  <h4 className="text-white fw-bold mb-2">{selectedTask.title}</h4>
                  <p className="text-light small">{selectedTask.description}</p>
                  
                  <Row className="mt-3 g-3">
                    <Col xs={6} md={userData?.role === "superAdmin" ? 3 : 3}>
                      <strong className="text-muted d-block small">Assigned By</strong>
                      <span className="text-white small fw-semibold">
                        {selectedTask.assignedBy?.name || selectedTask.assignedBy?.email?.split('@')[0] || "Admin"}
                      </span>
                    </Col>
                    {userData?.role === "superAdmin" && (
                      <Col xs={6} md={3}>
                        <strong className="text-muted d-block small">Target Team</strong>
                        <div className="mt-1">
                          <Badge 
                            bg={selectedTask.department === "Marketing" ? "warning" : "info"} 
                            text={selectedTask.department === "Marketing" ? "dark" : "white"}
                          >
                            {selectedTask.department || "Technical"} Team
                          </Badge>
                        </div>
                      </Col>
                    )}
                    <Col xs={6} md={userData?.role === "superAdmin" ? 2 : 3}>
                      <strong className="text-muted d-block small">Current Status</strong>
                      <div className="mt-1">{getStatusBadge(selectedTask.status)}</div>
                    </Col>
                    <Col xs={6} md={userData?.role === "superAdmin" ? 2 : 3}>
                      <strong className="text-muted d-block small">Deadline</strong>
                      <div className={`mt-1 small fw-semibold ${isOverdue(selectedTask.dueDate, selectedTask.status) ? "text-warning" : "text-white"}`}>
                        {formatDateTime(selectedTask.dueDate)}
                      </div>
                    </Col>
                    <Col xs={6} md={userData?.role === "superAdmin" ? 2 : 3}>
                      <strong className="text-muted d-block small">Created On</strong>
                      <span className="text-white small fw-semibold">
                        {formatDateTime(selectedTask.createdAt)}
                      </span>
                    </Col>
                  </Row>
                </Col>
              </Row>

              <hr className="border-secondary border-opacity-50" />

              <h6 className="text-white mb-3 fw-bold">Update History</h6>
              {selectedTask.progressUpdates && selectedTask.progressUpdates.length > 0 ? (
                <div style={{ maxHeight: "300px", overflowY: "auto" }} className="pe-1">
                  {selectedTask.progressUpdates.slice().reverse().map((update, index) => (
                    <Card key={index} className="bg-secondary bg-opacity-10 border-secondary border-opacity-25 mb-3">
                      <Card.Body className="p-3">
                        <div className="d-flex justify-content-between align-items-start mb-2 flex-wrap gap-2">
                          <div className="d-flex align-items-center gap-1.5 flex-wrap">
                            <Badge bg={
                              update.status === "Completed" ? "success" :
                              update.status === "Ongoing" ? "primary" :
                              update.status === "Blocked" ? "danger" : "secondary"
                            } style={{ fontSize: '0.65rem' }}>
                              {update.status}
                            </Badge>
                            {update.isEdited && (
                              <span className="badge bg-secondary bg-opacity-75 text-light" style={{ fontSize: '0.65rem' }}>
                                Edited
                              </span>
                            )}
                          </div>
                          <div className="d-flex align-items-center gap-2">
                            <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                              {formatDateTime(update.date)}
                            </small>
                            {canEditUpdate(update) && (
                              <Button
                                variant="outline-warning"
                                size="sm"
                                className="py-0 px-2 d-flex align-items-center gap-1"
                                style={{ fontSize: '0.72rem', borderRadius: '4px' }}
                                onClick={() => openEditUpdateModal(update)}
                                title={getEditTimeRemaining(update.date)}
                              >
                                <i className="bi bi-pencil-square"></i>
                                <span>Edit</span>
                                <span className="opacity-75 ms-1">({getShortRemainingTime(update.date)})</span>
                              </Button>
                            )}
                          </div>
                        </div>
                        <p className="mb-1 text-light small" style={{ wordBreak: 'break-word', overflowWrap: 'anywhere' }}>{update.message}</p>
                        {update.updatedByName && (
                          <small className="text-muted d-block" style={{ fontSize: '0.7rem' }}>
                            <i className="bi bi-person me-1"></i>By {update.updatedByName}
                          </small>
                        )}
                      </Card.Body>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted py-4">
                  <i className="bi bi-chat-dots display-6 d-block mb-2"></i>
                  No updates registered yet
                </div>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="modal-footer-custom bg-transparent">
          <Button 
            variant="primary" 
            onClick={() => {
              setShowDetailsModal(false);
              openUpdateModal(selectedTask);
            }}
            size="sm"
            className="py-2 px-3"
            style={{ borderRadius: '8px' }}
          >
            <i className="bi bi-pencil-square me-1"></i>
            Add Update
          </Button>
          <Button 
            variant="secondary" 
            onClick={() => {
              setShowDetailsModal(false);
              setSelectedTask(null);
            }}
            size="sm"
            className="py-2 px-3"
            style={{ borderRadius: '8px' }}
          >
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Status Update Modal (24-Hour Edit Window) */}
      <Modal
        show={showEditUpdateModal}
        onHide={() => {
          setShowEditUpdateModal(false);
          setEditingUpdate(null);
        }}
        centered
        className="text-white"
      >
        <Modal.Header closeButton className="bg-dark border-secondary">
          <Modal.Title className="text-white fs-5">
            <i className="bi bi-pencil-square text-warning me-2"></i>
            Edit Status Update
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleEditUpdateSubmit}>
          <Modal.Body className="bg-dark">
            {editingUpdate && (
              <>
                <div className="alert alert-warning bg-warning bg-opacity-10 border border-warning border-opacity-25 py-2 px-3 mb-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <span className="small text-warning">
                    <i className="bi bi-hourglass-split me-1"></i>
                    Editable within 24 hours of submission
                  </span>
                  <span className="badge bg-warning text-dark fw-bold">
                    {getEditTimeRemaining(editingUpdate.date || editingUpdate.timestamp)}
                  </span>
                </div>

                <Form.Group className="mb-3">
                  <Form.Label className="text-white small fw-semibold">Status</Form.Label>
                  <Form.Select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    className="bg-dark border-secondary text-white"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Blocked">Blocked</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="text-white small fw-semibold">Update Message</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    value={editForm.message}
                    onChange={(e) => setEditForm({ ...editForm, message: e.target.value })}
                    placeholder="Edit your progress description..."
                    required
                    className="bg-dark border-secondary text-white"
                  />
                  <Form.Text className="text-muted small">
                    Original submission: {formatDateTime(editingUpdate.date || editingUpdate.timestamp)}
                  </Form.Text>
                </Form.Group>
              </>
            )}
          </Modal.Body>
          <Modal.Footer className="bg-dark border-secondary">
            <Button
              variant="secondary"
              onClick={() => {
                setShowEditUpdateModal(false);
                setEditingUpdate(null);
              }}
              disabled={isEditingSubmitting}
            >
              Cancel
            </Button>
            <Button variant="warning" type="submit" disabled={isEditingSubmitting} className="fw-semibold">
              {isEditingSubmitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Saving...
                </>
              ) : (
                <>
                  <i className="bi bi-check2-circle me-1"></i>
                  Save Changes
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}

export default ViewTasks;
