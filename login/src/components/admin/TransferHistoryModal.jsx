import React, { useState, useEffect, useCallback } from "react";
import {
  Modal,
  Table,
  Button,
  Form,
  Row,
  Col,
  Badge,
  Spinner,
  InputGroup,
  Card,
  Pagination,
} from "react-bootstrap";
import api from "../../api";
import * as XLSX from "xlsx";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { formatISTDate, formatISTTime } from "../../utils/dateUtils";
import { dispatchFinancialSync } from "../../utils/syncEvents";
import TransferDetailModal from "./TransferDetailModal";

const ACCOUNT_CONFIG = {
  cash: { label: "Cash in Hand", bg: "success", icon: "bi-cash-stack", color: "#10b981" },
  nsib: { label: "GPay - NSIB", bg: "info", icon: "bi-bank", color: "#06b6d4" },
  tsib: { label: "GPay - TSIB", bg: "primary", icon: "bi-bank2", color: "#3b82f6" },
  bank: { label: "Bank Account", bg: "secondary", icon: "bi-credit-card-2-front", color: "#8b5cf6" },
  other: { label: "Other A/C", bg: "warning", icon: "bi-wallet2", color: "#f59e0b" },
};

const TransferHistoryModal = ({ show, onHide, onOpenNewTransfer }) => {
  const { auth } = useAuth();
  const { theme } = useTheme();
  const isLight = theme === "light";
  const isSuperAdmin = auth?.user?.role?.toLowerCase() === "superadmin";
  const isAdmin = isSuperAdmin || auth?.user?.role?.toLowerCase() === "admin";

  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ totalAmount: 0, totalTransfers: 0, cashToBank: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  // Filters
  const [search, setSearch] = useState("");
  const [institution, setInstitution] = useState("all");
  const [fromAccount, setFromAccount] = useState("all");
  const [toAccount, setToAccount] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [deletingId, setDeletingId] = useState(null);
  const [selectedTransferForDetail, setSelectedTransferForDetail] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchTransfers = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");
    try {
      const params = {
        page,
        limit: 10,
      };
      if (institution !== "all") params.institution = institution;
      if (fromAccount !== "all") params.fromAccount = fromAccount;
      if (toAccount !== "all") params.toAccount = toAccount;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (search.trim()) params.search = search.trim();

      const [listRes, statsRes] = await Promise.all([
        api.get("/transfers", { params }),
        api.get("/transfers/stats", { params: { institution: institution !== "all" ? institution : undefined } }),
      ]);

      if (listRes.data?.success) {
        setTransfers(listRes.data.data?.transfers || []);
        setPagination(listRes.data.data?.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
      }

      if (statsRes.data?.success) {
        const s = statsRes.data.data || {};
        setStats({
          totalAmount: s.totalTransferred || 0,
          totalTransfers: s.totalCount || 0,
          cashToBank: s.cashToBankTotal || 0,
        });
      }
    } catch (err) {
      console.error("Failed to fetch transfer history:", err);
      setError("Failed to load transfer history. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [institution, fromAccount, toAccount, startDate, endDate, search]);

  useEffect(() => {
    if (show) {
      fetchTransfers(1);
    }
  }, [show, fetchTransfers]);

  const handleDeleteTransfer = async (transferId) => {
    if (!window.confirm("Are you sure you want to delete this transfer record? This action cannot be undone.")) {
      return;
    }
    setDeletingId(transferId);
    setError("");
    try {
      const res = await api.delete(`/transfers/${transferId}`);
      if (res.data?.success) {
        setSuccessMsg("Transfer record deleted successfully");
        dispatchFinancialSync("cashflow-updated");
        fetchTransfers(pagination.page);
        setTimeout(() => setSuccessMsg(""), 3000);
      }
    } catch (err) {
      console.error("Error deleting transfer:", err);
      setError(err.response?.data?.message || "Failed to delete transfer record");
    } finally {
      setDeletingId(null);
    }
  };

  const getAccountBadge = (accKey, details) => {
    const cfg = ACCOUNT_CONFIG[accKey] || { label: accKey.toUpperCase(), bg: "secondary", icon: "bi-wallet2" };
    return (
      <Badge
        bg={cfg.bg}
        className="d-inline-flex align-items-center gap-1 px-2 py-1"
        style={{ fontSize: "0.78rem", fontWeight: 600, letterSpacing: "0.3px" }}
      >
        <i className={`bi ${cfg.icon}`}></i>
        <span>{accKey === "other" && details ? details : cfg.label}</span>
      </Badge>
    );
  };

  const formatDisplayDate = (d) => {
    return formatISTDate(d, { month: "short" });
  };

  const formatDisplayTime = (d) => {
    return formatISTTime(d);
  };

  const exportToExcel = () => {
    try {
      if (!transfers || transfers.length === 0) {
        alert("No transfer data available to export");
        return;
      }
      const data = transfers.map((t, idx) => ({
        "Sl No": idx + 1,
        "Date": formatDisplayDate(t.transferDate),
        "Time": formatDisplayTime(t.createdAt),
        "Institution": (t.institution || "").toUpperCase(),
        "From Account": t.fromAccount === "other" && t.fromOtherDetails ? t.fromOtherDetails : (ACCOUNT_CONFIG[t.fromAccount]?.label || t.fromAccount),
        "To Account": t.toAccount === "other" && t.toOtherDetails ? t.toOtherDetails : (ACCOUNT_CONFIG[t.toAccount]?.label || t.toAccount),
        "Amount (₹)": t.amount,
        "Transferred By": t.transferredBy || "Staff",
        "Remarks": t.remarks || "-",
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Transfer History");
      XLSX.writeFile(wb, `account_transfers_${new Date().toISOString().split("T")[0]}.xlsx`);
    } catch (err) {
      console.error("Excel export error:", err);
      alert("Failed to export Excel file");
    }
  };

  return (
    <>
      <Modal
      show={show}
      onHide={onHide}
      size="xl"
      centered
      backdrop="static"
      contentClassName="border-0 shadow-lg"
      style={{ backdropFilter: "blur(4px)" }}
    >
      <div
        style={{
          background: isLight ? "#ffffff" : "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          color: isLight ? "#0f172a" : "#f8fafc",
          borderRadius: "16px",
          border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.1)",
          overflow: "hidden",
        }}
      >
        {/* Modal Header */}
        <div
          className="p-3 p-sm-4 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-3"
          style={{
            borderBottom: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
            background: isLight ? "#f8fafc" : "rgba(15, 23, 42, 0.6)",
          }}
        >
          <div className="d-flex align-items-center gap-3">
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: "1.25rem",
                boxShadow: "0 4px 12px rgba(6, 182, 212, 0.35)",
              }}
            >
              <i className="bi bi-clock-history"></i>
            </div>
            <div>
              <h5 className={`mb-0 fw-bold d-flex align-items-center gap-2 ${isLight ? "text-dark" : "text-white"}`}>
                Account Transfer History
                <Badge bg="info" className="fw-normal" style={{ fontSize: "0.75rem" }}>
                  Contra Entries
                </Badge>
              </h5>
              <small className={isLight ? "text-muted" : "text-light opacity-75"}>
                Audit log of cash deposits, bank transfers, and internal fund shifts
              </small>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-end">
            {onOpenNewTransfer && (
              <Button
                variant="info"
                size="sm"
                className="d-flex align-items-center gap-1.5 text-white fw-semibold shadow-sm"
                onClick={() => {
                  onHide();
                  onOpenNewTransfer();
                }}
                style={{ borderRadius: "8px" }}
              >
                <i className="bi bi-plus-circle"></i>
                <span>New Transfer</span>
              </Button>
            )}

            <Button
              variant="outline-success"
              size="sm"
              className="d-flex align-items-center gap-1.5 fw-semibold"
              onClick={exportToExcel}
              disabled={transfers.length === 0}
              style={{ borderRadius: "8px" }}
            >
              <i className="bi bi-file-earmark-excel"></i>
              <span>Export</span>
            </Button>

            <button
              type="button"
              className={`btn-close ${isLight ? "" : "btn-close-white"}`}
              aria-label="Close"
              onClick={onHide}
            ></button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-3 p-sm-4">
          {/* Alerts */}
          {error && (
            <div className="alert alert-danger py-2 px-3 small d-flex align-items-center gap-2 mb-3">
              <i className="bi bi-exclamation-triangle-fill"></i>
              <span>{error}</span>
            </div>
          )}
          {successMsg && (
            <div className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2 mb-3">
              <i className="bi bi-check-circle-fill"></i>
              <span>{successMsg}</span>
            </div>
          )}

          {/* KPI Summary Cards */}
          <Row className="g-2 g-sm-3 mb-3">
            <Col xs={12} sm={4}>
              <Card
                className="border-0 shadow-sm hub-kpi-card"
                style={{
                  background: isLight ? "#ffffff" : "rgba(30, 41, 59, 0.7)",
                  border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "12px",
                }}
              >
                <Card.Body className="p-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className={isLight ? "text-secondary fw-medium" : "text-light opacity-75 fw-medium"}>Total Transferred</small>
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        background: "rgba(6, 182, 212, 0.15)",
                        color: "#06b6d4",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <i className="bi bi-arrow-left-right"></i>
                    </div>
                  </div>
                  <div className="fs-5 fw-bold text-info">
                    ₹{Number(stats.totalAmount || 0).toLocaleString("en-IN")}
                  </div>
                  <small className={isLight ? "text-muted" : "text-light opacity-50"} style={{ fontSize: "0.72rem" }}>
                    Across all accounts
                  </small>
                </Card.Body>
              </Card>
            </Col>

            <Col xs={12} sm={4}>
              <Card
                className="border-0 shadow-sm hub-kpi-card"
                style={{
                  background: isLight ? "#ffffff" : "rgba(30, 41, 59, 0.7)",
                  border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "12px",
                }}
              >
                <Card.Body className="p-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className={isLight ? "text-secondary fw-medium" : "text-light opacity-75 fw-medium"}>Cash Deposited to Bank</small>
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        background: "rgba(16, 185, 129, 0.15)",
                        color: "#10b981",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <i className="bi bi-box-arrow-in-right"></i>
                    </div>
                  </div>
                  <div className="fs-5 fw-bold text-success">
                    ₹{Number(stats.cashToBank || 0).toLocaleString("en-IN")}
                  </div>
                  <small className={isLight ? "text-muted" : "text-light opacity-50"} style={{ fontSize: "0.72rem" }}>
                    Cash in hand ➔ NSIB / TSIB
                  </small>
                </Card.Body>
              </Card>
            </Col>

            <Col xs={12} sm={4}>
              <Card
                className="border-0 shadow-sm hub-kpi-card"
                style={{
                  background: isLight ? "#ffffff" : "rgba(30, 41, 59, 0.7)",
                  border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "12px",
                }}
              >
                <Card.Body className="p-3">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <small className={isLight ? "text-secondary fw-medium" : "text-light opacity-75 fw-medium"}>Total Transfer Actions</small>
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        background: "rgba(139, 92, 246, 0.15)",
                        color: "#8b5cf6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <i className="bi bi-receipt"></i>
                    </div>
                  </div>
                  <div className="fs-5 fw-bold text-primary" style={{ color: "#a78bfa !important" }}>
                    {stats.totalTransfers || 0}
                  </div>
                  <small className={isLight ? "text-muted" : "text-light opacity-50"} style={{ fontSize: "0.72rem" }}>
                    Completed contra entries
                  </small>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Filter Bar */}
          <div
            className="hub-filter-toolbar p-3 mb-3"
            style={{
              background: isLight ? "#f8fafc" : "rgba(30, 41, 59, 0.4)",
              border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.06)",
              borderRadius: "12px",
            }}
          >
            <Row className="g-2 align-items-center">
              <Col xs={12} md={4}>
                <InputGroup size="sm">
                  <InputGroup.Text
                    style={{
                      background: isLight ? "#f1f5f9" : "rgba(15, 23, 42, 0.8)",
                      borderColor: isLight ? "#cbd5e1" : "rgba(255, 255, 255, 0.15)",
                      color: isLight ? "#64748b" : "#94a3b8",
                    }}
                  >
                    <i className="bi bi-search"></i>
                  </InputGroup.Text>
                  <Form.Control
                    type="text"
                    placeholder="Search remarks, staff, accounts..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                      background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.8)",
                      borderColor: isLight ? "#cbd5e1" : "rgba(255, 255, 255, 0.15)",
                      color: isLight ? "#0f172a" : "#f8fafc",
                    }}
                  />
                  {search && (
                    <Button
                      variant="outline-secondary"
                      size="sm"
                      onClick={() => setSearch("")}
                      style={{ borderColor: isLight ? "#cbd5e1" : "rgba(255, 255, 255, 0.15)" }}
                    >
                      ✕
                    </Button>
                  )}
                </InputGroup>
              </Col>

              <Col xs={6} sm={3} md={2}>
                <Form.Select
                  size="sm"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  style={{
                    background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.8)",
                    borderColor: isLight ? "#cbd5e1" : "rgba(255, 255, 255, 0.15)",
                    color: isLight ? "#0f172a" : "#f8fafc",
                  }}
                >
                  <option value="all">All Institutions</option>
                  <option value="trycode">TryCode</option>
                  <option value="nexus">Nexus</option>
                </Form.Select>
              </Col>

              <Col xs={6} sm={3} md={2}>
                <Form.Select
                  size="sm"
                  value={fromAccount}
                  onChange={(e) => setFromAccount(e.target.value)}
                  style={{
                    background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.8)",
                    borderColor: isLight ? "#cbd5e1" : "rgba(255, 255, 255, 0.15)",
                    color: isLight ? "#0f172a" : "#f8fafc",
                  }}
                >
                  <option value="all">From: All</option>
                  <option value="cash">From: Cash in Hand</option>
                  <option value="nsib">From: NSIB Bank</option>
                  <option value="tsib">From: TSIB Bank</option>
                  <option value="other">From: Other</option>
                </Form.Select>
              </Col>

              <Col xs={6} sm={3} md={2}>
                <Form.Select
                  size="sm"
                  value={toAccount}
                  onChange={(e) => setToAccount(e.target.value)}
                  style={{
                    background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.8)",
                    borderColor: isLight ? "#cbd5e1" : "rgba(255, 255, 255, 0.15)",
                    color: isLight ? "#0f172a" : "#f8fafc",
                  }}
                >
                  <option value="all">To: All</option>
                  <option value="nsib">To: NSIB Bank</option>
                  <option value="tsib">To: TSIB Bank</option>
                  <option value="cash">To: Cash in Hand</option>
                  <option value="other">To: Other</option>
                </Form.Select>
              </Col>

              <Col xs={6} sm={3} md={2} className="d-flex gap-1">
                <Button
                  variant="primary"
                  size="sm"
                  className="w-100 fw-semibold"
                  onClick={() => fetchTransfers(1)}
                  disabled={loading}
                  style={{ borderRadius: "8px" }}
                >
                  {loading ? <Spinner animation="border" size="sm" /> : <><i className="bi bi-arrow-clockwise me-1"></i>Filter</>}
                </Button>
              </Col>
            </Row>

            {/* Date Range Row */}
            <Row className="g-2 align-items-center mt-1">
              <Col xs={6} sm={4} md={3}>
                <div className="d-flex align-items-center gap-1">
                  <small className={isLight ? "text-secondary text-nowrap" : "text-light opacity-75 text-nowrap"} style={{ fontSize: "0.75rem" }}>From:</small>
                  <Form.Control
                    type="date"
                    size="sm"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    style={{
                      background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.8)",
                      borderColor: isLight ? "#cbd5e1" : "rgba(255, 255, 255, 0.15)",
                      color: isLight ? "#0f172a" : "#f8fafc",
                    }}
                  />
                </div>
              </Col>
              <Col xs={6} sm={4} md={3}>
                <div className="d-flex align-items-center gap-1">
                  <small className={isLight ? "text-secondary text-nowrap" : "text-light opacity-75 text-nowrap"} style={{ fontSize: "0.75rem" }}>To:</small>
                  <Form.Control
                    type="date"
                    size="sm"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    style={{
                      background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.8)",
                      borderColor: isLight ? "#cbd5e1" : "rgba(255, 255, 255, 0.15)",
                      color: isLight ? "#0f172a" : "#f8fafc",
                    }}
                  />
                </div>
              </Col>
              {(startDate || endDate || fromAccount !== "all" || toAccount !== "all" || institution !== "all" || search) && (
                <Col xs={12} sm={4} md={3}>
                  <Button
                    variant="link"
                    size="sm"
                    className="text-info text-decoration-none p-0 small"
                    onClick={() => {
                      setSearch("");
                      setInstitution("all");
                      setFromAccount("all");
                      setToAccount("all");
                      setStartDate("");
                      setEndDate("");
                    }}
                  >
                    <i className="bi bi-x-circle me-1"></i>Reset Filters
                  </Button>
                </Col>
              )}
            </Row>
          </div>

          {/* Transfers Table */}
          <div
            className="table-responsive"
            style={{
              maxHeight: "440px",
              overflowY: "auto",
              borderRadius: "12px",
              border: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
              background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.5)",
            }}
          >
            <Table hover variant={isLight ? undefined : "dark"} className="mb-0 align-middle" style={{ fontSize: "0.85rem" }}>
              <thead
                style={{
                  position: "sticky",
                  top: 0,
                  background: isLight ? "#f1f5f9" : "#1e293b",
                  zIndex: 2,
                  boxShadow: "0 2px 4px rgba(0,0,0,0.1)",
                }}
              >
                <tr>
                  <th style={{ padding: "10px 12px", borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.1)" }}>Date & Time</th>
                  <th style={{ padding: "10px 12px", borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.1)" }}>Institution</th>
                  <th style={{ padding: "10px 12px", borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.1)" }}>Transfer Pathway (From ➔ To)</th>
                  <th style={{ padding: "10px 12px", borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.1)" }} className="text-end">Amount</th>
                  <th style={{ padding: "10px 12px", borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.1)" }}>Transferred By</th>
                  <th style={{ padding: "10px 12px", borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.1)" }}>Remarks</th>
                  {isAdmin && (
                    <th style={{ padding: "10px 12px", borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.1)" }} className="text-center">Action</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={isAdmin ? 7 : 6} className={`text-center py-5 ${isLight ? "text-secondary" : "text-light opacity-75"}`}>
                      <Spinner animation="border" size="sm" className="me-2 text-info" />
                      Loading transfer records...
                    </td>
                  </tr>
                ) : transfers.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 7 : 6} className="text-center py-5">
                      <div className={`${isLight ? "text-secondary" : "text-light opacity-50"} mb-2`}>
                        <i className="bi bi-arrow-left-right fs-1 d-block mb-2"></i>
                        No account transfer records found
                      </div>
                      <small className={isLight ? "text-muted" : "text-light opacity-50"}>
                        Transfers recorded between Cash and Bank accounts will appear here.
                      </small>
                    </td>
                  </tr>
                ) : (
                  transfers.map((item) => (
                    <tr
                      key={item._id}
                      style={{ borderColor: isLight ? "#e2e8f0" : "rgba(255,255,255,0.06)", cursor: "pointer" }}
                      onClick={() => {
                        setSelectedTransferForDetail(item);
                        setShowDetailModal(true);
                      }}
                    >
                      <td style={{ padding: "10px 12px" }}>
                        <div className={isLight ? "fw-semibold text-dark" : "fw-semibold text-white"}>{formatDisplayDate(item.transferDate)}</div>
                        <small className={isLight ? "text-muted d-block" : "text-light opacity-50 d-block"} style={{ fontSize: "0.72rem" }}>
                          {formatDisplayTime(item.createdAt)}
                        </small>
                      </td>

                      <td style={{ padding: "10px 12px" }}>
                        <Badge
                          bg={item.institution === "trycode" ? "primary" : "info"}
                          className="text-uppercase px-2 py-1"
                          style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}
                        >
                          {item.institution}
                        </Badge>
                      </td>

                      <td style={{ padding: "10px 12px" }}>
                        <div className="d-flex align-items-center gap-1.5 flex-wrap">
                          {getAccountBadge(item.fromAccount, item.fromOtherDetails)}
                          <i className="bi bi-arrow-right text-info mx-1" style={{ fontSize: "0.85rem" }}></i>
                          {getAccountBadge(item.toAccount, item.toOtherDetails)}
                        </div>
                      </td>

                      <td style={{ padding: "10px 12px" }} className="text-end">
                        <div className="fw-bold text-success" style={{ fontSize: "0.95rem" }}>
                          ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                        </div>
                      </td>

                      <td style={{ padding: "10px 12px" }}>
                        <div className="d-flex align-items-center gap-1.5">
                          <i className={`bi bi-person-circle ${isLight ? "text-secondary" : "text-light opacity-50"}`}></i>
                          <span className={isLight ? "fw-medium text-dark" : "fw-medium text-white"}>{item.transferredBy || "Staff"}</span>
                        </div>
                      </td>

                      <td style={{ padding: "10px 12px" }}>
                        <span
                          className={`${isLight ? "text-secondary" : "text-light opacity-75"} d-inline-block text-truncate`}
                          style={{ maxWidth: "220px", fontSize: "0.8rem" }}
                          title={item.remarks}
                        >
                          {item.remarks || "-"}
                        </span>
                      </td>

                      {isAdmin && (
                        <td style={{ padding: "10px 12px" }} className="text-center" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="outline-danger"
                            size="sm"
                            className="p-1 px-2"
                            title="Delete Transfer Record"
                            disabled={deletingId === item._id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteTransfer(item._id);
                            }}
                            style={{ borderRadius: "6px" }}
                          >
                            {deletingId === item._id ? (
                              <Spinner animation="border" size="sm" />
                            ) : (
                              <i className="bi bi-trash3"></i>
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

          {/* Pagination Controls */}
          {pagination.totalPages > 1 && (
            <div className={`d-flex justify-content-between align-items-center mt-3 pt-2 border-top ${isLight ? "border-light-subtle" : "border-secondary border-opacity-25"}`}>
              <small className={isLight ? "text-muted" : "text-light opacity-75"}>
                Showing {transfers.length} of {pagination.total} transfers (Page {pagination.page} of {pagination.totalPages})
              </small>
              <Pagination size="sm" className="mb-0">
                <Pagination.Prev
                  disabled={pagination.page <= 1 || loading}
                  onClick={() => fetchTransfers(pagination.page - 1)}
                />
                {[...Array(pagination.totalPages)].map((_, i) => (
                  <Pagination.Item
                    key={i + 1}
                    active={i + 1 === pagination.page}
                    onClick={() => fetchTransfers(i + 1)}
                    disabled={loading}
                  >
                    {i + 1}
                  </Pagination.Item>
                ))}
                <Pagination.Next
                  disabled={pagination.page >= pagination.totalPages || loading}
                  onClick={() => fetchTransfers(pagination.page + 1)}
                />
              </Pagination>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div
          className="p-3 px-sm-4 d-flex justify-content-between align-items-center"
          style={{
            borderTop: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255, 255, 255, 0.08)",
            background: isLight ? "#f8fafc" : "rgba(15, 23, 42, 0.6)",
          }}
        >
          <small className={isLight ? "text-muted" : "text-light opacity-50"}>
            Internal transfers do not affect Total Institute Revenue or Operating Expenses.
          </small>
          <Button
            variant={isLight ? "secondary" : "outline-light"}
            size="sm"
            onClick={onHide}
            style={{ borderRadius: "8px", minWidth: "90px" }}
          >
            Close
          </Button>
        </div>
      </div>
    </Modal>

      {/* Transfer Detail Modal */}
      <TransferDetailModal
        show={showDetailModal}
        onHide={() => {
          setShowDetailModal(false);
          setSelectedTransferForDetail(null);
        }}
        transfer={selectedTransferForDetail}
        isAdmin={isAdmin}
        onDelete={(id) => {
          setShowDetailModal(false);
          handleDeleteTransfer(id);
        }}
      />
    </>
  );
};

export default TransferHistoryModal;
