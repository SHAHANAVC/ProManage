import React, { useState, useEffect } from "react";
import { Modal, Form, Row, Col, InputGroup, Button, Alert, Spinner, Badge } from "react-bootstrap";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import { getTodayISTDateString } from "../../utils/dateUtils";
import { dispatchFinancialSync } from "../../utils/syncEvents";


const REFUND_REASONS = [
  "Student discontinued course",
  "Course cancellation / dropped out",
  "Duplicate / Excess payment received",
  "Discount / Scholarship retrospective adjustment",
  "Client project cancelled or scope reduced",
  "Administrative / Accounting correction",
  "Other reason (specify below)",
];

const REFUND_ACCOUNTS = [
  { value: "cash", label: "Cash in Hand", icon: "bi-cash-stack", color: "#10b981" },
  { value: "gpay", label: "GPay / UPI", icon: "bi-phone", color: "#3b82f6" },
  { value: "bank", label: "Direct Bank Transfer", icon: "bi-bank", color: "#8b5cf6" },
  { value: "other", label: "Other Account", icon: "bi-wallet2", color: "#f59e0b" },
];

const RefundModal = ({ show, onHide, payment, onSuccess }) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  const [refundAmount, setRefundAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [gpayAccount, setGpayAccount] = useState("tsib");
  const [otherAccount, setOtherAccount] = useState("");
  const [reason, setReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [remarks, setRemarks] = useState("");
  const [refundDate, setRefundDate] = useState(getTodayISTDateString());

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const originalPaid = Number(payment?.paidAmount) || 0;
  const currentRefunded = Number(payment?.refundedAmount) || 0;
  const maxRefundable = Math.max(0, originalPaid - currentRefunded);

  useEffect(() => {
    if (show && payment) {
      setRefundAmount("");
      setPaymentMethod(payment.paymentMethod === "split" ? "cash" : (payment.paymentMethod || "cash"));
      setGpayAccount(payment.gpayAccount || (payment.institution === "nexus" ? "nsib" : "tsib"));
      setOtherAccount(payment.otherAccount || "");
      setReason(REFUND_REASONS[0]);
      setCustomReason("");
      setRemarks("");
      setRefundDate(getTodayISTDateString());
      setError("");
      setSuccessMsg("");
    }
  }, [show, payment]);

  const handleSetFullRefund = () => {
    setRefundAmount(maxRefundable.toString());
  };

  const finalReason = reason === "Other reason (specify below)" ? customReason.trim() : reason;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const numAmount = Number(refundAmount);
    if (!numAmount || numAmount <= 0) {
      setError("Please enter a valid refund amount greater than 0");
      return;
    }

    if (numAmount > maxRefundable) {
      setError(`Refund amount cannot exceed remaining refundable amount of ₹${maxRefundable.toLocaleString("en-IN")}`);
      return;
    }

    if (!finalReason || finalReason.length < 3) {
      setError("Please specify a valid refund reason (at least 3 characters)");
      return;
    }

    if ((paymentMethod === "gpay" || paymentMethod === "bank") && gpayAccount === "other" && !otherAccount.trim()) {
      setError("Please specify the account name for 'Other' payment account");
      return;
    }

    const confirmPrompt = `Are you sure you want to process a refund of ₹${numAmount.toLocaleString("en-IN")} via ${paymentMethod.toUpperCase()}?\n\nThis will adjust the student's/client's total paid amount and remaining balance.`;
    if (!window.confirm(confirmPrompt)) {
      return;
    }

    setLoading(true);
    try {
      const payload = {
        paymentId: payment._id,
        refundAmount: numAmount,
        paymentMethod,
        gpayAccount: paymentMethod === "gpay" || paymentMethod === "bank" ? gpayAccount : "",
        otherAccount: (paymentMethod === "gpay" || paymentMethod === "bank") && gpayAccount === "other" ? otherAccount.trim() : "",
        reason: finalReason,
        remarks: remarks.trim(),
        refundDate,
      };

      const res = await api.post("/refunds", payload);
      if (res.data?.success) {
        setSuccessMsg("Refund processed successfully!");
        dispatchFinancialSync("cashflow-updated", res.data);
        setTimeout(() => {
          if (onSuccess) {
            onSuccess(res.data);
          }
          onHide();
        }, 1200);
      }
    } catch (err) {
      console.error("Refund error:", err);
      setError(err.response?.data?.message || err.message || "Failed to process refund");
    } finally {
      setLoading(false);
    }
  };

  const enteredAmount = Number(refundAmount) || 0;
  const newNetPaid = Math.max(0, originalPaid - currentRefunded - enteredAmount);

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      backdrop="static"
      keyboard={false}
      size="lg"
      contentClassName={isLight ? "bg-white text-dark shadow" : "bg-dark text-white border-secondary shadow"}
    >
      <Modal.Header closeButton closeVariant={isLight ? undefined : "white"} className="border-secondary py-2.5">
        <Modal.Title className="fs-6 fw-bold d-flex align-items-center gap-2">
          <span
            className="rounded-circle p-1 d-inline-flex align-items-center justify-content-center"
            style={{ backgroundColor: "rgba(245, 158, 11, 0.2)", color: "#f59e0b", width: "28px", height: "28px" }}
          >
            <i className="bi bi-arrow-counterclockwise fs-6"></i>
          </span>
          Issue Payment Refund
        </Modal.Title>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body className="p-3">
          {error && <Alert variant="danger" className="py-2 small mb-3">{error}</Alert>}
          {successMsg && <Alert variant="success" className="py-2 small mb-3">{successMsg}</Alert>}

          {/* Payment Context Header Card */}
          {payment && (
            <div
              className="p-3 rounded mb-3"
              style={{
                backgroundColor: isLight ? "#f8fafc" : "rgba(255,255,255,0.04)",
                border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <Row className="g-2 align-items-center">
                <Col xs={12} sm={7}>
                  <div className="fw-bold text-primary mb-0.5" style={{ fontSize: "0.95rem" }}>
                    {payment.memberName || payment.formId || payment.groupNo || "Client Payment"}
                  </div>
                  <div className="small text-muted d-flex gap-2 align-items-center flex-wrap" style={{ fontSize: "0.78rem" }}>
                    <span>ID: <strong>{payment.formId || payment.groupNo || payment.clientId || "N/A"}</strong></span>
                    <span>•</span>
                    <span className="text-capitalize">Category: <strong>{payment.category}</strong></span>
                    <span>•</span>
                    <span className="text-uppercase">Inst: <strong>{payment.institution}</strong></span>
                  </div>
                </Col>

                <Col xs={12} sm={5} className="text-sm-end">
                  <div className="small text-muted" style={{ fontSize: "0.75rem" }}>Original Installment:</div>
                  <div className="fw-bold" style={{ fontSize: "1.1rem" }}>
                    ₹{originalPaid.toLocaleString("en-IN")}
                  </div>
                  {currentRefunded > 0 && (
                    <div className="small text-warning" style={{ fontSize: "0.75rem" }}>
                      Already Refunded: ₹{currentRefunded.toLocaleString("en-IN")}
                    </div>
                  )}
                  <div className="small text-success fw-semibold" style={{ fontSize: "0.78rem" }}>
                    Max Refundable: ₹{maxRefundable.toLocaleString("en-IN")}
                  </div>
                </Col>
              </Row>
            </div>
          )}

          {maxRefundable <= 0 ? (
            <Alert variant="warning" className="py-3 text-center mb-0">
              <i className="bi bi-exclamation-triangle-fill fs-5 d-block mb-1"></i>
              This payment installment has already been <strong>fully refunded</strong> (₹{originalPaid.toLocaleString("en-IN")}). No further refunds can be processed.
            </Alert>
          ) : (
            <Row className="g-2.5">
              {/* Refund Amount + Quick Full Refund Button */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <Form.Label className="small fw-semibold mb-0">
                      Refund Amount (₹) <span className="text-danger">*</span>
                    </Form.Label>
                    <Button
                      variant="link"
                      size="sm"
                      className="p-0 text-decoration-none fw-semibold"
                      style={{ fontSize: "0.72rem" }}
                      onClick={handleSetFullRefund}
                    >
                      Full (₹{maxRefundable.toLocaleString("en-IN")})
                    </Button>
                  </div>
                  <InputGroup size="sm">
                    <InputGroup.Text style={{ backgroundColor: isLight ? "#f1f5f9" : "rgba(255,255,255,0.08)" }}>
                      ₹
                    </InputGroup.Text>
                    <Form.Control
                      type="number"
                      min="1"
                      max={maxRefundable}
                      step="any"
                      required
                      placeholder={`Max ₹${maxRefundable}`}
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                      style={{ fontSize: "0.85rem", fontWeight: "600" }}
                    />
                  </InputGroup>
                </Form.Group>
              </Col>

              {/* Refund Date */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold mb-1">
                    Refund Date <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="date"
                    required
                    size="sm"
                    value={refundDate}
                    onChange={(e) => setRefundDate(e.target.value)}
                    className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                    style={{ fontSize: "0.82rem" }}
                  />
                </Form.Group>
              </Col>

              {/* Payment Account / Mode */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold mb-1">
                    Refund From Account / Mode <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    size="sm"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                    style={{ fontSize: "0.82rem" }}
                  >
                    {REFUND_ACCOUNTS.map((acc) => (
                      <option key={acc.value} value={acc.value}>
                        {acc.label}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* GPay / Bank Account Tag */}
              {(paymentMethod === "gpay" || paymentMethod === "bank") && (
                <Col xs={12} sm={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold mb-1">
                      Bank / GPay Account <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      size="sm"
                      value={gpayAccount}
                      onChange={(e) => setGpayAccount(e.target.value)}
                      className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                      style={{ fontSize: "0.82rem" }}
                    >
                      <option value="tsib">TSIB Account (TryCode)</option>
                      <option value="nsib">NSIB Account (Nexus)</option>
                      <option value="other">Other Account</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              )}

              {/* Other Account Name */}
              {(paymentMethod === "gpay" || paymentMethod === "bank") && gpayAccount === "other" && (
                <Col xs={12}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold mb-1">
                      Specify Other Account Details <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      size="sm"
                      required
                      placeholder="e.g. Federal Bank A/C, Personal GPay"
                      value={otherAccount}
                      onChange={(e) => setOtherAccount(e.target.value)}
                      className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                      style={{ fontSize: "0.82rem" }}
                    />
                  </Form.Group>
                </Col>
              )}

              {/* Reason Presets */}
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold mb-1">
                    Refund Reason <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    size="sm"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                    style={{ fontSize: "0.82rem" }}
                  >
                    {REFUND_REASONS.map((r, i) => (
                      <option key={i} value={r}>
                        {r}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Custom Reason Field */}
              {reason === "Other reason (specify below)" && (
                <Col xs={12}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold mb-1">
                      Specify Exact Reason <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      size="sm"
                      required
                      placeholder="Enter specific refund reason..."
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                      style={{ fontSize: "0.82rem" }}
                    />
                  </Form.Group>
                </Col>
              )}

              {/* Remarks */}
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold mb-1">
                    Remarks / Audit Notes (Optional)
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    size="sm"
                    placeholder="Any authorization details, receipt numbers, or special notes..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                    style={{ fontSize: "0.82rem" }}
                  />
                </Form.Group>
              </Col>

              {/* Live Preview / Impact Calculation */}
              {enteredAmount > 0 && enteredAmount <= maxRefundable && (
                <Col xs={12}>
                  <div
                    className="p-2.5 rounded mt-1"
                    style={{
                      backgroundColor: isLight ? "#ecfdf5" : "rgba(16, 185, 129, 0.08)",
                      border: "1px solid rgba(16, 185, 129, 0.25)",
                      fontSize: "0.78rem",
                    }}
                  >
                    <div className="fw-semibold text-success mb-1 d-flex align-items-center gap-1">
                      <i className="bi bi-calculator"></i> Real-time Financial Impact:
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Payment Net Paid will become:</span>
                      <strong className="text-success">₹{newNetPaid.toLocaleString("en-IN")}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="text-muted">Total Refund on this Installment:</span>
                      <strong className="text-warning">₹{(currentRefunded + enteredAmount).toLocaleString("en-IN")}</strong>
                    </div>
                    <div className="d-flex justify-content-between border-top border-secondary pt-1 mt-1">
                      <span className="text-muted">Student / Client Remaining Balance:</span>
                      <span className="text-danger fw-bold">+₹{enteredAmount.toLocaleString("en-IN")} will be restored to pending</span>
                    </div>
                  </div>
                </Col>
              )}
            </Row>
          )}
        </Modal.Body>

        <Modal.Footer className="border-secondary py-2">
          <Button variant="outline-secondary" size="sm" onClick={onHide} disabled={loading}>
            Cancel
          </Button>
          {maxRefundable > 0 && (
            <Button
              variant="warning"
              type="submit"
              size="sm"
              disabled={loading || !refundAmount || Number(refundAmount) <= 0 || Number(refundAmount) > maxRefundable}
              className="fw-semibold d-flex align-items-center gap-1.5"
            >
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" />
                  Processing...
                </>
              ) : (
                <>
                  <i className="bi bi-check2-circle"></i>
                  Confirm Refund (₹{Number(refundAmount || 0).toLocaleString("en-IN")})
                </>
              )}
            </Button>
          )}
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default RefundModal;
