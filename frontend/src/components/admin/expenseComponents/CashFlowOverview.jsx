import React, { useState } from "react";
import { Row, Col, Card, Table, Form, InputGroup, Button, Badge, Spinner, Dropdown } from "react-bootstrap";
import PaginationBar from "../../common/PaginationBar";
import { formatINR } from "./expenseUtils";
import TransferModal from "../TransferModal";
import CashFlowDetailModal from "./CashFlowDetailModal";
import { useTheme } from "../../../context/ThemeContext";
import { formatISTDate, formatISTTime } from "../../../utils/dateUtils";
import { dispatchFinancialSync } from "../../../utils/syncEvents";

const CashFlowOverview = ({
  cashflowSummary,
  cashflowLoading,
  cashflowTransactions,
  cashflowTotal,
  cashflowPage,
  cashflowPages,
  cashflowLimit,
  setCashflowPage,
  setCashflowLimit,
  cashflowType,
  setCashflowType,
  cashflowCompany,
  setCashflowCompany,
  cashflowPaymentFilter,
  setCashflowPaymentFilter,
  cashflowSearch,
  setCashflowSearch,
  cashflowStartDate,
  setCashflowStartDate,
  cashflowEndDate,
  setCashflowEndDate,
  cashflowPreset,
  applyCashflowPreset,
  resetCashflowFilters,
  onRefreshCashflow,
  lastRefreshedAt,
}) => {
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedTxForDetail, setSelectedTxForDetail] = useState(null);
  const [showTxDetailModal, setShowTxDetailModal] = useState(false);
  const { theme } = useTheme();
  const isLight = theme === "light";

  return (
    <>
   
   
<style>{`
  /* 320px */
  @media (max-width: 320px) {
    .company-breakdown-inner,
    .liquid-breakdown-inner {
      flex-direction: column;
      align-items: flex-start !important;
    }

    .company-badges {
      flex-wrap: wrap;
      gap: 5px !important;
    }

    .company-badges .badge {
      font-size: 0.60rem !important;
    }

    .liquid-pills-container {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      width: 100%;
      gap: 5px !important;
    }

    .liquid-pill {
      min-width: 0;
      justify-content: center;
      padding: 5px 2px !important;
      gap: 3px !important;
      font-size: 0.62rem !important;
    }

    .liquid-pill span,
    .liquid-pill strong {
      font-size: 0.62rem !important;
    }
  }

  /* 1024px - Company & Liquid Breakdown */
  @media (min-width: 992px) and (max-width: 1199px) {
    .company-breakdown,
    .liquid-breakdown {
      flex: 0 0 100%;
      max-width: 100%;
    }

    .company-breakdown {
      border-right: 0 !important;
      border-bottom: 1px solid rgba(255,255,255,0.15);
      padding-bottom: 8px;
    }

    .liquid-breakdown {
      padding-top: 4px;
    }

    .liquid-pills-container {
      flex-wrap: wrap;
    }
  }

  /* Desktop - Company Breakdown */
  @media (min-width: 1200px) {
    .company-breakdown-inner {
      flex-direction: column;
      align-items: flex-start !important;
    }

    .company-net-label {
      margin-top: 2px;
    }
  }

  /* ==================================
     CASHFLOW FILTER TOOLBAR
     ================================== */

 /* Desktop - All Six Sections in One Line */
  @media (min-width: 992px) {
    .cashflow-toolbar-grid {
      display: grid !important;
      grid-template-columns:
        minmax(0, 1.5fr)
        minmax(0, 1fr)
        minmax(0, 1fr)
        minmax(0, 1fr)
        minmax(0, 1.7fr)
        minmax(0, 1.1fr);
      gap: 6px;
      align-items: end;
      width: 100%;
    }

    .cashflow-toolbar-grid > div {
      min-width: 0 !important;
      grid-column: auto !important;
    }

    .toolbar-search .form-control {
      min-width: 0;
      font-size: 11px !important;
      padding-left: 5px;
    }

    .cashflow-toolbar-grid .dropdown-toggle {
      min-width: 0;
      padding-left: 5px !important;
      padding-right: 5px !important;
      font-size: 11px !important;
    }

    .toolbar-date .d-flex {
      gap: 3px !important;
    }

    .toolbar-date .btn {
      min-width: 0;
      padding: 0 3px !important;
      font-size: 11px !important;
      white-space: nowrap;
    }

    .toolbar-actions .d-flex {
      gap: 4px !important;
    }

    .toolbar-actions .btn {
      min-width: 0;
      padding: 0 5px !important;
      font-size: 11px !important;
      white-space: nowrap;
    }
  }

 
/* ==================================
   TABLET - OPTION 2 LAYOUT
   ================================== */
@media (min-width: 576px) and (max-width: 991px) {

  .cashflow-toolbar-grid {
    display: grid !important;
    grid-template-columns: repeat(6, minmax(0, 1fr)) !important;
    gap: 8px !important;
    align-items: center;
    width: 100%;
  }

  .cashflow-toolbar-grid > div {
    min-width: 0 !important;
  }

  /* Search - Full Width */
  .toolbar-search {
    grid-column: 1 / -1 !important;
    width: 100%;
  }

  /* Three Dropdowns - One Row */
  .toolbar-flow,
  .toolbar-company,
  .toolbar-mode {
    grid-column: span 2 !important;
    width: 100%;
    min-width: 0;
  }

  .cashflow-toolbar-grid .dropdown-toggle {
    width: 100%;
    height: 38px !important;
    min-width: 0 !important;
    padding: 6px 8px !important;
    font-size: 12px !important;
  }

  /* Date Presets - Four Equal Buttons */
  .toolbar-date {
    grid-column: 1 / -1 !important;
    width: 100%;
  }

  .toolbar-date .d-flex {
    display: flex !important;
    gap: 6px !important;
    width: 100%;
  }

  .toolbar-date .btn {
    flex: 1 1 0 !important;
    min-width: 0 !important;
    padding: 6px 3px !important;
    height: 38px !important;
    font-size: 12px !important;
    white-space: nowrap;
  }

  /* Refresh & Reset - Left Aligned */
  .toolbar-actions {
    grid-column: 1 / -1 !important;
    width: 100%;
  }

  .toolbar-actions .d-flex {
    display: flex !important;
    justify-content: flex-start !important;
    gap: 8px !important;
  }

  .toolbar-actions .btn.flex-grow-1 {
    flex: 0 0 90px !important;
    width: 90px !important;
    min-width: 90px !important;
    max-width: 90px !important;
    height: 38px !important;
    padding: 4px 6px !important;
    font-size: 11px !important;
  }
}

  /* Mobile - Dropdowns One by One */
@media (max-width: 575px) {
  .cashflow-toolbar-grid {
    display: grid !important;
    grid-template-columns: 1fr !important;
    gap: 10px !important;
  }

  .cashflow-toolbar-grid > div {
    grid-column: 1 / -1 !important;
    width: 100% !important;
    min-width: 0 !important;
  }

  .toolbar-search,
  .toolbar-flow,
  .toolbar-company,
  .toolbar-mode,
  .toolbar-date,
  .toolbar-actions {
    grid-column: 1 / -1 !important;
    width: 100% !important;
  }

  .toolbar-actions .d-flex {
    justify-content: center !important;
  }
}
  /* Tablet - Reduce Refresh Button Size */
@media (min-width: 576px) and (max-width: 991px) {
  .toolbar-actions .btn.flex-grow-1 {
    flex: 0 0 90px !important;
    width: 90px !important;
    min-width: 90px !important;
    max-width: 90px !important;
    padding: 3px 6px !important;
    font-size: 11px !important;
    height: 30px !important;
  }
}
    

`}</style>

      {/* 1. Sleek 4-Card Financial Metric Strip (Top Row) */}
      <Row className="g-2 g-md-3 mb-3">
        {/* Total Income */}
        <Col xs={12} md={6} lg={3}>
          <Card
            className="hub-kpi-card text-white h-100 shadow-sm border-0"
            style={isLight ? { borderRadius: "12px" } : {
              background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)",
              border: "1px solid rgba(16, 185, 129, 0.25)",
              borderRadius: "12px",
            }}
          >
            <Card.Body className="p-2.5 p-md-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-success small fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                  <i className="bi bi-arrow-down-left-circle"></i> Total Revenue
                </span>
                <span
                  className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: "rgba(16, 185, 129, 0.2)", color: "#10b981", width: "28px", height: "28px" }}
                >
                  <i className="bi bi-cash-stack fs-6"></i>
                </span>
              </div>
              <h4 className="fw-bold text-success mb-1" style={{ fontSize: "1.35rem" }}>
                {cashflowLoading ? <Spinner animation="border" size="sm" /> : formatINR(cashflowSummary.totalIncome)}
              </h4>
              <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
                Fees & direct income
              </small>
            </Card.Body>
          </Card>
        </Col>

        {/* Total Expenses */}
        <Col xs={12} md={6} lg={3}>
          <Card
            className="hub-kpi-card text-white h-100 shadow-sm border-0"
            style={isLight ? { borderRadius: "12px" } : {
              background: "linear-gradient(135deg, rgba(239, 68, 68, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)",
              border: "1px solid rgba(239, 68, 68, 0.25)",
              borderRadius: "12px",
            }}
          >
            <Card.Body className="p-2.5 p-md-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-danger small fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                  <i className="bi bi-arrow-up-right-circle"></i> Total Expenses
                </span>
                <span
                  className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: "rgba(239, 68, 68, 0.2)", color: "#ef4444", width: "28px", height: "28px" }}
                >
                  <i className="bi bi-wallet2 fs-6"></i>
                </span>
              </div>
              <h4 className="fw-bold text-danger mb-1" style={{ fontSize: "1.35rem" }}>
                {cashflowLoading ? <Spinner animation="border" size="sm" /> : formatINR(cashflowSummary.totalExpense)}
              </h4>
              <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
                Operational expenditures
              </small>
            </Card.Body>
          </Card>
        </Col>

        {/* Net Profit / Balance */}
        <Col xs={12} md={6} lg={3}>
          <Card
            className="hub-kpi-card text-white h-100 shadow-sm border-0"
            style={isLight ? { borderRadius: "12px" } : {
              background: cashflowSummary.netBalance >= 0
                ? "linear-gradient(135deg, rgba(59, 130, 246, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)"
                : "linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(15, 23, 42, 0.8) 100%)",
              border: cashflowSummary.netBalance >= 0
                ? "1px solid rgba(59, 130, 246, 0.25)"
                : "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: "12px",
            }}
          >
            <Card.Body className="p-2.5 p-md-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-info small fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                  <i className="bi bi-bar-chart-line"></i> Net Cash Flow
                </span>
                <span
                  className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: "rgba(59, 130, 246, 0.2)", color: "#3b82f6", width: "28px", height: "28px" }}
                >
                  <i className="bi bi-pie-chart fs-6"></i>
                </span>
              </div>
              <h4
                className={`fw-bold mb-1 ${cashflowSummary.netBalance >= 0 ? "text-success" : "text-danger"}`}
                style={{ fontSize: "1.35rem" }}
              >
                {cashflowLoading ? <Spinner animation="border" size="sm" /> : formatINR(cashflowSummary.netBalance)}
              </h4>
              <Badge bg={cashflowSummary.netBalance >= 0 ? "success" : "danger"} style={{ fontSize: "0.68rem" }}>
                {cashflowSummary.netBalance >= 0 ? "Net Profit / Surplus" : "Net Deficit"}
              </Badge>
            </Card.Body>
          </Card>
        </Col>

        {/* Account Transfers KPI */}
        <Col xs={12} md={6} lg={3}>
          <Card
            className="hub-kpi-card text-white h-100 shadow-sm border-0"
            style={isLight ? { borderRadius: "12px" } : {
              background: "linear-gradient(135deg, rgba(6, 182, 212, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)",
              border: "1px solid rgba(6, 182, 212, 0.25)",
              borderRadius: "12px",
            }}
          >
            <Card.Body className="p-2.5 p-md-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="text-info small fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                  <i className="bi bi-arrow-left-right"></i> Account Transfers
                </span>
                <Button
                  variant="link"
                  className="p-0 text-info text-decoration-none small"
                  onClick={() => setShowTransferModal(true)}
                  title="Transfer Funds"
                >
                  <i className="bi bi-plus-circle fs-6"></i>
                </Button>
              </div>
              <h4 className="fw-bold text-info mb-1" style={{ fontSize: "1.35rem" }}>
                {cashflowLoading ? <Spinner animation="border" size="sm" /> : formatINR(cashflowSummary.transfers?.totalAmount || 0)}
              </h4>
              <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
                Cash ➔ Bank: <strong className="text-success">{cashflowLoading ? "..." : formatINR(cashflowSummary.transfers?.cashToBank || 0)}</strong>
              </small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* 2. Compact Sub-Strip: Company Split & Real-Time Liquid Balances */}
      <Card
        className="hub-substrip text-white shadow-sm border-0 mb-3"
        style={isLight ? { borderRadius: "12px" } : {
          background: "rgba(30, 41, 59, 0.6)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "12px",
        }}
      >
        <Card.Body className="py-2.5 px-3">
          <Row className="g-2 align-items-center">
            {/* Company Breakdown */}
            <Col xs={12} lg={4} className="border-end-lg border-secondary pe-lg-3 company-breakdown">
              <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap company-breakdown-inner">
                <div className="d-flex align-items-center gap-2 company-badges">
                  <Badge bg="success" className="p-1 px-2 fw-semibold" style={{ fontSize: "0.72rem", whiteSpace: "nowrap" }}>
                    TryCode: {cashflowLoading ? "..." : formatINR(cashflowSummary.byCompany?.trycode?.net || 0)}
                  </Badge>
                  <Badge
                    bg={(cashflowSummary.byCompany?.nexus?.net || 0) >= 0 ? "info" : "danger"}
                    className="p-1 px-2 fw-semibold"
                    style={{ fontSize: "0.72rem", whiteSpace: "nowrap" }}
                  >
                    Nexus: {cashflowLoading ? "..." : formatINR(cashflowSummary.byCompany?.nexus?.net || 0)}
                  </Badge>
                </div>
                <small className="text-light opacity-50" style={{ fontSize: "0.68rem" }}>
                  Company Net Split
                </small>
              </div>
            </Col>

            {/* Liquid Balances */}
            {/* <Col xs={12} lg={8} className="ps-lg-3"> */}
            <Col xs={12} lg={8} className="ps-lg-3 liquid-breakdown">
              {/* <div className="d-flex align-items-center justify-content-between flex-wrap gap-2"> */}
              <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 liquid-breakdown-inner">
                <span className="text-light opacity-75 small fw-semibold text-nowrap d-flex align-items-center gap-1" style={{ fontSize: "0.75rem" }}>
                  <i className="bi bi-wallet2 text-warning"></i> Liquid Balances:
                </span>
                <div className="liquid-pills-container d-flex align-items-center gap-1.5 gap-sm-2 flex-wrap">
                  <div className="liquid-pill px-2 py-1 rounded bg-dark border border-secondary small d-flex align-items-center gap-1.5" style={{ fontSize: "0.75rem" }}>
                    <span className="text-success fw-medium">Cash:</span>
                    <strong className={isLight ? "text-dark" : "text-white"}>
                      {cashflowLoading ? "..." : formatINR(cashflowSummary.accountBalances?.cash || 0)}
                    </strong>
                  </div>
                  <div className="liquid-pill px-2 py-1 rounded bg-dark border border-secondary small d-flex align-items-center gap-1.5" style={{ fontSize: "0.75rem" }}>
                    <span className="text-info fw-medium">NSIB:</span>
                    <strong className={isLight ? "text-dark" : "text-white"}>
                      {cashflowLoading ? "..." : formatINR(cashflowSummary.accountBalances?.nsib || 0)}
                    </strong>
                  </div>
                  <div className="liquid-pill px-2 py-1 rounded bg-dark border border-secondary small d-flex align-items-center gap-1.5" style={{ fontSize: "0.75rem" }}>
                    <span className="text-primary fw-medium">TSIB:</span>
                    <strong className={isLight ? "text-dark" : "text-white"}>
                      {cashflowLoading ? "..." : formatINR(cashflowSummary.accountBalances?.tsib || 0)}
                    </strong>
                  </div>
                  <div className="liquid-pill px-2 py-1 rounded bg-dark border border-secondary small d-flex align-items-center gap-1.5" style={{ fontSize: "0.75rem" }}>
                    <span className="text-warning fw-medium">Other:</span>
                    <strong className={isLight ? "text-dark" : "text-white"}>
                      {cashflowLoading ? "..." : formatINR(cashflowSummary.accountBalances?.other || 0)}
                    </strong>
                  </div>
                </div>
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

    
{/* 3. Compact Cashflow Filter & Search Toolbar */}

