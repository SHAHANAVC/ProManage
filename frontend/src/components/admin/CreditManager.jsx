import React, { useState, useEffect, useCallback } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Table,
  Button,
  Badge,
  Modal,
  Form,
  Alert,
  Spinner,
  ProgressBar,
  InputGroup,
  Dropdown,
} from "react-bootstrap";
import api from "../../api";
import { formatISTDate ,toISTDateInputString, } from "../../utils/dateUtils";
import PaginationBar from "../common/PaginationBar";
import { dispatchFinancialSync } from "../../utils/syncEvents";
import { useTheme } from "../../context/ThemeContext";



const formatINR = (val) => {
  const num = Number(val) || 0;
  return "₹" + num.toLocaleString("en-IN");
};

const CreditManager = ({ userData }) => {
  // ------------------------------------------
  // 1. STATE & FILTERS
  // ------------------------------------------
  const [credits, setCredits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const { theme = 'dark' } = useTheme() || {};
  const isLight = theme === 'light';

  const [stats, setStats] = useState({
    trycode: { totalBorrowed: 0, totalRepaid: 0, pendingBalance: 0, count: 0 },
    nexus: { totalBorrowed: 0, totalRepaid: 0, pendingBalance: 0, count: 0 },
    overall: { totalBorrowed: 0, totalRepaid: 0, pendingBalance: 0, count: 0 },
  });

  // Filter & Pagination
  const [institutionFilter, setInstitutionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  // ------------------------------------------
  // 2. MODAL STATES
  // ------------------------------------------
  // New Credit Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createForm, setCreateForm] = useState({
    institution: "trycode",
    lenderName: "",
    lenderContact: "",
    borrowedAmount: "",
    paymentMethod: "cash",
    gpayAccount: "tsib",
    otherAccount: "",
    receivedDate: new Date().toISOString().split("T")[0],
    purpose: "",
    remarks: "",
  });

    // Edit Credit Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editCredit, setEditCredit] = useState(null);

  const [editForm, setEditForm] = useState({
    institution: "trycode",
    lenderName: "",
    lenderContact: "",
    borrowedAmount: "",
    paymentMethod: "cash",
    gpayAccount: "tsib",
    otherAccount: "",
    receivedDate: "",
    purpose: "",
    remarks: "",
    reason: "",
  });

   // Open Edit Credit Modal
const handleOpenEditModal = (credit) => {
  setEditCredit(credit);

  setEditForm({
    institution: credit.institution || "trycode",
    lenderName: credit.lenderName || "",
    lenderContact: credit.lenderContact || "",
    borrowedAmount: credit.borrowedAmount || "",
    paymentMethod: credit.paymentMethod || "cash",
    gpayAccount: credit.gpayAccount || "",
    otherAccount: credit.otherAccount || "",
    receivedDate: toISTDateInputString(credit.receivedDate),
    purpose: credit.purpose || "",
    remarks: credit.remarks || "",
    reason: "",
  });

  setShowEditModal(true);
};

  // Update Edit Form
  const handleEditChange = (field, value) => {
    setEditForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Update Credit
  const handleUpdateCredit = async (e) => {
    e.preventDefault();

    if (!editCredit) return;

    if (!editForm.lenderName.trim()) {
      alert("Please enter the lender name.");
      return;
    }

    const amount = Number(editForm.borrowedAmount);

    if (!amount || amount <= 0) {
      alert("Please enter a valid borrowed amount.");
      return;
    }

    if (amount < Number(editCredit.totalRepaid || 0)) {
      alert(
        `Borrowed amount cannot be less than already repaid amount ${formatINR(
          editCredit.totalRepaid
        )}.`
      );
      return;
    }

    const isOnline =
      editForm.paymentMethod === "gpay" ||
      editForm.paymentMethod === "bank";

    if (isOnline && !editForm.gpayAccount) {
      alert("Please select the receiving account.");
      return;
    }

    if (
      isOnline &&
      editForm.gpayAccount === "other" &&
      !editForm.otherAccount.trim()
    ) {
      alert("Please specify the Bank or Account Name.");
      return;
    }

    try {
      setEditSubmitting(true);

      const res = await api.put(`/credits/${editCredit._id}`, {
        ...editForm,
       borrowedAmount: Number(editForm.borrowedAmount),
       reason: editForm.reason,
      });

      if (res.data?.success) {
        setShowEditModal(false);
        setEditCredit(null);

        setSuccessMsg(
          `Credit agreement #${editCredit.creditId} updated successfully.`
        );

        fetchStats();
        fetchCredits();
        dispatchFinancialSync("payment-updated");

        setTimeout(() => setSuccessMsg(""), 6000);
      }
    } catch (err) {
      console.error("Error updating credit:", err);
      alert(err.response?.data?.message || "Failed to update credit");
    } finally {
      setEditSubmitting(false);
    }
  };



  // Repayment Modal
  const [showRepayModal, setShowRepayModal] = useState(false);
  const [selectedCredit, setSelectedCredit] = useState(null);
  const [repaySubmitting, setRepaySubmitting] = useState(false);
  const [repayForm, setRepayForm] = useState({
    amount: "",
    paymentMethod: "cash",
    gpayAccount: "tsib",
    otherAccount: "",
    repaymentDate: new Date().toISOString().split("T")[0],
    remarks: "",
  });

  // History / Passbook Modal
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [activeHistoryCredit, setActiveHistoryCredit] = useState(null);

  // Role permissions
  const userRole = (userData?.role || localStorage.getItem("role") || "").toLowerCase();
  const canModify = ["superadmin", "admin", "administrative"].includes(userRole);
  const canEdit = ["superadmin", "admin"].includes(userRole);

  // ------------------------------------------
  // 3. DATA FETCHING
  // ------------------------------------------
  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get("/credits/stats/liabilities");
      if (res.data?.success && res.data?.data) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch liability stats:", err);
    }
  }, []);

  const fetchCredits = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page: currentPage,
        limit: itemsPerPage,
      };
      if (institutionFilter !== "all") params.institution = institutionFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const res = await api.get("/credits", { params });
      if (res.data?.success) {
        setCredits(res.data.data || []);
        // if (res.data.pagination) {
        //   setTotalPages(res.data.pagination.totalPages || 1);
        //   setTotalItems(res.data.pagination.totalItems || 0);
        // }
           if (res.data?.success) {
             setCredits(res.data.data || []);
             setTotalPages(res.data.totalPages || 1);
             setTotalItems(res.data.total || 0);
          }
      }
    } catch (err) {
      console.error("Failed to fetch credits:", err);
      setError(err.response?.data?.message || "Failed to load credits list");
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, institutionFilter, statusFilter, searchTerm]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    fetchCredits();
  }, [fetchCredits]);

  // ------------------------------------------
  // 4. ACTION HANDLERS
  // ------------------------------------------
  const handleOpenCreateModal = () => {
    setCreateForm({
      institution: "trycode",
      lenderName: "",
      lenderContact: "",
      borrowedAmount: "",
      paymentMethod: "cash",
      gpayAccount: "tsib",
      otherAccount: "",
      receivedDate: new Date().toISOString().split("T")[0],
      purpose: "",
      remarks: "",
    });
    setShowCreateModal(true);
  };

  const handleInstitutionChange = (newInst) => {
    setCreateForm((prev) => ({
      ...prev,
      institution: newInst,
      // Default to TSIB for trycode, NSIB for nexus if not set to 'other'
      gpayAccount: prev.gpayAccount === "other" ? "other" : newInst === "nexus" ? "nsib" : "tsib",
    }));
  };

  const handleCreateCredit = async (e) => {
    e.preventDefault();
    if (!createForm.lenderName.trim()) {
      alert("Please enter the lender name.");
      return;
    }
    const amount = Number(createForm.borrowedAmount);
    if (!amount || amount <= 0) {
      alert("Please enter a valid borrowed amount greater than 0.");
      return;
    }

    const isOnline = createForm.paymentMethod === "gpay" || createForm.paymentMethod === "bank";
    if (isOnline && !createForm.gpayAccount) {
      alert("Please select the receiving account (NSIB, TSIB, or Other).");
      return;
    }
    if (isOnline && createForm.gpayAccount === "other" && !createForm.otherAccount.trim()) {
      alert("Please specify the Bank or Account Name for Other Account.");
      return;
    }

    try {
      setCreateSubmitting(true);
      const res = await api.post("/credits", {
        ...createForm,
        borrowedAmount: amount,
      });

      if (res.data?.success) {
        setShowCreateModal(false);
        setSuccessMsg(
          `Credit agreement #${res.data.data.creditId} for ${formatINR(
            amount
          )} recorded successfully and credited to revenue!`
        );
        fetchStats();
        fetchCredits();
        dispatchFinancialSync("payment-updated");
        setTimeout(() => setSuccessMsg(""), 6000);
      }
    } catch (err) {
      console.error("Error creating credit:", err);
      alert(err.response?.data?.message || "Failed to record credit");
    } finally {
      setCreateSubmitting(false);
    }
  };

  const handleOpenRepayModal = (credit) => {
    setSelectedCredit(credit);
    setRepayForm({
      amount: "",
      paymentMethod: "cash",
      gpayAccount: credit.institution === "nexus" ? "nsib" : "tsib",
      otherAccount: "",
      repaymentDate: new Date().toISOString().split("T")[0],
      remarks: "",
    });
    setShowRepayModal(true);
  };

  const handleRecordRepayment = async (e) => {
    e.preventDefault();
    if (!selectedCredit) return;

    const amount = Number(repayForm.amount);
    if (!amount || amount <= 0) {
      alert("Please enter a valid repayment amount.");
      return;
    }
    if (amount > selectedCredit.balance) {
      alert(
        `Repayment amount cannot exceed the pending balance of ${formatINR(
          selectedCredit.balance
        )}.`
      );
      return;
    }

    const isOnline = repayForm.paymentMethod === "gpay" || repayForm.paymentMethod === "bank";
    if (isOnline && !repayForm.gpayAccount) {
      alert("Please select the payment account (NSIB, TSIB, or Other).");
      return;
    }
    if (isOnline && repayForm.gpayAccount === "other" && !repayForm.otherAccount.trim()) {
      alert("Please specify the Bank or Account Name for Other Account.");
      return;
    }

    try {
      setRepaySubmitting(true);
      const res = await api.post(`/credits/${selectedCredit._id}/repay`, {
        ...repayForm,
        amount,
      });

      if (res.data?.success) {
        setShowRepayModal(false);
        setSuccessMsg(
          `Repayment installment of ${formatINR(
            amount
          )} recorded successfully and logged as Loan Payment expense!`
        );
        fetchStats();
        fetchCredits();
        dispatchFinancialSync("expense-updated");
        setTimeout(() => setSuccessMsg(""), 6000);
      }
    } catch (err) {
      console.error("Error recording repayment:", err);
      alert(err.response?.data?.message || "Failed to record repayment");
    } finally {
      setRepaySubmitting(false);
    }
  };

  const handleOpenHistoryModal = (credit) => {
    setActiveHistoryCredit(credit);
    setShowHistoryModal(true);
  };
  // Delete Credit Modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteCredit, setDeleteCredit] = useState(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);
  // Open Delete Credit Modal
