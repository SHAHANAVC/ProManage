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
        className={isLight ? "border-bottom py-3 px-4" : "border-secondary py-3 px-4"}
      >
        <Modal.Title className="fs-6 fw-bold d-flex align-items-center gap-2">
          <i className="bi bi-receipt text-danger fs-5"></i>
          <span>Operational Expense Details</span>
          <Badge bg={isTrycode ? "success" : "info"} className="text-uppercase ms-1 px-2.5 py-1" style={{ fontSize: "0.72rem" }}>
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
              : "linear-gradient(135deg, rgba(239, 68, 68, 0.18) 0%, rgba(15, 23, 42, 0.9) 100%)",
            border: isLight ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid rgba(239, 68, 68, 0.35)",
            borderRadius: "14px",
          }}
        >
          <Card.Body className="p-3 p-md-4">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3">
              <div>
                <small className="text-danger fw-semibold text-uppercase d-flex align-items-center gap-1.5" style={{ fontSize: "0.75rem", letterSpacing: "0.5px" }}>
                  <i className="bi bi-arrow-up-right-circle"></i> Expense Amount
                </small>
                <h3 className="fw-bold text-danger mb-0 mt-1" style={{ fontSize: "1.85rem" }}>
                  - {formatINR(expense.amount)}
                </h3>
              </div>
              <div className="d-flex flex-wrap gap-2 align-items-center">
                <Badge bg="secondary" className="px-3 py-1.5 fw-medium" style={{ fontSize: "0.82rem" }}>
                  <i className="bi bi-tag me-1"></i>
                  {expense.category}
                </Badge>
                <Badge bg={isTrycode ? "success" : "info"} className="px-3 py-1.5 text-uppercase fw-medium" style={{ fontSize: "0.82rem" }}>
                  {expense.company}
                </Badge>
              </div>
            </div>
          </Card.Body>
        </Card>

        {/* Structured Details Grid */}
        <Row className="g-3 mb-3">
          <Col xs={12} sm={6}>
            <div
              className="p-3 rounded-3 h-100"
              style={{
                background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.7)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.12)",
              }}
            >
              <small className="d-block mb-1 fw-semibold" style={{ fontSize: "0.75rem", color: isLight ? "#64748b" : "#94a3b8" }}>
                <i className="bi bi-calendar3 me-1.5 text-primary"></i> Transaction Date
              </small>
              <div className="fw-bold" style={{ fontSize: "0.95rem" }}>
                {formatISTDate(expense.date, {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </div>
              {expense.createdAt && (
                <div
                  className="mt-2 pt-2 border-top"
                  style={{
                    borderColor: isLight ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.1)",
                  }}
                >
                  <small
                    className="d-flex align-items-center gap-1.5"
                    style={{
                      fontSize: "0.78rem",
                      color: isLight ? "#475569" : "#cbd5e1",
                      fontWeight: 500,
                    }}
                  >
                    <i className="bi bi-clock-history text-info"></i>
                    <span>Logged: {formatISTDateTime(expense.createdAt, expense._id || expense.id)}</span>
                  </small>
                </div>
              )}
            </div>
          </Col>

          <Col xs={12} sm={6}>
            <div
              className="p-3 rounded-3 h-100"
              style={{
                background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.7)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.12)",
              }}
            >
              <small className="d-block mb-1 fw-semibold" style={{ fontSize: "0.75rem", color: isLight ? "#64748b" : "#94a3b8" }}>
                <i className="bi bi-credit-card me-1.5 text-success"></i> Payment Mode
              </small>
              <div className="fw-semibold d-flex align-items-center gap-2 mt-1" style={{ fontSize: "0.92rem" }}>
                <Badge
                  bg={isLight ? "light" : "dark"}
                  className={isLight ? "border text-dark text-uppercase px-2.5 py-1" : "border border-secondary text-white text-uppercase px-2.5 py-1"}
                >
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
                        ? "text-dark fw-semibold px-2.5 py-1"
                        : "text-white fw-semibold px-2.5 py-1"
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
              className="p-3 rounded-3 h-100"
              style={{
                background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.7)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.12)",
              }}
            >
              <small className="d-block mb-1 fw-semibold" style={{ fontSize: "0.75rem", color: isLight ? "#64748b" : "#94a3b8" }}>
                <i className="bi bi-person-circle me-1.5 text-info"></i> Recorded By
              </small>
              <div className="fw-bold" style={{ fontSize: "0.95rem" }}>
                {expense.createdByName || "Staff"}
              </div>
              <div
                className="mt-2 pt-2 border-top"
                style={{
                  borderColor: isLight ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.1)",
                }}
              >
                <small
                  className="d-block"
                  style={{
                    fontSize: "0.78rem",
                    color: isLight ? "#475569" : "#cbd5e1",
                  }}
                >
                  Role: <span className="fw-medium text-capitalize">{expense.createdByRole || "N/A"}</span>
                  {expense.createdByEmail && ` • ${expense.createdByEmail}`}
                </small>
              </div>
            </div>
          </Col>

          <Col xs={12} sm={6}>
            <div
              className="p-3 rounded-3 h-100"
              style={{
                background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.7)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.12)",
              }}
            >
              <small className="d-block mb-1 fw-semibold" style={{ fontSize: "0.75rem", color: isLight ? "#64748b" : "#94a3b8" }}>
                <i className="bi bi-hash me-1.5 text-warning"></i> Reference / ID
              </small>
              <div
                className="fw-semibold text-truncate mt-1"
                style={{
                  fontSize: "0.88rem",
                  fontFamily: "monospace",
                  color: isLight ? "#0f172a" : "#e2e8f0",
                  letterSpacing: "0.5px",
                }}
                title={expense._id}
              >
                {expense._id || "N/A"}
              </div>
            </div>
          </Col>
        </Row>

        {/* Detailed Explanation / Remarks Card */}
        <div
          className="p-3 p-md-3 rounded-3 mb-2"
          style={{
            background: isLight ? "rgba(13, 202, 240, 0.08)" : "rgba(13, 202, 240, 0.12)",
            border: "1px solid rgba(13, 202, 240, 0.3)",
            borderRadius: "12px",
          }}
        >
          <div className="d-flex align-items-center gap-2 text-info fw-bold mb-2" style={{ fontSize: "0.88rem" }}>
            <i className="bi bi-chat-left-text-fill fs-6"></i>
            <span>Expense Explanation & Remarks</span>
          </div>
          <p
            className="mb-0"
            style={{
              fontSize: "0.9rem",
              lineHeight: "1.6",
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
        className={isLight ? "border-top py-3 px-4 d-flex justify-content-between align-items-center" : "border-secondary py-3 px-4 d-flex justify-content-between align-items-center"}
      >
        <div className="d-flex gap-2">
          {canModify && onEdit && (
            <Button
              variant="outline-primary"
              size="sm"
              onClick={() => {
                onHide();
                onEdit(expense);
              }}
              className="d-flex align-items-center gap-1.5 px-3 py-1.5"
              style={{ fontSize: "0.82rem", borderRadius: "8px" }}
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
              className="d-flex align-items-center gap-1.5 px-3 py-1.5"
              style={{ fontSize: "0.82rem", borderRadius: "8px" }}
            >
              <i className="bi bi-trash3"></i> Delete
            </Button>
          )}
        </div>

        <Button
          variant={isLight ? "secondary" : "outline-light"}
          size="sm"
          onClick={onHide}
          className="px-3 py-1.5"
          style={{ fontSize: "0.82rem", borderRadius: "8px" }}
        >
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default ExpenseDetailModal;
