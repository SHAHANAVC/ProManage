import React from "react";
import { Modal, Button, Badge, Row, Col, Card } from "react-bootstrap";
import { formatINR } from "./expenseUtils";
import { formatISTDateTime, formatISTDate } from "../../../utils/dateUtils";
import { useTheme } from "../../../context/ThemeContext";

const CashFlowDetailModal = ({ show, onHide, transaction }) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  if (!transaction) return null;

  const isIncome = transaction.type === "income";
  const isTransfer = transaction.type === "transfer";
  const isExpense = transaction.type === "expense";
  const isRefund = transaction.type === "refund";
  const isTrycode = transaction.company === "trycode";

  const flowColor = isIncome ? "success" : isTransfer ? "info" : isRefund ? "warning" : "danger";
  const flowIcon = isIncome
    ? "bi-arrow-down-left"
    : isTransfer
    ? "bi-arrow-left-right"
    : isRefund
    ? "bi-arrow-counterclockwise"
    : "bi-arrow-up-right";
  const flowSign = isIncome ? "+" : isTransfer ? "⇄" : "-";

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      size="lg"
      className="cashflow-detail-modal"
      contentClassName={isLight ? "bg-white text-dark shadow" : "bg-dark text-white border-secondary shadow"}
    >
      <Modal.Header
        closeButton
        closeVariant={isLight ? undefined : "white"}
        className={isLight ? "border-bottom py-3 px-4" : "border-secondary py-3 px-4"}
      >
        <Modal.Title className="fs-6 fw-bold d-flex align-items-center gap-2">
          <i className={`bi ${flowIcon} text-${flowColor} fs-5`}></i>
          <span>Financial Transaction Details</span>
          <Badge bg={flowColor} className="text-uppercase ms-1 px-2.5 py-1" style={{ fontSize: "0.72rem" }}>
            {transaction.type}
          </Badge>
          <Badge bg={isTrycode ? "success" : "info"} className="text-uppercase px-2.5 py-1" style={{ fontSize: "0.72rem" }}>
            {transaction.company}
          </Badge>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-3 p-md-4">
        {/* Top Summary Banner */}
        <Card
          className="border-0 mb-3 shadow-sm"
          style={{
            background: isLight
              ? isIncome
                ? "linear-gradient(135deg, rgba(16, 185, 129, 0.08) 0%, rgba(248, 250, 252, 1) 100%)"
                : isTransfer
                ? "linear-gradient(135deg, rgba(6, 182, 212, 0.08) 0%, rgba(248, 250, 252, 1) 100%)"
                : "linear-gradient(135deg, rgba(239, 68, 68, 0.08) 0%, rgba(248, 250, 252, 1) 100%)"
              : isIncome
              ? "linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(15, 23, 42, 0.85) 100%)"
              : isTransfer
              ? "linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(15, 23, 42, 0.85) 100%)"
              : "linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(15, 23, 42, 0.85) 100%)",
            border: isLight
              ? `1px solid rgba(var(--bs-${flowColor}-rgb), 0.25)`
              : `1px solid rgba(var(--bs-${flowColor}-rgb), 0.35)`,
            borderRadius: "12px",
          }}
        >
          <Card.Body className="p-3">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
              <div>
                <small
                  className={`text-${flowColor} fw-semibold text-uppercase d-flex align-items-center gap-1`}
                  style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}
                >
                  <i className={`bi ${flowIcon}`}></i> {transaction.type.toUpperCase()} Amount
                </small>
                <h3 className={`fw-bold text-${flowColor} mb-0 mt-1`} style={{ fontSize: "1.75rem" }}>
                  {flowSign} {formatINR(transaction.amount)}
                </h3>
              </div>
              <div className="d-flex flex-wrap gap-1.5 align-items-center">
                <Badge bg="secondary" className="px-2.5 py-1.5 fw-medium" style={{ fontSize: "0.8rem" }}>
                  <i className="bi bi-tag me-1"></i>
                  {transaction.category}
                </Badge>
                <Badge bg={isTrycode ? "success" : "info"} className="px-2.5 py-1.5 text-uppercase fw-medium" style={{ fontSize: "0.8rem" }}>
                  {transaction.company}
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
                <i className="bi bi-calendar3 me-1.5 text-primary"></i> Date
              </small>
              <div className="fw-bold" style={{ fontSize: "0.95rem" }}>
                {formatISTDate(transaction.date, {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </div>
              {transaction.createdAt && (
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
                    <span>Timestamp: {formatISTDateTime(transaction.createdAt, transaction.id || transaction._id)}</span>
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
                <i className="bi bi-credit-card me-1.5 text-success"></i> Payment Mode / Pathway
              </small>
              {isTransfer ? (
                <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
                  <Badge bg="success" className="text-uppercase px-2.5 py-1" style={{ fontSize: "0.78rem" }}>
                    {transaction.fromAccount || "CASH"}
                  </Badge>
                  <i className="bi bi-arrow-right text-info"></i>
                  <Badge bg="info" className="text-uppercase px-2.5 py-1" style={{ fontSize: "0.78rem" }}>
                    {transaction.toAccount || "BANK"}
                  </Badge>
                </div>
              ) : (
                <div className="d-flex align-items-center gap-2 flex-wrap mt-1">
                  <Badge
                    bg={isLight ? "light" : "dark"}
                    className={isLight ? "border text-dark text-uppercase px-2.5 py-1" : "border border-secondary text-white text-uppercase px-2.5 py-1"}
                  >
                    {transaction.paymentMethod}
                  </Badge>
                  {transaction.paymentMethod === "gpay" && transaction.gpayAccount && (
                    <Badge
                      bg={
                        transaction.gpayAccount === "nsib"
                          ? "info"
                          : transaction.gpayAccount === "tsib"
                          ? "success"
                          : "secondary"
                      }
                      className={
                        transaction.gpayAccount === "nsib" || transaction.gpayAccount === "tsib"
                          ? "text-dark fw-semibold px-2.5 py-1"
                          : "text-white fw-semibold px-2.5 py-1"
                      }
                      style={{ fontSize: "0.75rem" }}
                    >
                      {transaction.gpayAccount === "other"
                        ? transaction.otherAccount
                          ? `Other: ${transaction.otherAccount}`
                          : "Other A/C"
                        : transaction.gpayAccount.toUpperCase()}
                    </Badge>
                  )}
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
                <i className="bi bi-person me-1.5 text-info"></i> Party / Member Name
              </small>
              <div className="fw-bold" style={{ fontSize: "0.95rem" }}>
                {transaction.partyName || "N/A (General / Operational)"}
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
                <i className="bi bi-person-check me-1.5 text-primary"></i> Recorded By
              </small>
              <div className="fw-bold" style={{ fontSize: "0.95rem" }}>
                {transaction.recordedBy || "Staff"}
              </div>
            </div>
          </Col>
        </Row>

        {/* Payment / Transaction Explanation Box */}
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
            <span>Payment Explanation & Remarks</span>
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
            {transaction.remark && transaction.remark.trim()
              ? transaction.remark
              : "No specific remark or explanation recorded for this transaction."}
          </p>
        </div>
      </Modal.Body>

      <Modal.Footer className={isLight ? "border-top py-3 px-4" : "border-secondary py-3 px-4"}>
        <Button
          variant={isLight ? "secondary" : "outline-light"}
          size="sm"
          onClick={onHide}
          className="px-3 py-1.5 ms-auto"
          style={{ fontSize: "0.82rem", borderRadius: "8px" }}
        >
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default CashFlowDetailModal;
