import React from "react";
import { Modal, Button, Badge, Row, Col, Card } from "react-bootstrap";
import { formatISTDateTime, formatISTDate, formatISTTime } from "../../utils/dateUtils";
import { useTheme } from "../../context/ThemeContext";

const ACCOUNT_CONFIG = {
  cash: { label: "Cash in Hand", bg: "success", icon: "bi-cash-stack" },
  nsib: { label: "GPay - NSIB", bg: "info", icon: "bi-bank" },
  tsib: { label: "GPay - TSIB", bg: "primary", icon: "bi-bank2" },
  bank: { label: "Bank Account", bg: "secondary", icon: "bi-credit-card-2-front" },
  other: { label: "Other A/C", bg: "warning", icon: "bi-wallet2" },
};

const TransferDetailModal = ({ show, onHide, transfer, isAdmin, onDelete }) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  if (!transfer) return null;

  const isTrycode = (transfer.institution || "").toLowerCase() === "trycode";

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      size="lg"
      className="transfer-detail-modal"
      contentClassName={isLight ? "bg-white text-dark shadow" : "bg-dark text-white border-secondary shadow"}
    >
      <Modal.Header
        closeButton
        closeVariant={isLight ? undefined : "white"}
        className={isLight ? "border-bottom py-2.5 px-3" : "border-secondary py-2.5 px-3"}
      >
        <Modal.Title className="fs-6 fw-bold d-flex align-items-center gap-2">
          <i className="bi bi-arrow-left-right text-info fs-5"></i>
          <span>Account Transfer Details</span>
          <Badge bg={isTrycode ? "primary" : "info"} className="text-uppercase ms-1 px-2 py-1" style={{ fontSize: "0.7rem" }}>
            {transfer.institution}
          </Badge>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="p-3 p-md-4">
        {/* Top Summary Card */}
        <Card
          className="border-0 mb-3 shadow-sm"
          style={{
            background: isLight
              ? "linear-gradient(135deg, rgba(6, 182, 212, 0.08) 0%, rgba(248, 250, 252, 1) 100%)"
              : "linear-gradient(135deg, rgba(6, 182, 212, 0.15) 0%, rgba(15, 23, 42, 0.85) 100%)",
            border: isLight ? "1px solid rgba(6, 182, 212, 0.25)" : "1px solid rgba(6, 182, 212, 0.35)",
            borderRadius: "12px",
          }}
        >
          <Card.Body className="p-3">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
              <div>
                <small className="text-info fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                  <i className="bi bi-arrow-left-right"></i> Transferred Amount
                </small>
                <h3 className="fw-bold text-info mb-0 mt-1" style={{ fontSize: "1.75rem" }}>
                  ⇄ ₹{Number(transfer.amount || 0).toLocaleString("en-IN")}
                </h3>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <Badge bg="success" className="px-2.5 py-1.5 text-uppercase fw-semibold" style={{ fontSize: "0.82rem" }}>
                  {transfer.fromAccount === "other" && transfer.fromOtherDetails ? transfer.fromOtherDetails : transfer.fromAccount}
                </Badge>
                <i className="bi bi-arrow-right text-info fs-6"></i>
                <Badge bg="info" className="px-2.5 py-1.5 text-uppercase fw-semibold" style={{ fontSize: "0.82rem" }}>
                  {transfer.toAccount === "other" && transfer.toOtherDetails ? transfer.toOtherDetails : transfer.toAccount}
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
                <i className="bi bi-calendar3 me-1 text-primary"></i> Transfer Date
              </small>
              <div className="fw-semibold" style={{ fontSize: "0.9rem" }}>
                {formatISTDate(transfer.transferDate, {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </div>
              {transfer.createdAt && (
                <small className={isLight ? "text-muted d-block mt-1" : "text-light opacity-50 d-block mt-1"} style={{ fontSize: "0.72rem" }}>
                  Logged: {formatISTDateTime(transfer.createdAt, transfer._id || transfer.id)}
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
                <i className="bi bi-building me-1 text-success"></i> Institution
              </small>
              <div className="fw-semibold text-uppercase" style={{ fontSize: "0.9rem" }}>
                {transfer.institution}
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
                <i className="bi bi-person-circle me-1 text-info"></i> Transferred By
              </small>
              <div className="fw-semibold" style={{ fontSize: "0.9rem" }}>
                {transfer.transferredBy || "Staff"}
              </div>
              {transfer.transferredByEmail && (
                <small className={isLight ? "text-muted d-block" : "text-light opacity-50 d-block"} style={{ fontSize: "0.72rem" }}>
                  {transfer.transferredByEmail}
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
                <i className="bi bi-hash me-1 text-warning"></i> Transfer ID
              </small>
              <div className="fw-semibold text-truncate" style={{ fontSize: "0.85rem" }} title={transfer._id}>
                {transfer._id || "N/A"}
              </div>
            </div>
          </Col>
        </Row>

        {/* Transfer Remarks & Explanation Box */}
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
            <span>Transfer Explanation & Remarks</span>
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
            {transfer.remarks && transfer.remarks.trim()
              ? transfer.remarks
              : "No specific remark or explanation recorded for this transfer."}
          </p>
        </div>
      </Modal.Body>

      <Modal.Footer
        className={isLight ? "border-top py-2 px-3 d-flex justify-content-between" : "border-secondary py-2 px-3 d-flex justify-content-between"}
      >
        <div>
          {isAdmin && onDelete && (
            <Button
              variant="outline-danger"
              size="sm"
              onClick={() => {
                onHide();
                onDelete(transfer._id);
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

export default TransferDetailModal;
