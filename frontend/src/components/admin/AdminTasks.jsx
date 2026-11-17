import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Table,
  Badge,
  Modal,
  Alert,
  Spinner,
  OverlayTrigger,
  Tooltip,
  Dropdown,
} from "react-bootstrap";
import api from "../../api";
import { SkeletonStatCards, SkeletonTableRows } from "./SkeletonLoader";
import DailyStaffUpdatesModal from "../common/DailyStaffUpdatesModal";
import { getTodayISTDateString, toISTDateInputString } from "../../utils/dateUtils";
import { useTheme } from "../../context/ThemeContext";

function AdminTasks({userData}) {
  const showTeamColumn = userData?.role === "superAdmin";
  const [tasks, setTasks] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDailyUpdatesModal, setShowDailyUpdatesModal] = useState(false);
  const [alert, setAlert] = useState({ show: false, message: "", type: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  

   const { theme } = useTheme();
   const isLight = theme === 'light';
  // Filters state
  const [selectedStaffFilter, setSelectedStaffFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");

  // Edit deadline state
  const [showEditDeadlineModal, setShowEditDeadlineModal] = useState(false);
  const [editDeadlineDate, setEditDeadlineDate] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);

  const formatDate = (dateString) => {
    if (!dateString) return "";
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
      date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }) +
      ', ' +
      date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    );
  };

  // Form state
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    assignedTo: "",
    deadline: "",
    priority: "normal",
    department: userData?.role === "admin" ? "Marketing" : "Technical",
    assignedBy: userData?.id || userData?._id
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tasksRes, staffRes] = await Promise.all([
        api.get("/tasks"),
        api.get("/staff/all")
      ]);
      setTasks(tasksRes.data);
      setStaffList(staffRes.data.staff);
    } catch (error) {
      console.error("Error fetching data:", error);
      showAlert("Failed to load data", "danger");
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (message, type) => {
    setAlert({ show: true, message, type });
    setTimeout(() => setAlert({ show: false, message: "", type: "" }), 5000);
  };

  const handleAssignTask = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      await api.post("/tasks", taskForm);
      showAlert("Task assigned successfully!", "success");
      setShowAssignModal(false);
      setTaskForm({
        title: "",
        description: "",
        assignedTo: "",
        deadline: "",
        priority: "normal",
        department: userData?.role === "admin" ? "Marketing" : "Technical",
        assignedBy: userData?.id || userData?._id,
      });
      fetchData();
    } catch (error) {
      console.error("Error assigning task:", error);
      showAlert(error.response?.data?.message || "Failed to assign task", "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEditDeadline = (task, e) => {
    if (e) e.stopPropagation();
    setEditingTaskId(task._id);
    const dateStr = task.dueDate ? toISTDateInputString(task.dueDate) : '';
    setEditDeadlineDate(dateStr);
    setShowEditDeadlineModal(true);
  };

  const handleSaveDeadline = async (e) => {
    e.preventDefault();
    if (!editDeadlineDate || !editingTaskId || isSubmitting) return;
    try {
      setIsSubmitting(true);
      await api.put(`/tasks/${editingTaskId}`, { dueDate: editDeadlineDate });
      showAlert("Task deadline updated successfully!", "success");
      setShowEditDeadlineModal(false);
      if (selectedTask && selectedTask._id === editingTaskId) {
        setSelectedTask((prev) => ({ ...prev, dueDate: editDeadlineDate }));
      }
      fetchData();
    } catch (error) {
      console.error("Error updating deadline:", error);
      showAlert(error.response?.data?.message || "Failed to update deadline", "danger");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    const variants = {
      "Not Started": "secondary",
      "Ongoing": "primary",
      "Completed": "success",
      "Blocked": "danger",
      "Overdue": "danger"
    };
    return <Badge bg={variants[status] || "secondary"}>{status}</Badge>;
  };

  const getPriorityBadge = (priority) => {
    const p = (priority || "normal").toLowerCase();
    const variants = {
      high: "danger",
      medium: "warning",
      normal: "success",
      low: "info"
    };
    return <Badge bg={variants[p] || "success"} className="text-capitalize">{p}</Badge>;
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

  const viewTaskDetails = (task) => {
    setSelectedTask(task);
    setShowDetailsModal(true);
  };

  const deleteTask = async (taskId) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      try {
        await api.delete(`/tasks/${taskId}`);
        showAlert("Task deleted successfully!", "success");
        fetchData();
      } catch (error) {
        console.error("Error deleting task:", error);
        showAlert("Failed to delete task", "danger");
      }
    }
  };

  const filteredTasks = tasks.filter((task) => {
    if (selectedStaffFilter && task.assignedTo?._id !== selectedStaffFilter) {
      return false;
    }

    if (departmentFilter) {
      const taskDept = task.department || "Technical";
      if (taskDept.toLowerCase() !== departmentFilter.toLowerCase()) {
        return false;
      }
    }

    if (statusFilter) {
      const overdue = isOverdue(task.dueDate, task.status);
      if (statusFilter === "Overdue" && !overdue) return false;
      if (statusFilter !== "Overdue" && task.status !== statusFilter) return false;
    }

    if (dateFilter) {
      const taskDueDate = task.dueDate ? toISTDateInputString(task.dueDate) : '';
      const taskCreatedDate = task.createdAt ? toISTDateInputString(task.createdAt) : '';
      if (taskDueDate !== dateFilter && taskCreatedDate !== dateFilter) {
        return false;
      }
    }

    return true;
  });

  return (
    <Container fluid>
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
              <h2 className="text-white mb-1">Task Management</h2>
              <p className="text-light mb-0">Assign tasks and track progress across all staff</p>
            </div>
            <div className="mt-2 mt-md-0 d-flex gap-2">
              <Button 
                variant="outline-info" 
                onClick={() => setShowDailyUpdatesModal(true)}
              >
                <i className="bi bi-activity me-2"></i>
                Daily Activity Feed
              </Button>
              <Button 
                variant="primary" 
                onClick={() => setShowAssignModal(true)}
              >
                <i className="bi bi-plus-circle me-2"></i>
                Assign New Task
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {/* Stats Cards */}
      <Row className="g-2 g-md-3 mb-4">
        <Col xs={6} md={3}>
          <Card className="bg-dark text-white border-secondary h-100">
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex align-items-center justify-content-between gap-1">
                <div className="flex-grow-1 overflow-hidden">
                  <h6 className="card-title text-white mb-2 text-truncate">Total Tasks</h6>
                  <h3 className="mb-0">{loading ? "—" : tasks.length}</h3>
                </div>
                <div className="align-self-center">
                  <i className="bi bi-list-task text-primary" style={{ fontSize: "1.5rem" }}></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} md={3}>
          <Card className="bg-dark text-white border-secondary h-100">
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex align-items-center justify-content-between gap-1">
                <div className="flex-grow-1 overflow-hidden">
                  <h6 className="card-title text-white mb-2 text-truncate">Completed</h6>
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
        <Col xs={6} md={3} >
          <Card className="bg-dark text-white border-secondary h-100">
            <Card.Body className="p-2 p-sm-3">
             <div className="d-flex align-items-center justify-content-between gap-1">
                <div className="flex-grow-1 overflow-hidden">
                  <h6 className="card-title text-white mb-2 text-truncate">Overdue</h6>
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
        <Col xs={6} md={3} >
          <Card className="bg-dark text-white border-secondary h-100">
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex align-items-center justify-content-between gap-1">
                <div className="flex-grow-1 overflow-hidden">
                  <h6 className="card-title text-white mb-2 text-truncate">In Progress</h6>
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

   <Card
     className="mb-4 border-secondary shadow-sm"
     style={{
       background: isLight ? "#ffffff" : "#1e2329",
       borderRadius: "12px"
     }}
   >
     <Card.Body className="p-3">
   
       {/* Filter Header */}
       <div className="d-flex justify-content-between align-items-center mb-3">
         <div className="d-flex align-items-center gap-2">
           <div
             className="d-flex align-items-center justify-content-center rounded-2"
             style={{
               width: "32px",
               height: "32px",
               background: isLight ? "#e7f1ff" : "#263b52"
             }}
           >
             <i className="bi bi-sliders text-info"></i>
           </div>
   
           <div>
             <div className="fw-semibold"
               style={{ fontSize: "14px", color: isLight ? "#212529" : "#fff" }}
             >
               Filter Tasks
             </div>
           </div>
         </div>
   
         <div className="d-flex align-items-center gap-2">
           {(selectedStaffFilter || departmentFilter || dateFilter || statusFilter) && (
             <Button
               size="sm"
               variant="outline-danger"
               onClick={() => {
                 setSelectedStaffFilter("");
                 setDepartmentFilter("");
                 setDateFilter("");
                 setStatusFilter("");
               }}
               style={{
                 borderRadius: "7px",
                 fontSize: "11px",
                 padding: "5px 9px",
                 whiteSpace: "nowrap"
               }}
             >
               <i className="bi bi-arrow-counterclockwise me-1"></i>
               Reset All
             </Button>
           )}
         </div>
       </div>
   
       {/* Filter Controls */}
       <Row className="g-2 align-items-end">
   
         {/* Staff */}
         <Col xs={12} sm={6} md={showTeamColumn ? 3 : 3}>
           <Form.Group>
             <Form.Label className="small mb-1 text-secondary fw-semibold">
               <i className="bi bi-person-badge-fill text-info me-1"></i>
               STAFF MEMBER
             </Form.Label>
   
             <Dropdown className="w-100">
               <Dropdown.Toggle
                 size="sm"
                 className="w-100 d-flex justify-content-between align-items-center"
                 style={{
                   height: "38px",
                   background: isLight ? "#f8f9fa" : "#292f36",
                   color: isLight ? "#212529" : "#fff",
                   border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
                   borderRadius: "8px",
                   fontSize: "12px"
                 }}
               >
                 <span className="text-truncate">
                   <i className="bi bi-person-circle text-info me-2"></i>
                   {selectedStaffFilter
                     ? staffList.find(s => s._id === selectedStaffFilter)?.name || "All Staff"
                     : "All Staff Members"}
                 </span>
               </Dropdown.Toggle>
   
               <Dropdown.Menu
                 className="w-100 shadow"
                 style={{
                   maxHeight: "250px",
                   overflowY: "auto",
                   background: isLight ? "#fff" : "#292f36",
                   border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
                   borderRadius: "9px"
                 }}
               >
                 {[
                   { value: "", label: "All Staff Members" },
                   ...staffList.map(s => ({ value: s._id, label: s.name }))
                 ].map(item => (
                   <Dropdown.Item
                     key={item.value || "all-staff"}
                     onClick={() => setSelectedStaffFilter(item.value)}
                     className="d-flex justify-content-between align-items-center"
                     style={{
                       fontSize: "12px",
                       color: isLight ? "#212529" : "#fff",
                       background:
                         selectedStaffFilter === item.value
                           ? isLight ? "#e7f1ff" : "#354454"
                           : "transparent"
                     }}
                   >
                     <span>
                       <i className="bi bi-person me-2 text-info"></i>
                       {item.label}
                     </span>
                     {selectedStaffFilter === item.value && (
                       <i className="bi bi-check2 text-info"></i>
                     )}
                   </Dropdown.Item>
                 ))}
               </Dropdown.Menu>
             </Dropdown>
           </Form.Group>
         </Col>
   
         {/* Team */}
         {showTeamColumn && (
           <Col xs={12} sm={6} md={3}>
             <Form.Group>
               <Form.Label className="small mb-1 text-secondary fw-semibold">
                 <i className="bi bi-people-fill text-info me-1"></i>
                 TEAM
               </Form.Label>
   
               <Dropdown className="w-100">
                 <Dropdown.Toggle
                   size="sm"
                   className="w-100 d-flex justify-content-between align-items-center"
                   style={{
                     height: "38px",
                     background: isLight ? "#f8f9fa" : "#292f36",
                     color: isLight ? "#212529" : "#fff",
                     border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
                     borderRadius: "8px",
                     fontSize: "12px"
                   }}
                 >
                   <span>
                     <i className="bi bi-people text-info me-2"></i>
                     {departmentFilter || "All Teams"}
                   </span>
                 </Dropdown.Toggle>
   
                 <Dropdown.Menu
                   className="w-100 shadow"
                   style={{
                     background: isLight ? "#fff" : "#292f36",
                     border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
                     borderRadius: "9px"
                   }}
                 >
                   {[
                     { value: "", label: "All Teams", icon: "bi-grid-fill" },
                     { value: "Marketing", label: "Marketing", icon: "bi-megaphone-fill" },
                     { value: "Technical", label: "Technical", icon: "bi-code-slash" }
                   ].map(item => (
                     <Dropdown.Item
                       key={item.value || "all-team"}
                       onClick={() => setDepartmentFilter(item.value)}
                       className="d-flex justify-content-between"
                       style={{
                         fontSize: "12px",
                         color: isLight ? "#212529" : "#fff",
                         background:
                           departmentFilter === item.value
                             ? isLight ? "#e7f1ff" : "#354454"
                             : "transparent"
                       }}
                     >
                       <span>
                         <i className={`bi ${item.icon} text-info me-2`}></i>
                         {item.label}
                       </span>
                       {departmentFilter === item.value && (
                         <i className="bi bi-check2 text-info"></i>
                       )}
                     </Dropdown.Item>
                   ))}
                 </Dropdown.Menu>
               </Dropdown>
             </Form.Group>
           </Col>
         )}
   
         {/* Date */}
         <Col xs={12} sm={6} md={3}>
           <Form.Group>
             <Form.Label className="small mb-1 text-secondary fw-semibold">
               DATE
             </Form.Label>
   
             <Form.Control
               type="date"
               size="sm"
               value={dateFilter}
               onChange={e => setDateFilter(e.target.value)}
               style={{
                 height: "38px",
                 background: isLight ? "#f8f9fa" : "#292f36",
                 color: isLight ? "#212529" : "#fff",
                 border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
                 borderRadius: "8px",
                 fontSize: "12px"
               }}
             />
           </Form.Group>
         </Col>
   
         {/* Status */}
         <Col xs={12} sm={6} md={3}>
           <Form.Group>
             <Form.Label className="small mb-1 text-secondary fw-semibold">
               <i className="bi bi-activity text-info me-1"></i>
               STATUS
             </Form.Label>
   
             <Dropdown className="w-100">
               <Dropdown.Toggle
                 size="sm"
                 className="w-100 d-flex justify-content-between align-items-center"
                 style={{
                   height: "38px",
                   background: isLight ? "#f8f9fa" : "#292f36",
                   color: isLight ? "#212529" : "#fff",
                   border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
                   borderRadius: "8px",
                   fontSize: "12px"
                 }}
               >
                 <span>
                   <i className="bi bi-list-check text-info me-2"></i>
                   {statusFilter.trim() === ""
                     ? "All Statuses"
                     : statusFilter.trim().charAt(0).toUpperCase() +
                       statusFilter.trim().slice(1)}
                 </span>
               </Dropdown.Toggle>
   
               <Dropdown.Menu
                 className="w-100 shadow"
                 style={{
                   background: isLight ? "#fff" : "#292f36",
                   border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
                   borderRadius: "9px"
                 }}
               >
                 {[
                   { value: " ", label: "All Statuses", icon: "bi-list-ul" },
                   { value: "pending ", label: "Pending", icon: "bi-clock-history" },
                   { value: "ongoing", label: "Ongoing", icon: "bi-arrow-repeat" },
                   { value: "completed", label: "Completed", icon: "bi-check-circle-fill" },
                   { value: "overdue", label: "Overdue", icon: "bi-exclamation-circle-fill" }
                 ].map(item => (
                   <Dropdown.Item
                     key={item.value}
                     onClick={() => setStatusFilter(item.value)}
                     className="d-flex justify-content-between"
                     style={{
                       fontSize: "12px",
                       color: isLight ? "#212529" : "#fff",
                       background:
                         statusFilter === item.value
                           ? isLight ? "#e7f1ff" : "#354454"
                           : "transparent"
                     }}
                   >
                     <span>
                       <i className={`bi ${item.icon} text-info me-2`}></i>
                       {item.label}
                     </span>
                     {statusFilter === item.value && (
                       <i className="bi bi-check2 text-info"></i>
                     )}
                   </Dropdown.Item>
                 ))}
               </Dropdown.Menu>
             </Dropdown>
           </Form.Group>
         </Col>
   
       </Row>
     </Card.Body>
   </Card>

      {/* Tasks Table */}
      <Row>
        <Col>
          <Card className="bg-dark text-white border-secondary">
            <Card.Header className="bg-secondary bg-opacity-25 border-secondary d-flex justify-content-between align-items-center">
              <h5 className="mb-0">All Tasks</h5>
              {(selectedStaffFilter || departmentFilter || dateFilter || statusFilter) && (
                <Badge bg="info">
                  Showing {filteredTasks.length} of {tasks.length} tasks
                </Badge>
              )}
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover variant="dark" className="mb-0">
                  <thead className="bg-secondary bg-opacity-25">
                    <tr>
                      <th>Title</th>
                      {showTeamColumn && <th>Team</th>}
                      <th>Assigned To</th>
                      <th>Priority</th>
                      <th>Deadline</th>
                      <th>Status</th>
                      <th>Updates</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <SkeletonTableRows rows={6} cols={showTeamColumn ? 8 : 7} />
                    ) : (
                      <>
                        {filteredTasks.map((task) => {
                          const overdue = isOverdue(task.dueDate, task.status);
                          return (
                            <tr 
                              key={task._id} 
                              style={{ 
                                cursor: "pointer",
                                borderLeft: overdue ? "4px solid #dc3545" : "none",
                                background: overdue ? "rgba(220, 53, 69, 0.08)" : "transparent"
                              }}
                              onClick={() => viewTaskDetails(task)}
                            >
                              <td style={{maxWidth: '220px'}}>
                                <div className="min-w-0">
                                  <strong className="d-block text-truncate text-white" title={task.title || ""}>
                                    {task.title}
                                  </strong>
                                </div>
                                <small className="d-block text-truncate text-muted" title={task.description || ""}>
                                  {task.description ? task.description.substring(0, 50) + '...' : ''}
                                </small>
                              </td>
                              {showTeamColumn && (
                                <td>
                                  <Badge 
                                    bg={task.department === "Marketing" ? "warning" : "info"} 
                                    text={task.department === "Marketing" ? "dark" : "white"}
                                    className="px-2 py-1"
                                  >
                                    <i className={`bi ${task.department === "Marketing" ? "bi-megaphone" : "bi-code-slash"} me-1`}></i>
                                    {task.department || "Technical"}
                                  </Badge>
                                </td>
                              )}
                              <td>
                                {task.assignedTo && (
                                  <Badge bg="dark" text="white" className="border border-secondary">
                                    {task.assignedTo.name}
                                  </Badge>
                                )}
                                {task.assignedBy && (
                                  <div className="text-muted mt-1" style={{ fontSize: '0.73rem', lineHeight: '1.2' }}>
                                    <i className="bi bi-person me-1"></i>
                                    <span>By: {task.assignedBy.name || task.assignedBy.email?.split('@')[0] || "Admin"}</span>
                                  </div>
                                )}
                              </td>
                              <td>{getPriorityBadge(task.priority)}</td>
                              <td>
                                <div className={overdue ? "text-danger fw-bold" : "text-white"}>
                                  {new Date(task.dueDate).toLocaleDateString()}
                                </div>
                                <small className={overdue ? "text-danger" : "text-muted"}>
                                  {overdue ? "⚠️ Past due" : "Due"}
                                </small>
                              </td>
                              <td>{getStatusBadge(overdue ? "Overdue" : task.status)}</td>
                              <td>
                                <Badge bg="info">
                                  {task.progressUpdates ? task.progressUpdates.length : 0} updates
                                </Badge>
                              </td>
                              <td onClick={(e) => e.stopPropagation()}>
                                <div className="d-flex gap-1">
                                  <OverlayTrigger
                                    placement="top"
                                    overlay={<Tooltip id="tooltip-edit-deadline">Edit the task deadline</Tooltip>}
                                  >
                                    <Button
                                      size="sm"
                                      variant="outline-warning"
                                      title="Edit Deadline"
                                      onClick={(e) => handleOpenEditDeadline(task, e)}
                                  >
                                    <i className="bi bi-calendar-event me-1"></i> 
                                  </Button>
                                  </OverlayTrigger>
                                  <OverlayTrigger
                                    placement="top"
                                    overlay={<Tooltip id="tooltip-delete-task">Delete the task</Tooltip>}
                                  >
                                    <Button
                                      size="sm"
                                      variant="outline-danger"
                                      title="Delete Task"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        deleteTask(task._id);
                                    }}
                                  >
                                    <i className="bi bi-trash"></i>
                                  </Button>
                                  </OverlayTrigger>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {filteredTasks.length === 0 && (
                          <tr>
                            <td colSpan={showTeamColumn ? 8 : 7} className="text-center py-4">
                              <i className="bi bi-inbox display-4 text-white d-block mb-2"></i>
                              <span className="text-white">No matching tasks found</span>
                            </td>
                          </tr>
                        )}
                      </>
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Assign Task Modal */}
      <Modal
        show={showAssignModal}
        onHide={() => setShowAssignModal(false)}
        size="lg"
        centered
        className="text-white"
      >
        <Modal.Header closeButton className="bg-dark border-secondary">
          <Modal.Title className="text-white">Assign New Task</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleAssignTask}>
          <Modal.Body className="bg-dark">
            <Row>
              <Col md={12}>
                <Form.Group className="mb-3">
                  <Form.Label className="text-white">Task Title</Form.Label>
                  <Form.Control
                    type="text"
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                    placeholder="Enter task title"
                    required
                    className="bg-secondary border-secondary text-white"
                  />
                </Form.Group>
              </Col>
            </Row>

            {userData?.role === "superAdmin" && (
              <Row>
                <Col md={12}>
                  <Form.Group className="mb-3">
                    <Form.Label className="text-white d-flex justify-content-between align-items-center">
                      <span>
                        <i className="bi bi-people me-1 text-primary"></i> Target Team / Department <span className="text-danger">*</span>
                      </span>
                      <Badge bg="secondary" className="fw-normal">
                        Role Visibility
                      </Badge>
                    </Form.Label>
                    <Form.Select
                      value={taskForm.department}
                      onChange={(e) => setTaskForm({ ...taskForm, department: e.target.value })}
                      required
                      className="bg-secondary border-secondary text-white"
                    >
                      <option value="Marketing">📢 Marketing Team (Visible to Admin)</option>
                      <option value="Technical">💻 Technical Team (Visible to Team Lead)</option>
                    </Form.Select>
                    <Form.Text className="text-muted small">
                      {taskForm.department === "Marketing" 
                        ? "Marketing tasks will be visible to Admin (and Super Admin)."
                        : "Technical tasks will be visible to Team Lead (and Super Admin)."}
                    </Form.Text>
                  </Form.Group>
                </Col>
              </Row>
            )}
            
            <Form.Group className="mb-3">
              <Form.Label className="text-white">Description</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                placeholder="Enter task description"
                required
                className="bg-secondary border-secondary text-white"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="text-white">Assign to Staff</Form.Label>
              <Form.Select
                value={taskForm.assignedTo}
                onChange={(e) => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                required
                className="bg-secondary border-secondary text-white"
              >
                <option value="">Select Staff Member</option>
                {staffList.map((staff) => (
                  <option key={staff._id} value={staff._id}>
                    {staff.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label className="text-white">Deadline</Form.Label>
                  <Form.Control
                    type="date"
                    value={taskForm.deadline}
                    onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                    required
                    className="bg-secondary border-secondary text-white"
                    min={getTodayISTDateString()}
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label className="text-white">Priority</Form.Label>
                  <Form.Select
                    value={taskForm.priority || "normal"}
                    onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                    className="bg-secondary border-secondary text-white text-capitalize"
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="bg-dark border-secondary">
            <Button variant="secondary" onClick={() => setShowAssignModal(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Assigning...
                </>
              ) : (
                "Assign Task"
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Edit Deadline Modal */}
      <Modal
        show={showEditDeadlineModal}
        onHide={() => setShowEditDeadlineModal(false)}
        centered
        className="text-white"
      >
        <Modal.Header closeButton className="bg-dark border-secondary">
          <Modal.Title className="text-white fs-5">Edit Task Deadline</Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveDeadline}>
          <Modal.Body className="bg-dark text-white">
            <Form.Group className="mb-3">
              <Form.Label className="text-white">New Deadline Date</Form.Label>
              <Form.Control
                type="date"
                value={editDeadlineDate}
                onChange={(e) => setEditDeadlineDate(e.target.value)}
                required
                className="bg-secondary border-secondary text-white"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer className="bg-dark border-secondary">
            <Button variant="secondary" onClick={() => setShowEditDeadlineModal(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button variant="warning" type="submit" className="fw-bold" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Saving...
                </>
              ) : (
                "Save New Deadline"
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Task Details Modal */}
      <Modal
        show={showDetailsModal}
        onHide={() => setShowDetailsModal(false)}
        size="lg"
        centered
        className="text-white"
      >
        <Modal.Header closeButton className="bg-dark border-secondary">
          <Modal.Title className="text-white">Task Details & Updates</Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark">
          {selectedTask && (
            <>
              <Row className="mb-4 text-white">
                <Col>
                  <h4>{selectedTask.title}</h4>
                  <p className="text-white">{selectedTask.description}</p>
                  
                  <Row className="mt-3">
                    <Col sm={showTeamColumn ? 4 : 6}>
                      <strong>Assigned To:</strong>
                      <div className="mt-1">
                        {selectedTask.assignedTo && (
                          <Badge bg="light" text="dark" className="me-1">
                            {selectedTask.assignedTo.name}
                          </Badge>
                        )}
                      </div>
                      {selectedTask.assignedBy && (
                        <div className="text-muted mt-1 small">
                          <i className="bi bi-person me-1"></i>
                          <span>Assigned By: {selectedTask.assignedBy.name || selectedTask.assignedBy.email?.split('@')[0] || "Admin"}</span>
                        </div>
                      )}
                    </Col>
                    {showTeamColumn && (
                      <Col sm={4}>
                        <strong>Target Team:</strong>
                        <div className="mt-1">
                          <Badge 
                            bg={selectedTask.department === "Marketing" ? "warning" : "info"} 
                            text={selectedTask.department === "Marketing" ? "dark" : "white"}
                          >
                            <i className={`bi ${selectedTask.department === "Marketing" ? "bi-megaphone" : "bi-code-slash"} me-1`}></i>
                            {selectedTask.department || "Technical"} Team
                          </Badge>
                        </div>
                      </Col>
                    )}
                    <Col sm={showTeamColumn ? 4 : 6}>
                      <strong>Status:</strong>
                      <div className="mt-1 me-2 d-inline-block">{getStatusBadge(isOverdue(selectedTask.dueDate, selectedTask.status) ? "Overdue" : selectedTask.status)}</div>
                      <span className="ms-2">{getPriorityBadge(selectedTask.priority)}</span>
                    </Col>
                  </Row>
                  
                  <Row className="mt-3 align-items-center">
                    <Col sm={6}>
                      <strong>Deadline:</strong>
                      <div className="d-flex align-items-center gap-2 mt-1">
                        <span className={isOverdue(selectedTask.dueDate, selectedTask.status) ? "text-warning fw-bold" : "text-light"}>
                          {formatDate(selectedTask.dueDate)}
                        </span>
                        {isOverdue(selectedTask.dueDate, selectedTask.status) && (
                          <Badge bg="warning" text="dark">
                            Overdue
                          </Badge>
                        )}
                        <Button
                          size="sm"
                          variant="outline-warning"
                          className="py-0 px-2 ms-2"
                          onClick={(e) => handleOpenEditDeadline(selectedTask, e)}
                        >
                          <i className="bi bi-pencil me-1"></i> Edit Date
                        </Button>
                      </div>
                    </Col>
                    <Col sm={6}>
                      <strong>Created:</strong>
                      <div className="text-light mt-1">
                        {formatDate(selectedTask.createdAt)}
                      </div>
                    </Col>
                  </Row>
                </Col>
              </Row>

              <hr className="border-secondary" />

              <h5 className="text-white mb-3">Daily Updates</h5>
              {selectedTask.progressUpdates && selectedTask.progressUpdates.length > 0 ? (
                <div style={{ maxHeight: "300px", overflowY: "auto", color: "white" }}>
                  {selectedTask.progressUpdates.slice().reverse().map((update, index) => (
                    <Card key={index} className="bg-secondary bg-opacity-25 border-secondary mb-2 text-white">
                      <Card.Body className="p-3 text-white">
                        <div className="d-flex justify-content-between align-items-start mb-2 text-white">
                          <div className="d-flex align-items-center gap-1.5 flex-wrap">
                            <Badge bg={
                              update.status === "Completed" ? "success" :
                              update.status === "Ongoing" ? "primary" :
                              update.status === "Blocked" ? "danger" : "secondary"
                            }>
                              {update.status}
                            </Badge>
                            {update.isEdited && (
                              <Badge bg="secondary" className="ms-1" style={{ fontSize: '0.65rem' }}>
                                Edited
                              </Badge>
                            )}
                          </div>
                          <small className="text-white">
                            <i className="bi bi-clock me-1"></i>
                            {formatDateTime(update.date)}
                          </small>
                        </div>
                        <p className="mb-1 text-light">{update.message}</p>
                        {update.updatedByName && (
                          <small className="text-muted d-block" style={{ fontSize: '0.72rem' }}>
                            <i className="bi bi-person me-1"></i>By {update.updatedByName}
                          </small>
                        )}
                      </Card.Body>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center text-white py-4">
                  <i className="bi bi-chat-dots display-4 d-block mb-2"></i>
                  No updates yet
                </div>
              )}
            </>
          )}
        </Modal.Body>
      </Modal>

      {/* Daily Staff Updates Overview Modal */}
      <DailyStaffUpdatesModal
        show={showDailyUpdatesModal}
        onHide={() => setShowDailyUpdatesModal(false)}
        staffList={staffList}
      />
    </Container>
  );
}

export default AdminTasks;