const handleDeleteCredit = (credit) => {
  setDeleteCredit(credit);
  setDeleteReason("");
  setShowDeleteModal(true);
};

// Confirm Delete Credit
const handleConfirmDeleteCredit = async (e) => {
  e.preventDefault();

  if (!deleteCredit) return;

  if (deleteReason.trim().length < 4) {
    alert("Please enter a delete reason (minimum 4 characters).");
    return;
  }

  try {
    setDeleteSubmitting(true);

    const res = await api.delete(`/credits/${deleteCredit._id}`, {
      data: {
        reason: deleteReason.trim(),
      },
    });

    if (res.data?.success) {
      setShowDeleteModal(false);
      setSuccessMsg(`Credit #${deleteCredit.creditId} deleted successfully.`);

      setDeleteCredit(null);
      setDeleteReason("");

      fetchStats();
      fetchCredits();

      dispatchFinancialSync("payment-updated");
      dispatchFinancialSync("expense-updated");

      setTimeout(() => setSuccessMsg(""), 5000);
    }
  } catch (err) {
    console.error("Failed to delete credit:", err);
    alert(err.response?.data?.message || "Failed to delete credit");
  } finally {
    setDeleteSubmitting(false);
  }
};
  // const handleDeleteCredit = async (credit) => {
  //   if (
  //     !window.confirm(
  //       `Are you sure you want to delete credit #${credit.creditId} (${credit.lenderName})? This will also remove the linked revenue and any loan repayment records.`
  //     )
  //   ) {
  //     return;
  //   }

  //   try {
  //     const res = await api.delete(`/credits/${credit._id}`);
  //     if (res.data?.success) {
  //       setSuccessMsg(`Credit #${credit.creditId} deleted successfully.`);
  //       fetchStats();
  //       fetchCredits();
  //       dispatchFinancialSync("payment-updated");
  //       dispatchFinancialSync("expense-updated");
  //       setTimeout(() => setSuccessMsg(""), 5000);
  //     }
  //   } catch (err) {
  //     console.error("Failed to delete credit:", err);
  //     alert(err.response?.data?.message || "Failed to delete credit");
  //   }
  // };

  // Status Badge Component
  const renderStatusBadge = (status) => {
    switch (status) {
      case "settled":
        return <Badge bg="success">Settled</Badge>;
      case "partially_repaid":
        return <Badge bg="info">Partially Repaid</Badge>;
      case "active":
      default:
        return <Badge bg="warning" text="dark">Active / Pending</Badge>;
    }
  };

  // Account Badge Component
  const renderAccountBadge = (paymentMethod, gpayAccount, otherAccount) => {
    const method = (paymentMethod || "cash").toLowerCase();
    if (method === "cash") {
      return (
        <Badge bg="secondary" className="text-uppercase">
          <i className="bi bi-cash me-1"></i>Cash
        </Badge>
      );
    }

    const acc = (gpayAccount || "").toLowerCase();
    if (acc === "tsib") {
      return (
        <Badge bg="success" className="text-uppercase" title="TryCode South Indian Bank">
          <i className="bi bi-bank me-1"></i>TSIB
        </Badge>
      );
    }
    if (acc === "nsib") {
      return (
        <Badge bg="info" className="text-dark text-uppercase" title="Nexus South Indian Bank">
          <i className="bi bi-bank me-1"></i>NSIB
        </Badge>
      );
    }
    if (acc === "other" || otherAccount) {
      return (
        <Badge bg="warning" className="text-dark" title={otherAccount || "Other Bank Account"}>
          <i className="bi bi-credit-card me-1"></i>
          {otherAccount ? (otherAccount.length > 12 ? `${otherAccount.slice(0, 10)}...` : otherAccount) : "Other A/c"}
        </Badge>
      );
    }

    return (
      <Badge bg="secondary" className="text-capitalize">
        {method}
      </Badge>
    );
  };

  const activeStats =
    institutionFilter === "trycode"
      ? stats.trycode
      : institutionFilter === "nexus"
        ? stats.nexus
        : stats.overall;

  return (
    <Container fluid className="p-2 p-md-3" style={{ color: "var(--text-primary)" }}>
      {/* ------------------------------------------ */}
      {/* HEADER */}
      {/* ------------------------------------------ */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h2 className="fw-bold mb-0">Liability Ledger</h2>
          <p className="text-muted small mb-0 mt-1">
            Manage company borrowings, track accounts (NSIB / TSIB / Cash), and monitor company liabilities.
          </p>
        </div>
        {canModify && (
          <Button
            variant="primary"
            className="d-flex align-items-center gap-2 px-3 py-2 fw-semibold"
            onClick={handleOpenCreateModal}
            style={{ borderRadius: "10px" }}
          >
            <i className="bi bi-plus-circle-fill"></i>
            <span>Record New Loan</span>
          </Button>
        )}
      </div>

      {successMsg && (
        <Alert variant="success" dismissible onClose={() => setSuccessMsg("")} className="mb-4">
          <i className="bi bi-check-circle-fill me-2"></i>
          {successMsg}
        </Alert>
      )}

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError("")} className="mb-4">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {error}
        </Alert>
      )}

      {/* ------------------------------------------ */}
      {/* STATS SUMMARY CARDS (COMPACT & SLEEK) */}
      {/* ------------------------------------------ */}
      <Row className="g-2 g-md-3 mb-3">
        {/* Total Borrowed */}
        <Col xs={12} sm={6} md={4}>
          <Card
            className="h-100 shadow-sm"
            style={{
              background: "var(--card-bg, #ffffff)",
              border: "1px solid var(--card-border, rgba(255,255,255,0.08))",
              borderRadius: "12px",
            }}
          >
            <Card.Body className="p-2.5 p-md-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span
                  className="text-primary small fw-semibold text-uppercase d-flex align-items-center gap-1"
                  style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}
                >
                  <i className="bi bi-cash-stack"></i> Total Borrowed ({institutionFilter === "all" ? "Combined" : institutionFilter.toUpperCase()})
                </span>
                <span
                  className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                  style={{
                    backgroundColor: "rgba(13, 110, 253, 0.12)",
                    color: "#0d6efd",
                    width: "28px",
                    height: "28px",
                  }}
                >
                  <i className="bi bi-cash-stack fs-6"></i>
                </span>
              </div>
              <h4 className="fw-bold text-primary mb-1" style={{ fontSize: "1.35rem" }}>
                {formatINR(activeStats.totalBorrowed)}
              </h4>
              <small className="text-muted d-block" style={{ fontSize: "0.72rem" }}>
                From {activeStats.count} total credit agreement(s)
              </small>
            </Card.Body>
          </Card>
        </Col>

        {/* Total Repaid */}
        <Col xs={12} sm={6} md={4}>
          <Card
            className="h-100 shadow-sm"
            style={{
              background: "var(--card-bg, #ffffff)",
              border: "1px solid var(--card-border, rgba(255,255,255,0.08))",
              borderRadius: "12px",
            }}
          >
            <Card.Body className="p-2.5 p-md-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span
                  className="text-success small fw-semibold text-uppercase d-flex align-items-center gap-1"
                  style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}
                >
                  <i className="bi bi-arrow-down-left-circle"></i> Total Repaid (Payback)
                </span>
                <span
                  className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                  style={{
                    backgroundColor: "rgba(25, 135, 84, 0.12)",
                    color: "#198754",
                    width: "28px",
                    height: "28px",
                  }}
                >
                  <i className="bi bi-arrow-down-left-circle fs-6"></i>
                </span>
              </div>
              <h4 className="fw-bold text-success mb-1" style={{ fontSize: "1.35rem" }}>
                {formatINR(activeStats.totalRepaid)}
              </h4>
              <small className="text-muted d-block" style={{ fontSize: "0.72rem" }}>
                Recorded as Loan Payment expenses
              </small>
            </Card.Body>
          </Card>
        </Col>

        {/* Outstanding Liability */}
        <Col xs={12} sm={6} md={4}>
          <Card
            className="h-100 shadow-sm"
            style={{
              background: "var(--card-bg, #ffffff)",
              border: "1px solid var(--card-border, rgba(255,255,255,0.08))",
              borderRadius: "12px",
            }}
          >
            <Card.Body className="p-2.5 p-md-3">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span
                  className="text-danger small fw-semibold text-uppercase d-flex align-items-center gap-1"
                  style={{ fontSize: "0.72rem", letterSpacing: "0.5px" }}
                >
                  <i className="bi bi-exclamation-diamond"></i> Current Liability (Pending)
                </span>
                <span
                  className="rounded-2 p-1 d-flex align-items-center justify-content-center"
                  style={{
                    backgroundColor: "rgba(220, 53, 69, 0.12)",
                    color: "#dc3545",
                    width: "28px",
                    height: "28px",
                  }}
                >
                  <i className="bi bi-exclamation-diamond fs-6"></i>
                </span>
              </div>
              <h4 className="fw-bold text-danger mb-1" style={{ fontSize: "1.35rem" }}>
                {formatINR(activeStats.pendingBalance)}
              </h4>
              <small className="text-muted d-block" style={{ fontSize: "0.72rem" }}>
                Remaining amount company needs to return
              </small>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* ------------------------------------------ */}
      {/* FILTER & SEARCH BAR */}
      {/* ------------------------------------------ */}
      <Card
        className="mb-4 shadow-sm"
        style={{
          background: "var(--card-bg, #1e1e1e)",
          border: "1px solid var(--card-border, rgba(255,255,255,0.08))",
          borderRadius: "14px",
        }}
      >
        <Card.Body className="p-3">
          <Row className="g-2 align-items-center">
            {/* Search */}
            <Col lg={4} md={4}>
              <InputGroup>
                <InputGroup.Text style={{ background: "transparent", borderColor: "var(--card-border, rgba(255,255,255,0.15))" }}>
                  <i className="bi bi-search text-muted"></i>
                </InputGroup.Text>
                <Form.Control
                  placeholder="Search by ID, lender, phone, or purpose..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  style={{
                    background: "transparent",
                    color: "inherit",
                    borderColor: "var(--card-border, rgba(255,255,255,0.15))",
                  }}
                />
                {searchTerm && (
                  <Button
                    variant="outline-secondary"
                    onClick={() => {
                      setSearchTerm("");
                      setCurrentPage(1);
                    }}
                  >
                    <i className="bi bi-x"></i>
                  </Button>
                )}
              </InputGroup>
            </Col>
           {/* Institution Filter */}
           <Col lg={3} md={3} sm={6} xs={6}>
             <Dropdown className="w-100">
               <Dropdown.Toggle
                 variant={isLight ? "light" : "dark"}
                 size="sm"
                 className="w-100 d-flex align-items-center justify-content-between"
                 style={{
                   minHeight: "36px",
                   fontSize: "12px",
                   borderColor: "var(--card-border, rgba(255,255,255,0.15))",
                   minWidth: 0,
                 }}
               >
                 <span className="d-flex align-items-center gap-2 text-truncate">
                   <i className="bi bi-building text-primary"></i>
                   {institutionFilter === "all"
                     ? "All Institutions"
                     : institutionFilter === "trycode"
                     ? "TryCode"
                     : "Nexus"}
                 </span>
               </Dropdown.Toggle>
           
               <Dropdown.Menu
                 data-bs-theme={isLight ? "light" : "dark"}
                 style={{ minWidth: "100%", maxWidth: "85vw" }}
               >
                 {[
                   { value: "all", label: "All Institutions" },
                   { value: "trycode", label: "TryCode" },
                   { value: "nexus", label: "Nexus" },
                 ].map((item) => (
                   <Dropdown.Item
                     key={item.value}
                     active={institutionFilter === item.value}
                     onClick={() => {
                       setInstitutionFilter(item.value);
                       setCurrentPage(1);
                     }}
                     className="d-flex align-items-center justify-content-between"
                   >
                     {item.label}
                     {institutionFilter === item.value && (
                       <i className="bi bi-check-circle-fill text-success ms-2"></i>
                     )}
                   </Dropdown.Item>
                 ))}
               </Dropdown.Menu>
             </Dropdown>
           </Col>
           
           {/* Status Filter */}
           <Col lg={3} md={3} sm={6} xs={6}>
             <Dropdown className="w-100">
               <Dropdown.Toggle
                 variant={isLight ? "light" : "dark"}
                 size="sm"
                 className="w-100 d-flex align-items-center justify-content-between"
                 style={{
                   minHeight: "36px",
                   fontSize: "12px",
                   borderColor: "var(--card-border, rgba(255,255,255,0.15))",
                   minWidth: 0,
                 }}
               >
                 <span className="d-flex align-items-center gap-2 text-truncate">
                   <i className="bi bi-circle-half text-warning"></i>
                   {{
                     all: "All Statuses",
                     active: "Active / Pending",
                     partially_repaid: "Partially Repaid",
                     settled: "Settled",
                   }[statusFilter] || "All Statuses"}
                 </span>
               </Dropdown.Toggle>
           
               <Dropdown.Menu
                 data-bs-theme={isLight ? "light" : "dark"}
                 style={{ minWidth: "100%", maxWidth: "85vw" }}
               >
                 {[
                   { value: "all", label: "All Statuses" },
                   { value: "active", label: "Active / Pending" },
                   { value: "partially_repaid", label: "Partially Repaid" },
                   { value: "settled", label: "Settled" },
                 ].map((item) => (
                   <Dropdown.Item
                     key={item.value}
                     active={statusFilter === item.value}
                     onClick={() => {
                       setStatusFilter(item.value);
                       setCurrentPage(1);
                     }}
                     className="d-flex align-items-center justify-content-between"
                   >
                     {item.label}
                     {statusFilter === item.value && (
                       <i className="bi bi-check-circle-fill text-success ms-2"></i>
                     )}
                   </Dropdown.Item>
                 ))}
               </Dropdown.Menu>
             </Dropdown>
           </Col>

            {/* Reset / Refresh */}
            <Col lg={2} md={2} xl={1}className="text-end">
              <Button
                variant="outline-secondary"
                className="w-100 d-flex align-items-center justify-content-center gap-1"
                onClick={() => {
                  setSearchTerm("");
                  setInstitutionFilter("all");
                  setStatusFilter("all");
                  setCurrentPage(1);
                  fetchStats();
                  fetchCredits();
                }}
              >
                <i className="bi bi-arrow-clockwise"></i>
                <span>Reset </span>
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* ------------------------------------------ */}
      {/* CREDITS DATA TABLE */}
      {/* ------------------------------------------ */}
      <Card
        className="shadow-sm overflow-hidden"
        style={{
          background: "var(--card-bg, #1e1e1e)",
          border: "1px solid var(--card-border, rgba(255,255,255,0.08))",
          borderRadius: "14px",
        }}
      >
        <div className="table-responsive">
          <Table hover className="align-middle mb-0 text-nowrap" style={{ color: "inherit", fontSize: "0.86rem" }}>
            <thead style={{ background: "rgba(255,255,255,0.03)" }}>
              <tr>
                <th className="py-2.5 px-2.5">Credit ID</th>
                <th className="py-2.5 px-2">Institution</th>
                <th className="py-2.5 px-2">Lender Details</th>
                <th className="py-2.5 px-2">Account / Mode</th>
                <th className="py-2.5 px-2">Borrowed Amount</th>
                <th className="py-2.5 px-2">Total Repaid</th>
                <th className="py-2.5 px-2">Pending Balance</th>
                <th className="py-2.5 px-2">Received Date</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 text-center px-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <p className="text-muted small mt-2 mb-0">Loading credits...</p>
                  </td>
                </tr>
              ) : credits.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-5">
                    <i className="bi bi-inbox text-muted fs-1 d-block mb-2"></i>
                    <p className="text-muted mb-0">No credit records found.</p>
                  </td>
                </tr>
              ) : (
                credits.map((item) => {
                  const percentRepaid = item.borrowedAmount
                    ? Math.min(100, Math.round((item.totalRepaid / item.borrowedAmount) * 100))
                    : 0;

                  return (
                    <tr key={item._id}>
                      {/* Credit ID */}
                      <td className="px-3">
                        <span className="fw-semibold text-primary">{item.creditId}</span>
                      </td>

                      {/* Institution */}
                      <td>
                        <Badge
                          bg={item.institution === "trycode" ? "primary" : "secondary"}
                          className="text-uppercase"
                        >
                          {item.institution}
                        </Badge>
                      </td>

                      {/* Lender Info */}
                      <td>
                        <div className="fw-semibold">{item.lenderName}</div>
                        {item.lenderContact && (
                          <small className="text-muted">
                            <i className="bi bi-telephone me-1"></i>
                            {item.lenderContact}
                          </small>
                        )}
                      </td>

                      {/* Account / Mode */}
                      <td>
                        {renderAccountBadge(item.paymentMethod, item.gpayAccount, item.otherAccount)}
                      </td>

                      {/* Borrowed */}
                      <td className="fw-bold">{formatINR(item.borrowedAmount)}</td>

                      {/* Total Repaid with mini progress */}
                      <td>
                        <div className="fw-semibold text-success">
                          {formatINR(item.totalRepaid)}
                        </div>
                        <ProgressBar
                          now={percentRepaid}
                          variant="success"
                          style={{ height: "4px", width: "80px", marginTop: "4px" }}
                        />
                      </td>

                      {/* Pending Balance */}
                      <td>
                        <span
                          className={`fw-bold ${item.balance > 0 ? "text-danger" : "text-muted"
                            }`}
                        >
                          {formatINR(item.balance)}
                        </span>
                      </td>

                      {/* Received Date */}
                      <td>
                        <small className="text-muted">
                          {item.receivedDate ? formatISTDate(item.receivedDate) : "N/A"}
                        </small>
                      </td>

                      {/* Status */}
                      <td>{renderStatusBadge(item.status)}</td>

                      {/* Actions */}
                      <td className="text-center px-3">
                        <div className="d-flex justify-content-center align-items-center gap-1">
                          {/* Pay Back Button */}
                          {canModify && item.balance > 0 && (
                            <Button
                              variant="outline-success"
                              size="sm"
                              className="d-flex align-items-center gap-1"
                              onClick={() => handleOpenRepayModal(item)}
                              title="Record Repayment Installment"
                            >
                              <i className="bi bi-wallet-fill"></i>
                              <span>Pay Back</span>
                            </Button>
                          )}

                          {/* History / Passbook Button */}
                          <Button
                            variant="outline-info"
                            size="sm"
                            className="d-flex align-items-center gap-1"
                            onClick={() => handleOpenHistoryModal(item)}
                            title="View Repayment Timeline"
                          >
                            <i className="bi bi-journal-text"></i>
                            <span>Passbook</span>
                          </Button>

                          {/* Edit Button */}
                          {canEdit && (
                            <Button
                              variant="outline-primary"
                              size="sm"
                              onClick={() => handleOpenEditModal(item)}
                              title="Edit Record"
                            >
                              <i className="bi bi-pencil"></i>
                            </Button>
                          )}

                          {/* Delete Button */}
                          {canModify && (
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => handleDeleteCredit(item)}
                              title="Delete Record"
                            >
                              <i className="bi bi-trash"></i>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="p-3 border-top border-secondary border-opacity-10">
          <PaginationBar
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(newSize) => {
              setItemsPerPage(newSize);
              setCurrentPage(1);
            }}
          />
        </div>
      </Card>

      {/* ------------------------------------------ */}
      {/* MODAL 1: RECORD NEW CREDIT / BORROWING */}
      {/* ------------------------------------------ */}
      <Modal
        show={showCreateModal}
        onHide={() => !createSubmitting && setShowCreateModal(false)}
        centered
        backdrop="static"
        size="lg"
      >
        <Modal.Header closeButton className="border-secondary border-opacity-25">
          <Modal.Title className="fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-plus-circle text-primary"></i>
            <span>Record New Loan / Borrowing</span>
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleCreateCredit}>
          <Modal.Body className="p-4">
            <Alert variant="info" className="d-flex align-items-start gap-2 mb-3">
              <i className="bi bi-info-circle-fill mt-1"></i>
              <div className="small">
                <strong>Automatic Ledger Entry:</strong> Recording this borrowed amount will automatically create a corresponding <strong>Income/Revenue</strong> entry under category <code>credit</code> in the company financial records.
              </div>
            </Alert>

            <Row className="g-3">
              {/* Institution */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Institution *</Form.Label>
                  <Form.Select
                    value={createForm.institution}
                    onChange={(e) => handleInstitutionChange(e.target.value)}
                    required
                  >
                    <option value="trycode">TryCode</option>
                    <option value="nexus">Nexus</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Borrowed Amount */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Borrowed Amount (₹) *</Form.Label>
                  <Form.Control
                    type="number"
                    min="1"
                    step="any"
                    placeholder="e.g. 100000"
                    value={createForm.borrowedAmount}
                    onChange={(e) => setCreateForm({ ...createForm, borrowedAmount: e.target.value })}
                    required
                  />
                </Form.Group>
              </Col>

              {/* Lender Name */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Lender Name / Person *</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. John Doe / ABC Investments"
                    value={createForm.lenderName}
                    onChange={(e) => setCreateForm({ ...createForm, lenderName: e.target.value })}
                    required
                  />
                  <Form.Text className="text-muted">
                    If this person has lent before, this will still be tracked as an independent loan agreement.
                  </Form.Text>
                </Form.Group>
              </Col>

              {/* Lender Contact */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Lender Contact Phone</Form.Label>
                  <Form.Control
                    type="tel"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={createForm.lenderContact}
                    onChange={(e) => setCreateForm({ ...createForm, lenderContact: e.target.value })}
                  />
                </Form.Group>
              </Col>

              {/* Payment / Received Method */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Received Via (Payment Mode) *</Form.Label>
                  <Form.Select
                    value={createForm.paymentMethod}
                    onChange={(e) => {
                      const pm = e.target.value;
                      setCreateForm((prev) => ({
                        ...prev,
                        paymentMethod: pm,
                        gpayAccount:
                          pm === "gpay" || pm === "bank"
                            ? prev.gpayAccount || (prev.institution === "nexus" ? "nsib" : "tsib")
                            : "",
                      }));
                    }}
                  >
                    <option value="cash">Cash</option>
                    <option value="gpay">GPay / UPI</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="card">Card</option>
                    <option value="other">Other</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Account Dropdown for Online / Bank / GPay */}
              {(createForm.paymentMethod === "gpay" || createForm.paymentMethod === "bank") && (
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      Receiving Account <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      value={createForm.gpayAccount}
                      onChange={(e) => setCreateForm({ ...createForm, gpayAccount: e.target.value })}
                      required
                    >
                      <option value="tsib">TSIB (TryCode SIB)</option>
                      <option value="nsib">NSIB (Nexus SIB)</option>
                      <option value="other">Other Account (Specify)</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              )}

              {/* Specify Other Account if selected */}
              {(createForm.paymentMethod === "gpay" || createForm.paymentMethod === "bank") &&
                createForm.gpayAccount === "other" && (
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold">
                        Specify Account / Bank Name <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="e.g. Federal Bank, Personal Account, Director A/c, Canara Bank..."
                        value={createForm.otherAccount}
                        onChange={(e) => setCreateForm({ ...createForm, otherAccount: e.target.value })}
                        required
                      />
                      <Form.Text className="text-muted">
                        Mention which bank account or UPI the loan money was credited to.
                      </Form.Text>
                    </Form.Group>
                  </Col>
                )}

              {/* Received Date */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Date Received *</Form.Label>
                  <Form.Control
                    type="date"
                    value={createForm.receivedDate}
                    onChange={(e) => setCreateForm({ ...createForm, receivedDate: e.target.value })}
                    required
                  />
                </Form.Group>
              </Col>

              {/* Purpose */}
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Purpose / Reason</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. Server hardware purchase / Emergency operational buffer"
                    value={createForm.purpose}
                    onChange={(e) => setCreateForm({ ...createForm, purpose: e.target.value })}
                  />
                </Form.Group>
              </Col>

              {/* Remarks */}
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">Additional Remarks</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    placeholder="Terms, expected repayment date, or any agreed conditions..."
                    value={createForm.remarks}
                    onChange={(e) => setCreateForm({ ...createForm, remarks: e.target.value })}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="border-secondary border-opacity-25">
            <Button variant="secondary" onClick={() => setShowCreateModal(false)} disabled={createSubmitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={createSubmitting}>
              {createSubmitting ? (
                <>
                  <Spinner size="sm" animation="border" className="me-2" />
                  Recording...
                </>
              ) : (
                "Save & Record Income"
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* ------------------------------------------ */}
      {/* MODAL: EDIT CREDIT / BORROWING */}
      {/* ------------------------------------------ */}
      <Modal
        show={showEditModal}
        onHide={() => !editSubmitting && setShowEditModal(false)}
        centered
        backdrop="static"
        size="lg"
      >
        <Modal.Header closeButton className="border-secondary border-opacity-25">
          <Modal.Title className="fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-pencil-square text-primary"></i>
            <span>Edit Credit / Borrowing</span>
          </Modal.Title>
        </Modal.Header>

        <Form onSubmit={handleUpdateCredit}>
          <Modal.Body className="p-4">
            {editCredit && (
              <Alert variant="info" className="d-flex align-items-start gap-2 mb-3">
                <i className="bi bi-info-circle-fill mt-1"></i>
                <div className="small">
                  <strong>{editCredit.creditId}</strong>
                  <div>
                    Already Repaid:{" "}
                    <strong>{formatINR(editCredit.totalRepaid)}</strong>
                  </div>
                  <div>
                    Repayment history will remain unchanged.
                  </div>
                </div>
              </Alert>
            )}

            <Row className="g-3">
              {/* Institution */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Institution *
                  </Form.Label>
                  <Form.Select
                    value={editForm.institution}
                    onChange={(e) =>
                      handleEditChange("institution", e.target.value)
                    }
                    required
                  >
                    <option value="trycode">TryCode</option>
                    <option value="nexus">Nexus</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Borrowed Amount */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Borrowed Amount (₹) *
                  </Form.Label>
                  <Form.Control
                    type="number"
                    min={editCredit?.totalRepaid || 1}
                    step="any"
                    value={editForm.borrowedAmount}
                    onChange={(e) =>
                      handleEditChange("borrowedAmount", e.target.value)
                    }
                disabled={Number(editCredit?.totalRepaid || 0) > 0 ||
                (editCredit?.repaymentHistory?.length || 0) > 0}         
                    required
                  />
                </Form.Group>
              </Col>

              {/* Lender Name */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Lender Name / Person *
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={editForm.lenderName}
                    onChange={(e) =>
                      handleEditChange("lenderName", e.target.value)
                    }
                    required
                  />
                </Form.Group>
              </Col>

              {/* Contact */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Lender Contact Phone
                  </Form.Label>
                  <Form.Control
                    type="tel"
                    maxLength={10}
                    value={editForm.lenderContact}
                    onChange={(e) =>
                      handleEditChange("lenderContact", e.target.value)
                    }
                  />
                </Form.Group>
              </Col>

              {/* Payment Method */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Received Via (Payment Mode) *
                  </Form.Label>
                  <Form.Select
                    value={editForm.paymentMethod}
                    onChange={(e) => {
                      const pm = e.target.value;
                      setEditForm((prev) => ({
                        ...prev,
                        paymentMethod: pm,
                        gpayAccount:
                          pm === "gpay" || pm === "bank"
                            ? prev.gpayAccount ||
                              (prev.institution === "nexus" ? "nsib" : "tsib")
                            : "",
                        otherAccount:
                          pm === "gpay" || pm === "bank"
                            ? prev.otherAccount
                            : "",
                      }));
                    }}
                    required
                  >
                    <option value="cash">Cash</option>
                    <option value="gpay">GPay / UPI</option>
                    <option value="bank">Bank Transfer</option>
                    <option value="card">Card</option>
                    <option value="other">Other</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Receiving Account */}
              {(editForm.paymentMethod === "gpay" ||
                editForm.paymentMethod === "bank") && (
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">
                      Receiving Account *
                    </Form.Label>
                    <Form.Select
                      value={editForm.gpayAccount}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          gpayAccount: e.target.value,
                          otherAccount:
                            e.target.value === "other"
                              ? prev.otherAccount
                              : "",
                        }))
                      }
                      required
                    >
                      <option value="tsib">TSIB (TryCode SIB)</option>
                      <option value="nsib">NSIB (Nexus SIB)</option>
                      <option value="other">Other Account (Specify)</option>
                    </Form.Select>
                  </Form.Group>
                </Col>
              )}

              {/* Other Account */}
              {(editForm.paymentMethod === "gpay" ||
                editForm.paymentMethod === "bank") &&
                editForm.gpayAccount === "other" && (
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold">
                        Specify Account / Bank Name *
                      </Form.Label>
                      <Form.Control
                        type="text"
                        value={editForm.otherAccount}
                        onChange={(e) =>
                          handleEditChange("otherAccount", e.target.value)
                        }
                        required
                      />
                    </Form.Group>
                  </Col>
                )}

              {/* Received Date */}
              <Col md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Date Received *
                  </Form.Label>
                  <Form.Control
                    type="date"
                    value={editForm.receivedDate}
                    onChange={(e) =>
                      handleEditChange("receivedDate", e.target.value)
                    }
                    required
                  />
                </Form.Group>
              </Col>

              {/* Purpose */}
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Purpose / Reason
                  </Form.Label>
                  <Form.Control
                    type="text"
                    value={editForm.purpose}
                    onChange={(e) =>
                      handleEditChange("purpose", e.target.value)
                    }
                  />
                </Form.Group>
              </Col>

              {/* Remarks */}
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Additional Remarks
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={editForm.remarks}
                    onChange={(e) =>
                      handleEditChange("remarks", e.target.value)
                    }
                  />
                </Form.Group>
              </Col>

              {/* Edit Reason */}
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold">
                    Edit Reason / Remark
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. Corrected borrowed amount or lender details (shown in Edit Logs)"
                    value={editForm.reason || ""}
                    onChange={(e) =>
                      handleEditChange("reason", e.target.value)
                    }
                    maxLength={500}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>

          <Modal.Footer className="border-secondary border-opacity-25">
            <Button
              variant="secondary"
              onClick={() => setShowEditModal(false)}
              disabled={editSubmitting}
            >
              Cancel
            </Button>

            <Button
              variant="primary"
              type="submit"
              disabled={editSubmitting}
            >
              {editSubmitting ? (
                <>
                  <Spinner size="sm" animation="border" className="me-2" />
                  Updating...
                </>
              ) : (
                <>
                  <i className="bi bi-check-circle me-1"></i>
                  Update Credit
                </>
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* ------------------------------------------ */}
      {/* MODAL 2: RECORD REPAYMENT / PAY BACK */}
      {/* ------------------------------------------ */}
      <Modal
        show={showRepayModal}
        onHide={() => !repaySubmitting && setShowRepayModal(false)}
        centered
        backdrop="static"
        size="lg"
      >
        <Modal.Header closeButton className="border-secondary border-opacity-25">
          <Modal.Title className="fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-wallet-fill text-success"></i>
            <span>Record Repayment Installment</span>
          </Modal.Title>
        </Modal.Header>
        {selectedCredit && (
          <Form onSubmit={handleRecordRepayment}>
            <Modal.Body className="p-4">
              {/* Loan Context Overview */}
              <div
                className="p-3 rounded-3 mb-3"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted small">Credit Agreement:</span>
                  <span className="fw-semibold">{selectedCredit.creditId}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted small">Lender:</span>
                  <span className="fw-semibold">{selectedCredit.lenderName}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted small">Total Borrowed:</span>
                  <span>{formatINR(selectedCredit.borrowedAmount)}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted small">Already Repaid:</span>
                  <span className="text-success">{formatINR(selectedCredit.totalRepaid)}</span>
                </div>
                <hr className="my-2 border-secondary border-opacity-25" />
                <div className="d-flex justify-content-between">
                  <span className="fw-bold">Pending Balance:</span>
                  <span className="fw-bold text-danger">{formatINR(selectedCredit.balance)}</span>
                </div>
              </div>

              <Alert variant="warning" className="d-flex align-items-start gap-2 mb-3">
                <i className="bi bi-info-circle-fill mt-1"></i>
                <div className="small">
                  <strong>Automatic Expense Entry:</strong> Recording this installment will automatically add an <strong>Expense</strong> with category <code>Loan Payment</code> into the expense records.
                </div>
              </Alert>

              <Row className="g-3">
                {/* Repayment Amount */}
                <Col md={12}>
                  <Form.Group>
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <Form.Label className="small fw-semibold mb-0">Repayment Amount (₹) *</Form.Label>
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 text-decoration-none text-info small"
                        onClick={() => setRepayForm({ ...repayForm, amount: selectedCredit.balance })}
                      >
                        Pay Full Pending Balance
                      </Button>
                    </div>
                    <Form.Control
                      type="number"
                      min="1"
                      max={selectedCredit.balance}
                      step="any"
                      placeholder={`Max ${formatINR(selectedCredit.balance)}`}
                      value={repayForm.amount}
                      onChange={(e) => setRepayForm({ ...repayForm, amount: e.target.value })}
                      required
                    />
                  </Form.Group>
                </Col>

                {/* Payment Method */}
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Paid Via (Payment Mode) *</Form.Label>
                    <Form.Select
                      value={repayForm.paymentMethod}
                      onChange={(e) => {
                        const pm = e.target.value;
                        setRepayForm((prev) => ({
                          ...prev,
                          paymentMethod: pm,
                          gpayAccount:
                            pm === "gpay" || pm === "bank"
                              ? prev.gpayAccount || (selectedCredit.institution === "nexus" ? "nsib" : "tsib")
                              : "",
                        }));
                      }}
                    >
                      <option value="cash">Cash</option>
                      <option value="gpay">GPay / UPI</option>
                      <option value="bank">Bank Transfer</option>
                      <option value="card">Card</option>
                      <option value="other">Other</option>
                    </Form.Select>
                  </Form.Group>
                </Col>

                {/* Account Dropdown for Online / Bank / GPay */}
                {(repayForm.paymentMethod === "gpay" || repayForm.paymentMethod === "bank") && (
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label className="small fw-semibold">
                        Paid From Account <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        value={repayForm.gpayAccount}
                        onChange={(e) => setRepayForm({ ...repayForm, gpayAccount: e.target.value })}
                        required
                      >
                        <option value="tsib">TSIB (TryCode SIB)</option>
                        <option value="nsib">NSIB (Nexus SIB)</option>
                        <option value="other">Other Account (Specify)</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                )}

                {/* Specify Other Account if selected */}
                {(repayForm.paymentMethod === "gpay" || repayForm.paymentMethod === "bank") &&
                  repayForm.gpayAccount === "other" && (
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label className="small fw-semibold">
                          Specify Account / Bank Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          placeholder="e.g. Federal Bank, Personal Account, Director A/c, Canara Bank..."
                          value={repayForm.otherAccount}
                          onChange={(e) => setRepayForm({ ...repayForm, otherAccount: e.target.value })}
                          required
                        />
                        <Form.Text className="text-muted">
                          Mention which account the repayment was debited from.
                        </Form.Text>
                      </Form.Group>
                    </Col>
                  )}

                {/* Repayment Date */}
                <Col md={6}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Date of Payment *</Form.Label>
                    <Form.Control
                      type="date"
                      value={repayForm.repaymentDate}
                      onChange={(e) => setRepayForm({ ...repayForm, repaymentDate: e.target.value })}
                      required
                    />
                  </Form.Group>
                </Col>

                {/* Remarks */}
                <Col md={12}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold">Remarks (Optional)</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. Week 1 partial repayment / final settlement"
                      value={repayForm.remarks}
                      onChange={(e) => setRepayForm({ ...repayForm, remarks: e.target.value })}
                    />
                  </Form.Group>
                </Col>
              </Row>
            </Modal.Body>
            <Modal.Footer className="border-secondary border-opacity-25">
              <Button variant="secondary" onClick={() => setShowRepayModal(false)} disabled={repaySubmitting}>
                Cancel
              </Button>
              <Button variant="success" type="submit" disabled={repaySubmitting}>
                {repaySubmitting ? (
                  <>
                    <Spinner size="sm" animation="border" className="me-2" />
                    Recording...
                  </>
                ) : (
                  "Record Installment"
                )}
              </Button>
            </Modal.Footer>
          </Form>
        )}
      </Modal>

      {/* ------------------------------------------ */}
      {/* MODAL 3: REPAYMENT PASSBOOK / TIMELINE */}
      {/* ------------------------------------------ */}
      <Modal
        show={showHistoryModal}
        onHide={() => setShowHistoryModal(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton className="border-secondary border-opacity-25">
          <Modal.Title className="fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-journal-check text-info"></i>
            <span>Repayment Passbook & History</span>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {activeHistoryCredit && (
            <div>
              {/* Header Details */}
              <div
                className="p-3 rounded-3 mb-4"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                <Row className="g-2">
                  <Col md={4}>
                    <small className="text-muted d-block">Credit Agreement</small>
                    <span className="fw-bold text-primary">{activeHistoryCredit.creditId}</span>
                  </Col>
                  <Col md={4}>
                    <small className="text-muted d-block">Lender</small>
                    <span className="fw-semibold">{activeHistoryCredit.lenderName}</span>
                  </Col>
                  <Col md={4}>
                    <small className="text-muted d-block">Institution</small>
                    <Badge bg={activeHistoryCredit.institution === "trycode" ? "primary" : "secondary"}>
                      {activeHistoryCredit.institution.toUpperCase()}
                    </Badge>
                  </Col>
                  <Col md={4} className="mt-2">
                    <small className="text-muted d-block">Total Borrowed</small>
                    <span className="fw-bold">{formatINR(activeHistoryCredit.borrowedAmount)}</span>
                  </Col>
                  <Col md={4} className="mt-2">
                    <small className="text-muted d-block">Total Repaid</small>
                    <span className="fw-bold text-success">{formatINR(activeHistoryCredit.totalRepaid)}</span>
                  </Col>
                  <Col md={4} className="mt-2">
                    <small className="text-muted d-block">Pending Balance</small>
                    <span className="fw-bold text-danger">{formatINR(activeHistoryCredit.balance)}</span>
                  </Col>
                </Row>

                {/* Progress bar */}
                <div className="mt-3">
                  <div className="d-flex justify-content-between small text-muted mb-1">
                    <span>Payback Progress</span>
                    <span>
                      {Math.round(
                        (activeHistoryCredit.totalRepaid / activeHistoryCredit.borrowedAmount) * 100
                      )}
                      % Repaid
                    </span>
                  </div>
                  <ProgressBar
                    now={Math.min(
                      100,
                      Math.round(
                        (activeHistoryCredit.totalRepaid / activeHistoryCredit.borrowedAmount) * 100
                      )
                    )}
                    variant="success"
                    style={{ height: "8px" }}
                  />
                </div>
              </div>

              {/* Installments Table */}
              <h6 className="fw-bold mb-3 d-flex align-items-center gap-2">
                <i className="bi bi-clock-history text-muted"></i>
                <span>Installment Log</span>
              </h6>

              {(!activeHistoryCredit.repaymentHistory ||
                activeHistoryCredit.repaymentHistory.length === 0) ? (
                <div className="text-center py-4 text-muted border border-secondary border-opacity-10 rounded-3">
                  <i className="bi bi-hourglass text-muted fs-3 d-block mb-1"></i>
                  No repayment installments recorded yet.
                </div>
              ) : (
                <div className="table-responsive">
                  <Table hover className="align-middle mb-0 text-nowrap" style={{ color: "inherit" }}>
                    <thead style={{ background: "rgba(255,255,255,0.02)" }}>
                      <tr>
                        <th>#</th>
                        <th>Date</th>
                        <th>Amount Paid</th>
                        <th>Account / Mode</th>
                        <th>Recorded By</th>
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeHistoryCredit.repaymentHistory.map((rep, idx) => (
                        <tr key={rep._id || idx}>
                          <td>{idx + 1}</td>
                          <td>{formatISTDate(rep.repaymentDate)}</td>
                          <td className="fw-bold text-success">{formatINR(rep.amount)}</td>
                          <td>
                            {renderAccountBadge(rep.paymentMethod, rep.gpayAccount, rep.otherAccount)}
                          </td>
                          <td>
                            <small className="text-muted">{rep.recordedByName || "Staff"}</small>
                          </td>
                          <td>
                            <small className="text-muted">{rep.remarks || "-"}</small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary border-opacity-25">
          <Button variant="secondary" onClick={() => setShowHistoryModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>


{/* DELETE CREDIT CONFIRMATION MODAL */}
<Modal
  show={showDeleteModal}
  onHide={() => !deleteSubmitting && setShowDeleteModal(false)}
  centered
  backdrop="static"
>
  <Modal.Header closeButton className="border-secondary">
    <Modal.Title className="fw-bold text-danger">
      <i className="bi bi-trash me-2"></i>
      Delete Credit
    </Modal.Title>
  </Modal.Header>

  <Form onSubmit={handleConfirmDeleteCredit}>
    <Modal.Body>
      {deleteCredit && (
        <>
          <Alert variant="warning">
            Are you sure you want to delete this credit?
            <div className="mt-2">
              <strong>Credit ID:</strong> {deleteCredit.creditId}
              <br />
              <strong>Lender:</strong> {deleteCredit.lenderName}
              <br />
              <strong>Borrowed Amount:</strong>{" "}
              {formatINR(deleteCredit.borrowedAmount)}
            </div>
          </Alert>

          <Form.Group>
            <Form.Label className="fw-semibold">
              Delete Reason <span className="text-danger">*</span>
            </Form.Label>

            <Form.Control
              as="textarea"
              rows={3}
              placeholder="Enter reason for deleting this credit..."
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              maxLength={500}
              minLength={4}
              required
            />

            <Form.Text className="text-muted">
              Minimum 4 characters required.
            </Form.Text>
          </Form.Group>
        </>
      )}
    </Modal.Body>

    <Modal.Footer className="border-secondary">
      <Button
        variant="secondary"
        onClick={() => setShowDeleteModal(false)}
        disabled={deleteSubmitting}
      >
        Cancel
      </Button>

      <Button
        variant="danger"
        type="submit"
        disabled={deleteSubmitting || deleteReason.trim().length < 4}
      >
        {deleteSubmitting ? (
          <>
            <Spinner size="sm" className="me-2" />
            Deleting...
          </>
        ) : (
          <>
            <i className="bi bi-trash me-1"></i>
            Confirm Delete
          </>
        )}
      </Button>
    </Modal.Footer>
  </Form>
</Modal>

    </Container>
  );
};

export default CreditManager;
