import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Button, Badge, Table, Accordion } from 'react-bootstrap';
import api from '../../api';

const StudentDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { student } = location.state || {};
  


  if (!student) {
    return (
      <Container fluid className="px-2 px-md-3 py-4">
        <Card className="bg-dark text-white">
          <Card.Body className="text-center py-5">
            <i className="bi bi-exclamation-triangle display-1 text-warning"></i>
            <h3 className="mt-3">Student Not Found</h3>
            <p className="text-light opacity-75">The requested student details could not be loaded.</p>
            <Button variant="primary" onClick={() => navigate('/admin/students')}>
              Back to Students
            </Button>
          </Card.Body>
        </Card>
      </Container>
    );
  }

  const isProject = student.category === 'project';

  return (
    <Container fluid className="px-2 px-md-3 py-3 bg-dark">
      {/* Header */}
      <Row className="mb-4">
        <Col>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
            <div>
              <Button 
                variant="outline-light" 
                onClick={() => navigate(-1)}
                className="mb-2 d-flex align-items-center gap-2"
                size="sm"
              >
                <i className="bi bi-arrow-left"></i>
                Back
              </Button>
              <h2 className="text-white mb-1">Student Details</h2>
              <p className="text-light mb-0">
                {isProject ? 'Project Student Information' : 'Internship Student Details'}
              </p>
            </div>
            <div className="d-flex gap-2">
              <Badge 
                bg={isProject ? 'warning' : 'primary'} 
                className="fs-6 px-3 py-2"
              >
                {isProject ? 'Project' : 'Internship'}
              </Badge>
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-4">
        <Col lg={isProject ? 12 : 8}>
  <Card className="bg-dark text-white h-100">
    <Card.Header className="border-secondary">
      <h5 className="mb-0">
        <i className="bi bi-person me-2"></i>
        Basic Information
      </h5>
    </Card.Header>
    <Card.Body>
      <Row className="g-3">
        <Col sm={6}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">Form ID</small>
            <div className="fw-bold text-info">{student.formId || student.groupNo}</div>
          </div>
        </Col>
        <Col sm={6}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">Name</small>
            <div className="fw-bold">{student.name || student.projectName}</div>
          </div>
        </Col>
        <Col sm={6}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">Institution</small>
            <div className="fw-bold text-uppercase">{student.institution}</div>
          </div>
        </Col>
        <Col sm={6}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">{student.college ? 'College' : 'Qualification'}</small>
            <div className="fw-bold">{student.college || student.qualification || 'N/A'}</div>
          </div>
        </Col>
        <Col sm={6}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">Work Status</small>
            <div className="fw-bold">
              {student.isDelivered ? (isProject ? 'Delivered' : 'Completed') : (student.projectStatus || 'Active')}
            </div>
          </div>
        </Col>
        <Col sm={6}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">Payment Status</small>
            <div className="fw-bold">{student.paymentStatus}</div>
          </div>
        </Col>
        <Col sm={6}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">Date of Joining</small>
            <div className="fw-bold">
              {student.dateOfJoining 
                ? (!isNaN(Date.parse(student.dateOfJoining)) 
                    ? new Date(student.dateOfJoining).toLocaleDateString('en-GB') 
                    : student.dateOfJoining.slice(0, 10)) 
                : 'N/A'}
            </div>
          </div>
        </Col>
        <Col sm={6}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">Fees</small>
            <div className="fw-bold text-success">₹{student.fees}</div>
          </div>
        </Col>
        <Col sm={12}>
          <div className="border-bottom border-secondary pb-2">
            <small className="text-light opacity-75">Assigned Staff / Team Lead</small>
            <div className="fw-bold mt-1 d-flex flex-wrap gap-2">
              {student.assignedStaff && student.assignedStaff.length > 0 ? (
                student.assignedStaff.map((s, idx) => {
                  const phone = s.staffPhone || s.staffId?.phone || s.staffId?.phoneNumber || "";
                  const role = s.staffRole || s.staffId?.role || "Staff";
                  return (
                    <Badge key={idx} bg={role === 'teamlead' ? 'warning' : 'info'} className="p-2 text-dark d-inline-flex align-items-center gap-1">
                      <i className={`bi ${role === 'teamlead' ? 'bi-person-badge-fill' : 'bi-person-fill'}`}></i>
                      <span>{s.staffName} ({role})</span>
                      {phone && (
                        <a href={`tel:${phone}`} className="text-dark text-decoration-underline ms-1 fw-bold">
                          📞 {phone}
                        </a>
                      )}
                    </Badge>
                  );
                })
              ) : (
                <span className="text-muted fst-italic">Unassigned</span>
              )}
            </div>
          </div>
        </Col>
      </Row>

      {/* Project Specific Details */}
      {isProject && (
        <>
          <hr className="border-secondary my-4" />
          <h6 className="mb-3 text-warning">
            <i className="bi bi-folder me-2"></i>
            Project Details
          </h6>
          <Row className="g-3">
            <Col sm={6}>
              <div className="border-bottom border-secondary pb-2">
                <small className="text-light opacity-75">Project Name</small>
                <div className="fw-bold">{student.projectName}</div>
              </div>
            </Col>
            <Col sm={6}>
              <div className="border-bottom border-secondary pb-2">
                <small className="text-light opacity-75">Technology</small>
                <div>
                  <Badge bg="info" className="text-dark">{student.technology}</Badge>
                </div>
              </div>
            </Col>

            {student.department && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Department</small>
                  <div className="fw-bold">{student.department}</div>
                </div>
              </Col>
            )}
            {student.modeOfCourse && (
              <Col xs={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Mode of course</small>
                  <div className="fw-bold mt-1 text-uppercase">{student.modeOfCourse}</div>
                </div>
              </Col>
            )}
            <Col sm={6}>
              <div className="border-bottom border-secondary pb-2">
                <small className="text-light opacity-75">Expected Delivery Date</small>
                <div className="fw-bold text-warning">
                  {student.expectedDeliveryDate 
                    ? (!isNaN(Date.parse(student.expectedDeliveryDate)) 
                        ? new Date(student.expectedDeliveryDate).toLocaleDateString('en-GB') 
                        : student.expectedDeliveryDate.slice(0, 10)) 
                    : 'Not Set'}
                </div>
              </div>
            </Col>
            {student.description && (
              <Col xs={12}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Description</small>
                  <div className="fw-bold mt-1">{student.description}</div>
                </div>
              </Col>
            )}
            {student.pcategory && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Project Category</small>
                  <div className="fw-bold mt-1 text-uppercase">{student.pcategory}</div>
                </div>
              </Col>
            )}
            {student.leaderName && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Leader Name</small>
                  <div className="fw-bold mt-1 text-uppercase">{student.leaderName}</div>
                </div>
              </Col>
            )}
            {student.additionalModules && (
              <Col xs={12}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Additional Modules</small>
                  <div className="fw-bold mt-1">{student.additionalModules}</div>
                </div>
              </Col>
            )}
          </Row>
        </>
      )}

      {/* Internship Specific Details */}
      {!isProject && (
        <>
          <hr className="border-secondary my-4" />
          <h6 className="mb-3 text-info">
            <i className="bi bi-briefcase me-2"></i>
            Internship Details
          </h6>
          <Row className="g-3">
            {student.course && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Course</small>
                  <div className="fw-bold">{student.course}</div>
                </div>
              </Col>
            )}
            {student.modeOfCourse && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Mode of Course</small>
                  <div className="fw-bold text-uppercase">{student.modeOfCourse}</div>
                </div>
              </Col>
            )}
            {student.qualification && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Qualification</small>
                  <div className="fw-bold">{student.qualification}</div>
                </div>
              </Col>
            )}
            {student.preferredDuration && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Duration</small>
                  <div className="fw-bold">{student.preferredDuration}</div>
                </div>
              </Col>
            )}
            {student.semester && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Semester</small>
                  <div className="fw-bold">{student.semester}</div>
                </div>
              </Col>
            )}
            {student.internshipOption && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Internship Option</small>
                  <div className="fw-bold">{student.internshipOption}</div>
                </div>
              </Col>
            )}
            {student.technologyPreferred && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Technology Preferred</small>
                  <div className="fw-bold">{student.technologyPreferred}</div>
                </div>
              </Col>
            )}
            {student.examRegistrationNumber && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Exam Reg Number</small>
                  <div className="fw-bold">{student.examRegistrationNumber}</div>
                </div>
              </Col>
            )}
            {(student.laptopAvailable === true || student.laptopAvailable === false) && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Laptop Available</small>
                  <div className="fw-bold">{student.laptopAvailable ? 'Yes' : 'No'}</div>
                </div>
              </Col>
            )}
            {student.preferredDate && (
              <Col sm={6}>
                <div className="border-bottom border-secondary pb-2">
                  <small className="text-light opacity-75">Preferred Date</small>
                  <div className="fw-bold">{new Date(student.preferredDate).toLocaleDateString()}</div>
                </div>
              </Col>
            )}
            {student.category === 'academic internship' && (
              <>
                <Col sm={6}>
                  <div className="border-bottom border-secondary pb-2">
                    <small className="text-light opacity-75">Student Count</small>
                    <div className="fw-bold">{student.studentCount || 'N/A'}</div>
                  </div>
                </Col>
                <Col sm={6}>
                  <div className="border-bottom border-secondary pb-2">
                    <small className="text-light opacity-75">Fees Per Head</small>
                    <div className="fw-bold">₹{student.feesPerHead || 0}</div>
                  </div>
                </Col>
              </>
            )}
          </Row>
        </>
      )}
    </Card.Body>
  </Card>
