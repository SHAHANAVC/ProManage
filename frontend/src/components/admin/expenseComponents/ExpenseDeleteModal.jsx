import React from "react";
import { Modal, Alert, Button, Spinner, Form} from "react-bootstrap";
import { formatINR } from "./expenseUtils";

const ExpenseDeleteModal = ({
  showDeleteModal,
  setShowDeleteModal,
  expenseToDelete,
  deleting,
  deleteReason,
  setDeleteReason,
  handleConfirmDelete,
}) => {
  return (
    <Modal
      show={showDeleteModal}
      onHide={() => setShowDeleteModal(false)}
      centered
      contentClassName="bg-dark text-white border-secondary"
    >
      <Modal.Header closeButton closeVariant="white" className="border-secondary">
        <Modal.Title className="fs-5 text-danger">
          <i className="bi bi-trash3 me-2"></i> Confirm Delete Expense
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="p-4">
        <p className="mb-2">
          Are you sure you want to delete this expense record of{" "}
          <strong className="text-white">
            {formatINR(expenseToDelete?.amount)}
          </strong>{" "}
          ({expenseToDelete?.category})?
        </p>
         <Form.Group className="mb-3">
          <Form.Label className="fw-semibold">
            Delete Reason <span className="text-danger">*</span>
          </Form.Label>

          <Form.Control
            as="textarea"
            rows={3}
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
            placeholder="Enter reason for deleting this expense..."
            className="bg-dark text-white border-secondary"
            disabled={deleting}
          />

          <Form.Text className="text-muted">
            Minimum 4 characters required.
          </Form.Text>
        </Form.Group>
        <Alert variant="warning" className="py-2 small mb-0">
          <i className="bi bi-shield-exclamation me-1"></i>
          This deletion will be logged in the SuperAdmin audit trail with your name and
          timestamp.
        </Alert>
      </Modal.Body>
      <Modal.Footer className="border-secondary">
        <Button
          variant="outline-secondary"
          onClick={() => setShowDeleteModal(false)}
          disabled={deleting}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={handleConfirmDelete}
          disabled={deleting || deleteReason.trim().length < 4}
        >
          {deleting ? (
            <>
              <Spinner animation="border" size="sm" className="me-1" />
              Deleting...
            </>
          ) : (
            "Yes, Delete"
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ExpenseDeleteModal;
