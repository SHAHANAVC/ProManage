import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api from '../../api';

const KTUInternshipList = () => {
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editData, setEditData] = useState({
    registrationStatus: 'pending',
    fees: 0,
    course: '',
    modeOfCourse: ''
  });
  const navigate = useNavigate();

  useEffect(() => {
    fetchKTUStudents();
  }, []);

  const fetchKTUStudents = async () => {
    try {
      const response = await api.get('/ktu/registrations');
      setStudents(response.data.registrations || []);
    } catch (error) {
      console.error('Error fetching KTU students:', error);
    }
  };

  const filteredStudents = students.filter(student => {
    return (
      student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.college?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.examRegistrationNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.technologyPreferred?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.internshipOption?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.formId?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const handleViewDetails = (student) => {
    navigate('/student-details', { state: { student } });
  };

  const handleEditClick = (student) => {
    setSelectedStudent(student);
    setEditData({
      registrationStatus: student.registrationStatus || 'pending',
      fees: student.fees || 0,
      course: student.course || student.technologyPreferred || '',
      modeOfCourse: student.modeOfCourse || ''
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedStudent) return;
    try {
      const payload = {
        registrationStatus: editData.registrationStatus,
        fees: Number(editData.fees),
        course: editData.course,
        modeOfCourse: editData.modeOfCourse
      };
      await api.put(`/registrations/${selectedStudent._id}`, payload);
      alert('Details updated successfully!');
      setShowEditModal(false);
      setSelectedStudent(null);
      fetchKTUStudents();
    } catch (error) {
      console.error('Error updating KTU student details:', error);
      alert('Failed to update details');
    }
  };

  const MobileStudentCard = ({ student }) => (
    <Card 
      className="bg-dark text-white mb-2 border-secondary"
      style={{ cursor: 'pointer' }}
      onClick={() => handleViewDetails(student)}
    >
      <Card.Body className="p-2 p-sm-3">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div className="d-flex align-items-center flex-grow-1 me-2">
            <div 
              className="rounded-circle d-flex align-items-center justify-content-center me-2 flex-shrink-0"
              style={{ width: '36px', height: '36px', background: 'rgba(255,255,255,0.1)', fontSize: '0.875rem' }}
            >
              <i className="bi bi-person-fill"></i>
            </div>
            <div className="min-w-0 flex-grow-1">
              <h6 className="mb-0 fw-bold text-truncate small">{student.name}</h6>
              <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.7rem'}}>
                {student.formId} | Reg No: {student.examRegistrationNumber}
              </small>
            </div>
          </div>
          <span className="badge bg-info flex-shrink-0" style={{fontSize: '0.65rem'}}>
            {student.internshipOption}
          </span>
        </div>

        <div className="mb-2">
          <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Technology:</small>
          <div className="fw-bold text-truncate" style={{fontSize: '0.8rem'}}>{student.technologyPreferred}</div>
        </div>

        <div className="row g-1 mb-2">
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>College</small>
            <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.college}</div>
          </Col>
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Status</small>
            <div className="text-uppercase" style={{fontSize: '0.75rem'}}>{student.registrationStatus}</div>
          </Col>
        </div>

        <div className="d-flex gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="outline-info"
            size="sm"
            onClick={() => handleViewDetails(student)}
            className="flex-fill d-flex align-items-center justify-content-center gap-1"
            style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
          >
            <i className="bi bi-eye"></i>
            <span className="d-none d-xs-inline">View</span>
          </Button>
          <Button
            variant="outline-warning"
            size="sm"
            onClick={() => handleEditClick(student)}
            className="flex-fill d-flex align-items-center justify-content-center gap-1"
            style={{fontSize: '0.75rem', padding: '0.25rem 0.5rem'}}
          >
            <i className="bi bi-sliders"></i>
            <span className="d-none d-xs-inline">Edit</span>
          </Button>
        </div>
      </Card.Body>
    </Card>
  );

  const DesktopTableRow = ({ student }) => (
    <tr className="align-middle cursor-pointer" style={{ cursor: 'pointer' }} onClick={() => handleViewDetails(student)}>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
        <code className="small">{student.formId}</code>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
        <div className="d-flex align-items-center">
          <div className="rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0" style={{ width: '36px', height: '36px', background: 'rgba(255,255,255,0.1)', fontSize: '0.875rem' }}>
            <i className="bi bi-person-fill"></i>
          </div>
          <div className="min-w-0">
            <div className="fw-bold text-truncate small">{student.name}</div>
            <small className="text-light opacity-75 d-none d-md-block" style={{fontSize: '0.7rem'}}>
              {student.examRegistrationNumber}
            </small>
          </div>
        </div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
        <div className="text-truncate" style={{maxWidth: '120px'}}>{student.college}</div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
        <span className="badge bg-info small">{student.internshipOption}</span>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
        <div className="text-truncate small" style={{maxWidth: '120px'}}>{student.technologyPreferred}</div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
        <span 
          className={`badge small text-uppercase ${
            student.registrationStatus === 'approved' ? 'bg-success' :
            student.registrationStatus === 'rejected' ? 'bg-danger' :
            'bg-secondary'
          }`}
        >
          {student.registrationStatus}
        </span>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} onClick={(e) => e.stopPropagation()}>
        <div className="d-flex gap-1 flex-nowrap">
          <Button variant="outline-info" size="sm" onClick={() => handleViewDetails(student)} title="View Details" className="d-flex align-items-center justify-content-center" style={{width: '32px', height: '32px'}}>
            <i className="bi bi-eye"></i>
          </Button>
          <Button variant="outline-warning" size="sm" onClick={() => handleEditClick(student)} title="Update Details" className="d-flex align-items-center justify-content-center" style={{width: '32px', height: '32px'}}>
            <i className="bi bi-sliders"></i>
          </Button>
        </div>
      </td>
    </tr>
  );

  return (
    <Container fluid className="px-1 px-sm-2 px-md-3 py-2">
      <Row className="mb-2 mb-md-3">
        <Col>
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
            <div className="text-center text-sm-start">
              <h2 className="text-white mb-1 fs-5 fs-sm-4 fs-md-3">Internship Registrations</h2>
              <p className="text-light mb-0 d-none d-md-block small">Manage internship registrations from website</p>
            </div>
            <div className='d-flex gap-1 w-100 w-sm-auto justify-content-sm-end'>
              <Button variant="outline-light" className="bg-transparent border-white text-white d-flex align-items-center" onClick={fetchKTUStudents} size="sm">
                <i className="bi bi-arrow-clockwise pe-1 pe-sm-2"></i>
                <span className="d-none d-sm-inline">Refresh</span>
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      <Row className="mb-2 mb-md-3 g-1 g-sm-2 g-md-3">
        <Col xs={6} sm={4}>
          <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">{students.length}</h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Total Registrations</small>
                </div>
                <i className="bi bi-people text-primary fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={4}>
          <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {students.filter(s => s.registrationStatus === 'pending').length}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Pending Registrations</small>
                </div>
                <i className="bi bi-clock-history text-warning fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col xs={6} sm={4}>
          <Card className="bg-dark text-white h-100" style={{border: 'none'}}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {new Set(students.map(s => s.college)).size}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Unique Colleges</small>
                </div>
                <i className="bi bi-building text-success fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="mb-2 mb-md-3 g-2">
        <Col xs={12} md={6} lg={5}>
          <InputGroup size="sm">
            <Form.Control
              type="text"
              placeholder="Search registrations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-dark text-white border-secondary"
              style={{fontSize: '0.875rem'}}
            />
            <Button variant="outline-secondary" className="border-secondary" size="sm">
              <i className="bi bi-search"></i>
            </Button>
          </InputGroup>
        </Col>
      </Row>

      <div className="d-block d-md-none">
        <Row>
          <Col>
            {filteredStudents.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-people fs-1 text-light opacity-50"></i>
                <h5 className="text-light mt-2 fs-6">No registrations found</h5>
              </div>
            ) : (
              <div>
                {filteredStudents.map((student) => (
                  <MobileStudentCard key={student.formId} student={student} />
                ))}
              </div>
            )}
          </Col>
        </Row>
      </div>

      <div className="d-none d-md-block">
        <Row>
          <Col>
            <Card className="bg-dark text-white" style={{border: 'none'}}>
              <Card.Body className="p-0">
                {filteredStudents.length === 0 ? (
                  <div className="text-center py-4">
                    <i className="bi bi-people display-1 text-light opacity-50"></i>
                    <h5 className="text-light mt-2">No registrations found</h5>
                  </div>
                ) : (
                  <div className="table-responsive" style={{maxHeight: 'calc(100vh - 300px)', overflowY: 'auto'}}>
                    <Table hover variant="dark" className="mb-0" style={{border: 'none', fontSize: '0.875rem'}}>
                      <thead style={{position: 'sticky', top: 0, zIndex: 1, background: '#212529'}}>
                        <tr>
                          <th className="border-secondary bg-dark py-2 small d-none d-lg-table-cell">Form ID</th>
                          <th className="border-secondary bg-dark py-2 small">Name / Reg No</th>
                          <th className="border-secondary bg-dark py-2 small d-none d-lg-table-cell">College</th>
                          <th className="border-secondary bg-dark py-2 small d-none d-sm-table-cell">Option</th>
                          <th className="border-secondary bg-dark py-2 small">Technology</th>
                          <th className="border-secondary bg-dark py-2 small">Status</th>
                          <th className="border-secondary bg-dark py-2 small" style={{width: '100px'}}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredStudents.map((student) => (
                          <DesktopTableRow key={student.formId} student={student} />
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </div>

      <Modal 
        show={showEditModal} 
        onHide={() => setShowEditModal(false)}
        centered
        contentClassName="bg-dark text-white"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
          <Modal.Title className="fs-6">
            <i className="bi bi-gear me-2"></i>
            Update Internship Details
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="bg-dark text-white">
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Status</Form.Label>
              <Form.Select
                className="bg-dark text-white border-secondary"
                value={editData.registrationStatus}
                onChange={(e) => setEditData({...editData, registrationStatus: e.target.value})}
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </Form.Select>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Fees</Form.Label>
              <Form.Control
                type="number"
                className="bg-dark text-white border-secondary"
                value={editData.fees}
                onChange={(e) => setEditData({...editData, fees: e.target.value})}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Course / Technology</Form.Label>
              <Form.Control
                type="text"
                className="bg-dark text-white border-secondary"
                value={editData.course}
                onChange={(e) => setEditData({...editData, course: e.target.value})}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Mode of Course</Form.Label>
              <Form.Select
                className="bg-dark text-white border-secondary"
                value={editData.modeOfCourse}
                onChange={(e) => setEditData({...editData, modeOfCourse: e.target.value})}
              >
                <option value="">Select Mode</option>
                <option value="Detailed">Detailed</option>
                <option value="Fastrack">Fastrack</option>
                <option value="Online">Online</option>
                <option value="Offline">Offline</option>
              </Form.Select>
            </Form.Group>
          </Form>

          <div className="d-flex justify-content-end gap-2 mt-4">
            <Button variant="secondary" size="sm" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </div>
        </Modal.Body>
      </Modal>

    </Container>
  );
};

export default KTUInternshipList;
