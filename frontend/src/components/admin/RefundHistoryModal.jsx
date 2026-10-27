import React, { useState, useEffect } from "react";
import { Modal, Table, Badge, Button, Form, Row, Col, Spinner, Alert, InputGroup } from "react-bootstrap";
import api from "../../api";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";
import { formatISTDate, formatISTDateTime } from "../../utils/dateUtils";

const RefundHistoryModal = ({ show, onHide, onRefundChanged }) => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const { auth } = useAuth();
  const isSuperAdmin = (auth?.user?.role || "").toLowerCase() === "superadmin";

  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [institutionFilter, setInstitutionFilter] = useState("all");
  const [revertingId, setRevertingId] = useState(null);

  const fetchRefunds = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (institutionFilter !== "all") params.institution = institutionFilter;
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const res = await api.get("/refunds", { params });
      if (res.data?.success) {
        setRefunds(res.data.refunds || []);
      }
    } catch (err) {
      console.error("Error fetching refund history:", err);
      setError(err.response?.data?.message || "Failed to load refund history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (show) {
      fetchRefunds();
      setSuccessMsg("");
    }
  }, [show, institutionFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRefunds();
  };

  const handleRevertRefund = async (refundId, amount, memberName) => {
    const confirmMsg = `Are you sure you want to revert this refund of ₹${Number(amount).toLocaleString("en-IN")} for ${memberName || "Client"}?\n\nThis will re-credit the student's payment record and reduce their pending balance.`;
    if (!window.confirm(confirmMsg)) return;

    setRevertingId(refundId);
    setError("");
    setSuccessMsg("");
    try {
      const res = await api.delete(`/refunds/${refundId}`);
      if (res.data?.success) {
        setSuccessMsg(`Refund of ₹${Number(amount).toLocaleString("en-IN")} reverted successfully!`);
        fetchRefunds();
        if (onRefundChanged) onRefundChanged();
      }
    } catch (err) {
      console.error("Error reverting refund:", err);
      setError(err.response?.data?.message || "Failed to revert refund");
    } finally {
      setRevertingId(null);
    }
  };

  const totalRefundAmount = refunds.reduce((sum, r) => sum + (Number(r.refundAmount) || 0), 0);

  return (
    <Modal
      show={show}
      onHide={onHide}
      centered
      size="xl"
      contentClassName={isLight ? "bg-white text-dark shadow" : "bg-dark text-white border-secondary shadow"}
    >
      <Modal.Header closeButton closeVariant={isLight ? undefined : "white"} className="border-secondary py-2.5">
        <div className="d-flex align-items-center justify-content-between w-100 me-2 flex-wrap gap-2">
          <Modal.Title className="fs-6 fw-bold d-flex align-items-center gap-2 mb-0">
            <span
              className="rounded-circle p-1 d-inline-flex align-items-center justify-content-center"
              style={{ backgroundColor: "rgba(245, 158, 11, 0.2)", color: "#f59e0b", width: "28px", height: "28px" }}
            >
              <i className="bi bi-clock-history fs-6"></i>
            </span>
            Refunds Audit Ledger
            <Badge bg="warning" text="dark" className="ms-1" style={{ fontSize: "0.72rem" }}>
              {refunds.length} Records
            </Badge>
          </Modal.Title>

          <div className="d-flex align-items-center gap-2">
            <span className="small text-muted" style={{ fontSize: "0.78rem" }}>Total Refunded:</span>
            <span className="fw-bold text-warning" style={{ fontSize: "0.95rem" }}>
              ₹{totalRefundAmount.toLocaleString("en-IN")}
            </span>
          </div>
        </div>
      </Modal.Header>

      <Modal.Body className="p-3">
        {error && <Alert variant="danger" className="py-2 small mb-3">{error}</Alert>}
        {successMsg && <Alert variant="success" className="py-2 small mb-3">{successMsg}</Alert>}

        {/* Filter bar */}
        <Form onSubmit={handleSearchSubmit} className="mb-3">
          <Row className="g-2 align-items-center">
            <Col xs={12} sm={4} md={3}>
              <Form.Select
                size="sm"
                value={institutionFilter}
                onChange={(e) => setInstitutionFilter(e.target.value)}
                className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                style={{ fontSize: "0.82rem" }}
              >
                <option value="all">All Institutions</option>
                <option value="trycode">TryCode</option>
                <option value="nexus">Nexus</option>
              </Form.Select>
            </Col>

            <Col xs={12} sm={8} md={6}>
              <InputGroup size="sm">
                <Form.Control
                  type="text"
                  placeholder="Search by student, form ID, reason, remarks..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={isLight ? "bg-white text-dark" : "bg-dark text-white border-secondary"}
                  style={{ fontSize: "0.82rem" }}
                />
                <Button variant="outline-primary" type="submit" style={{ fontSize: "0.82rem" }}>
                  <i className="bi bi-search"></i>
                </Button>
                {searchTerm && (
                  <Button
                    variant="outline-secondary"
                    onClick={() => {
                      setSearchTerm("");
                      setTimeout(fetchRefunds, 50);
                    }}
                    style={{ fontSize: "0.82rem" }}
                  >
                    Clear
                  </Button>
                )}
              </InputGroup>
            </Col>

            <Col xs={12} md={3} className="text-md-end">
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={fetchRefunds}
                disabled={loading}
                style={{ fontSize: "0.78rem" }}
              >
                <i className={`bi bi-arrow-clockwise me-1 ${loading ? "spin" : ""}`}></i> Refresh
              </Button>
            </Col>
          </Row>
        </Form>

        {/* Refunds Table */}
        <div className="table-responsive" style={{ maxHeight: "55vh" }}>
          <Table hover variant={isLight ? undefined : "dark"} className="align-middle mb-0 text-nowrap" style={{ fontSize: "0.82rem" }}>
            <thead style={{ backgroundColor: isLight ? "#f1f5f9" : "#0f172a", position: "sticky", top: 0, zIndex: 2 }}>
              <tr>
                <th className="py-2 ps-3">#</th>
                <th className="py-2">Date</th>
                <th className="py-2">Student / Client</th>
                <th className="py-2">ID / Ref</th>
                <th className="py-2">Institution</th>
                <th className="py-2">Refund Amount</th>
                <th className="py-2">Mode / Account</th>
                <th className="py-2">Reason</th>
                <th className="py-2">Processed By</th>
                {isSuperAdmin && <th className="py-2 pe-3 text-end">Action</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 10 : 9} className="text-center py-4 text-muted">
                    <Spinner animation="border" size="sm" className="me-2" />
                    Loading refund history...
                  </td>
                </tr>
              ) : refunds.length === 0 ? (
                <tr>
                  <td colSpan={isSuperAdmin ? 10 : 9} className="text-center py-4 text-muted">
                    <i className="bi bi-inbox fs-4 d-block mb-1 text-secondary"></i>
                    No refund records found matching your filters.
                  </td>
                </tr>
              ) : (
                refunds.map((r, idx) => (
                  <tr key={r._id}>
                    <td className="ps-3 text-muted">{idx + 1}</td>
                    <td>{formatISTDate(r.refundDate)}</td>
                    <td>
                      <div className="fw-semibold">{r.memberName || "Client"}</div>
                      {r.memberEmail && <small className="text-muted d-block">{r.memberEmail}</small>}
                    </td>
                    <td>
                      <Badge bg="secondary" style={{ fontSize: "0.72rem" }}>
                        {r.formId || r.groupNo || r.clientId || "N/A"}
                      </Badge>
                    </td>
                    <td>
                      <Badge
                        bg={r.institution === "nexus" ? "info" : "primary"}
                        style={{ fontSize: "0.7rem", textTransform: "uppercase" }}
                      >
                        {r.institution}
                      </Badge>
                    </td>
                    <td className="fw-bold text-warning">
                      ₹{Number(r.refundAmount).toLocaleString("en-IN")}
                    </td>
                    <td>
                      <span className="text-capitalize">{r.paymentMethod}</span>
                      {(r.paymentMethod === "gpay" || r.paymentMethod === "bank") && r.gpayAccount && (
                        <span className="text-uppercase ms-1 text-muted">
                          ({r.gpayAccount === "other" ? (r.otherAccount || "Other") : r.gpayAccount})
                        </span>
                      )}
                    </td>
                    <td>
                      <div title={r.reason} style={{ maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {r.reason}
                      </div>
                      {r.remarks && <small className="text-muted d-block italic">{r.remarks}</small>}
                    </td>
                    <td>
                      <div>{r.refundedByName}</div>
                      <small className="text-muted text-capitalize">{r.refundedByRole}</small>
                    </td>
                    {isSuperAdmin && (
                      <td className="pe-3 text-end">
                        <Button
                          variant="outline-danger"
                          size="sm"
                          title="Revert / Delete Refund"
                          disabled={revertingId === r._id}
                          onClick={() => handleRevertRefund(r._id, r.refundAmount, r.memberName)}
                          style={{ padding: "2px 7px", fontSize: "0.72rem" }}
                        >
                          {revertingId === r._id ? (
                            <Spinner animation="border" size="sm" />
                          ) : (
                            <>
                              <i className="bi bi-arrow-counterclockwise me-1"></i>Revert
                            </>
                          )}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </Table>
        </div>
      </Modal.Body>

      <Modal.Footer className="border-secondary py-1.5">
        <Button variant="secondary" size="sm" onClick={onHide}>
          Close
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default RefundHistoryModal;
