import React from 'react';
import { Row, Col, Form, Button, Card } from 'react-bootstrap';

const ProjectMembersTable = ({ groupMembers, handleMemberChange, addMember, removeMember, errors }) => {
  return (
    <div className="mb-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="fw-bold mb-0 text-white">
          <i className="bi bi-people me-2 text-primary"></i>Group Members
        </h5>
        <Button variant="outline-primary" size="sm" onClick={addMember}>
          <i className="bi bi-plus-lg me-1"></i>Add Member
        </Button>
      </div>

      {groupMembers.map((member, index) => (
        <Card key={index} className="bg-dark text-white border-secondary mb-3 p-3">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="mb-0 text-info fw-bold">
              {index === 0 ? "Team Leader / Member 1" : `Member ${index + 1}`}
            </h6>
            {groupMembers.length > 1 && (
              <Button variant="outline-danger" size="sm" onClick={() => removeMember(index)}>
                <i className="bi bi-trash"></i>
              </Button>
            )}
          </div>

          <Row className="g-3">
            <Col md={3}>
              <Form.Group>
                <Form.Label className="small text-muted">Full Name *</Form.Label>
                <Form.Control
                  type="text"
                  value={member.name || ''}
                  onChange={(e) => handleMemberChange(index, 'name', e.target.value)}
                  placeholder="Student Name"
                  isInvalid={!!errors[`memberName_${index}`]}
                  className="bg-dark text-white border-secondary form-control-sm"
                />
                <Form.Control.Feedback type="invalid">{errors[`memberName_${index}`]}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="small text-muted">Email (Optional)</Form.Label>
                <Form.Control
                  type="email"
                  value={member.email || ''}
                  onChange={(e) => handleMemberChange(index, 'email', e.target.value)}
                  placeholder="Email Address"
                  isInvalid={!!errors[`memberEmail_${index}`]}
                  className="bg-dark text-white border-secondary form-control-sm"
                />
                <Form.Control.Feedback type="invalid">{errors[`memberEmail_${index}`]}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="small text-muted">Phone *</Form.Label>
                <Form.Control
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={member.phone || ''}
                  onChange={(e) => handleMemberChange(index, 'phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit mobile"
                  isInvalid={!!errors[`memberPhone_${index}`]}
                  className="bg-dark text-white border-secondary form-control-sm"
                />
                <Form.Control.Feedback type="invalid">{errors[`memberPhone_${index}`]}</Form.Control.Feedback>
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Group>
                <Form.Label className="small text-muted">Register Number *</Form.Label>
                <Form.Control
                  type="text"
                  value={member.regNumber || ''}
                  onChange={(e) => handleMemberChange(index, 'regNumber', e.target.value)}
                  placeholder="Reg No"
                  isInvalid={!!errors[`memberRegno_${index}`]}
                  className="bg-dark text-white border-secondary form-control-sm"
                />
                <Form.Control.Feedback type="invalid">{errors[`memberRegno_${index}`]}</Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>
        </Card>
      ))}
    </div>
  );
};

export default ProjectMembersTable;
