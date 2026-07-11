import React, { useEffect, useState } from "react";
import { Modal, Button, Form, ProgressBar } from "react-bootstrap";
import api from "../../api";
import { SkeletonBox, SkeletonTable } from "../admin/SkeletonLoader";

export default function StaffProjects() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterText, setFilterText] = useState("");
  const [showProgressModal, setShowProgressModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [progressData, setProgressData] = useState({
    percentage: 0,
    status: "",
    message: "",
  });

  const fetchProjects = async () => {
    try {
      const response = await api.get("/staff/projects");
      setStudents(response.data.data || []);
    } catch (err) {
      console.log(err);
      setError("Failed to load assigned students");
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
      status: student.projectStatus || "",
      message: "",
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

    return (
      (item.name || "").toLowerCase().includes(term) ||
      (item.course || "").toLowerCase().includes(term) ||
      (item.category || "").toLowerCase().includes(term) ||
      (item.projectStatus || "").toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <div className="p-3 text-white">
        <h2 className="mb-3" style={{ fontSize: "22px", fontWeight: "bold" }}>
          Assigned Students / Projects
        </h2>
        <SkeletonBox width="300px" height="38px" className="mb-3" />
        <SkeletonTable 
          rows={5} 
          cols={7} 
          headers={['Name', 'Project/Course', 'Category', 'Completion', 'Status', 'Latest Update', 'Actions']} 
        />
      </div>
    );
  }
  if (error) return <div className="text-danger p-3">{error}</div>;

  return (
    <div className="p-3 text-white">
      <h2 className="mb-3" style={{ fontSize: "22px", fontWeight: "bold" }}>
        Assigned Students / Projects
      </h2>

      {/* Filter Input */}
      <input
        type="text"
        value={filterText}
        onChange={(e) => setFilterText(e.target.value)}
        placeholder="Search by name, course, category, status..."
        className="form-control mb-3 bg-dark text-white border-secondary"
        style={{ width: "300px" }}
      />

      {/* Table */}
      <div className="table-responsive">
        <table className="table table-hover border-secondary">
          <thead>
            <tr>
              <th>Name</th>
              <th>Project/Course</th>
              <th>Category</th>
              <th>Completion</th>
              <th>Status</th>
              <th>Latest Update</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((item) => {
              const isCompleted = (item.completionPercentage || 0) === 100;
              return (
                <tr 
                  key={item._id} 
                  className="align-middle"
                  style={{ 
                    backgroundColor: isCompleted ? 'rgba(25, 135, 84, 0.15)' : 'rgba(255, 193, 7, 0.15)' 
                  }}
                >
                  <td>{item.category === "internship" ? item.name : (item.groupMembers?.[0]?.name || "Group")}</td>
                  <td>{item.category === "internship" ? (item.course || "N/A") : (item.projectName || "N/A")}</td>
                  <td>
                    <span className={`badge ${item.category === 'project' ? 'bg-warning text-dark' : 'bg-primary'}`}>
                      {item.category}
                    </span>
                  </td>
                  <td style={{ width: "150px" }} className="fw-semibold">
                    {item.completionPercentage || 0}%
                  </td>
                  <td>
                    <span className="badge bg-secondary">{item.projectStatus}</span>
                  </td>
                  <td style={{ maxWidth: "200px" }} className="text-truncate">
                    {item.progressHistory && item.progressHistory.length > 0 
                      ? item.progressHistory[item.progressHistory.length - 1].message 
                      : "No updates yet"}
                  </td>
                  <td>
                    <Button variant="outline-info" size="sm" onClick={() => handleUpdateProgress(item)}>
                      Update Progress
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Progress Update Modal */}
      <Modal show={showProgressModal} onHide={() => setShowProgressModal(false)} centered>
        <Modal.Header closeButton className="border-secondary">
          <Modal.Title>Update Project Progress</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Completion Percentage ({progressData.percentage}%)</Form.Label>
              <Form.Range
                value={progressData.percentage}
                onChange={(e) => setProgressData({ ...progressData, percentage: parseInt(e.target.value) })}
                min="0"
                max="100"
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Project Status</Form.Label>
              <Form.Select
                value={progressData.status}
                onChange={(e) => setProgressData({ ...progressData, status: e.target.value })}
                className="bg-dark text-white border-secondary"
              >
                <option value="not started">Not Started</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="dropped">Dropped</option>
              </Form.Select>
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Progress Message</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder="Describe progress..."
                value={progressData.message}
                onChange={(e) => setProgressData({ ...progressData, message: e.target.value })}
                className="bg-dark text-white border-secondary"
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button variant="secondary" onClick={() => setShowProgressModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={saveProgress}>Save Changes</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
