import React from "react";
import { Modal, Button, Badge, Row, Col, Card } from "react-bootstrap";
import { formatINR, formatPaymentMethod } from "./expenseUtils";
import { formatISTDateTime, formatISTDate } from "../../../utils/dateUtils";
import { useTheme } from "../../../context/ThemeContext";

const ExpenseDetailModal = ({
  show,
  onHide,
  expense,
  canModify,
  onEdit,
  onDelete,
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  if (!expense) return null;

  const isTrycode = expense.company?.toLowerCase() === "trycode";

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      size="lg"
      className="expense-detail-modal"
      contentClassName={isLight ? "bg-white text-dark shadow" : "bg-dark text-white border-secondary shadow"}
    >
      <Modal.Header
        closeButton
        closeVariant={isLight ? undefined : "white"}
        className={isLight ? "border-bottom py-2.5 px-3" : "border-secondary py-2.5 px-3"}
      >
        <Modal.Title className="fs-6 fw-bold d-flex align-items-center gap-2">
          <i className="bi bi-receipt text-danger fs-5"></i>
          <span>Operational Expense Details</span>
          <Badge bg={isTrycode ? "success" : "info"} className="text-uppercase ms-1 px-2 py-1" style={{ fontSize: "0.7rem" }}>
            {expense.company}
          </Badge>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-3 p-md-4">
        {/* Top Summary Banner */}
        <Card
          className="border-0 mb-3 shadow-sm"
          style={{
            background: isLight
              ? "linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(248, 250, 252, 1) 100%)"
              : "linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(15, 23, 42, 0.85) 100%)",
            border: isLight ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: "12px",
          }}
        >
          <Card.Body className="p-3">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
              <div>
                <small className="text-danger fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                  <i className="bi bi-arrow-up-right-circle"></i> Expense Amount
                </small>
                <h3 className="fw-bold text-danger mb-0 mt-1" style={{ fontSize: "1.75rem" }}>
                  - {formatINR(expense.amount)}
                </h3>
              </div>
              <div className="d-flex flex-wrap gap-1.5 align-items-center">
                <Badge bg="secondary" className="px-2.5 py-1.5 fw-medium" style={{ fontSize: "0.8rem" }}>
                  <i className="bi bi-tag me-1"></i>
                  {expense.category}
                </Badge>
                <Badge bg={isTrycode ? "success" : "info"} className="px-2.5 py-1.5 text-uppercase fw-medium" style={{ fontSize: "0.8rem" }}>
                  {expense.company}
                </Badge>
              </div>
            </div>
          </Card.Body>
        </Card>

        {/* Structured Details Grid */}
        <Row className="g-2.5 mb-3">
          <Col xs={12} sm={6}>
            <div
              className="p-2.5 rounded h-100"
              style={{
                background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.5)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "10px",
              }}
            >
              <small className={isLight ? "text-secondary d-block mb-1" : "text-light opacity-75 d-block mb-1"} style={{ fontSize: "0.72rem" }}>
                <i className="bi bi-calendar3 me-1 text-primary"></i> Transaction Date
              </small>
              <div className="fw-semibold" style={{ fontSize: "0.9rem" }}>
                {formatISTDate(expense.date, {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </div>
              {expense.createdAt && (
                <small className={isLight ? "text-muted d-block mt-1" : "text-light opacity-50 d-block mt-1"} style={{ fontSize: "0.72rem" }}>
                  Logged: {formatISTDateTime(expense.createdAt, expense._id || expense.id)}
                </small>
              )}
            </div>
          </Col>

          <Col xs={12} sm={6}>
            <div
              className="p-2.5 rounded h-100"
              style={{
                background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.5)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "10px",
              }}
            >
              <small className={isLight ? "text-secondary d-block mb-1" : "text-light opacity-75 d-block mb-1"} style={{ fontSize: "0.72rem" }}>
                <i className="bi bi-credit-card me-1 text-success"></i> Payment Mode
              </small>
              <div className="fw-semibold d-flex align-items-center gap-1.5" style={{ fontSize: "0.9rem" }}>
                <Badge bg="dark" className="border border-secondary text-uppercase px-2 py-1">
                  {expense.paymentMethod}
                </Badge>
                {expense.paymentMethod === "gpay" && expense.gpayAccount && (
                  <Badge
                    bg={
                      expense.gpayAccount === "nsib"
                        ? "info"
                        : expense.gpayAccount === "tsib"
                        ? "success"
                        : "secondary"
                    }
                    className={
                      expense.gpayAccount === "nsib" || expense.gpayAccount === "tsib"
                        ? "text-dark fw-semibold"
                        : "text-white fw-semibold"
                    }
                    style={{ fontSize: "0.75rem" }}
                  >
                    {expense.gpayAccount === "other"
                      ? expense.otherAccount
                        ? `Other: ${expense.otherAccount}`
                        : "Other A/C"
                      : expense.gpayAccount.toUpperCase()}
                  </Badge>
                )}
              </div>
            </div>
          </Col>

          <Col xs={12} sm={6}>
            <div
              className="p-2.5 rounded h-100"
              style={{
                background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.5)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "10px",
              }}
            >
              <small className={isLight ? "text-secondary d-block mb-1" : "text-light opacity-75 d-block mb-1"} style={{ fontSize: "0.72rem" }}>
                <i className="bi bi-person-circle me-1 text-info"></i> Recorded By
              </small>
              <div className="fw-semibold" style={{ fontSize: "0.9rem" }}>
                {expense.createdByName || "Staff"}
              </div>
              <small className={isLight ? "text-muted d-block" : "text-light opacity-50 d-block"} style={{ fontSize: "0.72rem" }}>
                Role: {expense.createdByRole || "N/A"}
                {expense.createdByEmail && ` • ${expense.createdByEmail}`}
              </small>
            </div>
          </Col>

          <Col xs={12} sm={6}>
            <div
              className="p-2.5 rounded h-100"
              style={{
                background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.5)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "10px",
              }}
            >
              <small className={isLight ? "text-secondary d-block mb-1" : "text-light opacity-75 d-block mb-1"} style={{ fontSize: "0.72rem" }}>
                <i className="bi bi-hash me-1 text-warning"></i> Reference / ID
              </small>
              <div className="fw-semibold text-truncate" style={{ fontSize: "0.85rem" }} title={expense._id}>
                {expense._id || "N/A"}
              </div>
            </div>
          </Col>
        </Row>

        {/* Detailed Explanation / Remarks Card */}
        <div
          className="p-3 rounded mb-2"
          style={{
            background: isLight ? "rgba(13, 202, 240, 0.06)" : "rgba(13, 202, 240, 0.08)",
            border: "1px solid rgba(13, 202, 240, 0.25)",
            borderRadius: "10px",
          }}
        >
          <div className="d-flex align-items-center gap-1.5 text-info fw-bold mb-2" style={{ fontSize: "0.85rem" }}>
            <i className="bi bi-chat-left-text-fill"></i>
            <span>Expense Explanation & Remarks</span>
          </div>
          <p
            className="mb-0"
            style={{
              fontSize: "0.88rem",
              lineHeight: "1.5",
              whiteSpace: "pre-wrap",
              color: isLight ? "#1e293b" : "#f1f5f9",
            }}
          >
            {expense.remark && expense.remark.trim()
              ? expense.remark
              : "No specific remark or explanation recorded for this expense."}
          </p>
        </div>
      </Modal.Body>

      <Modal.Footer
        className={isLight ? "border-top py-2 px-3 d-flex justify-content-between" : "border-secondary py-2 px-3 d-flex justify-content-between"}
      >
        <div className="d-flex gap-1.5">
          {canModify && onEdit && (
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => {
                onHide();
                onEdit(expense);
              }}
              className="d-flex align-items-center gap-1"
              style={{ fontSize: "0.82rem", borderRadius: "6px" }}
            >
              <i className="bi bi-pencil-square"></i> Edit
            </Button>
          )}
          {canModify && onDelete && (
            <Button
              variant="outline-danger"
              size="sm"
              onClick={() => {
                onHide();
                onDelete(expense);
              }}
              className="d-flex align-items-center gap-1"
              style={{ fontSize: "0.82rem", borderRadius: "6px" }}
            >
              <i className="bi bi-trash3"></i> Delete
            </Button>
          )}
        </div>

        <Button
          variant={isLight ? "secondary" : "outline-light"}
          size="sm"
          onClick={onHide}
          style={{ fontSize: "0.82rem", borderRadius: "6px" }}
        >
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ExpenseDetailModal;
