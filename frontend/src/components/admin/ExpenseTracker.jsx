import React, { useState, useEffect, useCallback } from "react";
import { Container, Row, Col, Button, Alert, Nav } from "react-bootstrap";
import api from "../../api";

// Modular Sub-Components
import ExpenseStatsCards from "./expenseComponents/ExpenseStatsCards";
import ExpenseFilterBar from "./expenseComponents/ExpenseFilterBar";
import ExpenseTable from "./expenseComponents/ExpenseTable";
import ExpenseModal from "./expenseComponents/ExpenseModal";
import ExpenseDeleteModal from "./expenseComponents/ExpenseDeleteModal";
import CashFlowOverview from "./expenseComponents/CashFlowOverview";
import {
  PRESET_CATEGORIES,
  formatINR,
  exportExpensesToExcel,
  exportExpensesToPDF,
  exportCashflowToExcel,
  exportCashflowToPDF,
} from "./expenseComponents/expenseUtils";
import {
  getTodayISTDateString,
  toISTDateInputString,
  getISTMonthRange,
  getISTWeekRange,
} from "../../utils/dateUtils";
import { dispatchFinancialSync, subscribeFinancialSync } from "../../utils/syncEvents";

const ExpenseTracker = ({
  userData,
  initialTab = "expenses",
  isEmbedded = false,
  isActive = true,
}) => {
  // Main Sub-Tab state: 'expenses' or 'cashflow'
  const [activeTab, setActiveTab] = useState(initialTab);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(new Date());

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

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
  const [paymentFilter, setPaymentFilter] = useState("all");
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
  const [deleteReason, setDeleteReason] = useState("");

  // Form State: paymentMethod defaults to cash, gpayAccount defaults to tsib for trycode
  const initialFormState = {
    date: getTodayISTDateString(),
    company: "trycode",
    category: PRESET_CATEGORIES[0],
    customCategory: "",
    amount: "",
    paymentMethod: "cash",
    gpayAccount: "tsib",
    otherAccount: "",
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
  const [cashflowType, setCashflowType] = useState("all");
  const [cashflowCompany, setCashflowCompany] = useState("all");
  const [cashflowPaymentFilter, setCashflowPaymentFilter] = useState("all");
  const [cashflowSearch, setCashflowSearch] = useState("");
  const [cashflowStartDate, setCashflowStartDate] = useState("");
  const [cashflowEndDate, setCashflowEndDate] = useState("");
  const [cashflowPreset, setCashflowPreset] = useState("all");

  // ==========================================
  // FETCH HANDLERS
  // ==========================================
  const fetchStats = useCallback(async () => {
    try {
      setStatsLoading(true);
      const params = {};
      if (companyFilter !== "all") params.company = companyFilter;
      if (paymentFilter !== "all") {
        if (paymentFilter === "cash") {
          params.paymentMethod = "cash";
        } else if (paymentFilter === "gpay") {
          params.paymentMethod = "gpay";
        } else if (paymentFilter.startsWith("gpay_")) {
          params.paymentMethod = "gpay";
          params.gpayAccount = paymentFilter.replace("gpay_", "");
        }
      }
      const res = await api.get("/expenses/stats", { params });
      if (res.data?.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error("Error fetching expense stats:", err);
    } finally {
      setStatsLoading(false);
    }
  }, [companyFilter, paymentFilter]);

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
      if (searchTerm.trim()) params.search = searchTerm.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (paymentFilter !== "all") {
        if (paymentFilter === "cash") {
          params.paymentMethod = "cash";
        } else if (paymentFilter === "gpay") {
          params.paymentMethod = "gpay";
        } else if (paymentFilter.startsWith("gpay_")) {
          params.paymentMethod = "gpay";
          params.gpayAccount = paymentFilter.replace("gpay_", "");
        }
      }

      const res = await api.get("/expenses", { params });
      if (res.data?.success) {
        setExpenses(res.data.data.expenses || []);
        setTotalPages(res.data.data.pagination?.pages || 1);
        setTotalItems(res.data.data.pagination?.total || 0);
        setLastRefreshedAt(new Date());
      }
    } catch (err) {
      console.error("Error fetching expenses:", err);
      setError(err.response?.data?.message || "Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, companyFilter, categoryFilter, paymentFilter, searchTerm, startDate, endDate]);

  const fetchCashflow = useCallback(async () => {
    try {
      setCashflowLoading(true);
      const params = {
        page: cashflowPage,
        limit: cashflowLimit,
      };
      if (cashflowCompany !== "all") params.company = cashflowCompany;
      if (cashflowType !== "all") params.type = cashflowType;
      if (cashflowPaymentFilter !== "all") params.paymentMethod = cashflowPaymentFilter;
      if (cashflowSearch.trim()) params.search = cashflowSearch.trim();
      if (cashflowStartDate) params.startDate = cashflowStartDate;
      if (cashflowEndDate) params.endDate = cashflowEndDate;

      const res = await api.get("/expenses/financial-overview", { params });
      if (res.data?.success) {
        setCashflowSummary(res.data.data.summary);
        setCashflowTransactions(res.data.data.transactions || []);
        setCashflowPages(res.data.data.pagination?.pages || 1);
        setCashflowTotal(res.data.data.pagination?.total || 0);
        setLastRefreshedAt(new Date());
      }
    } catch (err) {
      console.error("Error fetching cash flow overview:", err);
    } finally {
      setCashflowLoading(false);
    }
  }, [
    cashflowPage,
    cashflowLimit,
    cashflowCompany,
    cashflowType,
    cashflowPaymentFilter,
    cashflowSearch,
    cashflowStartDate,
    cashflowEndDate,
  ]);

  // Initial and active tab data fetch
  useEffect(() => {
    if (!isActive) return;
    if (activeTab === "expenses") {
      fetchExpenses();
      fetchStats();
    } else if (activeTab === "cashflow") {
      fetchCashflow();
    }
  }, [isActive, activeTab, fetchExpenses, fetchStats, fetchCashflow]);

  // Reactive synchronization across components, modals, and browser tabs
  useEffect(() => {
    const handleGlobalUpdate = () => {
      if (activeTab === "cashflow") {
        fetchCashflow();
      } else {
        fetchExpenses();
        fetchStats();
      }
    };

    const unsubscribe = subscribeFinancialSync(handleGlobalUpdate);
    return () => {
      unsubscribe();
    };
  }, [activeTab, fetchCashflow, fetchExpenses, fetchStats]);

  // ==========================================
  // DATE PRESETS & FILTERS
  // ==========================================
  const applyDatePreset = (preset) => {
    setActiveDatePreset(preset);
    setCurrentPage(1);

    if (preset === "all") {
      setStartDate("");
      setEndDate("");
      return;
    }
    if (preset === "today") {
      const todayStr = getTodayISTDateString();
      setStartDate(todayStr);
      setEndDate(todayStr);
      return;
    }
    if (preset === "week") {
      const { startDate: s, endDate: e } = getISTWeekRange();
      setStartDate(s);
      setEndDate(e);
      return;
    }
    if (preset === "month") {
      const { startDate: s, endDate: e } = getISTMonthRange();
      setStartDate(s);
      setEndDate(e);
      return;
    }
  };

  const resetFilters = () => {
    setSearchTerm("");
    setCompanyFilter("all");
    setCategoryFilter("all");
    setPaymentFilter("all");
    setStartDate("");
    setEndDate("");
    setActiveDatePreset("all");
    setCurrentPage(1);
  };

  const applyCashflowPreset = (preset) => {
    setCashflowPreset(preset);
    setCashflowPage(1);

    if (preset === "all") {
      setCashflowStartDate("");
      setCashflowEndDate("");
      return;
    }
    if (preset === "today") {
      const todayStr = getTodayISTDateString();
      setCashflowStartDate(todayStr);
      setCashflowEndDate(todayStr);
      return;
    }
    if (preset === "week") {
      const { startDate: s, endDate: e } = getISTWeekRange();
      setCashflowStartDate(s);
      setCashflowEndDate(e);
      return;
    }
    if (preset === "month") {
      const { startDate: s, endDate: e } = getISTMonthRange();
      setCashflowStartDate(s);
      setCashflowEndDate(e);
      return;
    }
  };

  const resetCashflowFilters = () => {
    setCashflowSearch("");
    setCashflowCompany("all");
    setCashflowType("all");
    setCashflowPaymentFilter("all");
    setCashflowStartDate("");
    setCashflowEndDate("");
    setCashflowPreset("all");
    setCashflowPage(1);
  };

  // ==========================================
  // FORM & MODAL HANDLERS
  // ==========================================
  // Dynamic default account based on company: Nexus -> NSIB, Trycode -> TSIB
  const handleCompanyChange = (newCompany) => {
    setFormData((prev) => {
      const isCustomOther = prev.gpayAccount === "other";
      const newGpayAccount = isCustomOther
        ? "other"
        : newCompany === "nexus"
        ? "nsib"
        : "tsib";

      return {
        ...prev,
        company: newCompany,
        gpayAccount: newGpayAccount,
      };
    });
  };

  // Payment method change: auto-default account if GPay is selected
  const handlePaymentMethodChange = (newMethod) => {
    setFormData((prev) => {
      let updatedAccount = prev.gpayAccount;
      if (newMethod === "gpay" && (!updatedAccount || updatedAccount === "")) {
        updatedAccount = prev.company === "nexus" ? "nsib" : "tsib";
      }
      return {
        ...prev,
        paymentMethod: newMethod,
        gpayAccount: updatedAccount,
      };
    });
  };

  // Open Add Modal
  const handleOpenAdd = () => {
    setIsEditing(false);
    setSelectedExpense(null);
    setFormData({
      ...initialFormState,
      company: "trycode",
      gpayAccount: "tsib",
      otherAccount: "",
    });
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
    const expCompany = expense.company || "trycode";
    const defaultGpayAcc = expCompany === "nexus" ? "nsib" : "tsib";

    setFormData({
      date: toISTDateInputString(expense.date),
      company: expCompany,
      category: isPreset ? expense.category : "Other",
      customCategory: isPreset ? "" : expense.category,
      amount: expense.amount || "",
      paymentMethod: expense.paymentMethod === "gpay" ? "gpay" : "cash",
      gpayAccount: expense.gpayAccount || (expense.paymentMethod === "gpay" ? defaultGpayAcc : ""),
      otherAccount: expense.otherAccount || "",
      remark: expense.remark || "",
    });
    setShowModal(true);
  };

  // Open Delete Confirmation
  const handleOpenDelete = (expense) => {
    if (!canModify) return;
    setDeleteReason("");
    setError("");
    setExpenseToDelete(expense);
    setShowDeleteModal(true);
  };

  // Submit Add or Edit Form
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

    if (formData.paymentMethod === "gpay") {
      if (!formData.gpayAccount) {
        setFormError("Please select the GPay account (NSIB, TSIB, or Other)");
        return;
      }
      if (formData.gpayAccount === "other" && !formData.otherAccount.trim()) {
        setFormError("Please specify which account the GPay payment was made from");
        return;
      }
    }

    const payload = {
      date: formData.date,
      company: formData.company,
      category: finalCategory,
      amount: numAmount,
      paymentMethod: formData.paymentMethod,
      gpayAccount: formData.paymentMethod === "gpay" ? formData.gpayAccount : "",
      otherAccount:
        formData.paymentMethod === "gpay" && formData.gpayAccount === "other"
          ? formData.otherAccount.trim()
          : "",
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
          fetchCashflow();
          dispatchFinancialSync("cashflow-updated", res.data.data);
        }
      } else {
        const res = await api.post("/expenses", payload);
        if (res.data?.success) {
          setSuccessMessage("New expense recorded successfully.");
          setShowModal(false);
          fetchExpenses();
          fetchStats();
          fetchCashflow();
          dispatchFinancialSync("cashflow-updated", res.data.data);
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
      const trimmedReason = (deleteReason || "").trim();

  if (trimmedReason.length < 4) {
    setError("Delete reason must be at least 4 characters.");
    return;
  }
    try {
      setDeleting(true);
      const res = await api.delete(`/expenses/${expenseToDelete._id}`, {data: {reason: trimmedReason,},});
      if (res.data?.success) {
        setSuccessMessage(
          `Expense of ${formatINR(expenseToDelete.amount)} deleted. Logged to SuperAdmin audit history.`
        );
        setShowDeleteModal(false);
        setExpenseToDelete(null);
        setDeleteReason("")
        fetchExpenses();
        fetchStats();
        fetchCashflow();
        dispatchFinancialSync("cashflow-updated");
      }
    } catch (err) {
      console.error("Delete error:", err);
      setError(err.response?.data?.message || "Failed to delete expense record.");
      // setShowDeleteModal(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Container fluid className={isEmbedded ? "px-1 py-1" : "py-4 px-3 px-md-4"}>
      {isEmbedded ? (
        /* Sleek Embedded Action Bar */
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 pb-2 border-bottom border-secondary">
          <div className="d-flex align-items-center gap-2">
            {activeTab === "expenses" ? (
              <span className="text-white fw-bold d-flex align-items-center gap-2 small">
                <i className="bi bi-receipt text-danger"></i> Operational Expenditure Statement
              </span>
            ) : (
              <span className="text-white fw-bold d-flex align-items-center gap-2 small">
                <i className="bi bi-pie-chart text-info"></i> Financial Cash Flow Statement
              </span>
            )}
          </div>

          <div className="d-flex align-items-center gap-1 flex-wrap w-100 w-sm-auto justify-content-start justify-content-sm-end">
            {activeTab === "expenses" ? (
              <>
                <Button
                  variant="outline-success"
                  size="sm"
                  className="d-flex align-items-center gap-1 py-1 px-2.5 flex-fill flex-sm-grow-0 justify-content-center"
                  style={{ fontSize: "0.78rem" }}
                  onClick={() => exportExpensesToExcel(expenses)}
                >
                  <i className="bi bi-file-earmark-excel"></i> Excel
                </Button>
                <Button
                  variant="outline-danger"
                  size="sm"
                  className="d-flex align-items-center gap-1 py-1 px-2.5 flex-fill flex-sm-grow-0 justify-content-center"
                  style={{ fontSize: "0.78rem" }}
                  onClick={() => exportExpensesToPDF(expenses, companyFilter)}
                >
                  <i className="bi bi-file-earmark-pdf"></i> PDF
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="d-flex align-items-center gap-1.5 py-1 px-3 fw-semibold shadow-sm flex-fill flex-sm-grow-0 justify-content-center"
                  style={{ fontSize: "0.82rem" }}
                  onClick={handleOpenAdd}
                >
                  <i className="bi bi-plus-circle-fill"></i> Add Expense
                </Button>
              </>
            ) : (
              <>
              <div className=" gap-1 d-flex flex-wrap">
                <Button
                  variant="outline-success"
                  size="sm"
                  className="d-flex align-items-center gap-1 py-1 px-2.5 flex-fill flex-sm-grow-0 justify-content-center"
                  style={{ fontSize: "0.78rem" }}
                  onClick={() => exportCashflowToExcel(cashflowTransactions)}
                >
                  <i className="bi bi-file-earmark-excel"></i> Export Ledger
                </Button>
                <Button
                  variant="outline-danger"
                  size="sm"
                  className="d-flex align-items-center gap-1 py-1 px-2.5 flex-fill flex-sm-grow-0 justify-content-center"
                  style={{ fontSize: "0.78rem" }}
                  onClick={() => exportCashflowToPDF(cashflowTransactions, cashflowSummary)}
                >
                  <i className="bi bi-file-earmark-pdf"></i> Statement PDF
                </Button>
                
              </div>
                
              </>
            )}
          </div>
        </div>
      ) : (
        /* Standalone Header Section */
        <>
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
            <div>
              <h2 className="fw-bold text-white mb-1 d-flex align-items-center gap-2">
                <i className="bi bi-receipt text-primary"></i>
                Operational Expense Tracker
              </h2>
              <p className="text-muted small mb-0">
                Log and audit daily expenditures, institute operations, and review income vs expense
                cash flows for TryCode & Nexus.
              </p>
            </div>

            {/* Global Actions */}
            <div className="d-flex flex-wrap gap-2">
              {activeTab === "expenses" ? (
                <>
                  <Button
                    variant="outline-success"
                    size="sm"
                    className="d-flex align-items-center gap-1"
                    onClick={() => exportExpensesToExcel(expenses)}
                  >
                    <i className="bi bi-file-earmark-excel"></i> Export Excel
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    className="d-flex align-items-center gap-1"
                    onClick={() => exportExpensesToPDF(expenses, companyFilter)}
                  >
                    <i className="bi bi-file-earmark-pdf"></i> Export PDF
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="d-flex align-items-center gap-2 px-3 fw-semibold shadow-sm"
                    onClick={handleOpenAdd}
                  >
                    <i className="bi bi-plus-circle-fill"></i> Add Expense
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline-success"
                    size="sm"
                    className="d-flex align-items-center gap-1"
                    onClick={() => exportCashflowToExcel(cashflowTransactions)}
                  >
                    <i className="bi bi-file-earmark-excel"></i> Export Ledger
                  </Button>
                  <Button
                    variant="outline-danger"
                    size="sm"
                    className="d-flex align-items-center gap-1"
                    onClick={() => exportCashflowToPDF(cashflowTransactions, cashflowSummary)}
                  >
                    <i className="bi bi-file-earmark-pdf"></i> Statement PDF
                  </Button>
                </>
              )}
            </div>
          </div>

          {/* Navigation Sub-Tabs */}
          <Nav variant="pills" className="mb-4 gap-2 bg-dark p-1 rounded-3 border border-secondary" style={{ width: "fit-content" }}>
            <Nav.Item>
              <Nav.Link
                active={activeTab === "expenses"}
                onClick={() => setActiveTab("expenses")}
                className="d-flex align-items-center gap-2 cursor-pointer py-2 px-3 fw-semibold"
                style={{ cursor: "pointer" }}
              >
                <i className="bi bi-wallet2"></i> Operational Expenses
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link
                active={activeTab === "cashflow"}
                onClick={() => setActiveTab("cashflow")}
                className="d-flex align-items-center gap-2 cursor-pointer py-2 px-3 fw-semibold"
                style={{ cursor: "pointer" }}
              >
                <i className="bi bi-arrow-left-right"></i> Income vs Expense (Cash Flow)
              </Nav.Link>
            </Nav.Item>
          </Nav>
        </>
      )}

      {/* Notifications */}
      {successMessage && (
        <Alert
          variant="success"
          dismissible
          onClose={() => setSuccessMessage("")}
          className="mb-3 py-2 small"
        >
          <i className="bi bi-check-circle-fill me-2"></i>
          {successMessage}
        </Alert>
      )}

      {error && (
        <Alert
          variant="danger"
          dismissible
          onClose={() => setError("")}
          className="mb-3 py-2 small"
        >
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </Alert>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: OPERATIONAL EXPENSES                                              */}
      {/* ========================================================================= */}
      {activeTab === "expenses" && (
        <>
          {/* KPI Statistics */}
          <ExpenseStatsCards stats={stats} statsLoading={statsLoading} />

          {/* Filter Toolbar */}
          <ExpenseFilterBar
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            companyFilter={companyFilter}
            setCompanyFilter={setCompanyFilter}
            paymentFilter={paymentFilter}
            setPaymentFilter={setPaymentFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            activeDatePreset={activeDatePreset}
            applyDatePreset={applyDatePreset}
            startDate={startDate}
            setStartDate={setStartDate}
            endDate={endDate}
            setEndDate={setEndDate}
            resetFilters={resetFilters}
            setCurrentPage={setCurrentPage}
            onRefresh={() => {
              fetchExpenses();
              fetchStats();
            }}
            loading={loading || statsLoading}
          />

          {/* Expense Records Table */}
          <ExpenseTable
            expenses={expenses}
            loading={loading}
            totalItems={totalItems}
            currentPage={currentPage}
            totalPages={totalPages}
            itemsPerPage={itemsPerPage}
            setCurrentPage={setCurrentPage}
            setItemsPerPage={setItemsPerPage}
            canModify={canModify}
            handleOpenEdit={handleOpenEdit}
            handleOpenDelete={handleOpenDelete}
          />
        </>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: INCOME VS EXPENSE (CASH FLOW OVERVIEW)                             */}
      {/* ========================================================================= */}
      {activeTab === "cashflow" && (
        <CashFlowOverview
          cashflowSummary={cashflowSummary}
          cashflowLoading={cashflowLoading}
          cashflowTransactions={cashflowTransactions}
          cashflowTotal={cashflowTotal}
          cashflowPage={cashflowPage}
          cashflowPages={cashflowPages}
          cashflowLimit={cashflowLimit}
          setCashflowPage={setCashflowPage}
          setCashflowLimit={setCashflowLimit}
          cashflowType={cashflowType}
          setCashflowType={setCashflowType}
          cashflowCompany={cashflowCompany}
          setCashflowCompany={setCashflowCompany}
          cashflowPaymentFilter={cashflowPaymentFilter}
          setCashflowPaymentFilter={setCashflowPaymentFilter}
          cashflowSearch={cashflowSearch}
          setCashflowSearch={setCashflowSearch}
          cashflowStartDate={cashflowStartDate}
          setCashflowStartDate={setCashflowStartDate}
          cashflowEndDate={cashflowEndDate}
          setCashflowEndDate={setCashflowEndDate}
          cashflowPreset={cashflowPreset}
          applyCashflowPreset={applyCashflowPreset}
          resetCashflowFilters={resetCashflowFilters}
          onRefreshCashflow={fetchCashflow}
          lastRefreshedAt={lastRefreshedAt}
        />
      )}

      {/* Record / Edit Expense Modal */}
      <ExpenseModal
        showModal={showModal}
        setShowModal={setShowModal}
        isEditing={isEditing}
        formData={formData}
        setFormData={setFormData}
        formError={formError}
        submitting={submitting}
        handleSubmitForm={handleSubmitForm}
        handleCompanyChange={handleCompanyChange}
        handlePaymentMethodChange={handlePaymentMethodChange}
      />

      {/* Delete Confirmation Modal */}
      <ExpenseDeleteModal
        showDeleteModal={showDeleteModal}
        setShowDeleteModal={setShowDeleteModal}
        expenseToDelete={expenseToDelete}
        deleting={deleting}
        deleteReason={deleteReason}
        setDeleteReason={setDeleteReason}
        handleConfirmDelete={handleConfirmDelete}
      />
    </Container>
  );
};

export default ExpenseTracker;
