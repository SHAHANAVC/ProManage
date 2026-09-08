import React from "react";
import { Row, Col, Card, Form, InputGroup, Button } from "react-bootstrap";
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
}) => {
  return (
    <Card className="bg-dark text-white border-secondary mb-4 shadow-sm">
      <Card.Body className="p-3">
        <Row className="g-2 g-md-3">
          {/* Search */}
          <Col xs={12} md={3}>
            <Form.Label className="small text-muted mb-1">Search Expenses</Form.Label>
            <InputGroup size="sm">
              <InputGroup.Text className="bg-dark text-white border-secondary">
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
                className="bg-dark text-white border-secondary"
              />
            </InputGroup>
          </Col>

          {/* Company Filter */}
          <Col xs={6} md={2}>
            <Form.Label className="small text-muted mb-1">Company</Form.Label>
            <Form.Select
              size="sm"
              value={companyFilter}
              onChange={(e) => {
                setCompanyFilter(e.target.value);
                setCurrentPage(1);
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
            <Form.Label className="small text-muted mb-1">Payment / Account</Form.Label>
            <Form.Select
              size="sm"
              value={paymentFilter}
              onChange={(e) => {
                setPaymentFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-dark text-white border-secondary"
            >
              <option value="all">All Payments</option>
              <option value="cash">Cash Only</option>
              <option value="gpay">All GPay / UPI</option>
              <option value="gpay_nsib">GPay — NSIB</option>
              <option value="gpay_tsib">GPay — TSIB</option>
              <option value="gpay_other">GPay — Other</option>
            </Form.Select>
          </Col>

          {/* Category Filter */}
          <Col xs={6} md={2}>
            <Form.Label className="small text-muted mb-1">Category</Form.Label>
            <Form.Select
              size="sm"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-dark text-white border-secondary"
            >
              <option value="all">All Categories</option>
              {PRESET_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Form.Select>
          </Col>

          {/* Date Range Preset Chips */}
          <Col xs={6} md={3}>
            <Form.Label className="small text-muted mb-1">Quick Date</Form.Label>
            <div className="d-flex gap-1">
              {[
                { key: "all", label: "All" },
                { key: "today", label: "Today" },
                { key: "week", label: "Week" },
                { key: "month", label: "Month" },
              ].map((preset) => (
                <Button
                  key={preset.key}
                  size="sm"
                  variant={
                    activeDatePreset === preset.key ? "primary" : "outline-secondary"
                  }
                  onClick={() => applyDatePreset(preset.key)}
                  className="flex-fill py-1 px-2 text-capitalize"
                  style={{ fontSize: "0.75rem" }}
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </Col>

          {/* Custom Date Inputs */}
          <Col xs={6} md={3}>
            <Form.Label className="small text-muted mb-1">From Date</Form.Label>
            <Form.Control
              type="date"
              size="sm"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-dark text-white border-secondary"
            />
          </Col>

          <Col xs={6} md={3}>
            <Form.Label className="small text-muted mb-1">To Date</Form.Label>
            <Form.Control
              type="date"
              size="sm"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-dark text-white border-secondary"
            />
          </Col>

          {/* Reset Filters */}
          <Col xs={12} md={6} className="d-flex align-items-end justify-content-end">
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={resetFilters}
              className="d-flex align-items-center gap-1"
            >
              <i className="bi bi-arrow-counterclockwise"></i> Reset Filters
            </Button>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
};

export default ExpenseFilterBar;
