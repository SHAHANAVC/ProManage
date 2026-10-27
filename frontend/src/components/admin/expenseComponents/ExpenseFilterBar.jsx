import React from "react";
import { Row, Col, Form, InputGroup, Button } from "react-bootstrap";
import { PRESET_CATEGORIES } from "./expenseUtils";

const ExpenseFilterBar = ({
  searchTerm,
  setSearchTerm,
  companyFilter,
  setCompanyFilter,
  paymentFilter,
  setPaymentFilter,
  categoryFilter,
  setCategoryFilter,
  activeDatePreset,
  applyDatePreset,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  resetFilters,
  setCurrentPage,
  onRefresh,
  loading = false,
}) => {
  return (
    <div className="hub-filter-toolbar p-2.5 p-md-3 mb-3 shadow-sm">
      <Row className="g-2 align-items-center">
        {/* Search */}
        <Col xs={12} sm={6} md={3}>
          <InputGroup size="sm">
            <InputGroup.Text style={{ padding: "4px 8px" }}>
              <i className="bi bi-search"></i>
            </InputGroup.Text>
            <Form.Control
              type="text"
              placeholder="Search remark, category, account..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              style={{ fontSize: "0.82rem" }}
            />
            {searchTerm && (
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setCurrentPage(1);
                }}
              >
                ✕
              </Button>
            )}
          </InputGroup>
        </Col>

        {/* Company Filter */}
        <Col xs={6} sm={3} md={2}>
          <Form.Select
            size="sm"
            value={companyFilter}
            onChange={(e) => {
              setCompanyFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{ fontSize: "0.82rem" }}
          >
            <option value="all">Company: All</option>
            <option value="trycode">TryCode</option>
            <option value="nexus">Nexus</option>
          </Form.Select>
        </Col>

        {/* Payment Mode / Account Filter */}
        <Col xs={6} sm={3} md={2}>
          <Form.Select
            size="sm"
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{ fontSize: "0.82rem" }}
          >
            <option value="all">Payment: All</option>
            <option value="cash">Cash Only</option>
            <option value="gpay">All GPay / UPI</option>
            <option value="gpay_nsib">GPay — NSIB</option>
            <option value="gpay_tsib">GPay — TSIB</option>
            <option value="gpay_other">GPay — Other</option>
          </Form.Select>
        </Col>

        {/* Category Filter */}
        <Col xs={12} sm={4} md={2}>
          <Form.Select
            size="sm"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setCurrentPage(1);
            }}
            style={{ fontSize: "0.82rem" }}
          >
            <option value="all">Category: All</option>
            {PRESET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Form.Select>
        </Col>

        {/* Quick Date Chips + Reset Button */}
        <Col xs={12} sm={8} md={3} className="d-flex align-items-center gap-1">
          <div className="d-flex gap-1 flex-grow-1">
            {[
              { key: "all", label: "All" },
              { key: "today", label: "Today" },
              { key: "week", label: "Week" },
              { key: "month", label: "Month" },
            ].map((preset) => (
              <Button
                key={preset.key}
                size="sm"
                variant={activeDatePreset === preset.key ? "primary" : "outline-secondary"}
                onClick={() => applyDatePreset(preset.key)}
                className="flex-fill p-0 text-center fw-medium text-nowrap"
                style={{
                  fontSize: "0.72rem",
                  height: "30px",
                  lineHeight: "28px",
                  borderRadius: "6px",
                }}
              >
                {preset.label}
              </Button>
            ))}
          </div>

          {onRefresh && (
            <Button
              variant="outline-primary"
              size="sm"
              onClick={onRefresh}
              disabled={loading}
              title="Refresh expenses immediately"
              className="d-flex align-items-center gap-1 p-1 px-2 text-nowrap fw-semibold shadow-sm"
              style={{ height: "30px", borderRadius: "6px", fontSize: "0.75rem" }}
            >
              <i className={`bi bi-arrow-repeat ${loading ? "spin" : ""}`}></i>
              <span className="d-none d-lg-inline">Refresh</span>
            </Button>
          )}

          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => {
              resetFilters();
              if (onRefresh) onRefresh();
            }}
            title="Reset Filters & Reload"
            className="p-1 px-2 text-nowrap"
            style={{ height: "30px", borderRadius: "6px" }}
          >
            <i className="bi bi-arrow-counterclockwise"></i>
          </Button>
        </Col>
      </Row>

      {/* Custom Date Range (Only if dates selected or custom preset) */}
      {(startDate || endDate || activeDatePreset === "custom") && (
        <Row className="g-2 align-items-center mt-1 pt-2 border-top border-secondary">
          <Col xs={6} sm={4} md={3}>
            <InputGroup size="sm">
              <InputGroup.Text style={{ fontSize: "0.72rem" }}>
                From
              </InputGroup.Text>
              <Form.Control
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCurrentPage(1);
                }}
                style={{ fontSize: "0.78rem" }}
              />
            </InputGroup>
          </Col>
          <Col xs={6} sm={4} md={3}>
            <InputGroup size="sm">
              <InputGroup.Text style={{ fontSize: "0.72rem" }}>
                To
              </InputGroup.Text>
              <Form.Control
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                }}
                style={{ fontSize: "0.78rem" }}
              />
            </InputGroup>
          </Col>
        </Row>
      )}
    </div>
  );
};

export default ExpenseFilterBar;
