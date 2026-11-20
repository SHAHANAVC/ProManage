import React from "react";
import { Row, Col, Form, InputGroup, Button, Dropdown } from "react-bootstrap";
import { PRESET_CATEGORIES } from "./expenseUtils";
import { useTheme } from "../../../context/ThemeContext";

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
  const { theme } = useTheme()
  const isLight = theme === "light";
  return (
    
    <div className="hub-filter-toolbar p-2.5 p-md-3 mb-3 shadow-sm">
      <Row className="g-2 align-items-center">
        {/* Search */}
        <Col xl={3} xs={12} sm={6} md={5}>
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
       <Col xl={2} xs={6} sm={3} md={3}>
         <Dropdown>
           <Dropdown.Toggle
             variant="outline-secondary"
             size="sm"
             className="w-100 text-start d-flex justify-content-between align-items-center"
             style={{ fontSize: "0.82rem" }}
           >
             {[
               { value: 'all', label: 'Company: All' },
               { value: 'trycode', label: 'TryCode' },
               { value: 'nexus', label: 'Nexus' },
             ].find(item => item.value === companyFilter)?.label || 'Company: All'}
           </Dropdown.Toggle>
       
           <Dropdown.Menu className="w-100 shadow-sm" data-bs-theme={isLight ? "light" : "dark"}>
             {[
               { value: 'all', label: 'Company: All' },
               { value: 'trycode', label: 'TryCode' },
               { value: 'nexus', label: 'Nexus' },
             ].map(item => (
               <Dropdown.Item
                 key={item.value}
                 active={companyFilter === item.value}
                 onClick={() => {
                   setCompanyFilter(item.value);
                   setCurrentPage(1);
                 }}
                 style={{ fontSize: "0.82rem" }}
               >
                 {item.label}
               </Dropdown.Item>
             ))}
           </Dropdown.Menu>
         </Dropdown>
       </Col>

        {/* Payment Mode / Account Filter */}
       <Col xl={2} xs={6} sm={3} md={3}>
         <Dropdown>
           <Dropdown.Toggle
             variant="outline-secondary"
             size="sm"
             className="w-100 text-start d-flex justify-content-between align-items-center"
             style={{ fontSize: "0.82rem" }}
           >
             {[
               { value: 'all', label: 'Payment: All' },
               { value: 'cash', label: 'Cash Only' },
               { value: 'gpay', label: 'All GPay / UPI' },
               { value: 'gpay_nsib', label: 'GPay — NSIB' },
               { value: 'gpay_tsib', label: 'GPay — TSIB' },
               { value: 'gpay_other', label: 'GPay — Other' },
             ].find(item => item.value === paymentFilter)?.label || 'Payment: All'}
           </Dropdown.Toggle>
       
           <Dropdown.Menu className="w-100 shadow-sm" data-bs-theme={isLight ? "light" : "dark"}>
             {[
               { value: 'all', label: 'Payment: All' },
               { value: 'cash', label: 'Cash Only' },
               { value: 'gpay', label: 'All GPay / UPI' },
               { value: 'gpay_nsib', label: 'GPay — NSIB' },
               { value: 'gpay_tsib', label: 'GPay — TSIB' },
               { value: 'gpay_other', label: 'GPay — Other' },
             ].map(item => (
               <Dropdown.Item
                 key={item.value}
                 active={paymentFilter === item.value}
                 onClick={() => {
                   setPaymentFilter(item.value);
                   setCurrentPage(1);
                 }}
                 style={{ fontSize: "0.82rem" }}
               >
                 {item.label}
               </Dropdown.Item>
             ))}
           </Dropdown.Menu>
         </Dropdown>
       </Col>

       {/* Category Filter */}
       <Col xl={2} xs={12} sm={4} md={3}>
         <Dropdown>
           <Dropdown.Toggle
             variant="outline-secondary"
             size="sm"
             className="w-100 text-start d-flex justify-content-between align-items-center"
             style={{ fontSize: "0.82rem" }}
           >
             {categoryFilter === 'all' ? 'Category: All' : categoryFilter}
           </Dropdown.Toggle>
       
           <Dropdown.Menu className="w-100% shadow-sm" data-bs-theme={isLight ? "light" : "dark"}>
             <Dropdown.Item
               active={categoryFilter === 'all'}
               onClick={() => {
                 setCategoryFilter('all');
                 setCurrentPage(1);
               }}
               style={{ fontSize: "0.82rem" }}
             >
               Category: All
             </Dropdown.Item>
       
             {PRESET_CATEGORIES.map((cat) => (
               <Dropdown.Item
                 key={cat}
                 active={categoryFilter === cat}
                 onClick={() => {
                   setCategoryFilter(cat);
                   setCurrentPage(1);
                 }}
                 style={{ fontSize: "0.82rem" }}
               >
                 {cat}
               </Dropdown.Item>
             ))}
           </Dropdown.Menu>
         </Dropdown>
       </Col>
        {/* Quick Date Chips + Reset Button */}
        <Col xl={3} xs={12} sm={8} md={8} className="d-flex align-items-center gap-1">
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
