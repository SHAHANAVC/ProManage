import React from "react";
import { Row, Col, Card, Spinner } from "react-bootstrap";
import { formatINR } from "./expenseUtils";

const ExpenseStatsCards = ({ stats, statsLoading }) => {
  return (
    <Row className="g-3 mb-4">
      {/* All-Time Total */}
      <Col xs={12} sm={6} lg={3}>
        <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
          <Card.Body className="p-3">
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <div className="text-muted small fw-semibold text-uppercase">
                  Total Expenses
                </div>
                <h4 className="fw-bold text-danger mb-0 mt-1">
                  {statsLoading ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    formatINR(stats.totalAmount)
                  )}
                </h4>
                <small className="text-muted">
                  {stats.totalCount || 0} recorded entries
                </small>
              </div>
              <div
                className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "rgba(239, 68, 68, 0.15)", color: "#ef4444" }}
              >
                <i className="bi bi-wallet2 fs-4"></i>
              </div>
            </div>
          </Card.Body>
        </Card>
      </Col>

      {/* This Month */}
      <Col xs={12} sm={6} lg={3}>
        <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
          <Card.Body className="p-3">
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <div className="text-muted small fw-semibold text-uppercase">
                  This Month
                </div>
                <h4 className="fw-bold text-warning mb-0 mt-1">
                  {statsLoading ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    formatINR(stats.currentMonthTotal)
                  )}
                </h4>
                <small className="text-muted">Current calendar month</small>
              </div>
              <div
                className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "rgba(245, 158, 11, 0.15)", color: "#f59e0b" }}
              >
                <i className="bi bi-calendar-check fs-4"></i>
              </div>
            </div>
          </Card.Body>
        </Card>
      </Col>

      {/* TryCode Total */}
      <Col xs={12} sm={6} lg={3}>
        <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
          <Card.Body className="p-3">
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <div className="text-muted small fw-semibold text-uppercase">
                  TryCode Total
                </div>
                <h4 className="fw-bold text-success mb-0 mt-1">
                  {statsLoading ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    formatINR(stats.byCompany?.trycode)
                  )}
                </h4>
                <small className="text-muted">TryCode operations</small>
              </div>
              <div
                className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "rgba(16, 185, 129, 0.15)", color: "#10b981" }}
              >
                <i className="bi bi-building fs-4"></i>
              </div>
            </div>
          </Card.Body>
        </Card>
      </Col>

      {/* Nexus Total */}
      <Col xs={12} sm={6} lg={3}>
        <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
          <Card.Body className="p-3">
            <div className="d-flex justify-content-between align-items-start">
              <div>
                <div className="text-muted small fw-semibold text-uppercase">
                  Nexus Total
                </div>
                <h4 className="fw-bold text-info mb-0 mt-1">
                  {statsLoading ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    formatINR(stats.byCompany?.nexus)
                  )}
                </h4>
                <small className="text-muted">Nexus operations</small>
              </div>
              <div
                className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                style={{ backgroundColor: "rgba(6, 182, 212, 0.15)", color: "#06b6d4" }}
              >
                <i className="bi bi-buildings fs-4"></i>
              </div>
            </div>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
};

export default ExpenseStatsCards;
