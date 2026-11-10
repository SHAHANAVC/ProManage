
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
import { SkeletonStatCards, SkeletonCardGrid } from "../admin/SkeletonLoader";

function StaffViewTasks({ userData }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [alert, setAlert] = useState({ show: false, message: "", type: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  const[taskName,setTaskName]=useState("");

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
      const staffId = userData?._id || userData?.id;
      if (!staffId) {
        setTasks([]);
        setLoading(false);
        return;
      }
      const response = await api.get(`/tasks/staff/${staffId}`);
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
      "Overdue": "warning",
      "pending": "info"
    };
    const isDarkText = status === "Overdue" || status === "pending";
    return (
      <Badge
        bg={variants[status] || "secondary"}
        className={isDarkText ? "text-dark fw-bold px-2 py-1" : "text-white px-2 py-1"}
      >
        {status}
      </Badge>
    );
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

  if (loading) {
    return (
      <Container fluid>
        {/* Header Section Skeleton */}
        <Row className="mb-4 mt-3">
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
    <Container fluid>
      <style>{`
        .hover-card-lift {
          transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .hover-card-lift:hover {
          transform: translateY(-4px);
          box-shadow: 0 8px 24px rgba(37, 99, 235, 0.12) !important;
          border-color: rgba(37, 99, 235, 0.3) !important;
        }
        .premium-modal .modal-content {
          background: var(--nav-bg, #1e293b) !important;
          backdrop-filter: blur(24px) !important;
          border: 1px solid var(--nav-border, rgba(255, 255, 255, 0.1)) !important;
          border-radius: 16px !important;
          color: var(--text-primary, #ffffff) !important;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.45) !important;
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
        .premium-modal .close {
          color: var(--text-primary, #ffffff) !important;
          opacity: 0.8;
        }
        .premium-modal .close:hover {
          opacity: 1;
        }
        .border-secondary-opacity {
          border-color: var(--nav-border, rgba(255, 255, 255, 0.08)) !important;
        }
      `}</style>
      {/* Alert */}
      {alert.show && (
        <Alert variant={alert.type} className="mb-3">
          {alert.message}
        </Alert>
      )}

      {/* Header Section */}
      <Row className="mb-4">
        <Col>
          <div className="d-flex justify-content-between align-items-center flex-wrap">
            <div>
              <h2 className="text-white mb-1">My Tasks</h2>
              <p className="text-light mb-0">View and update your assigned tasks</p>
            </div>
            <div className="mt-2 mt-md-0">
              <Badge bg="primary" className="fs-6">
                {tasks.length} Task(s) Assigned
              </Badge>
            </div>
          </div>
        </Col>
      </Row>

      {/* Stats Cards */}
      <Row className="mb-4">
        <Col xs={6} md={3} className="mb-3">
          <Card className="bg-dark text-white border-secondary h-100" onClick={() => setStatusFilter("All")}>
            <Card.Body>
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title text-white">Total Tasks</h6>
                  <h3 className="mb-0">{tasks.length}</h3>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-list-task text-primary" style={{ fontSize: "1.5rem" }}></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3} className="mb-3">
          <Card className="bg-dark text-white border-secondary h-100" onClick={() => setStatusFilter(statusFilter === "Completed" ? "All" : "Completed")}>
            <Card.Body>
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title text-white">Completed</h6>
                  <h3 className="mb-0 text-success">
                    {tasks.filter(t => t.status === "Completed").length}
                  </h3>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-check-circle text-success" style={{ fontSize: "1.5rem" }}></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3} className="mb-3">
          <Card className="bg-dark text-white border-secondary h-100" onClick={() => setStatusFilter(statusFilter === "Overdue" ? "All" : "Overdue")}>
            <Card.Body>
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title text-white">Overdue</h6>
                  <h3 className="mb-0 text-warning">
                    {tasks.filter(t => isOverdue(t.dueDate, t.status)).length}
                  </h3>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-exclamation-triangle text-warning" style={{ fontSize: "1.5rem" }}></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3} className="mb-3">
          <Card className="bg-dark text-white border-secondary h-100" onClick={() => setStatusFilter(statusFilter === "Ongoing" ? "All" : "Ongoing")}>
            <Card.Body>
              <div className="d-flex justify-content-between">
                <div>
                  <h6 className="card-title text-white">In Progress</h6>
                  <h3 className="mb-0 text-info">
                    {tasks.filter(t => t.status === "Ongoing").length}
                  </h3>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-arrow-repeat text-info" style={{ fontSize: "1.5rem" }}></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    
    {/* task name by search */}
      <Row className="mb-4 justify-content-center">
        <Col md={5}>
         <div className="position-relative">
          <Form.Control
            placeholder="Search task name..."
            value={taskName}
            onChange={(e) => setTaskName(e.target.value)}
          />
           {taskName && (
             <Button
               variant="link"
               className="position-absolute top-50 end-0 translate-middle-y 
                          text-secondary text-decoration-none p-0 me-3"
               onClick={() => setTaskName("")}
               style={{ fontSize: "22px", lineHeight: 1 }}
               aria-label="Clear search"
             >
               ×
             </Button>
           )}
        </div>
          {/* {taskName && (
            <ListGroup>
              {tasks
                .filter((task) =>
                  task.title?.toLowerCase().includes(taskName.toLowerCase())
                )
                .slice(0, 5)
                .map((task) => (
                  <ListGroup.Item
                    key={task._id}
                    action
                    onClick={() => setTaskName(task.title)}
                  >
                    {task.title}
                  </ListGroup.Item>
                ))}
            </ListGroup>
          )} */}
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
                <p className="text-white mb-0">You don't have any tasks assigned to you yet.</p>
              </Card.Body>
            </Card>
          </Col>
        ) : (
         tasks.filter((task) =>
          (task.title || "")
            .toLowerCase()
            .includes(taskName.trim().toLowerCase())
        )
        .filter((task) => {
          if (statusFilter === "All") return true;
      
          if (statusFilter === "Overdue") {
            return isOverdue(task.dueDate, task.status);
          }
      
          return task.status === statusFilter;
        })
        .map((task) => {
            const overdue = isOverdue(task.dueDate, task.status);
            return (
              <Col key={task._id} xl={3} lg={4} md={6} xs={12} className="mb-4">
                <Card
                  className={`task-card h-100 border-secondary hover-card-lift ${overdue ? "border-warning" : ""}`}
                  onClick={() => openDetailsModal(task)}
                  style={{ cursor: "pointer" }}
                >
                  <Card.Header className={`d-flex justify-content-between align-items-center ${overdue ? "task-header-overdue" : "task-header-default"}`}>
                    <h6 className="mb-0 task-title text-truncate" style={{ maxWidth: '75%', fontSize: '0.9rem' }}>{task.title}</h6>
                  </Card.Header>
                  <Card.Body className="d-flex flex-column" style={{ fontSize: '0.85rem' }}>
                    <p className="mb-3 task-desc-text text-truncate-2" style={{ display: '-webkit-box', WebkitLineClamp: '2', WebkitBoxOrient: 'vertical', overflow: 'hidden', height: '40px' }}>
                      {task.description}
                    </p>

                    <Row className="mb-3 mt-auto">
                      <Col xs={6}>
                        <small className="task-meta-label d-block mb-1">Deadline</small>
                        <div className={overdue ? "task-deadline-overdue" : "task-meta-value"}>
                          {formatDate(task.dueDate)}
                        </div>
                      </Col>
                      <Col xs={6}>
                        <small className="task-meta-label d-block mb-1">Status</small>
                        <div>{getStatusBadge(overdue ? "Overdue" : task.status)}</div>
                      </Col>
                    </Row>

                    <Row className="mb-3">
                      <Col xs={6}>
                        <small className="task-meta-label d-block mb-1">Assigned By</small>
                        <div className="task-meta-value text-truncate">
                          {task.assignedBy?.email || "Admin"}
                        </div>
                      </Col>
                      <Col xs={6}>
                        <small className="task-meta-label d-block mb-1">Updates</small>
                        <div>
                          <Badge bg="info" className="text-white fw-bold">
                            {task.progressUpdates ? task.progressUpdates.length : 0}
                          </Badge>
                        </div>
                      </Col>
                    </Row>

                    {task.progressUpdates && task.progressUpdates.length > 0 && (
                      <div className="mb-1">
                        <small className="task-meta-label d-block mb-1">Latest Update</small>
                        <div className="task-update-box p-2 rounded mt-1 text-truncate">
                          <small className="task-update-text italic">
                            "{task.progressUpdates[task.progressUpdates.length - 1].message}"
                          </small>
                        </div>
                      </div>
                    )}
                  </Card.Body>
                  <Card.Footer className="border-secondary bg-transparent">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={(e) => { e.stopPropagation(); openUpdateModal(task); }}
                      className="w-100"
                    >
                      <i className="bi bi-pencil-square me-1"></i>
                      Update Status
                    </Button>
                  </Card.Footer>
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
        className="text-white"
      >
        <Modal.Header closeButton className="bg-dark border-secondary">
          <Modal.Title className="text-white">
            Update Task: {selectedTask?.title}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleUpdateTask}>
          <Modal.Body className="bg-dark">
            {selectedTask && (
              <>
                <div className="mb-3 p-3 bg-secondary bg-opacity-25 rounded">
                  <h6 className="text-white">Task Details</h6>
                  <p className="mb-2 text-light">{selectedTask.description}</p>
                  <div className="d-flex justify-content-between text-sm">
                    <span className="text-white">
                      Deadline: {formatDate(selectedTask.dueDate)}
                    </span>
                    <span className="text-white">
                      Current Status: {getStatusBadge(isOverdue(selectedTask.dueDate, selectedTask.status) ? "Overdue" : selectedTask.status)}
                    </span>
                  </div>
                </div>

                <Form.Group className="mb-3">
                  <Form.Label className="text-white">Update Status</Form.Label>
                  <Form.Select
                    value={updateForm.status}
                    onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value })}
                    className="bg-dark border-secondary text-white"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="Ongoing">Ongoing</option>
                    <option value="Completed">Completed</option>
                    <option value="Blocked">Blocked</option>
                  </Form.Select>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="text-white">
                    Today's Update Message
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    value={updateForm.message}
                    onChange={(e) => setUpdateForm({ ...updateForm, message: e.target.value })}
                    placeholder="Describe your progress, challenges, or completion details..."
                    required
                    className="bg-dark border-secondary text-white"
                  />
                  <Form.Text className="text-white">
                    This update will be added to the task's history.
                  </Form.Text>
                </Form.Group>

                {((selectedTask.progressUpdates && selectedTask.progressUpdates.length > 0) || (selectedTask.updates && selectedTask.updates.length > 0)) && (
                  <div>
                    <h6 className="text-white mb-2">Previous Updates</h6>
                    <div style={{ maxHeight: "170px", overflowY: "auto" }}>
                      {(selectedTask.progressUpdates || selectedTask.updates).slice().reverse().map((update, index) => (
                        <div key={index} className="bg-secondary bg-opacity-25 p-2 rounded mb-2 border border-secondary border-opacity-25">
                          <div className="d-flex justify-content-between align-items-start mb-1">
                            <div className="d-flex align-items-center gap-1.5 flex-wrap">
                              <Badge bg={
                                update.status === "Completed" ? "success" :
                                  update.status === "Ongoing" ? "primary" :
                                    update.status === "Blocked" ? "danger" : "secondary"
                              } className="mb-0">
                                {update.status}
                              </Badge>
                              {update.isEdited && (
                                <span className="badge bg-secondary bg-opacity-75 text-light" style={{ fontSize: '0.62rem' }}>
                                  Edited
                                </span>
                              )}
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                                {formatDateTime(update.date || update.timestamp)}
                              </small>
                              {canEditUpdate(update) && (
                                <Button
                                  variant="outline-warning"
                                  size="sm"
                                  className="py-0 px-2"
                                  style={{ fontSize: '0.7rem' }}
                                  onClick={() => openEditUpdateModal(update)}
                                  title={getEditTimeRemaining(update.date || update.timestamp)}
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
          <Modal.Footer className="bg-dark border-secondary">
            <Button variant="secondary" onClick={() => setShowUpdateModal(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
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
        className="premium-modal text-white"
      >
        <Modal.Header closeButton className="bg-dark border-secondary">
          <Modal.Title className="text-white fw-bold">
            Task Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark">
          {selectedTask && (
            <>
              <div className="mb-4">
                <h4 className="text-white fw-bold mb-2">{selectedTask.title}</h4>
                <p className="text-light opacity-80" style={{ fontSize: '0.925rem', lineHeight: '1.5' }}>{selectedTask.description}</p>
              </div>

              {/* Info Attributes Grid */}
              <div className="d-flex flex-wrap gap-4 mb-4 p-3 rounded bg-secondary bg-opacity-10 border border-secondary-opacity">
                <div className="d-flex align-items-center gap-2.5" style={{ flex: '1 1 200px' }}>
                  <div className="rounded d-flex align-items-center justify-content-center bg-primary bg-opacity-15 text-primary" style={{ width: '36px', height: '36px' }}>
                    <i className="bi bi-person-badge-fill" style={{ fontSize: '1.2rem' }}></i>
                  </div>
                  <div>
                    <small className="d-block text-muted" style={{ fontSize: '0.75rem', fontWeight: '500' }}>ASSIGNED BY</small>
                    <span className="text-white fw-semibold" style={{ fontSize: '0.875rem' }}>{selectedTask.assignedBy?.email || "Admin"}</span>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2.5" style={{ flex: '1 1 200px' }}>
                  <div className="rounded d-flex align-items-center justify-content-center bg-success bg-opacity-15 text-success" style={{ width: '36px', height: '36px' }}>
                    <i className="bi bi-activity" style={{ fontSize: '1.2rem' }}></i>
                  </div>
                  <div>
                    <small className="d-block text-muted" style={{ fontSize: '0.75rem', fontWeight: '500' }}>CURRENT STATUS</small>
                    <span className="d-block mt-0.5">{getStatusBadge(isOverdue(selectedTask.dueDate, selectedTask.status) ? "Overdue" : selectedTask.status)}</span>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2.5" style={{ flex: '1 1 200px' }}>
                  <div className="rounded d-flex align-items-center justify-content-center bg-warning bg-opacity-15 text-warning" style={{ width: '36px', height: '36px' }}>
                    <i className="bi bi-calendar-check-fill" style={{ fontSize: '1.2rem' }}></i>
                  </div>
                  <div>
                    <small className="d-block text-muted" style={{ fontSize: '0.75rem', fontWeight: '500' }}>DEADLINE</small>
                    <span className={`fw-semibold ${isOverdue(selectedTask.dueDate, selectedTask.status) ? "text-warning" : "text-white"}`} style={{ fontSize: '0.875rem' }}>
                      {formatDate(selectedTask.dueDate)}
                      {isOverdue(selectedTask.dueDate, selectedTask.status) && (
                        <span className="ms-1.5 badge bg-warning text-dark px-1.5 py-0.5" style={{ fontSize: '0.65rem' }}>Overdue</span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="d-flex align-items-center gap-2.5" style={{ flex: '1 1 200px' }}>
                  <div className="rounded d-flex align-items-center justify-content-center bg-info bg-opacity-15 text-info" style={{ width: '36px', height: '36px' }}>
                    <i className="bi bi-clock-fill" style={{ fontSize: '1.2rem' }}></i>
                  </div>
                  <div>
                    <small className="d-block text-muted" style={{ fontSize: '0.75rem', fontWeight: '500' }}>CREATED ON</small>
                    <span className="text-white fw-semibold" style={{ fontSize: '0.875rem' }}>{formatDate(selectedTask.createdAt)}</span>
                  </div>
                </div>
              </div>

              <hr className="border-secondary-opacity mb-4" />

              {/* Progress Updates timeline layout */}
              <h5 className="text-white mb-4 fw-bold">Update History</h5>
              {selectedTask.progressUpdates && selectedTask.progressUpdates.length > 0 ? (
                <div style={{ maxHeight: "350px", overflowY: "auto" }} className="pe-1">
                  <div className="timeline-container px-2">
                    {selectedTask.progressUpdates.slice().reverse().map((update, index, arr) => {
                      const isCompleted = update.status === "Completed";
                      const isOngoing = update.status === "Ongoing";
                      const isBlocked = update.status === "Blocked";
                      const statusColor = isCompleted ? "#10b981" : isOngoing ? "#2563eb" : isBlocked ? "#ef4444" : "#64748b";

                      return (
                        <div key={index} className="d-flex gap-3 position-relative pb-4">
                          {/* Line connector */}
                          {index !== arr.length - 1 && (
                            <div 
                              style={{
                                position: 'absolute',
                                left: '11px',
                                top: '24px',
                                bottom: '0',
                                width: '2px',
                                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                zIndex: 1
                              }}
                            />
                          )}

                          {/* Bullet dot */}
                          <div 
                            className="d-flex align-items-center justify-content-center rounded-circle flex-shrink-0"
                            style={{
                              width: '24px',
                              height: '24px',
                              border: `2px solid ${statusColor}`,
                              backgroundColor: '#0f172a',
                              zIndex: 2,
                              position: 'relative'
                            }}
                          >
                            <div 
                              className="rounded-circle"
                              style={{
                                width: '8px',
                                height: '8px',
                                backgroundColor: statusColor
                              }}
                            />
                          </div>

                          {/* Log description */}
                          <div className="flex-grow-1">
                            <div className="d-flex align-items-center justify-content-between mb-1.5 flex-wrap gap-2">
                              <div className="d-flex align-items-center gap-2">
                                <span className="badge py-1 px-2 text-capitalize" style={{
                                  backgroundColor: `${statusColor}1A`,
                                  color: statusColor,
                                  border: `1px solid ${statusColor}33`,
                                  fontSize: '0.7rem',
                                  fontWeight: '600'
                                }}>
                                  {update.status}
                                </span>
                                {update.isEdited && (
                                  <span className="badge bg-secondary bg-opacity-75 text-light py-1 px-2" style={{ fontSize: '0.65rem' }}>
                                    <i className="bi bi-pencil-fill me-1" style={{ fontSize: '0.55rem' }}></i>Edited
                                  </span>
                                )}
                              </div>
                              <div className="d-flex align-items-center gap-2">
                                <span className="text-muted small" style={{ fontSize: '0.75rem' }}>
                                  <i className="bi bi-clock me-1"></i>
                                  {formatDateTime(update.date)}
                                </span>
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
                            <p className="mb-0 text-light" style={{ fontSize: '0.85rem', lineHeight: '1.45', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                              {update.message}
                            </p>
                            {update.updatedByName && (
                              <small className="text-muted d-block mt-1" style={{ fontSize: '0.7rem' }}>
                                <i className="bi bi-person me-1"></i>Posted by: {update.updatedByName}
                              </small>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="text-center text-muted py-4">
                  <i className="bi bi-chat-dots display-4 d-block mb-2 opacity-50"></i>
                  No updates posted yet
                </div>
              )}
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="bg-dark border-secondary">
          <Button
            variant="secondary"
            onClick={() => {
              setShowDetailsModal(false);
              setSelectedTask(null);
            }}
          >
            Close
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              setShowDetailsModal(false);
              openUpdateModal(selectedTask);
            }}
          >
            <i className="bi bi-pencil-square me-1"></i>
            Add Status Update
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

export default StaffViewTasks;