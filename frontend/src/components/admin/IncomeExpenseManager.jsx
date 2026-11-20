import React, { useState, useEffect, useCallback } from "react";
import {
  Container,
  Nav,
  Row,
  Col,
  Card,
  Button,
  Table,
  Badge,
  Spinner,
  Form,
  InputGroup,
  Pagination,
  Dropdown,
} from "react-bootstrap";
import PaymentView from "./ViewPayment";
import ExpenseTracker from "./ExpenseTracker";
import TransferModal from "./TransferModal";
import TransferDetailModal from "./TransferDetailModal";
import api from "../../api";
import * as XLSX from "xlsx";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { formatISTTime, formatISTDate } from "../../utils/dateUtils";
import { dispatchFinancialSync, subscribeFinancialSync } from "../../utils/syncEvents";


const ACCOUNT_CONFIG = {
  cash: { label: "Cash in Hand", bg: "success", icon: "bi-cash-stack" },
  nsib: { label: "GPay - NSIB", bg: "info", icon: "bi-bank" },
  tsib: { label: "GPay - TSIB", bg: "primary", icon: "bi-bank2" },
  bank: { label: "Bank Account", bg: "secondary", icon: "bi-credit-card-2-front" },
  other: { label: "Other A/C", bg: "warning", icon: "bi-wallet2" },
};

