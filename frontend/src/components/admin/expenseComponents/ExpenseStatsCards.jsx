import React from "react";
import { Row, Col, Card, Spinner } from "react-bootstrap";
import { formatINR } from "./expenseUtils";
import { useTheme } from "../../../context/ThemeContext";

const ExpenseStatsCards = ({ stats, statsLoading }) => {
  const { theme } = useTheme();
  const isLight = theme === "light";

  return (
    <Row className="g-2 g-md-3 mb-3">
      {/* All-Time Total */}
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
                <i className="bi bi-wallet2"></i> Total Expenses
              </span>
              <span
                className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "rgba(239, 68, 68, 0.2)", color: "#ef4444", width: "28px", height: "28px" }}
              >
                <i className="bi bi-wallet2 fs-6"></i>
              </span>
            </div>
            <h4 className="fw-bold text-danger mb-1" style={{ fontSize: "1.35rem" }}>
              {statsLoading ? <Spinner animation="border" size="sm" /> : formatINR(stats.totalAmount)}
            </h4>
            <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
              {stats.totalCount || 0} recorded entries
            </small>
          </Card.Body>
        </Card>
      </Col>

      {/* This Month */}
      <Col xs={12} md={6} lg={3}>
        <Card
          className="hub-kpi-card text-white h-100 shadow-sm border-0"
          style={isLight ? { borderRadius: "12px" } : {
            background: "linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(15, 23, 42, 0.8) 100%)",
            border: "1px solid rgba(245, 158, 11, 0.25)",
            borderRadius: "12px",
          }}
        >
          <Card.Body className="p-2.5 p-md-3">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-warning small fw-semibold text-uppercase d-flex align-items-center gap-1" style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}>
                <i className="bi bi-calendar-check"></i> This Month
              </span>
              <span
                className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "rgba(245, 158, 11, 0.2)", color: "#f59e0b", width: "28px", height: "28px" }}
              >
                <i className="bi bi-calendar-check fs-6"></i>
              </span>
            </div>
            <h4 className="fw-bold text-warning mb-1" style={{ fontSize: "1.35rem" }}>
              {statsLoading ? <Spinner animation="border" size="sm" /> : formatINR(stats.currentMonthTotal)}
            </h4>
            <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
              Current calendar month
            </small>
          </Card.Body>
        </Card>
      </Col>

      {/* TryCode Total */}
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
                <i className="bi bi-building"></i> TryCode Spend
              </span>
              <span
                className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "rgba(16, 185, 129, 0.2)", color: "#10b981", width: "28px", height: "28px" }}
              >
                <i className="bi bi-building fs-6"></i>
              </span>
            </div>
            <h4 className="fw-bold text-success mb-1" style={{ fontSize: "1.35rem" }}>
              {statsLoading ? <Spinner animation="border" size="sm" /> : formatINR(stats.byCompany?.trycode)}
            </h4>
            <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
              TryCode branch operations
            </small>
          </Card.Body>
        </Card>
      </Col>

      {/* Nexus Total */}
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
                <i className="bi bi-buildings"></i> Nexus Spend
              </span>
              <span
                className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "rgba(6, 182, 212, 0.2)", color: "#06b6d4", width: "28px", height: "28px" }}
              >
                <i className="bi bi-buildings fs-6"></i>
              </span>
            </div>
            <h4 className="fw-bold text-info mb-1" style={{ fontSize: "1.35rem" }}>
              {statsLoading ? <Spinner animation="border" size="sm" /> : formatINR(stats.byCompany?.nexus)}
            </h4>
            <small className="text-light opacity-60 d-block" style={{ fontSize: "0.72rem" }}>
              Nexus branch operations
            </small>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
};

export default ExpenseStatsCards;
