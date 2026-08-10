import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';

const ProjectBasicInfo = ({ formData, handleChange, errors }) => {
  return (
    <Row className="g-3 mb-4">
      <Col md={6}>
        <Form.Group>
          <Form.Label className="fw-semibold">Institution <span className="text-danger">*</span></Form.Label>
          <Form.Select
            name="institution"
            value={formData.institution || ''}
            onChange={handleChange}
            isInvalid={!!errors.institution}
            className="bg-dark text-white border-secondary"
          >
            <option value="">Select Institution</option>
            <option value="trycode">Trycode Innovations</option>
            <option value="nexus">Nexus</option>
          </Form.Select>
          <Form.Control.Feedback type="invalid">{errors.institution}</Form.Control.Feedback>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="fw-semibold">College / University <span className="text-danger">*</span></Form.Label>
          <Form.Control
            type="text"
            name="college"
            value={formData.college || ''}
            onChange={handleChange}
            placeholder="Enter college name"
            isInvalid={!!errors.college}
            className="bg-dark text-white border-secondary"
          />
          <Form.Control.Feedback type="invalid">{errors.college}</Form.Control.Feedback>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="fw-semibold">Project Title / Name <span className="text-danger">*</span></Form.Label>
          <Form.Control
            type="text"
            name="projectName"
            value={formData.projectName || ''}
            onChange={handleChange}
            placeholder="Enter project title"
            isInvalid={!!errors.projectName}
            className="bg-dark text-white border-secondary"
          />
          <Form.Control.Feedback type="invalid">{errors.projectName}</Form.Control.Feedback>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="fw-semibold">Technology Stack <span className="text-danger">*</span></Form.Label>
          <Form.Control
            type="text"
            name="technology"
            value={formData.technology || ''}
            onChange={handleChange}
            placeholder="e.g. Python, MERN, IoT, React Native"
            isInvalid={!!errors.technology}
            className="bg-dark text-white border-secondary"
          />
          <Form.Control.Feedback type="invalid">{errors.technology}</Form.Control.Feedback>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="fw-semibold">Department <span className="text-danger">*</span></Form.Label>
          <Form.Control
            type="text"
            name="department"
            value={formData.department || ''}
            onChange={handleChange}
            placeholder="e.g. CSE, ECE, EEE, BCA"
            isInvalid={!!errors.department}
            className="bg-dark text-white border-secondary"
          />
          <Form.Control.Feedback type="invalid">{errors.department}</Form.Control.Feedback>
        </Form.Group>
      </Col>

      <Col md={6}>
        <Form.Group>
          <Form.Label className="fw-semibold">Mode of Course <span className="text-danger">*</span></Form.Label>
          <Form.Select
            name="modeOfCourse"
            value={formData.modeOfCourse || ''}
            onChange={handleChange}
            isInvalid={!!errors.modeOfCourse}
            className="bg-dark text-white border-secondary"
          >
            <option value="">Select Mode</option>
            <option value="offline">Offline</option>
            <option value="online">Online</option>
            <option value="hybrid">Hybrid</option>
          </Form.Select>
          <Form.Control.Feedback type="invalid">{errors.modeOfCourse}</Form.Control.Feedback>
        </Form.Group>
      </Col>
    </Row>
  );
};

export default ProjectBasicInfo;
