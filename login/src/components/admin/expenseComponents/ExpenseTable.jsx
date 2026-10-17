import React, { useState } from "react";
import { Card, Table, Badge, Button, Spinner } from "react-bootstrap";
import PaginationBar from "../../common/PaginationBar";
import { formatINR } from "./expenseUtils";
import { useTheme } from "../../../context/ThemeContext";
import ExpenseDetailModal from "./ExpenseDetailModal";
import { formatISTDate } from "../../../utils/dateUtils";

const ExpenseTable = ({
  expenses,
  loading,
  totalItems,
  currentPage,
  totalPages,
  itemsPerPage,
  setCurrentPage,
  setItemsPerPage,
  canModify,
  handleOpenEdit,
  handleOpenDelete,
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const [selectedExpenseForDetail, setSelectedExpenseForDetail] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  return (
    <>
      <Card className="bg-dark text-white border-secondary shadow-sm mb-3">
        <Card.Header className="border-secondary py-2 d-flex justify-content-between align-items-center">
          <div className="d-flex align-items-center gap-2">
            <h5 className="mb-0 fs-6 fw-bold">Expense Records</h5>
            <Badge bg="secondary">{totalItems} Total</Badge>
          </div>
          {!canModify && (
            <small className="text-muted">
              <i className="bi bi-info-circle me-1"></i> Edit/Delete restricted to Admin & SuperAdmin
            </small>
          )}
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover variant={isLight ? undefined : "dark"} className="align-middle mb-0 text-nowrap">
              <thead style={{ backgroundColor: isLight ? "#f1f5f9" : "#1e293b" }} className={isLight ? "" : "table-dark"}>
                <tr>
                  <th className="py-3 ps-3">#</th>
                  <th className="py-3">Date</th>
                  <th className="py-3">Company</th>
                  <th className="py-3" style={{ maxWidth: "160px" }}>Category</th>
                  <th className="py-3">Amount</th>
                  <th className="py-3">Payment Mode</th>
                  <th className="py-3" style={{ maxWidth: "200px" }}>Remark</th>
                  <th className="py-3" style={{ maxWidth: "140px" }}>Recorded By</th>
                  <th className="py-3">Created Timestamp</th>
                  {canModify && <th className="py-3 text-end pe-3">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {loading && expenses.length === 0 ? (
                  <tr>
                    <td colSpan={canModify ? 10 : 9} className="text-center py-5 text-muted">
                      <Spinner animation="border" size="sm" className="me-2" />
                      Loading expense records...
                    </td>
                  </tr>
                ) : expenses.length === 0 ? (
                  <tr>
                    <td colSpan={canModify ? 10 : 9} className="text-center py-5 text-muted">
                      <i className="bi bi-inbox fs-1 d-block mb-2 text-secondary"></i>
                      No expense records found matching your filters.
                    </td>
                  </tr>
                ) : (
                  expenses.map((exp, idx) => {
                    const isTrycode = exp.company?.toLowerCase() === "trycode";
                    return (
                      <tr
                        key={exp._id}
                        style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", cursor: "pointer" }}
                        onClick={() => {
                          setSelectedExpenseForDetail(exp);
                          setShowDetailModal(true);
                        }}
                      >
                        <td className="ps-3 text-muted small">
                          {(currentPage - 1) * itemsPerPage + idx + 1}
                        </td>
                        <td className="fw-semibold">
                          {formatISTDate(exp.date, {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td>
                          <Badge
                            bg={isTrycode ? "success" : "info"}
                            className="text-uppercase px-2 py-1"
                          >
                            {exp.company}
                          </Badge>
                        </td>
                        <td style={{ maxWidth: "160px" }}>
                          <abbr
                            title={exp.category}
                            className="text-decoration-none d-inline-block text-truncate align-middle"
                            style={{ maxWidth: "150px", cursor: "help" }}
                          >
                            <Badge bg="secondary" className="px-2 py-1 fw-normal text-truncate d-inline-block" style={{ maxWidth: "100%" }}>
                              {exp.category}
                            </Badge>
                          </abbr>
                        </td>
                        <td className={`fw-bold fs-6 ${isLight ? "text-dark" : "text-white"}`}>
                          {formatINR(exp.amount)}
                        </td>
                        <td>
                          <div className="d-flex flex-column gap-1 align-items-start">
                            <span className="text-uppercase badge bg-dark border border-secondary text-light">
                              {exp.paymentMethod}
                            </span>
                            {exp.paymentMethod === "gpay" && exp.gpayAccount && (
                              <Badge
                                bg={
                                  exp.gpayAccount === "nsib"
                                    ? "info"
                                    : exp.gpayAccount === "tsib"
                                    ? "success"
                                    : "secondary"
                                }
                                className={`fw-semibold ${
                                  exp.gpayAccount === "nsib" || exp.gpayAccount === "tsib"
                                    ? "text-dark"
                                    : "text-white"
                                }`}
                                style={{ fontSize: "0.68rem" }}
                                title={exp.gpayAccount === "other" ? exp.otherAccount : undefined}
                              >
                                {exp.gpayAccount === "other"
                                  ? exp.otherAccount
                                    ? `Other: ${exp.otherAccount}`
                                    : "Other A/C"
                                  : exp.gpayAccount.toUpperCase()}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td style={{ maxWidth: "200px" }}>
                          {exp.remark ? (
                            <abbr
                              title={exp.remark}
                              className="text-decoration-none d-inline-block text-truncate align-middle"
                              style={{ maxWidth: "190px", cursor: "help" }}
                            >
                              {exp.remark}
                            </abbr>
                          ) : (
                            <span className="text-muted small">-</span>
                          )}
                        </td>
                        <td style={{ maxWidth: "140px" }}>
                          <abbr
                            title={`${exp.createdByName || ''} (${exp.createdByRole || ''})`}
                            className="text-decoration-none d-block text-truncate"
                            style={{ cursor: "help" }}
                          >
                            <div className="d-flex flex-column">
                              <span className="fw-semibold small text-truncate">{exp.createdByName}</span>
                              <small className="text-muted text-truncate" style={{ fontSize: "0.7rem" }}>
                                {exp.createdByRole}
                              </small>
                            </div>
                          </abbr>
                        </td>
                        <td className="text-muted small">
                          {new Date(exp.createdAt).toLocaleString("en-IN", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                        {canModify && (
                          <td className="text-end pe-3" onClick={(e) => e.stopPropagation()}>
                            <div className="d-inline-flex gap-1">
                              <Button
                                variant="outline-primary"
                                size="sm"
                                className="py-0 px-2"
                                title="Edit Expense"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEdit(exp);
                                }}
                              >
                                <i className="bi bi-pencil-square"></i>
                              </Button>
                              <Button
                                variant="outline-danger"
                                size="sm"
                                className="py-0 px-2"
                                title="Delete Expense"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenDelete(exp);
                                }}
                              >
                                <i className="bi bi-trash3"></i>
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        </Card.Body>
      </Card>

      {/* Pagination Bar */}
      <PaginationBar
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalItems}
        itemsPerPage={itemsPerPage}
        onPageChange={(page) => setCurrentPage(page)}
        onItemsPerPageChange={(size) => {
          setItemsPerPage(size);
          setCurrentPage(1);
        }}
      />

      {/* Expense Detail Modal */}
      <ExpenseDetailModal
        show={showDetailModal}
        onHide={() => {
          setShowDetailModal(false);
          setSelectedExpenseForDetail(null);
        }}
        expense={selectedExpenseForDetail}
        canModify={canModify}
        onEdit={(exp) => {
          setShowDetailModal(false);
          handleOpenEdit(exp);
        }}
        onDelete={(exp) => {
          setShowDetailModal(false);
          handleOpenDelete(exp);
        }}
      />
    </>
  );
};

export default ExpenseTable;
