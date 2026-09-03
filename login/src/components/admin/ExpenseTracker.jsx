import React, { useState, useEffect, useCallback } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Table,
  Button,
  Form,
  InputGroup,
  Badge,
  Modal,
  Spinner,
  Alert,
  Nav,
} from "react-bootstrap";
import api from "../../api";
import PaginationBar from "../common/PaginationBar";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const PRESET_CATEGORIES = [
  "Office Rent",
  "Electricity & Utilities",
  "Internet & Telecom",
  "Salaries & Stipends",
  "Office Supplies & Stationery",
  "Refreshments & Pantry",
  "Hardware & IT Equipment",
  "Software & Subscriptions",
  "Marketing & Advertising",
  "Maintenance & Repairs",
  "Travel & Logistics",
  "Miscellaneous / Other",
];

const ExpenseTracker = ({ userData }) => {
  // Main Sub-Tab state: 'expenses' or 'cashflow'
  const [activeTab, setActiveTab] = useState("expenses");

  // ==========================================
  // 1. EXPENSES STATE
  // ==========================================
  const [expenses, setExpenses] = useState([]);
  const [stats, setStats] = useState({
    totalAmount: 0,
    totalCount: 0,
    currentMonthTotal: 0,
    todayTotal: 0,
    byCompany: { trycode: 0, nexus: 0 },
    byCategory: [],
  });
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Role permissions
  const userRole = (userData?.role || localStorage.getItem("role") || "").toLowerCase();
  const canModify = ["superadmin", "admin"].includes(userRole);

  // Pagination for expenses
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  // Filters for expenses
  const [searchTerm, setSearchTerm] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [activeDatePreset, setActiveDatePreset] = useState("all");

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Form State
  const initialFormState = {
    date: new Date().toISOString().split("T")[0],
    company: "trycode",
    category: PRESET_CATEGORIES[0],
    customCategory: "",
    amount: "",
    paymentMethod: "cash",
    remark: "",
  };
  const [formData, setFormData] = useState(initialFormState);

  // ==========================================
  // 2. UNIFIED CASH FLOW (INCOME + EXPENSE) STATE
  // ==========================================
  const [cashflowLoading, setCashflowLoading] = useState(false);
  const [cashflowSummary, setCashflowSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
    thisMonth: { income: 0, expense: 0, net: 0 },
    today: { income: 0, expense: 0, net: 0 },
    byCompany: {
      trycode: { income: 0, expense: 0, net: 0 },
      nexus: { income: 0, expense: 0, net: 0 },
    },
  });
  const [cashflowTransactions, setCashflowTransactions] = useState([]);
  const [cashflowPage, setCashflowPage] = useState(1);
  const [cashflowPages, setCashflowPages] = useState(1);
  const [cashflowTotal, setCashflowTotal] = useState(0);
  const [cashflowLimit, setCashflowLimit] = useState(20);
  const [cashflowType, setCashflowType] = useState("all"); // 'all' | 'income' | 'expense'
  const [cashflowCompany, setCashflowCompany] = useState("all");
  const [cashflowSearch, setCashflowSearch] = useState("");
  const [cashflowStartDate, setCashflowStartDate] = useState("");
  const [cashflowEndDate, setCashflowEndDate] = useState("");
  const [cashflowPreset, setCashflowPreset] = useState("all");

  // Format currency
  const formatINR = (val) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(val || 0);
  };

  // ==========================================
  // FETCH HANDLERS
  // ==========================================
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const params = {};
      if (companyFilter !== "all") params.company = companyFilter;
      const res = await api.get("/expenses/stats", { params });
      if (res.data?.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error("Error fetching expense stats:", err);
    } finally {
      setStatsLoading(false);
    }
  }, [companyFilter]);

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = {
        page: currentPage,
        limit: itemsPerPage,
      };

      if (companyFilter !== "all") params.company = companyFilter;
      if (categoryFilter !== "all") params.category = categoryFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const res = await api.get("/expenses", { params });
      if (res.data?.success) {
        const data = res.data.data;
        setExpenses(data.expenses || []);
        setTotalPages(data.pagination?.pages || 1);
        setTotalItems(data.pagination?.total || 0);
      } else {
        setError("Failed to load expense records");
      }
    } catch (err) {
      console.error("Error loading expenses:", err);
      setError(err.response?.data?.message || "Failed to load expense records");
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, companyFilter, categoryFilter, startDate, endDate, searchTerm]);

  // Fetch Unified Financial Cash Flow
  const fetchCashflow = useCallback(async () => {
    try {
      setCashflowLoading(true);
      const params = {
        page: cashflowPage,
        limit: cashflowLimit,
        type: cashflowType,
        company: cashflowCompany,
      };

      if (cashflowStartDate) params.startDate = cashflowStartDate;
      if (cashflowEndDate) params.endDate = cashflowEndDate;
      if (cashflowSearch.trim()) params.search = cashflowSearch.trim();

      const res = await api.get("/expenses/financial-overview", { params });
      if (res.data?.success) {
        const d = res.data.data;
        setCashflowSummary(d.summary || {});
        setCashflowTransactions(d.transactions || []);
        setCashflowTotal(d.pagination?.total || 0);
        setCashflowPages(d.pagination?.pages || 1);
      }
    } catch (err) {
      console.error("Error fetching financial overview:", err);
    } finally {
      setCashflowLoading(false);
    }
  }, [
    cashflowPage,
    cashflowLimit,
    cashflowType,
    cashflowCompany,
    cashflowStartDate,
    cashflowEndDate,
    cashflowSearch,
  ]);

  useEffect(() => {
    if (activeTab === "expenses") {
      fetchExpenses();
      fetchStats();
    } else {
      fetchCashflow();
    }
  }, [activeTab, fetchExpenses, fetchStats, fetchCashflow]);

  // Quick Date Filter Presets (Expenses Tab)
  const applyDatePreset = (preset) => {
    setActiveDatePreset(preset);
    setCurrentPage(1);
    const now = new Date();

    if (preset === "all") {
      setStartDate("");
      setEndDate("");
      return;
    }
    if (preset === "today") {
      const todayStr = now.toISOString().split("T")[0];
      setStartDate(todayStr);
      setEndDate(todayStr);
      return;
    }
    if (preset === "week") {
      const firstDay = new Date(now.setDate(now.getDate() - now.getDay()));
      const lastDay = new Date(now.setDate(now.getDate() - now.getDay() + 6));
      setStartDate(firstDay.toISOString().split("T")[0]);
      setEndDate(lastDay.toISOString().split("T")[0]);
      return;
    }
    if (preset === "month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setStartDate(firstDay.toISOString().split("T")[0]);
      setEndDate(lastDay.toISOString().split("T")[0]);
      return;
    }
  };

  // Quick Date Filter Presets (Cash Flow Tab)
  const applyCashflowPreset = (preset) => {
    setCashflowPreset(preset);
    setCashflowPage(1);
    const now = new Date();

    if (preset === "all") {
      setCashflowStartDate("");
      setCashflowEndDate("");
      return;
    }
    if (preset === "today") {
      const todayStr = now.toISOString().split("T")[0];
      setCashflowStartDate(todayStr);
      setCashflowEndDate(todayStr);
      return;
    }
    if (preset === "week") {
      const firstDay = new Date(now.setDate(now.getDate() - now.getDay()));
      const lastDay = new Date(now.setDate(now.getDate() - now.getDay() + 6));
      setCashflowStartDate(firstDay.toISOString().split("T")[0]);
      setCashflowEndDate(lastDay.toISOString().split("T")[0]);
      return;
    }
    if (preset === "month") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setCashflowStartDate(firstDay.toISOString().split("T")[0]);
      setCashflowEndDate(lastDay.toISOString().split("T")[0]);
      return;
    }
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setIsEditing(false);
    setSelectedExpense(null);
    setFormData(initialFormState);
    setFormError("");
    setShowModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (expense) => {
    if (!canModify) return;
    setIsEditing(true);
    setSelectedExpense(expense);
    setFormError("");

    const isPreset = PRESET_CATEGORIES.includes(expense.category);
    setFormData({
      date: expense.date ? new Date(expense.date).toISOString().split("T")[0] : "",
      company: expense.company || "trycode",
      category: isPreset ? expense.category : "Other",
      customCategory: isPreset ? "" : expense.category,
      amount: expense.amount || "",
      paymentMethod: expense.paymentMethod || "cash",
      remark: expense.remark || "",
    });
    setShowModal(true);
  };

  // Open Delete Confirmation
  const handleOpenDelete = (expense) => {
    if (!canModify) return;
    setExpenseToDelete(expense);
    setShowDeleteModal(true);
  };

  // Submit Add or Edit
  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormError("");

    const finalCategory =
      formData.category === "Other"
        ? formData.customCategory.trim()
        : formData.category.trim();

    if (!finalCategory) {
      setFormError("Please specify a valid expense category");
      return;
    }

    const numAmount = Number(formData.amount);
    if (!numAmount || numAmount <= 0) {
      setFormError("Amount must be a positive number greater than 0");
      return;
    }

    const payload = {
      date: formData.date,
      company: formData.company,
      category: finalCategory,
      amount: numAmount,
      paymentMethod: formData.paymentMethod,
      remark: formData.remark,
    };

    try {
      setSubmitting(true);
      if (isEditing && selectedExpense) {
        const res = await api.put(`/expenses/${selectedExpense._id}`, payload);
        if (res.data?.success) {
          setSuccessMessage("Expense record updated successfully. Edit logged for audit.");
          setShowModal(false);
          fetchExpenses();
          fetchStats();
        }
      } else {
        const res = await api.post("/expenses", payload);
        if (res.data?.success) {
          setSuccessMessage("New expense recorded successfully.");
          setShowModal(false);
          fetchExpenses();
          fetchStats();
        }
      }
    } catch (err) {
      console.error("Form submit error:", err);
      setFormError(err.response?.data?.message || "Failed to save expense record.");
    } finally {
      setSubmitting(false);
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;
    try {
      setDeleting(true);
      const res = await api.delete(`/expenses/${expenseToDelete._id}`);
      if (res.data?.success) {
        setSuccessMessage(
          `Expense of ${formatINR(expenseToDelete.amount)} deleted. Logged to SuperAdmin audit history.`
        );
        setShowDeleteModal(false);
        setExpenseToDelete(null);
        fetchExpenses();
        fetchStats();
      }
    } catch (err) {
      console.error("Delete error:", err);
      setError(err.response?.data?.message || "Failed to delete expense record.");
      setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  // Export Expenses to Excel
  const handleExportExcel = () => {
    if (expenses.length === 0) {
      alert("No expense records to export");
      return;
    }

    const excelData = expenses.map((exp, idx) => ({
      "Sl No": idx + 1,
      Date: new Date(exp.date).toLocaleDateString("en-IN"),
      Company: exp.company?.toUpperCase(),
      Category: exp.category,
      "Amount (INR)": exp.amount,
      "Payment Mode": exp.paymentMethod?.toUpperCase(),
      Remark: exp.remark || "-",
      "Recorded By": `${exp.createdByName} (${exp.createdByRole})`,
      "Created At": new Date(exp.createdAt).toLocaleString("en-IN"),
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Expenses");
    XLSX.writeFile(
      workbook,
      `ProManage_Expenses_${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  // Export Expenses to PDF
  const handleExportPDF = () => {
    if (expenses.length === 0) {
      alert("No expense records to export");
      return;
    }

    const doc = new jsPDF("landscape");
    doc.setFontSize(16);
    doc.text("ProManage — Operational Expenses Statement", 14, 15);
    doc.setFontSize(10);
    doc.text(
      `Generated on: ${new Date().toLocaleString("en-IN")} | Filter: ${companyFilter.toUpperCase()} | Records: ${expenses.length}`,
      14,
      22
    );

    const tableRows = expenses.map((exp, idx) => [
      idx + 1,
      new Date(exp.date).toLocaleDateString("en-IN"),
      exp.company?.toUpperCase(),
      exp.category,
      `₹ ${exp.amount.toLocaleString("en-IN")}`,
      exp.paymentMethod?.toUpperCase(),
      exp.remark || "-",
      `${exp.createdByName} (${exp.createdByRole})`,
    ]);

    const totalFilteredAmount = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    autoTable(doc, {
      head: [
        [
          "#",
          "Date",
          "Company",
          "Category",
          "Amount",
          "Mode",
          "Remark",
          "Recorded By",
        ],
      ],
      body: tableRows,
      foot: [
        [
          "",
          "",
          "",
          "Total Displayed",
          `₹ ${totalFilteredAmount.toLocaleString("en-IN")}`,
          "",
          "",
          "",
        ],
      ],
      startY: 28,
      theme: "striped",
      headStyles: { fillColor: [30, 41, 59] },
      footStyles: { fillColor: [15, 23, 42], fontStyle: "bold" },
      styles: { fontSize: 8 },
    });

    doc.save(`ProManage_Expenses_${new Date().toISOString().split("T")[0]}.pdf`);
  };

  // Export Combined Cash Flow to Excel
  const handleExportCashflowExcel = () => {
    if (cashflowTransactions.length === 0) {
      alert("No financial records to export");
      return;
    }

    const excelData = cashflowTransactions.map((tx, idx) => ({
      "Sl No": idx + 1,
      Date: new Date(tx.date).toLocaleDateString("en-IN"),
      Flow: tx.type === "income" ? "INCOME (+)" : "EXPENSE (-)",
      Company: tx.company?.toUpperCase(),
      Category: tx.category,
      "Amount (INR)": tx.type === "income" ? tx.amount : -tx.amount,
      "Payment Mode": tx.paymentMethod?.toUpperCase(),
      "Party / Description": tx.partyName ? `${tx.partyName} - ${tx.remark}` : tx.remark || "-",
      "Recorded By": tx.recordedBy,
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Cash_Flow");
    XLSX.writeFile(
      workbook,
      `ProManage_Income_Expense_Statement_${new Date().toISOString().split("T")[0]}.xlsx`
    );
  };

  // Export Combined Cash Flow to PDF
  const handleExportCashflowPDF = () => {
    if (cashflowTransactions.length === 0) {
      alert("No financial records to export");
      return;
    }

    const doc = new jsPDF("landscape");
    doc.setFontSize(16);
    doc.text("ProManage — Income vs Expense Statement", 14, 15);
    doc.setFontSize(9);
    doc.text(
      `Generated: ${new Date().toLocaleString("en-IN")} | Total Revenue: ${formatINR(
        cashflowSummary.totalIncome
      )} | Total Expenses: ${formatINR(cashflowSummary.totalExpense)} | Net Balance: ${formatINR(
        cashflowSummary.netBalance
      )}`,
      14,
      22
    );

    const tableRows = cashflowTransactions.map((tx, idx) => [
      idx + 1,
      new Date(tx.date).toLocaleDateString("en-IN"),
      tx.type === "income" ? "+ INCOME" : "- EXPENSE",
      tx.company?.toUpperCase(),
      tx.category,
      `${tx.type === "income" ? "+" : "-"} ₹ ${tx.amount.toLocaleString("en-IN")}`,
      tx.paymentMethod?.toUpperCase(),
      tx.partyName ? `${tx.partyName} (${tx.remark})` : tx.remark || "-",
      tx.recordedBy,
    ]);

    autoTable(doc, {
      head: [
        [
          "#",
          "Date",
          "Flow",
          "Company",
          "Category",
          "Amount (INR)",
          "Mode",
          "Party / Details",
          "Recorded By",
        ],
      ],
      body: tableRows,
      startY: 28,
      theme: "striped",
      headStyles: { fillColor: [15, 23, 42] },
      styles: { fontSize: 8 },
    });

    doc.save(
      `ProManage_Income_Expense_Report_${new Date().toISOString().split("T")[0]}.pdf`
    );
  };

  return (
    <Container fluid className="px-2 px-md-4 py-3">
      {/* Page Header */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 mb-3">
        <div>
          <h2 className="text-white fw-bold mb-1 d-flex align-items-center gap-2">
            <i className="bi bi-wallet2 text-primary"></i> Financial Management & Tracker
          </h2>
          <p className="text-muted mb-0 small">
            Monitor operational expenses, fee collections, and unified cash flow statements across TryCode & Nexus
          </p>
        </div>

        {/* Global Actions */}
        <div className="d-flex flex-wrap gap-2">
          <Button
            variant="outline-light"
            size="sm"
            onClick={() => {
              if (activeTab === "expenses") {
                fetchExpenses();
                fetchStats();
              } else {
                fetchCashflow();
              }
            }}
            disabled={loading || cashflowLoading}
            className="d-flex align-items-center gap-1"
          >
            <i className="bi bi-arrow-clockwise"></i> Refresh
          </Button>

          {activeTab === "expenses" ? (
            <>
              <Button
                variant="outline-success"
                size="sm"
                onClick={handleExportExcel}
                className="d-flex align-items-center gap-1"
              >
                <i className="bi bi-file-earmark-excel"></i> Excel
              </Button>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={handleExportPDF}
                className="d-flex align-items-center gap-1"
              >
                <i className="bi bi-file-earmark-pdf"></i> PDF
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleOpenAdd}
                className="d-flex align-items-center gap-1 shadow-sm"
              >
                <i className="bi bi-plus-circle"></i> Add Expense
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline-success"
                size="sm"
                onClick={handleExportCashflowExcel}
                className="d-flex align-items-center gap-1"
              >
                <i className="bi bi-file-earmark-excel"></i> Export Statement (Excel)
              </Button>
              <Button
                variant="outline-danger"
                size="sm"
                onClick={handleExportCashflowPDF}
                className="d-flex align-items-center gap-1"
              >
                <i className="bi bi-file-earmark-pdf"></i> Statement (PDF)
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Sub-Tab Navigation Toggle */}
      <Nav variant="pills" className="bg-dark p-1 rounded-3 border border-secondary mb-4">
        <Nav.Item>
          <Nav.Link
            active={activeTab === "expenses"}
            onClick={() => setActiveTab("expenses")}
            className={`px-3 py-2 d-flex align-items-center gap-2 fw-semibold ${
              activeTab === "expenses" ? "btn-primary text-white" : "text-light"
            }`}
            style={{ cursor: "pointer" }}
          >
            <i className="bi bi-receipt"></i> Expenses Only
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link
            active={activeTab === "cashflow"}
            onClick={() => setActiveTab("cashflow")}
            className={`px-3 py-2 d-flex align-items-center gap-2 fw-semibold ${
              activeTab === "cashflow" ? "btn-primary text-white" : "text-light"
            }`}
            style={{ cursor: "pointer" }}
          >
            <i className="bi bi-graph-up-arrow"></i> Income vs Expense (Cash Flow)
          </Nav.Link>
        </Nav.Item>
      </Nav>

      {/* Alerts */}
      {successMessage && (
        <Alert
          variant="success"
          dismissible
          onClose={() => setSuccessMessage("")}
          className="py-2"
        >
          <i className="bi bi-check-circle me-2"></i>
          {successMessage}
        </Alert>
      )}

      {error && (
        <Alert
          variant="danger"
          dismissible
          onClose={() => setError("")}
          className="py-2"
        >
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </Alert>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: EXPENSES ONLY                                                      */}
      {/* ========================================================================= */}
      {activeTab === "expenses" && (
        <>
          {/* KPI Cards Row */}
          <Row className="g-3 mb-4">
            {/* Total Expenses */}
            <Col xs={12} sm={6} lg={3}>
              <Card className="bg-dark text-white border-secondary h-100 shadow-sm">
                <Card.Body className="p-3">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-muted small fw-semibold text-uppercase">
                        Total Expenses
                      </div>
                      <h4 className="fw-bold text-white mb-0 mt-1">
                        {statsLoading ? (
                          <Spinner animation="border" size="sm" />
                        ) : (
                          formatINR(stats.totalAmount)
                        )}
                      </h4>
                      <small className="text-muted">{stats.totalCount} entries logged</small>
                    </div>
                    <div
                      className="rounded-3 p-2 d-flex align-items-center justify-content-center"
                      style={{ backgroundColor: "rgba(59, 130, 246, 0.15)", color: "#3b82f6" }}
                    >
                      <i className="bi bi-cash-coin fs-4"></i>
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
                      style={{ backgroundColor: "rgba(234, 179, 8, 0.15)", color: "#eab308" }}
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

          {/* Filter & Search Toolbar */}
          <Card className="bg-dark text-white border-secondary mb-4 shadow-sm">
            <Card.Body className="p-3">
              <Row className="g-2 g-md-3">
                {/* Search */}
                <Col xs={12} md={4}>
                  <Form.Label className="small text-muted mb-1">Search Expenses</Form.Label>
                  <InputGroup size="sm">
                    <InputGroup.Text className="bg-dark text-white border-secondary">
                      <i className="bi bi-search"></i>
                    </InputGroup.Text>
                    <Form.Control
                      type="text"
                      placeholder="Search remark, category, staff..."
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

                {/* Category Filter */}
                <Col xs={6} md={3}>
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
                <Col xs={12} md={3}>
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
                      setActiveDatePreset("custom");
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
                      setActiveDatePreset("custom");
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
                    onClick={() => {
                      setSearchTerm("");
                      setCompanyFilter("all");
                      setCategoryFilter("all");
                      setStartDate("");
                      setEndDate("");
                      setActiveDatePreset("all");
                      setCurrentPage(1);
                    }}
                    className="d-flex align-items-center gap-1"
                  >
                    <i className="bi bi-x-circle"></i> Clear Filters
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          {/* Expenses Table Card */}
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
                <Table hover variant="dark" className="align-middle mb-0 text-nowrap">
                  <thead style={{ backgroundColor: "#1e293b" }}>
                    <tr>
                      <th className="py-3 ps-3">#</th>
                      <th className="py-3">Date</th>
                      <th className="py-3">Company</th>
                      <th className="py-3">Category</th>
                      <th className="py-3">Amount</th>
                      <th className="py-3">Payment Mode</th>
                      <th className="py-3">Remark</th>
                      <th className="py-3">Recorded By</th>
                      <th className="py-3">Created Timestamp</th>
                      {canModify && <th className="py-3 text-end pe-3">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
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
                          <tr key={exp._id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                            <td className="ps-3 text-muted small">
                              {(currentPage - 1) * itemsPerPage + idx + 1}
                            </td>
                            <td className="fw-semibold">
                              {new Date(exp.date).toLocaleDateString("en-IN", {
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
                            <td>
                              <Badge bg="secondary" className="px-2 py-1 fw-normal">
                                {exp.category}
                              </Badge>
                            </td>
                            <td className="fw-bold text-white fs-6">
                              {formatINR(exp.amount)}
                            </td>
                            <td>
                              <span className="text-uppercase badge bg-dark border border-secondary text-light">
                                {exp.paymentMethod}
                              </span>
                            </td>
                            <td
                              className="text-truncate"
                              style={{ maxWidth: "200px" }}
                              title={exp.remark}
                            >
                              {exp.remark || <span className="text-muted small">-</span>}
                            </td>
                            <td>
                              <div className="d-flex flex-column">
                                <span className="fw-semibold small">{exp.createdByName}</span>
                                <small className="text-muted" style={{ fontSize: "0.7rem" }}>
                                  {exp.createdByRole}
                                </small>
                              </div>
                            </td>
                            <td className="text-muted small">
                              {new Date(exp.createdAt).toLocaleString("en-IN", {
                                dateStyle: "short",
                                timeStyle: "short",
                              })}
                            </td>
                            {canModify && (
                              <td className="text-end pe-3">
                                <div className="d-inline-flex gap-1">
                                  <Button
                                    variant="outline-primary"
                                    size="sm"
                                    className="py-0 px-2"
                                    title="Edit Expense"
                                    onClick={() => handleOpenEdit(exp)}
                                  >
                                    <i className="bi bi-pencil-square"></i>
                                  </Button>
                                  <Button
                                    variant="outline-danger"
                                    size="sm"
                                    className="py-0 px-2"
                                    title="Delete Expense"
                                    onClick={() => handleOpenDelete(exp)}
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
        </>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: INCOME VS EXPENSE (CASH FLOW OVERVIEW)                             */}
      {/* ========================================================================= */}
      {activeTab === "cashflow" && (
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
              <Card
                className={`text-white border-secondary h-100 shadow-sm ${
                  cashflowSummary.netBalance >= 0 ? "bg-dark" : "bg-dark"
                }`}
              >
                <Card.Body className="p-3">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <div className="text-info small fw-semibold text-uppercase d-flex align-items-center gap-1">
                        <i className="bi bi-bank"></i> Net Balance / Cash Flow
                      </div>
                      <h3
                        className={`fw-bold mb-0 mt-1 ${
                          cashflowSummary.netBalance >= 0 ? "text-info" : "text-warning"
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
                      <i className="bi bi-buildings me-1"></i> Nexus Financials
                    </span>
                    <Badge bg="info">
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

          {/* Cashflow Filters */}
          <Card className="bg-dark text-white border-secondary mb-4 shadow-sm">
            <Card.Body className="p-3">
              <Row className="g-2 g-md-3">
                {/* Search */}
                <Col xs={12} md={4}>
                  <Form.Label className="small text-muted mb-1">Search Statement</Form.Label>
                  <InputGroup size="sm">
                    <InputGroup.Text className="bg-dark text-white border-secondary">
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

                {/* Quick Date Presets */}
                <Col xs={12} md={4}>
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
                      setCashflowPreset("custom");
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
                      setCashflowPreset("custom");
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
                    onClick={() => {
                      setCashflowSearch("");
                      setCashflowCompany("all");
                      setCashflowType("all");
                      setCashflowStartDate("");
                      setCashflowEndDate("");
                      setCashflowPreset("all");
                      setCashflowPage(1);
                    }}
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
                            <td>
                              <span className="text-light small">{tx.category}</span>
                            </td>
                            <td
                              className={`fw-bold fs-6 ${
                                isIncome ? "text-success" : "text-danger"
                              }`}
                            >
                              {isIncome ? "+" : "-"} {formatINR(tx.amount)}
                            </td>
                            <td>
                              <span className="badge bg-dark border border-secondary text-uppercase text-light">
                                {tx.paymentMethod}
                              </span>
                            </td>
                            <td
                              className="text-truncate"
                              style={{ maxWidth: "240px" }}
                              title={tx.remark}
                            >
                              {tx.partyName && (
                                <strong className="text-light d-block small">
                                  {tx.partyName}
                                </strong>
                              )}
                              <span className="text-muted small">
                                {tx.remark || "-"}
                              </span>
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
      )}

      {/* ========================================================================= */}
      {/* MODALS (Add / Edit / Delete)                                              */}
      {/* ========================================================================= */}

      {/* Add / Edit Modal */}
      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        centered
        backdrop="static"
        contentClassName="bg-dark text-white border-secondary"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title className="fs-5">
            <i
              className={`bi ${
                isEditing ? "bi-pencil-square text-primary" : "bi-plus-circle text-success"
              } me-2`}
            ></i>
            {isEditing ? "Edit Expense Record" : "Record New Expense"}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmitForm}>
          <Modal.Body className="p-4">
            {formError && (
              <Alert variant="danger" className="py-2 small">
                <i className="bi bi-exclamation-triangle me-1"></i> {formError}
              </Alert>
            )}

            <Row className="g-3">
              {/* Date */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-muted">Expense Date *</Form.Label>
                  <Form.Control
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({ ...formData, date: e.target.value })
                    }
                    className="bg-dark text-white border-secondary"
                  />
                </Form.Group>
              </Col>

              {/* Company */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-muted">Company / Institution *</Form.Label>
                  <Form.Select
                    required
                    value={formData.company}
                    onChange={(e) =>
                      setFormData({ ...formData, company: e.target.value })
                    }
                    className="bg-dark text-white border-secondary"
                  >
                    <option value="trycode">TryCode</option>
                    <option value="nexus">Nexus</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Category */}
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small text-muted">Category *</Form.Label>
                  <Form.Select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value })
                    }
                    className="bg-dark text-white border-secondary"
                  >
                    {PRESET_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="Other">Other / Custom Category...</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Custom Category input if "Other" */}
              {formData.category === "Other" && (
                <Col xs={12}>
                  <Form.Group>
                    <Form.Label className="small text-muted">Custom Category Name *</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. Annual Audit Fees, Event Sponsorship"
                      required
                      value={formData.customCategory}
                      onChange={(e) =>
                        setFormData({ ...formData, customCategory: e.target.value })
                      }
                      className="bg-dark text-white border-secondary"
                    />
                  </Form.Group>
                </Col>
              )}

              {/* Amount */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-muted">Amount (₹) *</Form.Label>
                  <InputGroup>
                    <InputGroup.Text className="bg-dark text-white border-secondary">
                      ₹
                    </InputGroup.Text>
                    <Form.Control
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={(e) =>
                        setFormData({ ...formData, amount: e.target.value })
                      }
                      className="bg-dark text-white border-secondary"
                    />
                  </InputGroup>
                </Form.Group>
              </Col>

              {/* Payment Mode */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="small text-muted">Payment Mode</Form.Label>
                  <Form.Select
                    value={formData.paymentMethod}
                    onChange={(e) =>
                      setFormData({ ...formData, paymentMethod: e.target.value })
                    }
                    className="bg-dark text-white border-secondary"
                  >
                    <option value="cash">Cash</option>
                    <option value="gpay">GPay / UPI</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="card">Card Payment</option>
                    <option value="other">Other</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Remark */}
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small text-muted">
                    Remark / Description (Optional)
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="Provide details, invoice reference or purpose..."
                    value={formData.remark}
                    onChange={(e) =>
                      setFormData({ ...formData, remark: e.target.value })
                    }
                    className="bg-dark text-white border-secondary"
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="border-secondary">
            <Button
              variant="outline-secondary"
              onClick={() => setShowModal(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Saving...
                </>
              ) : isEditing ? (
                "Save Changes"
              ) : (
                "Record Expense"
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        show={showDeleteModal}
        onHide={() => setShowDeleteModal(false)}
        centered
        contentClassName="bg-dark text-white border-secondary"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title className="fs-5 text-danger">
            <i className="bi bi-trash3 me-2"></i> Confirm Delete Expense
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          <p className="mb-2">
            Are you sure you want to delete this expense record of{" "}
            <strong className="text-white">
              {formatINR(expenseToDelete?.amount)}
            </strong>{" "}
            ({expenseToDelete?.category})?
          </p>
          <Alert variant="warning" className="py-2 small mb-0">
            <i className="bi bi-shield-exclamation me-1"></i>
            This deletion will be logged in the SuperAdmin audit trail with your name and
            timestamp.
          </Alert>
        </Modal.Body>
        <Modal.Footer className="border-secondary">
          <Button
            variant="outline-secondary"
            onClick={() => setShowDeleteModal(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirmDelete}
            disabled={deleting}
          >
            {deleting ? (
              <>
                <Spinner animation="border" size="sm" className="me-1" />
                Deleting...
              </>
            ) : (
              "Yes, Delete"
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default ExpenseTracker;