const IncomeExpenseManager = ({ userData, initialTab = "cashflow" }) => {
  const { auth } = useAuth();
  const { theme } = useTheme();
  const isLight = theme === "light";
  const currentUser = userData || auth?.user;
  const isSuperAdmin = currentUser?.role?.toLowerCase() === "superadmin";
  const isAdmin = isSuperAdmin || currentUser?.role?.toLowerCase() === "admin";

  // Active Top Tab: 'income' | 'expenses' | 'cashflow' | 'transfers'
  const [activeTab, setActiveTab] = useState(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // ==========================================
  // Transfers Tab State
  // ==========================================
  const [transfers, setTransfers] = useState([]);
  const [transfersLoading, setTransfersLoading] = useState(false);
  const [transfersStats, setTransfersStats] = useState({ totalAmount: 0, totalTransfers: 0, cashToBank: 0 });
  const [transfersPage, setTransfersPage] = useState(1);
  const [transfersTotalPages, setTransfersTotalPages] = useState(1);
  const [transfersTotal, setTransfersTotal] = useState(0);

  // Filters for Transfers
  const [trSearch, setTrSearch] = useState("");
  const [trInstitution, setTrInstitution] = useState("all");
  const [trFromAccount, setTrFromAccount] = useState("all");
  const [trToAccount, setTrToAccount] = useState("all");
  const [trStartDate, setTrStartDate] = useState("");
  const [trEndDate, setTrEndDate] = useState("");

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedTransferForDetail, setSelectedTransferForDetail] = useState(null);
  const [showTransferDetailModal, setShowTransferDetailModal] = useState(false);
  const [deletingTransferId, setDeletingTransferId] = useState(null);
  const [transferMessage, setTransferMessage] = useState("");

  const fetchTransfersData = useCallback(async (page = 1) => {
    setTransfersLoading(true);
    try {
      const params = {
        page,
        limit: 15,
      };
      if (trInstitution !== "all") params.institution = trInstitution;
      if (trFromAccount !== "all") params.fromAccount = trFromAccount;
      if (trToAccount !== "all") params.toAccount = trToAccount;
      if (trStartDate) params.startDate = trStartDate;
      if (trEndDate) params.endDate = trEndDate;
      if (trSearch.trim()) params.search = trSearch.trim();

      const [listRes, statsRes] = await Promise.all([
        api.get("/transfers", { params }),
        api.get("/transfers/stats", { params: { institution: trInstitution !== "all" ? trInstitution : undefined } }),
      ]);

      if (listRes.data?.success) {
        setTransfers(listRes.data.data?.transfers || []);
        setTransfersPage(listRes.data.data?.pagination?.page || 1);
        setTransfersTotalPages(listRes.data.data?.pagination?.totalPages || 1);
        setTransfersTotal(listRes.data.data?.pagination?.total || 0);
      }

      if (statsRes.data?.success) {
        const s = statsRes.data.data || {};
        setTransfersStats({
          totalAmount: s.totalTransferred || 0,
          totalTransfers: s.totalCount || 0,
          cashToBank: s.cashToBankTotal || 0,
        });
      }
    } catch (err) {
      console.error("Error fetching transfers in IncomeExpenseManager:", err);
    } finally {
      setTransfersLoading(false);
    }
  }, [trInstitution, trFromAccount, trToAccount, trStartDate, trEndDate, trSearch]);

  useEffect(() => {
    if (activeTab === "transfers") {
      fetchTransfersData(1);
    }
  }, [activeTab, fetchTransfersData]);

  // Reactive synchronization across all tabs and components
  useEffect(() => {
    const handleGlobalUpdate = () => {
      if (activeTab === "transfers") {
        fetchTransfersData(transfersPage);
      }
    };
    const unsubscribe = subscribeFinancialSync(handleGlobalUpdate);
    return () => {
      unsubscribe();
    };
  }, [fetchTransfersData, transfersPage, activeTab]);



  const resetTransferFilters = () => {
    setTrSearch("");
    setTrInstitution("all");
    setTrFromAccount("all");
    setTrToAccount("all");
    setTrStartDate("");
    setTrEndDate("");
  };

  const handleDeleteTransfer = async (id) => {
    if (!window.confirm("Are you sure you want to delete this transfer record? This action cannot be undone.")) {
      return;
    }
    setDeletingTransferId(id);
    try {
      const res = await api.delete(`/transfers/${id}`);
      if (res.data?.success) {
        setTransferMessage("Transfer record deleted successfully.");
        fetchTransfersData(transfersPage);
        dispatchFinancialSync("cashflow-updated");
        setTimeout(() => setTransferMessage(""), 3000);
      }
    } catch (err) {
      console.error("Error deleting transfer:", err);
      alert(err.response?.data?.message || "Failed to delete transfer record");
    } finally {
      setDeletingTransferId(null);
    }
  };

  const exportTransfersToExcel = () => {
    try {
      if (!transfers || transfers.length === 0) {
        alert("No transfer data available to export");
        return;
      }
      const data = transfers.map((t, idx) => ({
        "Sl No": idx + 1,
        "Date": new Date(t.transferDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
        "Institution": (t.institution || "").toUpperCase(),
        "From Account": t.fromAccount === "other" && t.fromOtherDetails ? t.fromOtherDetails : (ACCOUNT_CONFIG[t.fromAccount]?.label || t.fromAccount),
        "To Account": t.toAccount === "other" && t.toOtherDetails ? t.toOtherDetails : (ACCOUNT_CONFIG[t.toAccount]?.label || t.toAccount),
        "Amount (₹)": t.amount,
        "Transferred By": t.transferredBy || "Staff",
        "Remarks": t.remarks || "-",
      }));

      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Transfers");
      XLSX.writeFile(wb, `account_transfers_${new Date().toISOString().split("T")[0]}.xlsx`);
    } catch (err) {
      console.error("Excel export error:", err);
      alert("Failed to export transfers file");
    }
  };

  return (
    <div
      className="income-expense-manager"
      style={{
        fontFamily: "'Inter', sans-serif",
        minHeight: "100%",
        paddingBottom: "2rem",
      }}
    >
      {/* Top Header & Navigation Banner */}
      <div className="hub-header-banner p-3 p-md-3 mb-3">
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-2.5">
          <div className="d-flex align-items-center gap-2.5">
            <span
              style={{
                width: "36px",
                height: "36px",
                minWidth: "36px",
                flexShrink: 0,
                borderRadius: "10px",
                background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                boxShadow: "0 3px 10px rgba(16, 185, 129, 0.35)",
              }}
            >
              <i className="bi bi-wallet2 fs-5"></i>
            </span>
            <div>
              <h2 className="fw-bold mb-0 fs-5 d-flex align-items-center gap-2">
                <span>Income & Expenses</span>
              </h2>
              <p className="small mb-0" style={{ fontSize: "0.78rem" }}>
                Fee collections, operational expenses, cash flow & account transfers
              </p>
            </div>
          </div>

          <div className="d-flex align-items-center gap-2">
            <Button
              variant={isLight ? "outline-primary" : "outline-info"}
              size="sm"
              className="d-flex align-items-center gap-1.5 fw-semibold shadow-sm py-1.5 px-3 text-nowrap"
              onClick={() => setShowTransferModal(true)}
              style={{ borderRadius: "8px", fontSize: "0.82rem", width: "auto" }}
            >
              <i className="bi bi-arrow-left-right"></i>
              <span>Transfer Funds (⇄)</span>
            </Button>
          </div>
        </div>

        {/* Master Navigation Pills */}
        <Nav
          variant="pills"
          className="hub-nav-pills p-1 rounded-3 gap-1 gap-sm-2 flex-wrap"
        >
          <Nav.Item>
            <Nav.Link
              active={activeTab === "income"}
              onClick={() => setActiveTab("income")}
              className="d-flex align-items-center gap-1.5 py-1.5 px-3 fw-semibold cursor-pointer"
              style={{ cursor: "pointer", borderRadius: "8px", fontSize: "0.84rem" }}
            >
              <i className="bi bi-credit-card text-success"></i>
              <span>Fee Collection & Income</span>
            </Nav.Link>
          </Nav.Item>

          <Nav.Item>
            <Nav.Link
              active={activeTab === "expenses"}
              onClick={() => setActiveTab("expenses")}
              className="d-flex align-items-center gap-1.5 py-1.5 px-3 fw-semibold cursor-pointer"
              style={{ cursor: "pointer", borderRadius: "8px", fontSize: "0.84rem" }}
            >
              <i className="bi bi-receipt text-danger"></i>
              <span>Operational Expenses</span>
            </Nav.Link>
          </Nav.Item>

          <Nav.Item>
            <Nav.Link
              active={activeTab === "cashflow"}
              onClick={() => setActiveTab("cashflow")}
              className="d-flex align-items-center gap-1.5 py-1.5 px-3 fw-semibold cursor-pointer"
              style={{ cursor: "pointer", borderRadius: "8px", fontSize: "0.84rem" }}
            >
              <i className="bi bi-pie-chart text-info"></i>
              <span>Complete Cash Flow</span>
            </Nav.Link>
          </Nav.Item>

          <Nav.Item>
            <Nav.Link
              active={activeTab === "transfers"}
              onClick={() => setActiveTab("transfers")}
              className="d-flex align-items-center gap-1.5 py-1.5 px-3 fw-semibold cursor-pointer"
              style={{ cursor: "pointer", borderRadius: "8px", fontSize: "0.84rem" }}
            >
              <i className="bi bi-arrow-left-right text-warning"></i>
              <span>Account Transfers (⇄)</span>
            </Nav.Link>
          </Nav.Item>
        </Nav>
      </div>

      {/* Main Tab Views */}
      <Container fluid className="px-2 px-md-3">
        {/* TAB 1: Fee Collection & Student/Client Payments */}
        <div style={{ display: activeTab === "income" ? "block" : "none" }}>
          <PaymentView staffData={currentUser} isEmbedded={true} isActive={activeTab === "income"} />
        </div>

        {/* TAB 2: Operational Expenses */}
        <div style={{ display: activeTab === "expenses" ? "block" : "none" }}>
          <ExpenseTracker userData={currentUser} initialTab="expenses" isEmbedded={true} isActive={activeTab === "expenses"} />
        </div>

        {/* TAB 3: Complete Cash Flow Ledger (Income vs Expense) */}
        <div style={{ display: activeTab === "cashflow" ? "block" : "none" }}>
          <ExpenseTracker userData={currentUser} initialTab="cashflow" isEmbedded={true} isActive={activeTab === "cashflow"} />
        </div>

        {/* TAB 4: Dedicated Account Transfers History & Controls */}
        {activeTab === "transfers" && (
          <div className="account-transfers-tab">
            {transferMessage && (
              <div className="alert alert-success py-2 px-3 small d-flex align-items-center gap-2 mb-3">
                <i className="bi bi-check-circle-fill"></i>
                <span>{transferMessage}</span>
              </div>
            )}

            {/* KPI Summary Strip */}
            <Row className="g-2 g-md-3 mb-3">
              <Col xs={12} sm={4}>
                <Card
                  className="hub-kpi-card border-0 shadow-sm text-white"
                  style={isLight ? { borderRadius: "12px" } : {
                    background: "linear-gradient(135deg, rgba(6, 182, 212, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)",
                    border: "1px solid rgba(6, 182, 212, 0.25)",
                    borderRadius: "12px",
                  }}
                >
                  <Card.Body className="p-2.5 p-md-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="text-info small fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                        <i className="bi bi-arrow-left-right"></i> Total Transferred
                      </span>
                      <span
                        className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                        style={{ backgroundColor: "rgba(6, 182, 212, 0.2)", color: "#06b6d4", width: "28px", height: "28px" }}
                      >
                        <i className="bi bi-arrow-left-right fs-6"></i>
                      </span>
                    </div>
                    <h4 className="fw-bold text-info mb-1" style={{ fontSize: "1.35rem" }}>
                      ₹{Number(transfersStats.totalAmount || 0).toLocaleString("en-IN")}
                    </h4>
                    <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
                      Contra entries between internal accounts
                    </small>
                  </Card.Body>
                </Card>
              </Col>

              <Col xs={12} sm={4}>
                <Card
                  className="hub-kpi-card border-0 shadow-sm text-white"
                  style={isLight ? { borderRadius: "12px" } : {
                    background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)",
                    border: "1px solid rgba(16, 185, 129, 0.25)",
                    borderRadius: "12px",
                  }}
                >
                  <Card.Body className="p-2.5 p-md-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="text-success small fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                        <i className="bi bi-box-arrow-in-right"></i> Cash Deposited to Bank
                      </span>
                      <span
                        className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                        style={{ backgroundColor: "rgba(16, 185, 129, 0.2)", color: "#10b981", width: "28px", height: "28px" }}
                      >
                        <i className="bi bi-box-arrow-in-right fs-6"></i>
                      </span>
                    </div>
                    <h4 className="fw-bold text-success mb-1" style={{ fontSize: "1.35rem" }}>
                      ₹{Number(transfersStats.cashToBank || 0).toLocaleString("en-IN")}
                    </h4>
                    <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
                      Cash in Hand ➔ NSIB / TSIB / Bank
                    </small>
                  </Card.Body>
                </Card>
              </Col>

              <Col xs={12} sm={4}>
                <Card
                  className="hub-kpi-card border-0 shadow-sm text-white"
                  style={isLight ? { borderRadius: "12px" } : {
                    background: "linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)",
                    border: "1px solid rgba(245, 158, 11, 0.25)",
                    borderRadius: "12px",
                  }}
                >
                  <Card.Body className="p-2.5 p-md-3">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="text-warning small fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                        <i className="bi bi-receipt"></i> Total Transfers
                      </span>
                      <span
                        className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                        style={{ backgroundColor: "rgba(245, 158, 11, 0.2)", color: "#f59e0b", width: "28px", height: "28px" }}
                      >
                        <i className="bi bi-receipt fs-6"></i>
                      </span>
                    </div>
                    <h4 className="fw-bold text-warning mb-1" style={{ fontSize: "1.35rem" }}>
                      {transfersStats.totalTransfers || 0}
                    </h4>
                    <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
                      Logged contra transfer operations
                    </small>
                  </Card.Body>
                </Card>
              </Col>
            </Row>

            {/* Compact Filter Bar */}
            <div className="hub-filter-toolbar p-2.5 p-md-3 mb-3 shadow-sm">
              <Row className="g-2 align-items-center">
                <Col xs={12} sm={6} md={3}>
                  <InputGroup size="sm">
                    <InputGroup.Text style={{ padding: "4px 8px" }}>
                      <i className="bi bi-search"></i>
                    </InputGroup.Text>
                    <Form.Control
                      type="text"
                      placeholder="Search remarks, staff, accounts..."
                      value={trSearch}
                      onChange={(e) => setTrSearch(e.target.value)}
                      style={{ fontSize: "0.82rem" }}
                    />
                    {trSearch && (
                      <Button variant="outline-secondary" size="sm" onClick={() => setTrSearch("")}>✕</Button>
                    )}
                  </InputGroup>
                </Col>

               <Col xs={6} sm={3} md={2}>
                 <Dropdown>
                   <Dropdown.Toggle
                     variant="outline-secondary"
                     size="sm"
                     className="w-100 text-start d-flex justify-content-between align-items-center"
                     style={{ fontSize: "0.82rem" }}
                   >
                     {trInstitution === 'all'
                       ? 'Company: All'
                       : trInstitution === 'trycode'
                         ? 'TryCode'
                         : 'Nexus'}
                   </Dropdown.Toggle>
               
                   <Dropdown.Menu className="w-100 shadow-sm" data-bs-theme={isLight ? "light" : "dark"}>
                     {[
                       { value: 'all', label: 'Company: All' },
                       { value: 'trycode', label: 'TryCode' },
                       { value: 'nexus', label: 'Nexus' },
                     ].map(item => (
                       <Dropdown.Item
                         key={item.value}
                         active={trInstitution === item.value}
                         onClick={() => setTrInstitution(item.value)}
                         style={{ fontSize: "0.82rem" }}
                       >
                         {item.label}
                       </Dropdown.Item>
                     ))}
                   </Dropdown.Menu>
                 </Dropdown>
               </Col>

               <Col xs={6} sm={3} md={2}>
                 <Dropdown>
                   <Dropdown.Toggle
                     variant="outline-secondary"
                     size="sm"
                     className="w-100 text-start d-flex justify-content-between align-items-center"
                     style={{ fontSize: "0.82rem" }}
                   >
                     {[
                       { value: 'all', label: 'From: All' },
                       { value: 'cash', label: 'From: Cash' },
                       { value: 'nsib', label: 'From: NSIB' },
                       { value: 'tsib', label: 'From: TSIB' },
                       { value: 'other', label: 'From: Other' },
                     ].find(item => item.value === trFromAccount)?.label || 'From: All'}
                   </Dropdown.Toggle>
               
                   <Dropdown.Menu className="w-100 shadow-sm" data-bs-theme={isLight ? "light" : "dark"}>
                     {[
                       { value: 'all', label: 'From: All' },
                       { value: 'cash', label: 'From: Cash' },
                       { value: 'nsib', label: 'From: NSIB' },
                       { value: 'tsib', label: 'From: TSIB' },
                       { value: 'other', label: 'From: Other' },
                     ].map(item => (
                       <Dropdown.Item
                         key={item.value}
                         active={trFromAccount === item.value}
                         onClick={() => setTrFromAccount(item.value)}
                         style={{ fontSize: "0.82rem" }}
                       >
                         {item.label}
                       </Dropdown.Item>
                     ))}
                   </Dropdown.Menu>
                 </Dropdown>
               </Col>

                <Col xs={6} sm={3} md={2}>
                  <Dropdown>
                    <Dropdown.Toggle
                      variant="outline-secondary"
                      size="sm"
                      className="w-100 text-start d-flex justify-content-between align-items-center"
                      style={{ fontSize: "0.82rem" }}
                    >
                      {[
                        { value: 'all', label: 'To: All' },
                        { value: 'nsib', label: 'To: NSIB' },
                        { value: 'tsib', label: 'To: TSIB' },
                        { value: 'cash', label: 'To: Cash' },
                        { value: 'other', label: 'To: Other' },
                      ].find(item => item.value === trToAccount)?.label || 'To: All'}
                    </Dropdown.Toggle>
                
                    <Dropdown.Menu className="w-100 shadow-sm"data-bs-theme={isLight ? "light" : "dark"}>
                      {[
                        { value: 'all', label: 'To: All' },
                        { value: 'nsib', label: 'To: NSIB' },
                        { value: 'tsib', label: 'To: TSIB' },
                        { value: 'cash', label: 'To: Cash' },
                        { value: 'other', label: 'To: Other' },
                      ].map(item => (
                        <Dropdown.Item
                          key={item.value}
                          active={trToAccount === item.value}
                          onClick={() => setTrToAccount(item.value)}
                          style={{ fontSize: "0.82rem" }}
                        >
                          {item.label}
                        </Dropdown.Item>
                      ))}
                    </Dropdown.Menu>
                  </Dropdown>
                </Col>

                <Col xs={6} sm={9} md={3} className="d-flex gap-1 justify-content-end">
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    className="fw-semibold px-2.5 flex-fill flex-sm-grow-0 justify-content-center d-flex align-items-center"
                    onClick={resetTransferFilters}
                    disabled={transfersLoading}
                    style={{ borderRadius: "8px", fontSize: "0.82rem" }}
                    title="Reset Filters"
                  >
                    <i className="bi bi-arrow-counterclockwise me-1"></i>Reset
                  </Button>
                  <Button
                    variant="outline-success"
                    size="sm"
                    className="fw-semibold text-nowrap px-2.5 flex-fill flex-sm-grow-0 justify-content-center d-flex align-items-center"
                    onClick={exportTransfersToExcel}
                    disabled={transfers.length === 0}
                    style={{ borderRadius: "8px", fontSize: "0.82rem" }}
                    title="Export to Excel"
                  >
                    <i className="bi bi-file-earmark-excel me-1"></i>Excel
                  </Button>
                </Col>
              </Row>
            </div>

            {/* Transfers Table */}

           <div
             className="d-none d-md-block table-responsive shadow-sm"
             style={{
               borderRadius: "12px",
               border: isLight
                 ? "1px solid rgba(0, 0, 0, 0.1)"
                 : "1px solid rgba(255, 255, 255, 0.08)",
               background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.6)",
             }}
           >
             <Table
               hover
               variant={isLight ? undefined : "dark"}
               className="mb-0 align-middle"
               style={{ fontSize: "0.85rem", minWidth: "850px" }}
             >
               <thead style={{ background: isLight ? "#f1f5f9" : "#1e293b" }}>
                 <tr>
                   {["Date & Time", "Institution", "Transfer Pathway (From ➔ To)", "Amount", "Transferred By", "Remarks"].map((heading) => (
                     <th
                       key={heading}
                       className={heading === "Amount" ? "text-end" : ""}
                       style={{
                         padding: "12px",
                         whiteSpace: "nowrap",
                         borderColor: isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.1)",
                       }}
                     >
                       {heading}
                     </th>
                   ))}
                   {isAdmin && (
                     <th className="text-center" style={{ padding: "12px" }}>Action</th>
                   )}
                 </tr>
               </thead>
           
               <tbody>
                 {transfersLoading ? (
                   <tr>
                     <td colSpan={isAdmin ? 7 : 6} className="text-center py-5">
                       <Spinner animation="border" size="sm" className="me-2 text-info" />
                       Loading transfer records...
                     </td>
                   </tr>
                 ) : transfers.length === 0 ? (
                   <tr>
                     <td colSpan={isAdmin ? 7 : 6} className="text-center py-5">
                       <i className="bi bi-arrow-left-right fs-1 d-block mb-2 opacity-50"></i>
                       No internal account transfer records found.
                       <div>
                         <Button
                           variant="info"
                           size="sm"
                           className="text-white fw-semibold mt-2"
                           onClick={() => setShowTransferModal(true)}
                         >
                           <i className="bi bi-plus-circle me-1"></i>
                           Record First Transfer
                         </Button>
                       </div>
                     </td>
                   </tr>
                 ) : (
                   transfers.map((item) => (
                     <tr
                       key={item._id}
                       onClick={() => {
                         setSelectedTransferForDetail(item);
                         setShowTransferDetailModal(true);
                       }}
                       style={{
                         borderColor: isLight ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.06)",
                         cursor: "pointer",
                       }}
                     >
                       <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                         <div className="fw-semibold">
                           {formatISTDate(item.transferDate, {
                             day: "2-digit", month: "short", year: "numeric",
                           })}
                         </div>
                         <small className="text-muted d-block">
                           {formatISTTime(item.createdAt)}
                         </small>
                       </td>
                       <td style={{ padding: "12px" }}>
                         <Badge bg={item.institution === "trycode" ? "primary" : "info"}>
                           {item.institution}
                         </Badge>
                       </td>
                       <td style={{ padding: "12px" }}>
                         <div className="d-flex align-items-center gap-2 flex-wrap">
                           <Badge bg="success">{item.fromAccount}</Badge>
                           <i className="bi bi-arrow-right text-info"></i>
                           <Badge bg="info">{item.toAccount}</Badge>
                         </div>
                       </td>
                       <td className="text-end" style={{ padding: "12px", whiteSpace: "nowrap" }}>
                         <span className="fw-bold text-success">
                           ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                         </span>
                       </td>
                       <td style={{ padding: "12px", whiteSpace: "nowrap" }}>
                         {item.transferredBy || "Staff"}
                       </td>
                       <td style={{ padding: "12px", minWidth: "150px" }}>
                         <span className="d-inline-block text-truncate" style={{ maxWidth: "200px" }} title={item.remarks}>
                           {item.remarks || "-"}
                         </span>
                       </td>
                       {isAdmin && (
                         <td className="text-center" style={{ padding: "12px" }} onClick={(e) => e.stopPropagation()}>
                           <Button
                             variant="outline-danger"
                             size="sm"
                             disabled={deletingTransferId === item._id}
                             onClick={(e) => {
                               e.stopPropagation();
                               handleDeleteTransfer(item._id);
                             }}
                           >
                             {deletingTransferId === item._id
                               ? <Spinner animation="border" size="sm" />
                               : <i className="bi bi-trash3"></i>}
                           </Button>
                         </td>
                       )}
                     </tr>
                   ))
                 )}
               </tbody>
             </Table>
           </div>
           
           {/* Mobile - Card View */}
           <div className="d-md-none">
             {transfersLoading ? (
               <div className="text-center py-5">
                 <Spinner animation="border" size="sm" className="me-2 text-info" />
                 Loading transfer records...
               </div>
             ) : transfers.length === 0 ? (
               <div className="text-center py-4">
                 <i className="bi bi-arrow-left-right fs-1 d-block mb-2 opacity-50"></i>
                 No internal account transfer records found.
                 <div>
                   <Button
                     variant="info"
                     size="sm"
                     className="text-white fw-semibold mt-2"
                     onClick={() => setShowTransferModal(true)}
                   >
                     <i className="bi bi-plus-circle me-1"></i>
                     Record First Transfer
                   </Button>
                 </div>
               </div>
             ) : (
               <div className="d-flex flex-column gap-2">
                 {transfers.map((item) => (
                   <div
                     key={item._id}
                     className="shadow-sm p-3"
                     onClick={() => {
                       setSelectedTransferForDetail(item);
                       setShowTransferDetailModal(true);
                     }}
                     style={{
                       borderRadius: "12px",
                       border: isLight
                         ? "1px solid rgba(0,0,0,0.1)"
                         : "1px solid rgba(255,255,255,0.08)",
                       background: isLight ? "#ffffff" : "rgba(15, 23, 42, 0.6)",
                       cursor: "pointer",
                     }}
                   >
                     <div className="d-flex justify-content-between align-items-start gap-2 mb-3">
                       <div>
                         <div className={`fw-semibold ${isLight ? "text-dark" : "text-white"}`}>
                           {formatISTDate(item.transferDate, {
                             day: "2-digit", month: "short", year: "numeric",
                           })}
                         </div>
                         <small className="text-muted">
                           {formatISTTime(item.createdAt)}
                         </small>
                       </div>
                       <Badge bg={item.institution === "trycode" ? "primary" : "info"}>
                         {item.institution}
                       </Badge>
                     </div>
           
                     <div className="text-center py-2 mb-3 rounded"
                       style={{ background: isLight ? "#f1f5f9" : "rgba(255,255,255,0.05)" }}>
                       <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
                         <Badge bg="success" className="px-2 py-2">{item.fromAccount}</Badge>
                         <i className="bi bi-arrow-right text-info"></i>
                         <Badge bg="info" className="px-2 py-2">{item.toAccount}</Badge>
                       </div>
                       <div className="fw-bold text-success mt-2" style={{ fontSize: "1.15rem" }}>
                         ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                       </div>
                     </div>
           
                     <div className="d-flex justify-content-between align-items-center gap-2">
                       <div className="small">
                         <span className="text-muted">Transferred By</span>
                         <div className={`fw-medium ${isLight ? "text-dark" : "text-white"}`}>
                           <i className="bi bi-person-circle me-1"></i>
                           {item.transferredBy || "Staff"}
                         </div>
                       </div>
           
                       {isAdmin && (
                         <Button
                           variant="outline-danger"
                           size="sm"
                           onClick={(e) => {
                             e.stopPropagation();
                             handleDeleteTransfer(item._id);
                           }}
                           disabled={deletingTransferId === item._id}
                         >
                           {deletingTransferId === item._id
                             ? <Spinner animation="border" size="sm" />
                             : <i className="bi bi-trash3"></i>}
                         </Button>
                       )}
                     </div>
           
                     {item.remarks && (
                       <div className="mt-2 pt-2 border-top">
                         <small className="text-muted">Remarks</small>
                         <div className={`small ${isLight ? "text-secondary" : "text-light opacity-75"}`}>
                           {item.remarks}
                         </div>
                       </div>
                     )}
                   </div>
                 ))}
               </div>
             )}
           </div>

            {/* Pagination */}
            {transfersTotalPages > 1 && (
              <div className="d-flex justify-content-between align-items-center mt-3">
                <small className="text-light opacity-75">
                  Showing {transfers.length} of {transfersTotal} transfers (Page {transfersPage} of {transfersTotalPages})
                </small>
                <Pagination size="sm" className="mb-0">
                  <Pagination.Prev
                    disabled={transfersPage <= 1 || transfersLoading}
                    onClick={() => fetchTransfersData(transfersPage - 1)}
                  />
                  {[...Array(transfersTotalPages)].map((_, i) => (
                    <Pagination.Item
                      key={i + 1}
                      active={i + 1 === transfersPage}
                      onClick={() => fetchTransfersData(i + 1)}
                      disabled={transfersLoading}
                    >
                      {i + 1}
                    </Pagination.Item>
                  ))}
                  <Pagination.Next
                    disabled={transfersPage >= transfersTotalPages || transfersLoading}
                    onClick={() => fetchTransfersData(transfersPage + 1)}
                  />
                </Pagination>
              </div>
            )}
          </div>
        )}
      </Container>

      {/* Reusable Transfer Modal for New Transfers */}
      <TransferModal
        show={showTransferModal}
        onHide={() => setShowTransferModal(false)}
        onSuccess={() => {
          setShowTransferModal(false);
          setTransferMessage("Account transfer recorded successfully!");
          dispatchFinancialSync("cashflow-updated");
          fetchTransfersData(1);
          setTimeout(() => setTransferMessage(""), 4000);
        }}
      />

      {/* Transfer Detail Modal */}
      <TransferDetailModal
        show={showTransferDetailModal}
        onHide={() => {
          setShowTransferDetailModal(false);
          setSelectedTransferForDetail(null);
        }}
        transfer={selectedTransferForDetail}
        isAdmin={isAdmin}
        onDelete={(id) => {
          setShowTransferDetailModal(false);
          handleDeleteTransfer(id);
        }}
      />
    </div>
  );
};

export default IncomeExpenseManager;
