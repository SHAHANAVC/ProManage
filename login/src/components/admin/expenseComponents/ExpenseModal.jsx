import React from "react";
import { Modal, Form, Row, Col, InputGroup, Button, Alert, Spinner } from "react-bootstrap";
import { PRESET_CATEGORIES } from "./expenseUtils";
import { useTheme } from "../../../context/ThemeContext";

const ExpenseModal = ({
  showModal,
  setShowModal,
  isEditing,
  formData,
  setFormData,
  formError,
  submitting,
  handleSubmitForm,
  handleCompanyChange,
  handlePaymentMethodChange,
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  return (
    <Modal
      show={showModal}
      onHide={() => setShowModal(false)}
      backdrop="static"
      centered
      className="expense-modal"
    >
      <Modal.Header closeButton closeVariant={isLight ? undefined : "white"} className={isLight ? "border-bottom" : "border-secondary"}>
        <Modal.Title className={`fs-5 fw-bold d-flex align-items-center gap-2 ${isLight ? "text-dark" : "text-white"}`}>
          <i
            className={`bi ${
              isEditing ? "bi-pencil-square text-primary" : "bi-plus-circle text-success"
            }`}
          ></i>
          {isEditing ? "Edit Operational Expense" : "Record Operational Expense"}
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmitForm}>
        <Modal.Body className="p-4">
          {formError && (
            <Alert variant="danger" className="py-2 small mb-3">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {formError}
            </Alert>
          )}

          <Row className="g-3">
            {/* Date */}
            <Col xs={12} sm={6}>
              <Form.Group>
                <Form.Label className="small text-muted">Expense Date *</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                />
              </Form.Group>
            </Col>

            {/* Company */}
            <Col xs={12} sm={6}>
              <Form.Group>
                <Form.Label className="small text-muted">Company / Institution *</Form.Label>
                <Form.Select
                  required
                  value={formData.company}
                  onChange={(e) => handleCompanyChange(e.target.value)}
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                >
                  <option value="trycode">TryCode</option>
                  <option value="nexus">Nexus</option>
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Category */}
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="small text-muted">Category *</Form.Label>
                <Form.Select
                  value={formData.category}
                  onChange={(e) =>
                    setFormData({ ...formData, category: e.target.value })
                  }
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                >
                  {PRESET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="Other">Other / Custom Category...</option>
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Custom Category input if "Other" */}
            {formData.category === "Other" && (
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small text-muted">Custom Category Name *</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. Annual Audit Fees, Event Sponsorship"
                    required
                    value={formData.customCategory}
                    onChange={(e) =>
                      setFormData({ ...formData, customCategory: e.target.value })
                    }
                    className={isLight ? "" : "bg-dark text-white border-secondary"}
                  />
                </Form.Group>
              </Col>
            )}

            {/* Amount */}
            <Col xs={12} sm={6}>
              <Form.Group>
                <Form.Label className="small text-muted">Amount (₹) *</Form.Label>
                <InputGroup>
                  <InputGroup.Text className={isLight ? "bg-light text-dark border-secondary border-opacity-25" : "bg-dark text-white border-secondary"}>
                    ₹
                  </InputGroup.Text>
                  <Form.Control
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) =>
                      setFormData({ ...formData, amount: e.target.value })
                    }
                    onWheel={(e) => e.target.blur()}
                    className={isLight ? "" : "bg-dark text-white border-secondary"}
                  />
                </InputGroup>
              </Form.Group>
            </Col>

            {/* Payment Mode: strictly Cash or GPay / UPI */}
            <Col xs={12} sm={6}>
              <Form.Group>
                <Form.Label className="small text-muted">Payment Mode *</Form.Label>
                <Form.Select
                  value={formData.paymentMethod}
                  onChange={(e) => handlePaymentMethodChange(e.target.value)}
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                >
                  <option value="cash">Cash</option>
                  <option value="gpay">GPay / UPI</option>
                </Form.Select>
              </Form.Group>
            </Col>

            {/* GPay Source Account Selection */}
            {formData.paymentMethod === "gpay" && (
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small text-muted">
                    Source Account <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={formData.gpayAccount}
                    onChange={(e) =>
                      setFormData({ ...formData, gpayAccount: e.target.value })
                    }
                    className={isLight ? "" : "bg-dark text-white border-secondary"}
                    required
                  >
                    <option value="nsib">NSIB (Nexus SIB)</option>
                    <option value="tsib">TSIB (TryCode SIB)</option>
                    <option value="other">Other Account (Specify)</option>
                  </Form.Select>
                </Form.Group>
              </Col>
            )}

            {/* Other Account Specification Input */}
            {formData.paymentMethod === "gpay" && formData.gpayAccount === "other" && (
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small text-muted">
                    Specify Account / Bank Name <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. Personal Account, Federal Bank, Canara Bank, Director A/c..."
                    required
                    value={formData.otherAccount}
                    onChange={(e) =>
                      setFormData({ ...formData, otherAccount: e.target.value })
                    }
                    className={isLight ? "" : "bg-dark text-white border-secondary"}
                  />
                  <Form.Text className="text-muted" style={{ fontSize: "0.75rem" }}>
                    Mention which bank account or UPI handle the payment was debited from.
                  </Form.Text>
                </Form.Group>
              </Col>
            )}

            {/* Remark */}
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="small text-muted">
                  Remark / Description (Optional)
                </Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  placeholder="Provide details, invoice reference or purpose..."
                  value={formData.remark}
                  onChange={(e) =>
                    setFormData({ ...formData, remark: e.target.value })
                  }
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer className={isLight ? "border-top" : "border-secondary"}>
          <Button
            variant="outline-secondary"
            onClick={() => setShowModal(false)}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            variant={isEditing ? "primary" : "success"}
            type="submit"
            disabled={submitting}
            className="d-flex align-items-center gap-2"
          >
            {submitting ? (
              <>
                <Spinner animation="border" size="sm" />
                Saving...
              </>
            ) : (
              <>
                <i className={`bi ${isEditing ? "bi-check2-circle" : "bi-plus-lg"}`}></i>
                {isEditing ? "Save Changes" : "Record Expense"}
              </>
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default ExpenseModal;
