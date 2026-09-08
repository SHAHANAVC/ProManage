import React from "react";
import { Row, Col, Card, Table, Form, InputGroup, Button, Badge, Spinner } from "react-bootstrap";
import PaginationBar from "../../common/PaginationBar";
import { formatINR } from "./expenseUtils";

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
}) => {
  return (
    <>
      {/* Financial Summary Cards */}
      <Row className="g-3 mb-4">
        {/* Total Income */}
        <Col xs={12} sm={6} lg={4}>
          <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="text-success small fw-semibold text-uppercase d-flex align-items-center gap-1">
                    <i className="bi bi-arrow-down-left-circle"></i> Total Revenue (Income)
                  </div>
                  <h3 className="fw-bold text-success mb-0 mt-1">
                    {cashflowLoading ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      formatINR(cashflowSummary.totalIncome)
                    )}
                  </h3>
                  <small className="text-muted">From fees & client payments</small>
                </div>
                <div
                  className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: "rgba(16, 185, 129, 0.15)", color: "#10b981" }}
                >
                  <i className="bi bi-cash-stack fs-3"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Total Expenses */}
        <Col xs={12} sm={6} lg={4}>
          <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="text-danger small fw-semibold text-uppercase d-flex align-items-center gap-1">
                    <i className="bi bi-arrow-up-right-circle"></i> Total Expenses
                  </div>
                  <h3 className="fw-bold text-danger mb-0 mt-1">
                    {cashflowLoading ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      formatINR(cashflowSummary.totalExpense)
                    )}
                  </h3>
                  <small className="text-muted">Total operational spent</small>
                </div>
                <div
                  className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: "rgba(239, 68, 68, 0.15)", color: "#ef4444" }}
                >
                  <i className="bi bi-wallet2 fs-3"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Net Profit / Balance */}
        <Col xs={12} sm={12} lg={4}>
          <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-start">
                <div>
                  <div className="text-info small fw-semibold text-uppercase d-flex align-items-center gap-1">
                    <i className="bi bi-bar-chart-line"></i> Net Balance / Cash Flow
                  </div>
                  <h3
                    className={`fw-bold mb-0 mt-1 ${
                      cashflowSummary.netBalance >= 0 ? "text-success" : "text-danger"
                    }`}
                  >
                    {cashflowLoading ? (
                      <Spinner animation="border" size="sm" />
                    ) : (
                      formatINR(cashflowSummary.netBalance)
                    )}
                  </h3>
                  <span
                    className={`badge ${
                      cashflowSummary.netBalance >= 0 ? "bg-success" : "bg-danger"
                    } mt-1`}
                  >
                    {cashflowSummary.netBalance >= 0 ? "Net Profit / Surplus" : "Net Deficit"}
                  </span>
                </div>
                <div
                  className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                  style={{ backgroundColor: "rgba(59, 130, 246, 0.15)", color: "#3b82f6" }}
                >
                  <i className="bi bi-pie-chart fs-3"></i>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* TryCode vs Nexus Comparison Strip */}
        <Col xs={12} md={6}>
          <Card className="bg-dark text-white border-secondary shadow-sm">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-bold text-success">
                  <i className="bi bi-building me-1"></i> TryCode Financials
                </span>
                <Badge bg="success">
                  Net: {formatINR(cashflowSummary.byCompany?.trycode?.net)}
                </Badge>
              </div>
              <div className="d-flex justify-content-between small text-muted">
                <span>
                  Income:{" "}
                  <strong className="text-light">
                    {formatINR(cashflowSummary.byCompany?.trycode?.income)}
                  </strong>
                </span>
                <span>
                  Expense:{" "}
                  <strong className="text-light">
                    {formatINR(cashflowSummary.byCompany?.trycode?.expense)}
                  </strong>
                </span>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col xs={12} md={6}>
          <Card className="bg-dark text-white border-secondary shadow-sm">
            <Card.Body className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-bold text-info">
                  <i className="bi bi-bank me-1"></i> Nexus Financials
                </span>
                <Badge
                  bg={
                    (cashflowSummary.byCompany?.nexus?.net || 0) >= 0
                      ? "info"
                      : "danger"
                  }
                >
                  Net: {formatINR(cashflowSummary.byCompany?.nexus?.net)}
                </Badge>
              </div>
              <div className="d-flex justify-content-between small text-muted">
                <span>
                  Income:{" "}
                  <strong className="text-light">
                    {formatINR(cashflowSummary.byCompany?.nexus?.income)}
                  </strong>
                </span>
                <span>
                  Expense:{" "}
                  <strong className="text-light">
                    {formatINR(cashflowSummary.byCompany?.nexus?.expense)}
                  </strong>
                </span>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Filter Toolbar for Cash Flow */}
      <Card className="bg-dark text-white border-secondary shadow-sm mb-4">
        <Card.Body className="p-3">
          <Row className="g-2 align-items-center">
            {/* Search Input */}
            <Col xs={12} md={3}>
              <Form.Label className="small text-muted mb-1">Search Statement</Form.Label>
              <InputGroup size="sm">
                <InputGroup.Text className="bg-dark text-secondary border-secondary">
                  <i className="bi bi-search"></i>
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Search member, party, remark, category..."
                  value={cashflowSearch}
                  onChange={(e) => {
                    setCashflowSearch(e.target.value);
                    setCashflowPage(1);
                  }}
                  className="bg-dark text-white border-secondary"
                />
              </InputGroup>
            </Col>

            {/* Flow Type Toggle */}
            <Col xs={6} md={2}>
              <Form.Label className="small text-muted mb-1">Flow Type</Form.Label>
              <Form.Select
                size="sm"
                value={cashflowType}
                onChange={(e) => {
                  setCashflowType(e.target.value);
                  setCashflowPage(1);
                }}
                className="bg-dark text-white border-secondary"
              >
                <option value="all">All Transactions</option>
                <option value="income">Income Only (+)</option>
                <option value="expense">Expenses Only (-)</option>
              </Form.Select>
            </Col>

            {/* Company Filter */}
            <Col xs={6} md={2}>
              <Form.Label className="small text-muted mb-1">Company</Form.Label>
              <Form.Select
                size="sm"
                value={cashflowCompany}
                onChange={(e) => {
                  setCashflowCompany(e.target.value);
                  setCashflowPage(1);
                }}
                className="bg-dark text-white border-secondary"
              >
                <option value="all">All Companies</option>
                <option value="trycode">TryCode</option>
                <option value="nexus">Nexus</option>
              </Form.Select>
            </Col>

            {/* Payment Mode / Account Filter */}
            <Col xs={6} md={2}>
              <Form.Label className="small text-muted mb-1">Mode / Account</Form.Label>
              <Form.Select
                size="sm"
                value={cashflowPaymentFilter || "all"}
                onChange={(e) => {
                  setCashflowPaymentFilter(e.target.value);
                  setCashflowPage(1);
                }}
                className="bg-dark text-white border-secondary"
              >
                <option value="all">All Modes / A/C</option>
                <option value="cash">Cash Only</option>
                <option value="gpay">GPay (All)</option>
                <option value="nsib">NSIB (Nexus Bank)</option>
                <option value="tsib">TSIB (TryCode Bank)</option>
                <option value="other">Other Account</option>
              </Form.Select>
            </Col>

            {/* Quick Date Presets */}
            <Col xs={6} md={3}>
              <Form.Label className="small text-muted mb-1">Quick Date</Form.Label>
              <div className="d-flex gap-1">
                {[
                  { key: "all", label: "All" },
                  { key: "today", label: "Today" },
                  { key: "week", label: "Week" },
                  { key: "month", label: "Month" },
                ].map((p) => (
                  <Button
                    key={p.key}
                    size="sm"
                    variant={
                      cashflowPreset === p.key ? "primary" : "outline-secondary"
                    }
                    onClick={() => applyCashflowPreset(p.key)}
                    className="flex-fill py-1 px-2 text-capitalize"
                    style={{ fontSize: "0.75rem" }}
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
            </Col>

            {/* Custom Dates */}
            <Col xs={6} md={3}>
              <Form.Label className="small text-muted mb-1">From Date</Form.Label>
              <Form.Control
                type="date"
                size="sm"
                value={cashflowStartDate}
                onChange={(e) => {
                  setCashflowStartDate(e.target.value);
                  setCashflowPage(1);
                }}
                className="bg-dark text-white border-secondary"
              />
            </Col>

            <Col xs={6} md={3}>
              <Form.Label className="small text-muted mb-1">To Date</Form.Label>
              <Form.Control
                type="date"
                size="sm"
                value={cashflowEndDate}
                onChange={(e) => {
                  setCashflowEndDate(e.target.value);
                  setCashflowPage(1);
                }}
                className="bg-dark text-white border-secondary"
              />
            </Col>

            {/* Reset Filters */}
            <Col xs={12} md={6} className="d-flex align-items-end justify-content-end">
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={resetCashflowFilters}
                className="d-flex align-items-center gap-1"
              >
                <i className="bi bi-x-circle"></i> Clear Filters
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Unified Transactions Table */}
      <Card className="bg-dark text-white border-secondary shadow-sm mb-3">
        <Card.Header className="border-secondary py-2 d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2">
            <h5 className="mb-0 fs-6 fw-bold">Financial Statement Ledger</h5>
            <Badge bg="secondary">{cashflowTotal} Transactions</Badge>
          </div>
          <small className="text-muted">
            Showing merged revenue receipts and expenditures
          </small>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover variant="dark" className="align-middle mb-0 text-nowrap">
              <thead style={{ backgroundColor: "#0f172a" }}>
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
                {cashflowLoading ? (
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
                    const isTrycode = tx.company === "trycode";

                    return (
                      <tr
                        key={`${tx.type}-${tx.id}`}
                        style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}
                      >
                        <td className="ps-3 text-muted small">
                          {(cashflowPage - 1) * cashflowLimit + idx + 1}
                        </td>
                        <td className="fw-semibold">
                          {new Date(tx.date).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td>
                          <Badge
                            bg={isIncome ? "success" : "danger"}
                            className="text-uppercase px-2 py-1 d-inline-flex align-items-center gap-1"
                          >
                            <i
                              className={`bi ${
                                isIncome ? "bi-arrow-down-left" : "bi-arrow-up-right"
                              }`}
                            ></i>
                            {isIncome ? "Income" : "Expense"}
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
                            <span className="text-light small text-truncate d-inline-block" style={{ maxWidth: "100%" }}>{tx.category}</span>
                          </abbr>
                        </td>
                        <td
                          className={`fw-bold fs-6 ${
                            isIncome ? "text-success" : "text-danger"
                          }`}
                        >
                          {isIncome ? "+" : "-"} {formatINR(tx.amount)}
                        </td>
                        <td>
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
                        </td>
                        <td style={{ maxWidth: "220px" }}>
                          <abbr
                            title={`${tx.partyName ? tx.partyName + ': ' : ''}${tx.remark || '-'}`}
                            className="text-decoration-none d-inline-block text-truncate align-middle"
                            style={{ maxWidth: "210px", cursor: "help" }}
                          >
                            {tx.partyName && (
                              <strong className="text-light d-block small text-truncate">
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
    </>
  );
};

export default CashFlowOverview;
