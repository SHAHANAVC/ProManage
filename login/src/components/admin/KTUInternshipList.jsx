import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Table, Form, InputGroup, Modal, Badge, ProgressBar, Accordion } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api, { fetcher } from '../../api';
import useSWR from 'swr';

const KTUInternshipList = () => {
  const { data, mutate } = useSWR('/ktu/registrations', fetcher);
  const students = data?.registrations || [];
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedStudentForDetails, setSelectedStudentForDetails] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editData, setEditData] = useState({
    registrationStatus: 'pending',
    fees: 0,
    course: '',
    modeOfCourse: ''
  });
  const navigate = useNavigate();

  const fetchKTUStudents = () => mutate();

  const filteredStudents = students.filter(student => {
    const searchMatch = student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.college?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.examRegistrationNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.technologyPreferred?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.internshipOption?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.formId?.toLowerCase().includes(searchTerm.toLowerCase());
      
    return searchMatch;
  });

  const handleViewDetails = (student) => {
    setSelectedStudentForDetails(student);
    setShowDetailsModal(true);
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
          <div className="d-flex align-items-center flex-grow-1 me-2" style={{minWidth: 0}}>
            <div 
              className="rounded-circle d-flex align-items-center justify-content-center me-2 flex-shrink-0"
              style={{ width: '36px', height: '36px', background: 'rgba(255,255,255,0.1)', fontSize: '0.875rem' }}
            >
              <i className="bi bi-person-fill"></i>
            </div>
            <div className="flex-grow-1" style={{minWidth: 0}}>
              <h6 className="mb-0 fw-bold text-truncate small capitalize">{student.name}</h6>
              <small className="text-light opacity-75 text-truncate d-block" style={{fontSize: '0.7rem'}}>
                {student.formId} | Reg No: {student.examRegistrationNumber || 'N/A'}
              </small>
            </div>
          </div>
          <span className="badge bg-info flex-shrink-0" style={{fontSize: '0.65rem'}}>
            {student.internshipOption || 'N/A'}
          </span>
        </div>

        <div className="mb-2">
          <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Technology:</small>
          <div className="fw-bold text-truncate" style={{fontSize: '0.8rem'}}>{student.technologyPreferred || student.course || 'N/A'}</div>
        </div>

        <div className="row g-1 mb-2 mx-0">
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>College</small>
            <div className="text-truncate capitalize" style={{fontSize: '0.75rem'}}>{student.college || 'N/A'}</div>
          </Col>
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{fontSize: '0.7rem'}}>Contact</small>
            <div className="text-truncate" style={{fontSize: '0.75rem'}}>{student.phone || student.phoneNumber || 'N/A'}</div>
          </Col>
        </div>
      </Card.Body>
    </Card>
  );

  const DesktopTableRow = ({ student }) => (
    <tr className="align-middle cursor-pointer" style={{ cursor: 'pointer' }} onClick={() => handleViewDetails(student)}>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
        <code className="small">{student.formId}</code>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)', maxWidth: '220px'}}>
        <div className="d-flex align-items-center">
          <div className="rounded-circle d-flex align-items-center justify-content-center me-2 me-md-3 flex-shrink-0" style={{ width: '36px', height: '36px', background: 'rgba(255,255,255,0.1)', fontSize: '0.875rem' }}>
            <i className="bi bi-person-fill"></i>
          </div>
          <div className="min-w-0" style={{maxWidth: '180px'}}>
            <div className="fw-bold text-truncate small capitalize" title={student.name || ""}>{student.name}</div>
            <small className="text-light opacity-75 d-none d-md-block text-truncate" style={{fontSize: '0.7rem'}} title={student.examRegistrationNumber || student.regNumber || 'N/A'}>
              {student.examRegistrationNumber || student.regNumber || 'N/A'}
            </small>
          </div>
        </div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-lg-table-cell">
        <div className="text-truncate capitalize" style={{maxWidth: '140px'}} title={student.college || 'N/A'}>{student.college || 'N/A'}</div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-sm-table-cell">
        <span className="badge bg-info small">{student.internshipOption || 'N/A'}</span>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
        <div className="text-truncate small" style={{maxWidth: '140px'}}>{student.technologyPreferred || student.course || 'N/A'}</div>
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-md-table-cell">
        <div className="small text-truncate" style={{maxWidth: '140px'}}>{student.phone || student.phoneNumber || 'N/A'}</div>
        {student.email && <small className="text-light opacity-75 d-block text-truncate" style={{fontSize: '0.7rem', maxWidth: '140px'}}>{student.email}</small>}
      </td>
      <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="d-none d-xl-table-cell">
        <div className="text-truncate small capitalize" style={{maxWidth: '120px'}}>{student.department || 'N/A'}</div>
      </td>
    </tr>
  );

  return (
    <Container fluid className="py-2">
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
                    {new Set(students.map(s => s.college).filter(Boolean)).size}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Unique Colleges</small>
                </div>
                <i className="bi bi-building text-success fs-6 fs-sm-5 fs-md-4"></i>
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
                    {new Set(students.map(s => s.technologyPreferred).filter(Boolean)).size}
                  </h4>
                  <small className="text-light" style={{fontSize: '0.75rem'}}>Technologies</small>
                </div>
                <i className="bi bi-cpu text-info fs-6 fs-sm-5 fs-md-4"></i>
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
            {searchTerm && (
              <Button variant="outline-secondary" size="sm" className="border-secondary" onClick={() => setSearchTerm('')}>
                <i className="bi bi-x"></i>
              </Button>
            )}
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
                  <div className="table-responsive">
                    <Table hover variant="dark" className="mb-0" style={{border: 'none', fontSize: '0.875rem'}}>
                      <thead style={{position: 'sticky', top: 0, zIndex: 1}} className="table-dark">
                        <tr>
                          <th className="border-secondary py-2 small d-none d-lg-table-cell">Form ID</th>
                          <th className="border-secondary py-2 small">Name / Reg No</th>
                          <th className="border-secondary py-2 small d-none d-lg-table-cell">College</th>
                          <th className="border-secondary py-2 small d-none d-sm-table-cell">Option</th>
                          <th className="border-secondary py-2 small">Technology</th>
                          <th className="border-secondary py-2 small d-none d-md-table-cell">Contact</th>
                          <th className="border-secondary py-2 small d-none d-xl-table-cell">Department</th>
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

      {/* Student Details Modal */}
      <Modal
        show={showDetailsModal}
        onHide={() => {
          setShowDetailsModal(false);
          setSelectedStudentForDetails(null);
        }}
        size="xl"
        centered
        scrollable
        contentClassName="bg-dark text-white border-secondary"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-3">
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Modal.Title className="fs-5 fw-bold text-white mb-0 d-flex align-items-center gap-2">
              <i className="bi bi-person-badge text-primary"></i>
              KTU / Internship Student Details
            </Modal.Title>
            {selectedStudentForDetails?.formId && (
              <Badge bg="secondary" className="px-2 py-1 font-monospace" style={{ fontSize: '0.75rem' }}>
                {selectedStudentForDetails.formId}
              </Badge>
            )}
            <Badge bg={selectedStudentForDetails?.institution === 'nexus' ? 'info' : 'primary'} className="text-uppercase" style={{ fontSize: '0.7rem' }}>
              {selectedStudentForDetails?.institution}
            </Badge>
            <Badge bg="info" text="dark" className="text-capitalize" style={{ fontSize: '0.7rem' }}>
              {selectedStudentForDetails?.internshipOption || selectedStudentForDetails?.category || 'Internship'}
            </Badge>
            <Badge bg={selectedStudentForDetails?.registrationStatus === 'approved' ? 'success' : selectedStudentForDetails?.registrationStatus === 'rejected' ? 'danger' : 'warning'} text={selectedStudentForDetails?.registrationStatus === 'pending' ? 'dark' : 'white'} className="text-capitalize" style={{ fontSize: '0.7rem' }}>
              {selectedStudentForDetails?.registrationStatus || 'pending'}
            </Badge>
          </div>
        </Modal.Header>

        <Modal.Body className="bg-dark text-white p-3 p-md-4">
          {selectedStudentForDetails && (
            <div className="d-flex flex-column gap-4">
              {/* Hero Banner */}
              <div 
                className="p-3 rounded border border-secondary border-opacity-50"
                style={{ background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.8), rgba(15, 23, 42, 0.95))' }}
              >
                <Row className="align-items-center g-3">
                  <Col md={8}>
                    <h4 className="fw-bold text-white mb-1">
                      {selectedStudentForDetails.name || 'N/A'}
                    </h4>
                    <div className="d-flex flex-wrap align-items-center gap-3 mt-2 text-light opacity-90 small">
                      <span className="d-flex align-items-center gap-1 text-warning fw-semibold">
                        <i className="bi bi-building"></i>
                        {selectedStudentForDetails.college || selectedStudentForDetails.qualification || 'College Not Specified'}
                      </span>
                      {selectedStudentForDetails.department && (
                        <span className="d-flex align-items-center gap-1 text-info">
                          <i className="bi bi-diagram-3"></i>
                          {selectedStudentForDetails.department}
                        </span>
                      )}
                      {(selectedStudentForDetails.course || selectedStudentForDetails.technologyPreferred) && (
                        <span className="badge bg-primary text-white">
                          <i className="bi bi-cpu me-1"></i>
                          {selectedStudentForDetails.course || selectedStudentForDetails.technologyPreferred}
                        </span>
                      )}
                      {selectedStudentForDetails.semester && (
                        <span className="badge bg-secondary">
                          Sem: {selectedStudentForDetails.semester}
                        </span>
                      )}
                    </div>
                  </Col>
                  <Col md={4} className="text-md-end">
                    <div className="d-flex flex-column align-items-md-end gap-1">
                      <span className="text-secondary small">Completion Progress</span>
                      <div className="d-flex align-items-center gap-2">
                        <ProgressBar 
                          now={selectedStudentForDetails.completionPercentage || 0} 
                          variant={selectedStudentForDetails.completionPercentage === 100 ? "success" : "primary"} 
                          style={{ width: '120px', height: '8px', borderRadius: '4px' }}
                        />
                        <span className="fw-bold text-success fs-6">{selectedStudentForDetails.completionPercentage || 0}%</span>
                      </div>
                    </div>
                  </Col>
                </Row>
              </div>

              {/* Basic Academic Info */}
              <Row className="g-2.5">
                <Col sm={6} md={3}>
                  <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>College</small>
                    <span className="fw-bold text-white d-block text-wrap-break" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-building text-warning me-1"></i>
                      {selectedStudentForDetails.college || selectedStudentForDetails.qualification || 'N/A'}
                    </span>
                  </div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Course / Stream</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-mortarboard text-info me-1"></i>
                      {selectedStudentForDetails.course || selectedStudentForDetails.technologyPreferred || 'N/A'}
                    </span>
                  </div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Exam Reg No</small>
                    <span className="fw-bold text-info d-block font-monospace" style={{ fontSize: '0.85rem' }}>
                      {selectedStudentForDetails.examRegistrationNumber || 'N/A'}
                    </span>
                  </div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Date of Joining</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.85rem' }}>
                      <i className="bi bi-calendar-check text-success me-1"></i>
                      {selectedStudentForDetails.dateOfJoining 
                        ? new Date(selectedStudentForDetails.dateOfJoining).toLocaleDateString('en-GB')
                        : (selectedStudentForDetails.createdAt ? new Date(selectedStudentForDetails.createdAt).toLocaleDateString('en-GB') : 'N/A')}
                    </span>
                  </div>
                </Col>

                <Col sm={6} md={3}>
                  <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Fees</small>
                    <span className="fw-bold text-success d-block" style={{ fontSize: '0.9rem' }}>
                      ₹{selectedStudentForDetails.fees || 0}
                    </span>
                  </div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Phone</small>
                    <div className="fw-bold text-white d-block" style={{ fontSize: '0.85rem' }}>
                      {selectedStudentForDetails.phone ? (
                        <a href={`tel:${selectedStudentForDetails.phone}`} className="text-warning text-decoration-none">
                          <i className="bi bi-telephone-fill me-1"></i>{selectedStudentForDetails.phone}
                        </a>
                      ) : <span className="text-secondary fst-italic">No phone</span>}
                    </div>
                  </div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Email</small>
                    <div className="fw-bold text-white d-block text-truncate" style={{ fontSize: '0.85rem' }}>
                      {selectedStudentForDetails.email ? (
                        <a href={`mailto:${selectedStudentForDetails.email}`} className="text-info text-decoration-none">
                          {selectedStudentForDetails.email}
                        </a>
                      ) : <span className="text-secondary fst-italic">N/A</span>}
                    </div>
                  </div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="p-2.5 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-30 h-100">
                    <small className="text-light opacity-60 d-block mb-1" style={{ fontSize: '0.72rem' }}>Laptop Available</small>
                    <span className="fw-bold text-white d-block" style={{ fontSize: '0.85rem' }}>
                      {selectedStudentForDetails.laptopAvailable ? 'Yes' : 'No'}
                    </span>
                  </div>
                </Col>
              </Row>
            </div>
          )}
        </Modal.Body>

        <Modal.Footer className="border-secondary d-flex justify-content-between">
          <Button 
            variant="secondary" 
            size="sm" 
            onClick={() => {
              setShowDetailsModal(false);
              setSelectedStudentForDetails(null);
            }}
          >
            Close
          </Button>
          <Button 
            variant="primary" 
            size="sm" 
            onClick={() => {
              const s = selectedStudentForDetails;
              setShowDetailsModal(false);
              handleEditClick(s);
            }}
          >
            <i className="bi bi-pencil me-1"></i>
            Edit Status
          </Button>
        </Modal.Footer>
      </Modal>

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