<div className="hub-filter-toolbar p-2 p-md-3 mb-3 shadow-sm rounded-3">

  <div className="cashflow-toolbar-grid">

    {/* Search */}
    <div className="toolbar-search">
      <InputGroup size="sm" style={{ height: "38px" }}>
        <InputGroup.Text className="px-2">
          <i className="bi bi-search"></i>
        </InputGroup.Text>

        <Form.Control
          type="text"
          placeholder="Search statement, member, category..."
          value={cashflowSearch}
          onChange={(e) => {
            setCashflowSearch(e.target.value);
            setCashflowPage(1);
          }}
          style={{ fontSize: "0.82rem", height: "38px" }}
        />

        {cashflowSearch && (
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => {
              setCashflowSearch("");
              setCashflowPage(1);
            }}
          >
            <i className="bi bi-x-lg"></i>
          </Button>
        )}
      </InputGroup>
    </div>

    {/* Flow Type Dropdown */}
    <div className="toolbar-flow">
      <Form.Group>
       
        <Dropdown className="w-100">
          <Dropdown.Toggle
            size="sm"
            className="w-100 d-flex justify-content-between align-items-center"
            style={{
              height: "38px",
              background: isLight ? "#f8f9fa" : "#292f36",
              color: isLight ? "#212529" : "#fff",
              border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
              borderRadius: "8px",
              fontSize: "12px"
            }}
          >
            <span className="text-truncate">
              <i className="bi bi-funnel text-info me-2"></i>
              {{
                all: "Flow: All",
                income: "Income Only",
                expense: "Expenses Only",
                transfer: "Transfers Only",
                refund: "Refunds Only"
              }[cashflowType] || "Flow: All"}
            </span>
          </Dropdown.Toggle>

          <Dropdown.Menu
            className="w-100 shadow"
            style={{
              maxHeight: "250px",
              overflowY: "auto",
              background: isLight ? "#fff" : "#292f36",
              border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
              borderRadius: "9px"
            }}
          >
            {[
              { value: "all", label: "Flow: All" },
              { value: "income", label: "Income Only (+)" },
              { value: "expense", label: "Expenses Only (-)" },
              { value: "transfer", label: "Transfers Only (⇄)" },
              { value: "refund", label: "Refunds Only (↩)" }
            ].map(item => (
              <Dropdown.Item
                key={item.value}
                onClick={() => {
                  setCashflowType(item.value);
                  setCashflowPage(1);
                }}
                className="d-flex justify-content-between align-items-center"
                style={{
                  fontSize: "12px",
                  color: isLight ? "#212529" : "#fff",
                  background:
                    cashflowType === item.value
                      ? isLight ? "#e7f1ff" : "#354454"
                      : "transparent"
                }}
              >
                <span>{item.label}</span>
                {cashflowType === item.value && (
                  <i className="bi bi-check2 text-info"></i>
                )}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      </Form.Group>
    </div>

    {/* Company Dropdown */}
    <div className="toolbar-company">
      <Form.Group>
       

        <Dropdown className="w-100">
          <Dropdown.Toggle
            size="sm"
            className="w-100 d-flex justify-content-between align-items-center"
            style={{
              height: "38px",
              background: isLight ? "#f8f9fa" : "#292f36",
              color: isLight ? "#212529" : "#fff",
              border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
              borderRadius: "8px",
              fontSize: "12px"
            }}
          >
            <span className="text-truncate">
              <i className="bi bi-buildings text-primary me-2"></i>
              {{
                all: "Company: All",
                trycode: "TryCode",
                nexus: "Nexus"
              }[cashflowCompany] || "Company: All"}
            </span>
          </Dropdown.Toggle>

          <Dropdown.Menu
            className="w-100 shadow"
            style={{
              background: isLight ? "#fff" : "#292f36",
              border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
              borderRadius: "9px"
            }}
          >
            {[
              { value: "all", label: "Company: All" },
              { value: "trycode", label: "TryCode" },
              { value: "nexus", label: "Nexus" }
            ].map(item => (
              <Dropdown.Item
                key={item.value}
                onClick={() => {
                  setCashflowCompany(item.value);
                  setCashflowPage(1);
                }}
                className="d-flex justify-content-between align-items-center"
                style={{
                  fontSize: "12px",
                  color: isLight ? "#212529" : "#fff",
                  background:
                    cashflowCompany === item.value
                      ? isLight ? "#e7f1ff" : "#354454"
                      : "transparent"
                }}
              >
                <span>{item.label}</span>
                {cashflowCompany === item.value && (
                  <i className="bi bi-check2 text-info"></i>
                )}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      </Form.Group>
    </div>

    {/* Payment Mode Dropdown */}
    <div className="toolbar-mode">
      <Form.Group>
        
        <Dropdown className="w-100">
          <Dropdown.Toggle
            size="sm"
            className="w-100 d-flex justify-content-between align-items-center"
            style={{
              height: "38px",
              background: isLight ? "#f8f9fa" : "#292f36",
              color: isLight ? "#212529" : "#fff",
              border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
              borderRadius: "8px",
              fontSize: "12px"
            }}
          >
            <span className="text-truncate">
              <i className="bi bi-credit-card text-warning me-2"></i>
              {{
                all: "Mode: All",
                cash: "Cash Only",
                gpay: "GPay",
                nsib: "NSIB Bank",
                tsib: "TSIB Bank",
                other: "Other Account"
              }[cashflowPaymentFilter || "all"] || "Mode: All"}
            </span>
          </Dropdown.Toggle>

          <Dropdown.Menu
            className="w-100 shadow"
            style={{
              background: isLight ? "#fff" : "#292f36",
              border: `1px solid ${isLight ? "#dee2e6" : "#414951"}`,
              borderRadius: "9px"
            }}
          >
            {[
              { value: "all", label: "Mode: All" },
              { value: "cash", label: "Cash Only" },
              { value: "gpay", label: "GPay (All)" },
              { value: "nsib", label: "NSIB Bank" },
              { value: "tsib", label: "TSIB Bank" },
              { value: "other", label: "Other Account" }
            ].map(item => (
              <Dropdown.Item
                key={item.value}
                onClick={() => {
                  setCashflowPaymentFilter(item.value);
                  setCashflowPage(1);
                }}
                className="d-flex justify-content-between align-items-center"
                style={{
                  fontSize: "12px",
                  color: isLight ? "#212529" : "#fff",
                  background:
                    (cashflowPaymentFilter || "all") === item.value
                      ? isLight ? "#e7f1ff" : "#354454"
                      : "transparent"
                }}
              >
                <span>{item.label}</span>
                {(cashflowPaymentFilter || "all") === item.value && (
                  <i className="bi bi-check2 text-info"></i>
                )}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      </Form.Group>
    </div>

    {/* Date Presets - Buttons (NOT Dropdown) */}
    <div className="toolbar-date">
     

      <div className="d-flex align-items-center gap-1 w-100">
        {[
          { key: "all", label: "All" },
          { key: "today", label: "Today" },
          { key: "week", label: "Week" },
          { key: "month", label: "Month" }
        ].map(p => (
          <Button
            key={p.key}
            size="sm"
            variant={
              cashflowPreset === p.key
                ? "primary"
                : "outline-secondary"
            }
            onClick={() => applyCashflowPreset(p.key)}
            className="flex-fill px-1 text-nowrap fw-medium"
            style={{
              fontSize: "0.72rem",
              height: "38px",
              borderRadius: "7px"
            }}
          >
            {p.label}
          </Button>
        ))}
      </div>
    </div>

    {/* Refresh & Reset */}
    <div className="toolbar-actions">
      
      <div className="d-flex align-items-center gap-2">
        <Button
          variant={isLight ? "outline-primary" : "outline-info"}
          size="sm"
          onClick={() => {
            if (onRefreshCashflow) onRefreshCashflow();
          }}
          disabled={cashflowLoading}
          title="Refresh live data"
          className="d-flex align-items-center justify-content-center gap-1 flex-grow-1"
          style={{
            height: "38px",
            borderRadius: "8px"
          }}
        >
          <i className={`bi bi-arrow-repeat ${cashflowLoading ? "spin" : ""}`}></i>
          <span>Refresh</span>
        </Button>

        <Button
          variant="outline-secondary"
          size="sm"
          onClick={() => {
            resetCashflowFilters();
            if (onRefreshCashflow) onRefreshCashflow();
          }}
          title="Reset Filters & Reload"
          style={{
            height: "38px",
            width: "38px",
            borderRadius: "8px"
          }}
        >
          <i className="bi bi-arrow-counterclockwise"></i>
        </Button>
      </div>
    </div>

  </div>

  {/* Custom Date Range */}
  {(cashflowStartDate ||
    cashflowEndDate ||
    cashflowPreset === "custom") && (
    <Row className="g-2 align-items-center mt-2 pt-2 border-top border-secondary">

      <Col xs={6} sm={4} md={3}>
        <InputGroup size="sm">
          <InputGroup.Text className="px-2">
            From
          </InputGroup.Text>

          <Form.Control
            type="date"
            value={cashflowStartDate}
            onChange={(e) => {
              setCashflowStartDate(e.target.value);
              setCashflowPage(1);
            }}
            style={{ fontSize: "0.78rem" }}
          />
        </InputGroup>
      </Col>

      <Col xs={6} sm={4} md={3}>
        <InputGroup size="sm">
          <InputGroup.Text className="px-2">
            To
          </InputGroup.Text>

          <Form.Control
            type="date"
            value={cashflowEndDate}
            onChange={(e) => {
              setCashflowEndDate(e.target.value);
              setCashflowPage(1);
            }}
            style={{ fontSize: "0.78rem" }}
          />
        </InputGroup>
      </Col>

    </Row>
  )}

</div>



      {/* Unified Transactions Table */}
      <Card className="bg-dark text-white border-secondary shadow-sm mb-3">
        <Card.Header className="border-secondary py-2 d-flex justify-content-between align-items-center flex-wrap gap-2">
          <div className="d-flex align-items-center gap-2">
            <h5 className="mb-0 fs-6 fw-bold">Financial Statement Ledger</h5>
            <Badge bg="secondary">{cashflowTotal} Transactions</Badge>
          </div>
          <div className="d-flex align-items-center gap-2">
            <span
              className="badge rounded-pill bg-success-subtle text-success border border-success-subtle d-inline-flex align-items-center gap-1.5 px-2 py-1"
              style={{ fontSize: "0.7rem", letterSpacing: "0.3px" }}
              title="Automatically updates when transactions, expenses or transfers are recorded"
            >
              <span
                className="rounded-circle bg-success d-inline-block"
                style={{ width: "6px", height: "6px", animation: "pulse 2s infinite" }}
              ></span>
              Live Sync Active
            </span>
            {lastRefreshedAt && (
              <small className="text-light opacity-50 d-none d-sm-inline" style={{ fontSize: "0.7rem" }}>
                Updated: {formatISTTime(lastRefreshedAt)}
              </small>
            )}
            <small className="text-muted d-none d-md-inline ms-1">
              • Merged receipts, expenditures & contra transfers
            </small>
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover variant={isLight ? undefined : "dark"} className="align-middle mb-0 text-nowrap">
              <thead style={{ backgroundColor: isLight ? "#f1f5f9" : "#0f172a" }} className={isLight ? "" : "table-dark"}>
                <tr>
                  <th className="py-3 ps-3">#</th>
                  <th className="py-3">Date</th>
                  <th className="py-3">Flow</th>
                  <th className="py-3">Company</th>
                  <th className="py-3">Category</th>
                  <th className="py-3">Amount</th>
                  <th className="py-3">Mode</th>
                  <th className="py-3">Party / Remarks</th>
                  <th className="py-3 pe-3 text-end">Recorded By</th>
                </tr>
              </thead>
              <tbody>
                {cashflowLoading && cashflowTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-5 text-muted">
                      <Spinner animation="border" size="sm" className="me-2" />
                      Loading financial statement...
                    </td>
                  </tr>
                ) : cashflowTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-1 d-block mb-2 text-secondary"></i>
                      No financial transactions found matching filters.
                    </td>
                  </tr>
                ) : (
                  cashflowTransactions.map((tx, idx) => {
                    const isIncome = tx.type === "income";
                    const isTransfer = tx.type === "transfer";
                    const isRefund = tx.type === "refund";
                    const isTrycode = tx.company === "trycode";

                    return (
                      <tr
                        key={`${tx.type}-${tx.id}`}
                        style={{
                          borderBottom: isLight ? "1px solid #e2e8f0" : "1px solid rgba(255,255,255,0.05)",
                          cursor: "pointer",
                        }}
                        onClick={() => {
                          setSelectedTxForDetail(tx);
                          setShowTxDetailModal(true);
                        }}
                      >
                        <td className="ps-3 text-muted small">
                          {(cashflowPage - 1) * cashflowLimit + idx + 1}
                        </td>
                        <td className="fw-semibold">
                          {formatISTDate(tx.date, {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td>
                          <Badge
                            bg={isIncome ? "success" : isTransfer ? "info" : isRefund ? "warning" : "danger"}
                            text={isRefund ? "dark" : undefined}
                            className="text-uppercase px-2 py-1 d-inline-flex align-items-center gap-1"
                          >
                            <i
                              className={`bi ${
                                isIncome ? "bi-arrow-down-left" : isTransfer ? "bi-arrow-left-right" : isRefund ? "bi-arrow-counterclockwise" : "bi-arrow-up-right"
                              }`}
                            ></i>
                            {isIncome ? "Income" : isTransfer ? "Transfer" : isRefund ? "Refund" : "Expense"}
                          </Badge>
                        </td>
                        <td>
                          <Badge
                            bg={isTrycode ? "success" : "info"}
                            className="text-uppercase px-2 py-1"
                          >
                            {tx.company}
                          </Badge>
                        </td>
                        <td style={{ maxWidth: "160px" }}>
                          <abbr
                            title={tx.category}
                            className="text-decoration-none d-inline-block text-truncate align-middle"
                            style={{ maxWidth: "150px", cursor: "help" }}
                          >
                            <span className={`${isLight ? "text-dark" : "text-light"} small text-truncate d-inline-block`} style={{ maxWidth: "100%" }}>{tx.category}</span>
                          </abbr>
                        </td>
                        <td
                          className={`fw-bold fs-6 ${
                            isIncome ? "text-success" : isTransfer ? "text-info" : isRefund ? "text-warning" : "text-danger"
                          }`}
                        >
                          {isIncome ? "+" : isTransfer ? "⇄" : "-"} {formatINR(tx.amount)}
                        </td>
                        <td>
                          {isTransfer ? (
                            <div className="d-flex align-items-center gap-1 flex-wrap">
                              <Badge bg="success" className="text-uppercase px-2 py-1" style={{ fontSize: "0.72rem" }}>
                                {tx.fromAccount || "CASH"}
                              </Badge>
                              <i className="bi bi-arrow-right text-info"></i>
                              <Badge bg="info" className="text-uppercase px-2 py-1" style={{ fontSize: "0.72rem" }}>
                                {tx.toAccount || "BANK"}
                              </Badge>
                            </div>
                          ) : (
                            <div className="d-flex flex-column gap-1 align-items-start">
                              <span className="badge bg-dark border border-secondary text-uppercase text-light">
                                {tx.paymentMethod}
                              </span>
                              {tx.paymentMethod === "gpay" && tx.gpayAccount && (
                                <Badge
                                  bg={
                                    tx.gpayAccount === "nsib"
                                      ? "info"
                                      : tx.gpayAccount === "tsib"
                                      ? "success"
                                      : "secondary"
                                  }
                                  className={`fw-semibold ${
                                    tx.gpayAccount === "nsib" || tx.gpayAccount === "tsib"
                                      ? "text-dark"
                                      : "text-white"
                                  }`}
                                  style={{ fontSize: "0.68rem" }}
                                  title={tx.gpayAccount === "other" ? tx.otherAccount : undefined}
                                >
                                  {tx.gpayAccount === "other"
                                    ? tx.otherAccount
                                      ? `Other: ${tx.otherAccount}`
                                      : "Other A/C"
                                    : tx.gpayAccount.toUpperCase()}
                                </Badge>
                              )}
                            </div>
                          )}
                        </td>
                        <td style={{ maxWidth: "220px" }}>
                          <abbr
                            title={`${tx.partyName ? tx.partyName + ': ' : ''}${tx.remark || '-'}`}
                            className="text-decoration-none d-inline-block text-truncate align-middle"
                            style={{ maxWidth: "210px", cursor: "help" }}
                          >
                            {tx.partyName && (
                              <strong className={`${isLight ? "text-dark" : "text-light"} d-block small text-truncate`}>
                                {tx.partyName}
                              </strong>
                            )}
                            <span className="text-muted small text-truncate d-block">
                              {tx.remark || "-"}
                            </span>
                          </abbr>
                        </td>
                        <td className="pe-3 text-end text-muted small">
                          {tx.recordedBy}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      {/* Cashflow Pagination */}
      <PaginationBar
        currentPage={cashflowPage}
        totalPages={cashflowPages}
        totalItems={cashflowTotal}
        itemsPerPage={cashflowLimit}
        onPageChange={(page) => setCashflowPage(page)}
        onItemsPerPageChange={(size) => {
          setCashflowLimit(size);
          setCashflowPage(1);
        }}
      />

      {/* Internal Account Transfer Modal */}
      <TransferModal
        show={showTransferModal}
        onHide={() => setShowTransferModal(false)}
        onSuccess={() => {
          setShowTransferModal(false);
          dispatchFinancialSync("cashflow-updated");
          if (onRefreshCashflow) {
            onRefreshCashflow();
          }
        }}
        defaultInstitution={cashflowCompany !== "all" ? cashflowCompany : "trycode"}
      />

      {/* Cashflow Transaction Detail Modal */}
      <CashFlowDetailModal
        show={showTxDetailModal}
        onHide={() => {
          setShowTxDetailModal(false);
          setSelectedTxForDetail(null);
        }}
        transaction={selectedTxForDetail}
      />
    </>
  );
};

export default CashFlowOverview;