</Col>


        {/* Contact & Additional Information */}
        {/* <Col lg={4}>
         
          <Card className="bg-dark text-white mb-4">
            <Card.Header className="border-secondary">
              <h6 className="mb-0">
                <i className="bi bi-telephone me-2"></i>
                Contact Information
              </h6>
            </Card.Header>
            <Card.Body>
              <div className="d-flex flex-column gap-3">
                {student.email && (
                  <div className="d-flex align-items-center gap-3">
                    <div className="bg-primary rounded-circle d-flex align-items-center justify-content-center" style={{width: '35px', height: '35px'}}>
                      <i className="bi bi-envelope"></i>
                    </div>
                    <div>
                      <small className="text-light opacity-75">Email</small>
                      <div className="fw-bold">{student.email}</div>
                    </div>
                  </div>
                )}
                {student.phone && (
                  <div className="d-flex align-items-center gap-3">
                    <div className="bg-success rounded-circle d-flex align-items-center justify-content-center" style={{width: '35px', height: '35px'}}>
                      <i className="bi bi-phone"></i>
                    </div>
                    <div>
                      <small className="text-light opacity-75">Phone</small>
                      <div className="fw-bold">{student.phone}</div>
                    </div>
                  </div>
                )}
                {!isProject && student.address && (
                  <div className="d-flex align-items-start gap-3">
                    <div className="bg-warning rounded-circle d-flex align-items-center justify-content-center" style={{width: '35px', height: '35px'}}>
                      <i className="bi bi-geo-alt"></i>
                    </div>
                    <div>
                      <small className="text-light opacity-75">Address</small>
                      <div className="fw-bold small">{student.address}</div>
                      <div className="text-light opacity-75">
                        {student.city}, {student.district}, {student.state} - {student.pin}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Card.Body>
          </Card>

          {!isProject && (
            <Card className="bg-dark text-white">
              <Card.Header className="border-secondary">
                <h6 className="mb-0">
                  <i className="bi bi-person-badge me-2"></i>
                  Personal Information
                </h6>
              </Card.Header>
              <Card.Body>
                <Row className="g-2">
                  <Col sm={6}>
                    <small className="text-light opacity-75">Date of Birth</small>
                    <div className="fw-bold">{student.dob}</div>
                  </Col>
                  <Col sm={6}>
                    <small className="text-light opacity-75">Age</small>
                    <div className="fw-bold">{student.age} years</div>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          )}
        </Col> */}

        {/* Contact & Additional Information */}
{!isProject && (
  <Col lg={4}>
    {/* Contact Information */}
    <Card className="bg-dark text-white mb-4">
      <Card.Header className="border-secondary">
        <h6 className="mb-0">
          <i className="bi bi-telephone me-2"></i>
          Contact Information
        </h6>
      </Card.Header>
      <Card.Body>
        <div className="d-flex flex-column gap-3">
          {student.email && (
            <div className="d-flex align-items-center gap-3">
              <div className="bg-primary rounded-circle d-flex align-items-center justify-content-center" style={{width: '35px', height: '35px'}}>
                <i className="bi bi-envelope"></i>
              </div>
              <div>
                <small className="text-light opacity-75">Email</small>
                <div className="fw-bold">{student.email}</div>
              </div>
            </div>
          )}
          {student.phone && (
            <div className="d-flex align-items-center gap-3">
              <div className="bg-success rounded-circle d-flex align-items-center justify-content-center" style={{width: '35px', height: '35px'}}>
                <i className="bi bi-phone"></i>
              </div>
              <div>
                <small className="text-light opacity-75">Phone</small>
                <div className="fw-bold">{student.phone}</div>
              </div>
            </div>
          )}
          {student.address && (
            <div className="d-flex align-items-start gap-3">
              <div className="bg-warning rounded-circle d-flex align-items-center justify-content-center" style={{width: '35px', height: '35px'}}>
                <i className="bi bi-geo-alt"></i>
              </div>
              <div>
                <small className="text-light opacity-75">Address</small>
                <div className="fw-bold small">{student.address}</div>
                <div className="text-light opacity-75">
                  {student.city}, {student.district}, {student.state} - {student.pincode}
                </div>
              </div>
            </div>
          )}
        </div>
      </Card.Body>
    </Card>

    {/* Personal Information */}
    <Card className="bg-dark text-white">
      <Card.Header className="border-secondary">
        <h6 className="mb-0">
          <i className="bi bi-person-badge me-2"></i>
          Personal Information
        </h6>
      </Card.Header>
      <Card.Body>
        <Row className="g-2">
          <Col sm={6}>
            <small className="text-light opacity-75">Date of Birth</small>
            <div className="fw-bold">{new Date(student.dob).toLocaleDateString()}</div>
          </Col>
          <Col sm={6}>
            <small className="text-light opacity-75">Age</small>
            <div className="fw-bold">{student.age} years</div>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  </Col>
)}

      </Row>

      {/* Group / Batch Members Section */}
      {student.groupMembers && student.groupMembers.length > 0 && (
        <Row className="mt-4">
          <Col>
            <Card className="bg-dark text-white border-secondary">
              <Card.Header className="border-secondary d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                  <i className="bi bi-people-fill me-2 text-primary"></i>
                  {student.category === 'academic internship' ? 'Enrolled Students in this Batch' : 'Group Members'}
                </h5>
                <Badge bg="primary" pill>
                  {student.groupMembers.length} Student{student.groupMembers.length > 1 ? 's' : ''}
                </Badge>
              </Card.Header>
              <Card.Body className="p-0">
                <div className="table-responsive">
                  <Table hover variant="dark" className="mb-0">
                    <thead>
                      <tr>
                        <th style={{borderColor: 'rgba(255,255,255,0.1)'}}>Name</th>
                        <th style={{borderColor: 'rgba(255,255,255,0.1)'}}>Email</th>
                        <th style={{borderColor: 'rgba(255,255,255,0.1)'}}>Phone</th>
                        <th style={{borderColor: 'rgba(255,255,255,0.1)'}}>Registration Number</th>
                      </tr>
                    </thead>
                    <tbody>
                      {student.groupMembers.map((member, index) => (
                        <tr key={index}>
                          <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>
                            <div className="d-flex align-items-center">
                              <div 
                                className="rounded-circle d-flex align-items-center justify-content-center me-2"
                                style={{ 
                                  width: '30px', 
                                  height: '30px', 
                                  background: 'rgba(255,255,255,0.1)',
                                  fontSize: '0.7rem'
                                }}
                              >
                                <i className="bi bi-person"></i>
                              </div>
                              {member.name}
                            </div>
                          </td>
                          <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>{member.email}</td>
                          <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>{member.phone}</td>
                          <td style={{borderColor: 'rgba(255,255,255,0.1)'}}>{member.regNumber || 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
      {/* Progress History Section (Student & Staff Accordion) */}
      <Row className="mt-4">
        <Col>
          <Card className="bg-dark text-white border-secondary">
            <Card.Header className="border-secondary d-flex justify-content-between align-items-center">
              <h5 className="mb-0">
                <i className="bi bi-clock-history me-2"></i>
                Progress & Status History
              </h5>
              <div className="d-flex align-items-center gap-2">
                <Badge bg="info">
                  Student: {student.progressHistory ? student.progressHistory.length : 0}
                </Badge>
                <Badge bg="warning" text="dark">
                  Staff: {student.staffProgressHistory ? student.staffProgressHistory.length : 0}
                </Badge>
              </div>
            </Card.Header>
            <Card.Body className="p-2">
              <Accordion className="custom-dark-accordion">
                {/* Student Progress History */}
                <Accordion.Item eventKey="0" className="bg-dark text-white border-secondary mb-2">
                  <Accordion.Header>
                    <div className="d-flex justify-content-between align-items-center w-100 me-2">
                      <span className="fw-semibold text-info">
                        <i className="bi bi-person me-2"></i>Student Progress History
                      </span>
                      <div className="d-flex align-items-center gap-2 me-2">
                        <Badge bg={student.completionPercentage === 100 ? "success" : "warning"} className="text-dark fw-bold">
                          {student.completionPercentage || 0}%
                        </Badge>
                        <Badge bg="info">
                          {student.progressHistory ? student.progressHistory.length : 0} Update(s)
                        </Badge>
                      </div>
                    </div>
                  </Accordion.Header>
                  <Accordion.Body className="p-0 bg-dark text-white">
                    {!student.progressHistory || student.progressHistory.length === 0 ? (
                      <div className="text-center py-4 text-light opacity-75">
                        <i className="bi bi-info-circle fs-4 d-block mb-2 opacity-50"></i>
                        No student progress updates recorded yet.
                      </div>
                    ) : (
                      <div className="table-responsive">
                        <Table hover variant="dark" className="mb-0" style={{ tableLayout: 'fixed', width: '100%' }}>
                          <thead>
                            <tr>
                              <th style={{borderColor: 'rgba(255,255,255,0.1)', width: '150px'}}>Date & Time</th>
                              <th style={{borderColor: 'rgba(255,255,255,0.1)', width: '85px', textAlign: 'center'}}>Progress</th>
                              <th style={{borderColor: 'rgba(255,255,255,0.1)'}}>Update Message</th>
                              <th style={{borderColor: 'rgba(255,255,255,0.1)', width: '120px'}}>Updated By</th>
                            </tr>
                          </thead>
                          <tbody>
                            {student.progressHistory.slice().reverse().map((history, index) => (
                              <tr key={index}>
                                <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="text-nowrap">
                                  {new Date(history.updatedAt || history.date).toLocaleString()}
                                </td>
                                <td style={{borderColor: 'rgba(255,255,255,0.1)', textAlign: 'center'}}>
                                  <Badge bg={history.percentage === 100 ? "success" : "warning"}>
                                    {history.percentage}%
                                  </Badge>
                                </td>
                                <td style={{borderColor: 'rgba(255,255,255,0.1)', wordBreak: 'break-word', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', lineHeight: '1.4'}}>
                                  {history.message}
                                </td>
                                <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="text-nowrap">
                                  <span className="text-info">{history.updatedBy || "Student"}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                    )}
                  </Accordion.Body>
                </Accordion.Item>

                {/* Staff Progress History */}
                <Accordion.Item eventKey="1" className="bg-dark text-white border-secondary">
                  <Accordion.Header>
                    <div className="d-flex justify-content-between align-items-center w-100 me-2">
                      <span className="fw-semibold text-warning">
                        <i className="bi bi-person-workspace me-2"></i>Staff Progress History
                      </span>
                      <div className="d-flex align-items-center gap-2 me-2">
                        <Badge bg={student.staffCompletionPercentage === 100 ? "success" : "info"} className="text-dark fw-bold">
                          {student.staffCompletionPercentage || 0}%
                        </Badge>
                        <Badge bg="warning" text="dark">
                          {student.staffProgressHistory ? student.staffProgressHistory.length : 0} Update(s)
                        </Badge>
                      </div>
                    </div>
                  </Accordion.Header>
                  <Accordion.Body className="p-0 bg-dark text-white">
                    {!student.staffProgressHistory || student.staffProgressHistory.length === 0 ? (
                      <div className="text-center py-4 text-light opacity-75">
                        <i className="bi bi-info-circle fs-4 d-block mb-2 opacity-50"></i>
                        No staff progress updates recorded yet.
                      </div>
                    ) : (
                      <div className="table-responsive">
                        <Table hover variant="dark" className="mb-0" style={{ tableLayout: 'fixed', width: '100%' }}>
                          <thead>
                            <tr>
                              <th style={{borderColor: 'rgba(255,255,255,0.1)', width: '150px'}}>Date & Time</th>
                              <th style={{borderColor: 'rgba(255,255,255,0.1)', width: '85px', textAlign: 'center'}}>Progress</th>
                              <th style={{borderColor: 'rgba(255,255,255,0.1)'}}>Update Message</th>
                              <th style={{borderColor: 'rgba(255,255,255,0.1)', width: '120px'}}>Updated By</th>
                            </tr>
                          </thead>
                          <tbody>
                            {student.staffProgressHistory.slice().reverse().map((history, index) => (
                              <tr key={index}>
                                <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="text-nowrap">
                                  {new Date(history.updatedAt || history.date).toLocaleString()}
                                </td>
                                <td style={{borderColor: 'rgba(255,255,255,0.1)', textAlign: 'center'}}>
                                  <Badge bg={history.percentage === 100 ? "success" : "info"}>
                                    {history.percentage}%
                                  </Badge>
                                </td>
                                <td style={{borderColor: 'rgba(255,255,255,0.1)', wordBreak: 'break-word', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', lineHeight: '1.4'}}>
                                  {history.message}
                                </td>
                                <td style={{borderColor: 'rgba(255,255,255,0.1)'}} className="text-nowrap">
                                  <span className="text-warning">{history.updatedBy || "Staff"}</span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                    )}
                  </Accordion.Body>
                </Accordion.Item>
              </Accordion>
            </Card.Body>
          </Card>
        </Col>
      </Row>


    </Container>
  );
};

export default StudentDetails;