import React, { useState, useEffect } from "react";
import { Modal, Form, Row, Col, InputGroup, Button, Alert, Spinner, Badge } from "react-bootstrap";
import api from "../../api";
import TransferHistoryModal from "./TransferHistoryModal";
import { useTheme } from "../../context/ThemeContext";
import { getTodayISTDateString } from "../../utils/dateUtils";
import { dispatchFinancialSync } from "../../utils/syncEvents";


const ACCOUNT_OPTIONS = [
  { value: "cash", label: "Cash in Hand", icon: "bi-cash-stack", color: "#10b981" },
  { value: "nsib", label: "GPay / Bank - NSIB", icon: "bi-bank", color: "#06b6d4" },
  { value: "tsib", label: "GPay / Bank - TSIB", icon: "bi-bank2", color: "#3b82f6" },
  { value: "bank", label: "Direct Bank Account", icon: "bi-credit-card-2-front", color: "#8b5cf6" },
  { value: "other", label: "Other Account", icon: "bi-wallet2", color: "#f59e0b" },
];

const TransferModal = ({
  show,
  onHide,
  onSuccess,
  defaultInstitution = "trycode",
  defaultFrom = "cash",
  defaultTo = "nsib",
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const [transferDate, setTransferDate] = useState(getTodayISTDateString());
  const [institution, setInstitution] = useState(defaultInstitution);
  const [fromAccount, setFromAccount] = useState(defaultFrom);
  const [toAccount, setToAccount] = useState(defaultTo);
  const [fromOtherDetails, setFromOtherDetails] = useState("");
  const [toOtherDetails, setToOtherDetails] = useState("");
  const [amount, setAmount] = useState("");
  const [remarks, setRemarks] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  // Sync default institution when opened
  useEffect(() => {
    if (show) {
      setInstitution(defaultInstitution);
      setFromAccount(defaultFrom);
      setToAccount(defaultInstitution === "nexus" ? "nsib" : "tsib");
      setError("");
      setSuccessMsg("");
      setAmount("");
      setRemarks("");
      setTransferDate(getTodayISTDateString());
    }
  }, [show, defaultInstitution, defaultFrom]);

  // Adjust default To account when institution changes
  const handleInstitutionChange = (inst) => {
    setInstitution(inst);
    if (fromAccount === "cash") {
      setToAccount(inst === "nexus" ? "nsib" : "tsib");
    }
  };

  const getAccountLabel = (val) => {
    const found = ACCOUNT_OPTIONS.find((a) => a.value === val);
    return found ? found.label : val.toUpperCase();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!amount || Number(amount) <= 0) {
      setError("Please enter a valid transfer amount greater than 0");
      return;
    }

    if (fromAccount === toAccount) {
      setError("Source account and destination account cannot be the same");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        transferDate,
        institution,
        fromAccount,
        toAccount,
        fromOtherDetails,
        toOtherDetails,
        amount: Number(amount),
        remarks: remarks || `Transferred ₹${Number(amount).toLocaleString("en-IN")} from ${getAccountLabel(fromAccount)} to ${getAccountLabel(toAccount)}`,
      };

      const res = await api.post("/transfers", payload);
      if (res.data?.success) {
        setSuccessMsg("Account transfer recorded successfully!");
        dispatchFinancialSync("cashflow-updated", res.data.data);
        if (onSuccess) {
          onSuccess(res.data.data);
        }
        setTimeout(() => {
          onHide();
        }, 1200);
      } else {
        setError(res.data?.message || "Failed to record transfer");
      }
    } catch (err) {
      console.error("Transfer error:", err);
      setError(
        err.response?.data?.message || err.message || "Failed to record transfer"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} backdrop="static" centered className="transfer-modal">
      <Modal.Header
        closeButton
        closeVariant={isLight ? undefined : "white"}
        className={`d-flex align-items-center justify-content-between ${
          isLight ? "bg-light border-bottom" : "bg-dark border-secondary text-white"
        }`}
      >
        <Modal.Title className={`fs-5 fw-bold d-flex align-items-center gap-2 mb-0 ${isLight ? "text-dark" : "text-white"}`}>
          <i className="bi bi-arrow-left-right text-info"></i>
          Internal Account Transfer
        </Modal.Title>
        <Button
          variant={isLight ? "outline-primary" : "outline-info"}
          size="sm"
          className="me-2 d-flex align-items-center gap-1 shadow-sm"
          onClick={() => setShowHistory(true)}
          style={{ fontSize: "0.78rem", borderRadius: "6px" }}
        >
          <i className="bi bi-clock-history"></i>
          <span>View History</span>
        </Button>
      </Modal.Header>

      <Form onSubmit={handleSubmit}>
        <Modal.Body className={`p-4 ${isLight ? "bg-white text-dark" : "bg-dark text-white"}`}>
          {error && (
            <Alert variant="danger" className="py-2 small mb-3">
              <i className="bi bi-exclamation-triangle-fill me-2"></i>
              {error}
            </Alert>
          )}

          {successMsg && (
            <Alert variant="success" className="py-2 small mb-3">
              <i className="bi bi-check-circle-fill me-2"></i>
              {successMsg}
            </Alert>
          )}

          {/* Visual Transfer Pathway Banner */}
          <div
            className={`p-3 rounded-3 mb-3 text-center border ${
              isLight ? "bg-light border-light-subtle" : "border-secondary"
            }`}
            style={{
              background: isLight
                ? "linear-gradient(135deg, #f0fdf4 0%, #ecfeff 100%)"
                : "linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(6, 182, 212, 0.15) 100%)",
            }}
          >
            <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
              <Badge bg="success" className="p-2 fs-7 text-uppercase">
                <i className="bi bi-box-arrow-up-right me-1"></i>
                From: {getAccountLabel(fromAccount)}
              </Badge>
              <i className="bi bi-arrow-right fs-5 text-info animate-pulse"></i>
              <Badge bg="info" className="p-2 fs-7 text-uppercase">
                <i className="bi bi-box-arrow-in-down-left me-1"></i>
                To: {getAccountLabel(toAccount)}
              </Badge>
            </div>
            {amount && Number(amount) > 0 && (
              <div className="mt-2 text-warning small fw-bold">
                Transfer Amount: ₹{Number(amount).toLocaleString("en-IN")}
              </div>
            )}
            <small className="text-muted d-block mt-1">
              Contra Entry: Does not affect overall Institute Net Revenue
            </small>
          </div>

          <Row className="g-3">
            {/* Transfer Date */}
            <Col xs={12} sm={6}>
              <Form.Group>
                <Form.Label className="small text-muted">Transfer Date *</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={transferDate}
                  onChange={(e) => setTransferDate(e.target.value)}
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                />
              </Form.Group>
            </Col>

            {/* Institution */}
            <Col xs={12} sm={6}>
              <Form.Group>
                <Form.Label className="small text-muted">Institution *</Form.Label>
                <Form.Select
                  required
                  value={institution}
                  onChange={(e) => handleInstitutionChange(e.target.value)}
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                >
                  <option value="trycode">TryCode</option>
                  <option value="nexus">Nexus</option>
                </Form.Select>
              </Form.Group>
            </Col>

            {/* From Account */}
            <Col xs={12} sm={6}>
              <Form.Group>
                <Form.Label className="small text-muted">From Account (Source) *</Form.Label>
                <Form.Select
                  required
                  value={fromAccount}
                  onChange={(e) => setFromAccount(e.target.value)}
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                >
                  {ACCOUNT_OPTIONS.map((acc) => (
                    <option key={`from-${acc.value}`} value={acc.value}>
                      {acc.label}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            {/* To Account */}
            <Col xs={12} sm={6}>
              <Form.Group>
                <Form.Label className="small text-muted">To Account (Destination) *</Form.Label>
                <Form.Select
                  required
                  value={toAccount}
                  onChange={(e) => setToAccount(e.target.value)}
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                >
                  {ACCOUNT_OPTIONS.map((acc) => (
                    <option
                      key={`to-${acc.value}`}
                      value={acc.value}
                      disabled={acc.value === fromAccount}
                    >
                      {acc.label} {acc.value === fromAccount ? "(Cannot be same)" : ""}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Other Account Details if applicable */}
            {fromAccount === "other" && (
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-muted">Source Account Details</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g., Petty Cash Box / Old Account"
                    value={fromOtherDetails}
                    onChange={(e) => setFromOtherDetails(e.target.value)}
                    className={isLight ? "" : "bg-dark text-white border-secondary"}
                  />
                </Form.Group>
              </Col>
            )}

            {toAccount === "other" && (
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-muted">Destination Account Details</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g., Special Project Account"
                    value={toOtherDetails}
                    onChange={(e) => setToOtherDetails(e.target.value)}
                    className={isLight ? "" : "bg-dark text-white border-secondary"}
                  />
                </Form.Group>
              </Col>
            )}

            {/* Amount */}
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="small text-muted">Transfer Amount (₹) *</Form.Label>
                <InputGroup>
                  <InputGroup.Text className={isLight ? "bg-light text-success fw-bold" : "bg-dark text-success border-secondary fw-bold"}>
                    ₹
                  </InputGroup.Text>
                  <Form.Control
                    type="number"
                    required
                    min="1"
                    step="any"
                    placeholder="Enter amount to transfer (e.g. 5000)"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className={isLight ? "fw-bold fs-6" : "bg-dark text-white border-secondary fw-bold fs-6"}
                  />
                </InputGroup>
              </Form.Group>
            </Col>

            {/* Remarks / Reference */}
            <Col xs={12}>
              <Form.Group>
                <Form.Label className="small text-muted">Remarks / Deposit Slip / Reference (Optional)</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  placeholder="e.g., Daily cash collection deposited into NSIB bank branch"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className={isLight ? "" : "bg-dark text-white border-secondary"}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>

        <Modal.Footer className={isLight ? "bg-light border-top" : "border-secondary bg-dark"}>
          <Button variant="outline-secondary" onClick={onHide} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="info"
            type="submit"
            disabled={loading || !amount || fromAccount === toAccount}
            className="d-flex align-items-center gap-2 fw-semibold"
          >
            {loading ? (
              <>
                <Spinner animation="border" size="sm" />
                Recording Transfer...
              </>
            ) : (
              <>
                <i className="bi bi-check2-circle"></i>
                Confirm Transfer
              </>
            )}
          </Button>
        </Modal.Footer>
      </Form>

      <TransferHistoryModal
        show={showHistory}
        onHide={() => setShowHistory(false)}
        onOpenNewTransfer={() => setShowHistory(false)}
      />
    </Modal>
  );
};

export default TransferModal;
