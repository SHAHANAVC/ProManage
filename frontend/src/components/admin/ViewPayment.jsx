


import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Card,
  Table,
  Form,
  Button,
  InputGroup,
  Badge,
  Spinner,
  Alert,
  Dropdown
} from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import api, { fetcher } from '../../api';
import useSWR from 'swr';
import Payment from './Payment';
import TransferModal from './TransferModal';
import TransferHistoryModal from './TransferHistoryModal';
import RefundModal from './RefundModal';
import RefundHistoryModal from './RefundHistoryModal';
import { Modal } from 'react-bootstrap';
import * as XLSX from 'xlsx';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

// Import jsPDF and autoTable correctly
import { jsPDF } from 'jspdf';

// Import autoTable function separately
import autoTable from 'jspdf-autotable';
import {
  formatISTTime,
  formatISTDate,
  formatISTDateTime,
  getPaymentDisplayTime,
  getTodayISTDateString,
  toISTDateInputString,
  getISTMonthRange,
  getISTWeekRange,
} from '../../utils/dateUtils';
import { dispatchFinancialSync, subscribeFinancialSync } from '../../utils/syncEvents';

const PaymentView = ({ staffData, isEmbedded = false, isActive = true }) => {
  // console.log(staffData,'staffdata in payment pageeeeeeeeeeeeeeeeeeeeeeeee');

  const { auth } = useAuth();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const userRole = (auth?.user?.role || staffData?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'superadmin'|| userRole === 'admin';
  const canEditPayment = userRole === 'superadmin' || userRole === 'admin';

  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [rawPayments, setRawPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [filters, setFilters] = useState({
    category: 'all',
    paymentMethod: 'all',
    institution: 'all',
    startDate: '',
    endDate: '',
    search: '',
    paymentPercentage: 'all'
  });
  const [showPayment, setShowPayment] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showTransferHistory, setShowTransferHistory] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [selectedPaymentForRefund, setSelectedPaymentForRefund] = useState(null);
  const [showRefundHistory, setShowRefundHistory] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPaymentGroup, setSelectedPaymentGroup] = useState([]);
  const [selectedInstallment, setSelectedInstallment] = useState(null);
  const [selectedStudentName, setSelectedStudentName] = useState('');
  const [selectedFormId, setSelectedFormId] = useState('');
  const [globalStats, setGlobalStats] = useState({ totalFees: 0, totalPending: 0, pendingStudentsCount: 0 });

  const { data: clientsData } = useSWR('/clients', fetcher);

  // Edit Payment State (Super Admin & Admin)
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [editError, setEditError] = useState('');
  const [editFormData, setEditFormData] = useState({
    paidAmount: '',
    paymentMethod: 'cash',
    gpayAccount: 'tsib',
    otherAccount: '',
    discount: 0,
    discountReason: '',
    remarks: '',
    editReason: '',
    memberName: '',
    memberEmail: '',
    formId: '',
    groupNo: '',
    clientId: '',
    category: 'project',
    institution: 'nexus',
    paymentDate: ''
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const handleOpenEditModal = (payment, e) => {
    if (e) e.stopPropagation();
    setEditingPayment(payment);
    setEditError('');
    setEditFormData({
      paidAmount: payment.paidAmount || '',
      paymentMethod: payment.paymentMethod || 'cash',
      gpayAccount: payment.gpayAccount || (payment.institution === 'nexus' ? 'nsib' : 'tsib'),
      otherAccount: payment.otherAccount || '',
      discount: payment.discount || 0,
      discountReason: payment.discountReason || '',
      remarks: payment.remarks || '',
      editReason: '',
      memberName: payment.memberName || '',
      memberEmail: payment.memberEmail || '',
      formId: payment.formId || '',
      groupNo: payment.groupNo || '',
      clientId: payment.clientId || '',
      category: payment.category || 'project',
      institution: payment.institution || 'nexus',
      paymentDate: payment.paymentDate ? toISTDateInputString(payment.paymentDate) : ''
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingPayment) return;
    setEditError('');

    if (!editFormData.paidAmount || Number(editFormData.paidAmount) <= 0) {
      setEditError("Please enter a valid payment amount.");
      return;
    }

    if (editFormData.paymentMethod === 'gpay' && editFormData.gpayAccount === 'other' && !editFormData.otherAccount?.trim()) {
      setEditError("Please specify the account name for 'Other' payment.");
      return;
    }

    if (Number(editFormData.discount) > 0 && !editFormData.discountReason.trim()) {
      setEditError("Discount reason is mandatory when discount is applied.");
      return;
    }

    const trimmedEditReason = (editFormData.editReason || '').trim();
    if (!trimmedEditReason || trimmedEditReason.length < 3) {
      setEditError("Edit remark / reason is mandatory (at least 3 characters).");
      return;
    }

    const isThirdParty = editFormData.category === 'third_party' || editingPayment.category === 'third_party';

    if (!isThirdParty) {
      // Validate that new amount doesn't exceed total fees
      const relatedPayments = payments.filter(p => {
        if (editFormData.category === 'client' && p.clientId) return p.clientId === editFormData.clientId;
        if (editFormData.category === 'project' && p.groupNo) return p.groupNo === editFormData.groupNo;
        if (p.formId) return p.formId === editFormData.formId;
        return false;
      });

      const otherPaymentsTotal = relatedPayments
        .filter(p => p._id !== editingPayment._id)
        .reduce((sum, p) => sum + (Number(p.paidAmount) || 0) + (Number(p.discount) || 0), 0);

      const newAmount = Number(editFormData.paidAmount) + (Number(editFormData.discount) || 0);
      const newTotal = otherPaymentsTotal + newAmount;
      const totalFees = editingPayment.fees || 0;

      if (totalFees > 0 && newTotal > totalFees) {
        setEditError(`Error: The entered amount exceeds the total fees. Total Fees: ₹${totalFees}, Already Paid (other installments): ₹${otherPaymentsTotal}, Maximum allowed now: ₹${totalFees - otherPaymentsTotal}`);
        return;
      }
    }

    const confirmMsg = isThirdParty
      ? "Are you sure you want to update this direct income record?"
      : "Are you sure you want to update this payment record? The student's balance and payment status will be recalculated.";
    if (!window.confirm(confirmMsg)) return;

    try {
      setSavingEdit(true);
      setError('');
      const res = await api.put(`/payment/${editingPayment._id}`, {
        ...editFormData,
        editReason: trimmedEditReason
      });
      if (res.data.success || res.status === 200) {
        setActionSuccess('Payment updated successfully!');
        setTimeout(() => setActionSuccess(''), 4000);
        setShowEditModal(false);
        setEditingPayment(null);
        setEditError('');
        setShowDetailModal(false);
        mutatePayments();
        dispatchFinancialSync("cashflow-updated");
      }
    } catch (err) {
      console.error("Error updating payment:", err);
      setEditError(err.response?.data?.message || "Failed to update payment.");
    } finally {
      setSavingEdit(false);
    }
  };


const [showDeleteConformationmodal, setShowDeleteConformationmodal] = useState(false);
const [selectedPaymentIdForDelete, setSelectedPaymentIdForDelete] = useState(null);
const [deleteReason, setDeleteReason] = useState('');


  // const handleDeletePayment = async (paymentId, e) => {
  //   if (e) e.stopPropagation();
  //   const confirmMsg = "Are you sure you want to permanently delete this payment record? This action will restore the student's pending balance.";
  //   if (!window.confirm(confirmMsg)) return;

  //   try {
  //     setLoading(true);
  //     setError('');
  //     const res = await api.delete(`/payment/${paymentId}`);
  //     if (res.data.success || res.status === 200) {
  //       setActionSuccess('Payment deleted successfully!');
  //       setTimeout(() => setActionSuccess(''), 4000);
  //       setShowDetailModal(false);
  //       mutatePayments();
  //       dispatchFinancialSync("cashflow-updated");
  //     }
  //   } catch (err) {
  //     console.error("Error deleting payment:", err);
  //     setError(err.response?.data?.message || "Failed to delete payment.");
  //   } finally {
  //     setLoading(false);
  //   }
  // };
const handleDeletePayment = async (paymentId, e,reason) => {
  if (e) e.stopPropagation();

  try {
    setLoading(true);
    setError('');

    const res = await api.delete(`/payment/${paymentId}`, {
  data: { reason }
});
    if (res.data.success || res.status === 200) {
      setActionSuccess('Payment deleted successfully!');
      setTimeout(() => setActionSuccess(''), 4000);

      setShowDetailModal(false);
      setSelectedPaymentGroup([]);
      setSelectedInstallment(null);

      mutatePayments();
      dispatchFinancialSync("cashflow-updated");

      return true;
    }

    return false;
  } catch (err) {
    console.error("Error deleting payment:", err);
    setError(err.response?.data?.message || "Failed to delete payment.");
    return false;
  } finally {
    setLoading(false);
  }
};
  
const handleViewPaymentDetails = (payment) => {

  // Credit payment details
  if (payment.category === 'credit') {
    setSelectedPaymentGroup([payment]);
    setSelectedStudentName(payment.lenderName || payment.memberName || 'N/A');
    setSelectedFormId(payment.creditId || '');
    setShowDetailModal(true);
    return;
  }

  const identifier = payment.clientId || payment.formId || payment.groupNo;
  if (!identifier) return;

  // Find all payments with the same identifier in rawPayments
  const studentPayments = rawPayments
    .filter(p =>
      p.clientId === identifier ||
      p.formId === identifier ||
      p.groupNo === identifier
    )
    .sort((a, b) => {
      const dateA = new Date(a.paymentDate).toISOString().slice(0, 10);
      const dateB = new Date(b.paymentDate).toISOString().slice(0, 10);

      if (dateB !== dateA) return dateB.localeCompare(dateA);

      const timeA = new Date(a.createdAt || a.addedDate || a.paymentDate).getTime();
      const timeB = new Date(b.createdAt || b.addedDate || b.paymentDate).getTime();

      if (timeB !== timeA) return timeB - timeA;

      return String(b._id || '').localeCompare(String(a._id || ''));
    });

  setSelectedPaymentGroup(studentPayments);
  setSelectedStudentName(payment.memberName || 'N/A');
  setSelectedFormId(identifier);
  setShowDetailModal(true);
};


  const { data: globalData, mutate: mutateGlobalData } = useSWR('/registrations', fetcher);
  
  useEffect(() => {
    if (globalData && globalData.success) {
      const students = globalData.data;
      let fees = 0;
      let pending = 0;
      let pendingCount = 0;
      students.forEach(s => {
        const studentFees = s.fees || 0;
        const studentBalance = s.paymentInfo?.balance ?? studentFees;
        fees += studentFees;
        pending += studentBalance;
        if (studentBalance > 0) {
          pendingCount++;
        }
      });
      setGlobalStats({ totalFees: fees, totalPending: pending, pendingStudentsCount: pendingCount });
    }
  }, [globalData]);

  const getCompletionInfo = (payment) => {
    const totalFees = Number(payment.fees) || 0;
    const balance = (payment.balance !== undefined && payment.balance !== null) ? Number(payment.balance) : totalFees;
    const paidAmount = Math.max(totalFees - balance, 0);
    const percentage = totalFees > 0 
      ? (balance <= 0 ? 100 : Math.min(99, Math.round((paidAmount / totalFees) * 100))) 
      : (balance <= 0 ? 100 : 0);

      if (payment.category === 'credit') {
      const creditTotalRepaid = Number(payment.creditTotalRepaid) || 0;
      const creditBalance = (payment.creditBalance !== undefined && payment.creditBalance !== null) ? Number(payment.creditBalance) : 0;

      const creditPercentage = creditTotalRepaid > 0 || creditBalance > 0
        ? (creditBalance <= 0 ? 100 : Math.min(99, Math.round((creditTotalRepaid / (creditTotalRepaid + creditBalance)) * 100)))
        : (creditBalance <= 0 ? 100 : 0);

      return { percentage: creditPercentage, variant: creditPercentage >= 100 || creditBalance <= 0 ? 'success' : creditPercentage >= 90 ? 'info' : creditPercentage >= 50 ? 'warning' : creditPercentage > 0 ? 'primary' : 'danger' };
    }
    
    let variant = 'danger';
    if (percentage >= 100 || balance <= 0) variant = 'success';
    else if (percentage >= 90) variant = 'info';
    else if (percentage >= 50) variant = 'warning';
    else if (percentage > 0) variant = 'primary';

    return { percentage, variant };
  };

  const applyLocalFilters = (data, currentFilters) => {
    let filteredData = [...data];

    if (currentFilters.category !== 'all') {
      filteredData = filteredData.filter(payment => 
        payment.category?.toLowerCase() === currentFilters.category.toLowerCase() ||
        (currentFilters.category === 'client' && Boolean(payment.clientId))
      );
    }

    if (currentFilters.paymentMethod !== 'all') {
      const pm = currentFilters.paymentMethod.toLowerCase();
      if (pm === 'cash') {
        filteredData = filteredData.filter(payment => payment.paymentMethod === 'cash');
      } else if (pm === 'gpay') {
        filteredData = filteredData.filter(payment => payment.paymentMethod === 'gpay');
      } else if (pm === 'nsib') {
        filteredData = filteredData.filter(payment => {
          if (payment.paymentMethod !== 'gpay') return false;
          if (payment.gpayAccount) return payment.gpayAccount.toLowerCase() === 'nsib';
          return payment.institution?.toLowerCase() === 'nexus';
        });
      } else if (pm === 'tsib') {
        filteredData = filteredData.filter(payment => {
          if (payment.paymentMethod !== 'gpay') return false;
          if (payment.gpayAccount) return payment.gpayAccount.toLowerCase() === 'tsib';
          return payment.institution?.toLowerCase() !== 'nexus';
        });
      } else if (pm === 'other') {
        filteredData = filteredData.filter(payment => payment.paymentMethod === 'gpay' && payment.gpayAccount?.toLowerCase() === 'other');
      } else if (pm === 'split') {
        filteredData = filteredData.filter(payment => payment.isSplit || payment.paymentMethod === 'split');
      } else {
        filteredData = filteredData.filter(payment => payment.paymentMethod === currentFilters.paymentMethod);
      }
    }

    if (currentFilters.institution !== 'all') {
      filteredData = filteredData.filter(payment => payment.institution === currentFilters.institution);
    }

    if (currentFilters.paymentPercentage && currentFilters.paymentPercentage !== 'all') {
      filteredData = filteredData.filter(payment => {
        const { percentage } = getCompletionInfo(payment);
        const isPaid100 = percentage >= 100;

        switch (currentFilters.paymentPercentage) {
          case '0-20':
          case '0-25':
            return percentage >= 0 && percentage <= 20 && !isPaid100;
          case '20-50':
          case '25-50':
            return percentage > 20 && percentage <= 50 && !isPaid100;
          case '50-80':
          case '50-75':
            return percentage > 50 && percentage <= 80 && !isPaid100;
          case '75-90':
            return percentage > 75 && percentage <= 90 && !isPaid100;
          case '90-100':
            return isPaid100 || (percentage >= 90 && percentage <= 100);
          case '100':
            return isPaid100;
          default:
            return true;
        }
      });
    }

    if (currentFilters.search) {
      const searchTerm = currentFilters.search.toLowerCase();
      filteredData = filteredData.filter(payment =>
        payment.memberName?.toLowerCase().includes(searchTerm) ||
        payment.formId?.toLowerCase().includes(searchTerm) ||
        payment.groupNo?.toLowerCase().includes(searchTerm) ||
        payment.institution?.toLowerCase().includes(searchTerm)
      );
    }

    // Sort newest calendar date first, and intra-day by creation time
    filteredData.sort((a, b) => {
      const dateA = new Date(a.paymentDate).toISOString().slice(0, 10);
      const dateB = new Date(b.paymentDate).toISOString().slice(0, 10);
      if (dateB !== dateA) return dateB.localeCompare(dateA);

      const timeA = new Date(a.createdAt || a.addedDate || a.paymentDate).getTime();
      const timeB = new Date(b.createdAt || b.addedDate || b.paymentDate).getTime();
      if (timeB !== timeA) return timeB - timeA;
      return String(b._id || '').localeCompare(String(a._id || ''));
    });

    setPayments(filteredData);
  };

  const getPaymentsUrl = () => {
    const params = new URLSearchParams();
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    return `/payment?${params.toString()}`;
  };

  const { data: paymentsData, error: paymentsError, isLoading: paymentsLoading, mutate: mutatePayments } = useSWR(getPaymentsUrl, fetcher);

  useEffect(() => {
    if (paymentsData && paymentsData.success) {
      const raw = paymentsData.data || [];
      setRawPayments(raw);
      applyLocalFilters(raw, filters);
      setLoading(false);
    }
  }, [paymentsData, filters]);

  useEffect(() => {
    if (paymentsError) {
      setError('Failed to fetch payments');
      setLoading(false);
    }
  }, [paymentsError]);

  const fetchPayments = async (overrideFilters = null) => {
    const activeFilters = overrideFilters || filters;
    if (overrideFilters) {
      setFilters(activeFilters);
    }
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (activeFilters.startDate) params.append('startDate', activeFilters.startDate);
      if (activeFilters.endDate) params.append('endDate', activeFilters.endDate);
      const res = await api.get(`/payment?${params.toString()}`);
      if (res.data?.success) {
        const raw = res.data.data || [];
        setRawPayments(raw);
        applyLocalFilters(raw, activeFilters);
      }
    } catch (err) {
      console.error("Error refreshing payments:", err);
    } finally {
      setLoading(false);
      try {
        mutatePayments(undefined, { revalidate: true });
        if (typeof mutateGlobalData === 'function') {
          mutateGlobalData();
        }
      } catch (e) {
        // ignore
      }
    }
  };

  useEffect(() => {
    const handlePaymentUpdate = () => {
      if (typeof mutatePayments === "function") {
        mutatePayments();
      }
    };
    const unsubscribe = subscribeFinancialSync(handlePaymentUpdate);
    return () => {
      unsubscribe();
    };
  }, [mutatePayments]);


  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    if (key === 'startDate' || key === 'endDate') {
      fetchPayments(newFilters);
    } else {
      applyLocalFilters(rawPayments, newFilters);
    }
  };

  const handleApplyFilters = () => {
    fetchPayments();
  };

  const handleResetFilters = () => {
    const resetFilters = {
      category: 'all',
      paymentMethod: 'all',
      institution: 'all',
      startDate: '',
      endDate: '',
      search: '',
      paymentPercentage: 'all'
    };
    setFilters(resetFilters);
    fetchPayments(resetFilters);
  };

  const formatDate = (dateString) => formatISTDate(dateString);

  const formatTime = (dateString) => formatISTTime(dateString);

  const getDisplayTime = (payment) => getPaymentDisplayTime(payment);

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const getPaymentRemark = (payment) => {
    const parts = [];
    if (payment.discount > 0) {
      parts.push(`Discount: ₹${payment.discount.toLocaleString('en-IN')} (${payment.discountReason || 'No reason'})`);
    }
    if (payment.remarks) {
      parts.push(`Remarks: ${payment.remarks}`);
    }
    return parts.join(' | ') || '-';
  };

  // ✅ WORKING EXPORT FUNCTIONS

  const exportToExcel = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(payments.map(payment => {
        const studentMatch = globalData && globalData.success && Array.isArray(globalData.data)
          ? globalData.data.find(s => 
              (payment.formId && s.formId === payment.formId) ||
              (payment.groupNo && s.groupNo === payment.groupNo) ||
              (payment.clientId && (String(s._id) === String(payment.clientId) || String(s.clientId) === String(payment.clientId)))
            )
          : null;

        const isProject = (payment.category || '').toLowerCase() === 'project';
        const college = payment.college && payment.college !== 'N/A'
          ? payment.college
          : (studentMatch?.college || studentMatch?.qualification || '-');
        
        const topicName = payment.projectName && payment.projectName !== 'N/A'
          ? payment.projectName
          : (studentMatch?.projectName || studentMatch?.course || studentMatch?.technology || '-');
          
        const phone = payment.phoneNumber && payment.phoneNumber !== 'N/A'
          ? payment.phoneNumber
          : (studentMatch?.groupMembers?.[0]?.phone || studentMatch?.phone || payment.memberEmail || '-');
          
        const projectStatus = payment.projectStatus && payment.projectStatus !== 'N/A'
          ? payment.projectStatus
          : (studentMatch?.projectStatus || '-');

        const studentProgress = studentMatch?.completionPercentage !== undefined
          ? `${studentMatch.completionPercentage}%`
          : (payment.completionPercentage !== undefined ? `${payment.completionPercentage}%` : '-');

        return {
          'Transaction Date': formatDate(payment.paymentDate),
          'Transaction Added Date': formatDate(payment.addedDate || payment.createdAt),
          'Time': formatTime(payment.paymentDate),
          'Name': payment.memberName || 'N/A',
          'Phone Number': phone,
          'Category': payment.category,
          'Form ID': payment.formId || payment.groupNo || 'N/A',
          'Topic Name': topicName,
          'College': college,
          'Project Status': projectStatus,
          'Student Progress': studentProgress,
          'Amount': payment.paidAmount,
          'Completion %': `${getCompletionInfo(payment).percentage}%`,
          'Payment Method': payment.paymentMethod === 'gpay'
            ? `GPay (${payment.gpayAccount === 'other' ? (payment.otherAccount || 'Other') : (payment.gpayAccount || '').toUpperCase()})`
            : payment.paymentMethod,
          'Institution': payment.institution,
          'Remarks': getPaymentRemark(payment)
        };
      }));

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Payments');
      XLSX.writeFile(workbook, `payments_${getTodayISTDateString()}.xlsx`);
    } catch (error) {
      console.error('Excel export error:', error);
      setError('Failed to export Excel file');
    }
  };

  const exportToCSV = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(payments.map(payment => {
        const studentMatch = globalData && globalData.success && Array.isArray(globalData.data)
          ? globalData.data.find(s => 
              (payment.formId && s.formId === payment.formId) ||
              (payment.groupNo && s.groupNo === payment.groupNo) ||
              (payment.clientId && (String(s._id) === String(payment.clientId) || String(s.clientId) === String(payment.clientId)))
            )
          : null;

        const college = payment.college && payment.college !== 'N/A'
          ? payment.college
          : (studentMatch?.college || studentMatch?.qualification || '-');
        
        const topicName = payment.projectName && payment.projectName !== 'N/A'
          ? payment.projectName
          : (studentMatch?.projectName || studentMatch?.course || studentMatch?.technology || '-');
          
        const phone = payment.phoneNumber && payment.phoneNumber !== 'N/A'
          ? payment.phoneNumber
          : (studentMatch?.groupMembers?.[0]?.phone || studentMatch?.phone || payment.memberEmail || '-');
          
        const projectStatus = payment.projectStatus && payment.projectStatus !== 'N/A'
          ? payment.projectStatus
          : (studentMatch?.projectStatus || '-');

        const studentProgress = studentMatch?.completionPercentage !== undefined
          ? `${studentMatch.completionPercentage}%`
          : (payment.completionPercentage !== undefined ? `${payment.completionPercentage}%` : '-');

        return {
          'Transaction Date': formatDate(payment.paymentDate),
          'Transaction Added Date': formatDate(payment.addedDate || payment.createdAt),
          'Time': formatTime(payment.paymentDate),
          'Name': payment.memberName || 'N/A',
          'Phone Number': phone,
          'Category': payment.category,
          'Form ID': payment.formId || payment.groupNo || 'N/A',
          'Topic Name': topicName,
          'College': college,
          'Project Status': projectStatus,
          'Student Progress': studentProgress,
          'Amount': payment.paidAmount,
          'Payment Method': payment.paymentMethod === 'gpay'
            ? `GPay (${payment.gpayAccount === 'other' ? (payment.otherAccount || 'Other') : (payment.gpayAccount || '').toUpperCase()})`
            : payment.paymentMethod,
          'Institution': payment.institution
        };
      }));

      const csv = XLSX.utils.sheet_to_csv(worksheet);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `payments_${getTodayISTDateString()}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('CSV export error:', error);
      setError('Failed to export CSV file');
    }
  };

  const exportToPDF = () => {
    try {
      if (!payments || payments.length === 0) {
        setError('No payments data to export');
        return;
      }

      // Create new PDF document
      const doc = new jsPDF();

      // Title
      doc.setFontSize(18);
      doc.setTextColor(40, 40, 40);
      doc.text('PAYMENT HISTORY REPORT', 105, 20, { align: 'center' });

      // Report info
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);

      let filterInfo = [];
      if (filters.startDate || filters.endDate) {
        filterInfo.push(`Date Range: ${filters.startDate || 'Start'} to ${filters.endDate || 'End'}`);
      }
      if (filters.category !== 'all') {
        filterInfo.push(`Category: ${filters.category}`);
      }
      if (filters.paymentMethod !== 'all') {
        filterInfo.push(`Method: ${filters.paymentMethod}`);
      }

      const infoText = filterInfo.length > 0 ? filterInfo.join(' | ') : 'All Payments';
      doc.text(infoText, 105, 28, { align: 'center' });

      // Summary
      doc.setFontSize(9);
      doc.setTextColor(0, 0, 0);
      const totalAmount = payments.reduce((sum, payment) => sum + payment.paidAmount, 0);
      doc.text(`Total Payments: ${payments.length} | Total Amount: ${formatAmount(totalAmount)}`, 14, 38);

      // Prepare table data
      const tableData = payments.map((payment, index) => [
        (index + 1).toString(),
        formatDate(payment.paymentDate),
        formatDate(payment.addedDate || payment.createdAt),
        payment.memberName || 'N/A',
        payment.category.toUpperCase(),
        payment.formId || payment.groupNo || 'N/A',
        `₹${payment.paidAmount.toLocaleString('en-IN')}`,
        payment.paymentMethod === 'gpay'
          ? `GPAY (${payment.gpayAccount === 'other' ? (payment.otherAccount || 'OTHER') : (payment.gpayAccount || '').toUpperCase()})`
          : payment.paymentMethod.toUpperCase(),
        payment.institution,
        getPaymentRemark(payment)
      ]);

      // ✅ FIXED: Use autoTable as a separate function, not as doc.autoTable
      autoTable(doc, {
        startY: 45,
        head: [
          ['#', 'Txn Date', 'Added Date', 'Name', 'Category', 'Form ID', 'Amount', 'Method', 'Institution', 'Remarks']
        ],
        body: tableData,
        theme: 'grid',
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: 255,
          fontStyle: 'bold',
          fontSize: 8
        },
        bodyStyles: {
          fontSize: 7,
          textColor: [0, 0, 0],
          cellPadding: 2
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245]
        },
        styles: {
          cellWidth: 'wrap',
          overflow: 'linebreak'
        },
        columnStyles: {
          0: { cellWidth: 8 },
          1: { cellWidth: 20 },
          2: { cellWidth: 25 },
          3: { cellWidth: 18 },
          4: { cellWidth: 25 },
          5: { cellWidth: 20 },
          6: { cellWidth: 15 },
          7: { cellWidth: 39 }
        },
        margin: { left: 14, right: 14 },
        didDrawPage: function (data) {
          // Page numbers
          const pageCount = doc.internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.setTextColor(150, 150, 150);
          doc.text(
            `Page ${data.pageNumber} of ${pageCount}`,
            data.settings.margin.left,
            doc.internal.pageSize.height - 10
          );
        }
      });

      // Footer
      const finalY = doc.lastAutoTable.finalY + 10;
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on ${new Date().toLocaleString('en-IN')}`, 14, finalY);

      // Save PDF
      doc.save(`payments_${getTodayISTDateString()}.pdf`);

    } catch (error) {
      console.error('PDF export error:', error);
      setError('Failed to generate PDF. Please try again.');
    }
  };



  // Mobile Card View for Payments
  const MobilePaymentCard = ({ payment, index }) => (
    <Card 
      className="bg-dark text-white mb-2 border-secondary cursor-pointer"
      style={{ cursor: 'pointer' }}
      onClick={() => handleViewPaymentDetails(payment)}
    >
      <Card.Body className="p-2 p-sm-3">
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div>
            <div className="fw-bold small">{formatDate(payment.paymentDate)}</div>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>
              {getDisplayTime(payment)}
            </small>
            {payment.addedDate && formatDate(payment.paymentDate) !== formatDate(payment.addedDate) && (
              <small className="text-info opacity-75 d-block" style={{ fontSize: '0.65rem' }}>
                Added: {formatDate(payment.addedDate)}
              </small>
            )}
          </div>
          <div className="d-flex gap-1">
            <Badge
              bg={getCompletionInfo(payment).variant}
              style={{ fontSize: '0.7rem' }}
            >
              {getCompletionInfo(payment).percentage}% Paid
            </Badge>
            <Badge
              bg={payment.category === 'project' ? 'warning' : payment.category === 'client' ? 'info' : payment.category === 'third_party' ? 'secondary' : 'primary'}
              className="text-capitalize"
              style={{
                fontSize: '0.7rem',
                ...(payment.category === 'third_party' ? { backgroundColor: '#7c3aed', color: '#fff' } : {})
              }}
            >
              {payment.category === 'third_party' ? 'Third Party' : payment.category}
            </Badge>
          </div>
        </div>

        <div className="mb-2">
         <div className="fw-bold text-truncate text-capitalize small">
           {payment.memberName || 'N/A'}
         </div>
       
         {payment.category === 'third_party' ? (
           <span className="text-muted small" style={{ fontSize: '0.75rem' }}>
             {payment.subCategory || 'Direct Income'}
           </span>
         ) : (
           <code className="text-info small" style={{ fontSize: '0.75rem' }}>
             {payment.category === 'credit'
               ? payment.creditId || 'N/A'
               : payment.formId || payment.groupNo || 'N/A'}
           </code>
         )}
       </div>
        <div className="row g-2 mb-2">
          <Col xs={4}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Amount</small>
            <span className="fw-bold text-success small">{formatAmount(payment.category === 'credit'
          ? payment.creditTotalRepaid || 0: payment.paidAmount)}</span>
          </Col>
          <Col xs={4}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Total Fees</small>
            <span className="fw-bold text-info small">
              {payment.category === 'third_party' ? '-' : (payment.fees ? `₹${payment.fees?.toLocaleString()}` : 'N/A')}
            </span>
          </Col>
          <Col xs={4}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Pending</small>
            <span className="fw-bold" style={{ color: payment.category === 'third_party' ? 'inherit' : (payment.balance > 0 ? '#ff6b6b' : '#51cf66') }}>
              {payment.category === 'credit'
                ? (payment.creditBalance !== undefined && payment.creditBalance !== null ? (payment.creditBalance === 0 ? '₹00' : `₹${payment.creditBalance.toLocaleString()}`) : 'N/A')
                :
              payment.category === 'third_party' ? '-' : (payment.balance !== undefined && payment.balance !== null ? (payment.balance === 0 ? '₹00' : `₹${payment.balance.toLocaleString()}`) : 'N/A')}
            </span>
          </Col>
        </div>
        <div className="row g-2 mb-2">
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Method</small>
            <div className="d-flex align-items-center gap-1 flex-wrap">
              <Badge
                bg={
                  payment.paymentMethod === 'cash' ? 'success' :
                    payment.paymentMethod === 'gpay' ? 'info' : 'secondary'
                }
                className="text-capitalize"
                style={{ fontSize: '0.7rem' }}
              >
                {payment.paymentMethod}
              </Badge>
              {(payment.paymentMethod === 'gpay' || payment.paymentMethod === 'bank') && payment.gpayAccount && (
                <Badge
                  bg={payment.gpayAccount === 'nsib' ? 'info' : payment.gpayAccount === 'tsib' ? 'success' : 'secondary'}
                  className={payment.gpayAccount === 'nsib' || payment.gpayAccount === 'tsib' ? 'text-dark' : 'text-white'}
                  style={{ fontSize: '0.62rem' }}
                  title={payment.gpayAccount === 'other' ? payment.otherAccount : undefined}
                >
                  {payment.gpayAccount === 'other' ? (payment.otherAccount ? `Other: ${payment.otherAccount}` : 'Other') : payment.gpayAccount.toUpperCase()}
                </Badge>
              )}
              {payment.isSplit && (
                <Badge bg="primary" style={{ fontSize: '0.62rem' }}>
                  🔀 Split
                </Badge>
              )}
            </div>
          </Col>
          <Col xs={6}>
           <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Status</small>
           <span className="text-capitalize small">
             {payment.category === 'credit'
               ? payment.status || 'N/A'
               : payment.projectStatus || 'N/A'}
           </span>
          </Col>
        </div>

        {/* Institution */}
        <div className='row'>
          <Col xs={6}>

            <div className="mb-2">
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Institution</small>
              <div className="text-truncate small" style={{ fontSize: '0.8rem' }}>
                {payment.institution}
              </div>
            </div>
          </Col>
          <Col xs={6}>
            <div className="mb-2">
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Added by</small>
              <div className="text-truncate text-capitalize small" style={{ fontSize: '0.8rem' }}>
                {payment.staffname}
              </div>
            </div>
          </Col>
        </div>

        {getPaymentRemark(payment) !== '-' && (
          <div className="row mt-2 pt-2 border-top border-secondary">
            <Col xs={12}>
              <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Remarks / Discount</small>
              <div className="text-light small" style={{ fontSize: '0.75rem', wordBreak: 'break-word' }}>
                {getPaymentRemark(payment)}
              </div>
            </Col>
          </div>
        )}

        {canEditPayment && (
          <div className="d-flex justify-content-end gap-2 mt-2 pt-2 border-top border-secondary" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="outline-warning"
              size="sm"
              hidden={payment.createElement === "credit" || payment.category === "credit"}
              onClick={(e) => handleOpenEditModal(payment, e)}
              style={{ fontSize: '0.75rem', padding: '2px 8px' }}
            >
              <i className="bi bi-pencil-square me-1"></i> Edit
            </Button>
            {isSuperAdmin && (
              <Button
    variant="outline-danger"
    size="sm"
    title="Delete Payment"
    onClick={(e) => {
      e.stopPropagation();
      setSelectedPaymentIdForDelete(payment._id);
      setDeleteReason('');
      setShowDeleteConformationmodal(true);
    }}
    style={{ padding: '1px 5px', fontSize: '0.7rem' }}
  >
    <i className="bi bi-trash"></i>
  </Button>
            )}
          </div>
        )}
      </Card.Body>
    </Card>
  );

  // Desktop Table Row
  const DesktopTableRow = ({ payment, index }) => (
    <tr
      key={payment._id || index}
      className="align-middle cursor-pointer"
      style={{
        borderBottom: isLight ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.1)',
        cursor: 'pointer'
      }}
      onClick={() => handleViewPaymentDetails(payment)}
    >
      <td
        style={{
          borderColor: isLight ? '#e2e8f0' : 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <div>
          <div className="fw-bold small">{formatDate(payment.paymentDate)}</div>
          <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>
            {getDisplayTime(payment)}
          </small>
          {payment.addedDate && formatDate(payment.paymentDate) !== formatDate(payment.addedDate) && (
            <small className="text-info opacity-75 d-block" style={{ fontSize: '0.65rem' }}>
              Added: {formatDate(payment.addedDate)}
            </small>
          )}
        </div>
      </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <div 
          className="fw-bold text-truncate text-capitalize small" 
          style={{ maxWidth: '140px' }}
          title={payment.memberName || 'N/A'}
        >
          {payment.memberName || 'N/A'}
        </div>
        {payment.memberEmail && (
          <small 
            className="text-light opacity-75 d-block text-truncate" 
            style={{ fontSize: '0.7rem', maxWidth: '140px' }}
            title={payment.memberEmail}
          >
            {payment.memberEmail}
          </small>
        )}
      </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <Badge
          bg={payment.category === 'project' ? 'warning' : payment.category === 'client' ? 'info' : payment.category === 'third_party' ? 'secondary' : 'primary'}
          className="text-capitalize small"
          style={{
            ...(payment.category === 'third_party' ? { backgroundColor: '#7c3aed', color: '#fff' } : {})
          }}
        >
          {payment.category === 'third_party' ? 'Third Party' : payment.category}
        </Badge>
      </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        {payment.category === 'third_party' ? (
          <span className="text-muted small" style={{ fontSize: '0.75rem' }}>
            {payment.subCategory || 'Direct'}
          </span>
        ) : (
          // <code className="text-info small">{payment.formId || payment.groupNo || 'N/A'}</code>
          <code className="text-info small">{payment.category === "credit"
       ? payment.creditId || "N/A"
       : payment.formId || payment.groupNo || "N/A"}</code>
        )}
      </td>
      <td style={{
            borderColor: 'rgba(255,255,255,0.1)',
            padding: '8px 6px',
            fontSize: '0.8rem'
          }}>
            <div className="d-flex flex-column">
              {/* <span className={`fw-bold small ${payment.refundStatus === 'full' ? 'text-decoration-line-through text-muted' : 'text-success'}`}>
                {formatAmount(payment.paidAmount)}
              </span> */}
              <span className="fw-bold small text-success">
      {formatAmount(
        payment.category === 'credit'
          ? payment.creditTotalRepaid || 0
          : payment.paidAmount
      )}
    </span>
              {payment.refundStatus === 'full' && (
                <Badge bg="danger" style={{ fontSize: '0.62rem', width: 'fit-content' }} className="mt-0.5">
                  <i className="bi bi-arrow-counterclockwise me-1"></i>Refunded
                </Badge>
              )}
              {payment.refundStatus === 'partial' && (
                <Badge bg="warning" text="dark" style={{ fontSize: '0.62rem', width: 'fit-content' }} className="mt-0.5" title={`Refunded: ₹${payment.refundedAmount}`}>
                  <i className="bi bi-arrow-counterclockwise me-1"></i>-₹{Number(payment.refundedAmount || 0).toLocaleString('en-IN')}
                </Badge>
              )}
            </div>
          </td>
          {/* <td style={{
            borderColor: 'rgba(255,255,255,0.1)',
            padding: '8px 6px',
            fontSize: '0.8rem'
          }}>
            {payment.category === 'third_party' ? (
              <span className="text-secondary">-</span>
            ) : (
              (() => {
                const studentMatch = globalData?.data?.find(s => 
                  (payment.formId && s.formId === payment.formId) ||
                  (payment.groupNo && s.groupNo === payment.groupNo)
                );
                const displayFees = payment.fees || studentMatch?.fees;
                return displayFees ? `₹${displayFees?.toLocaleString('en-IN')}` : 'N/A';
              })()
            )}
          </td> */}
          <td style={{
  borderColor: 'rgba(255,255,255,0.1)',
  padding: '8px 6px',
  fontSize: '0.8rem'
}}>
  {payment.category === 'third_party' ? (
    <span className="text-secondary">-</span>
  ) : payment.category === 'credit' ? (
    formatAmount(payment.creditBorrowedAmount || 0)
  ) : (
    (() => {
      const studentMatch = globalData?.data?.find(s =>
        (payment.formId && s.formId === payment.formId) ||
        (payment.groupNo && s.groupNo === payment.groupNo)
      );

      const displayFees = payment.fees || studentMatch?.fees;

      return displayFees
        ? formatAmount(displayFees)
        : 'N/A';
    })()
  )}
</td>
          {/* <td style={{
            borderColor: 'rgba(255,255,255,0.1)',
            padding: '8px 6px',
            fontSize: '0.8rem',
            color: payment.category === 'third_party' ? undefined : (payment.balance > 0 ? '#ff6b6b' : '#51cf66')
          }}>
            {payment.category === 'third_party' ? (
              <span className="text-secondary">-</span>
            ) : (
              payment.balance !== undefined && payment.balance !== null ? (payment.balance === 0 ? '₹00' : `₹${payment.balance.toLocaleString()}`) : 'N/A'
            )}
          </td> */}
          <td style={{
  borderColor: 'rgba(255,255,255,0.1)',
  padding: '8px 6px',
  fontSize: '0.8rem',
  color:
    payment.category === 'credit'
      ? (Number(payment.creditBalance) > 0 ? '#ff6b6b' : '#51cf66')
      : payment.category === 'third_party'
        ? undefined
        : (payment.balance > 0 ? '#ff6b6b' : '#51cf66')
}}>
  {payment.category === 'third_party' ? (
    <span className="text-secondary">-</span>
  ) : payment.category === 'credit' ? (
    formatAmount(payment.creditBalance || 0)
  ) : (
    payment.balance !== undefined && payment.balance !== null
      ? formatAmount(payment.balance)
      : 'N/A'
  )}
</td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <div className="d-flex align-items-center gap-1 flex-wrap">
          <Badge
            bg={
              payment.paymentMethod === 'cash' ? 'success' :
                payment.paymentMethod === 'gpay' ? 'info' : 'secondary'
            }
            className="text-capitalize small"
          >
            {payment.paymentMethod}
          </Badge>
          {(payment.paymentMethod === 'gpay' || payment.paymentMethod === 'bank') && payment.gpayAccount && (
            <Badge
              bg={payment.gpayAccount === 'nsib' ? 'info' : payment.gpayAccount === 'tsib' ? 'success' : 'secondary'}
              className={payment.gpayAccount === 'nsib' || payment.gpayAccount === 'tsib' ? 'text-dark' : 'text-white'}
              style={{ fontSize: '0.62rem' }}
              title={payment.gpayAccount === 'other' ? payment.otherAccount : undefined}
            >
              {payment.gpayAccount === 'other' ? (payment.otherAccount ? `Other: ${payment.otherAccount}` : 'Other') : payment.gpayAccount.toUpperCase()}
            </Badge>
          )}
          {payment.isSplit && (
            <Badge bg="primary" style={{ fontSize: '0.62rem' }}>
              🔀 Split
            </Badge>
          )}
        </div>
      </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <span className="text-capitalize small fw-medium">
          {payment.category === "credit"
  ? payment.status || "N/A"
  : payment.projectStatus || "N/A"}
        </span>
      </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <span className="text-capitalize fw-bold text-truncate d-block small" style={{ maxWidth: '150px' }}>
          {payment.institution}
        </span>
      </td>

      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <div className="fw-bold text-truncate text-capitalize small" style={{ maxWidth: '120px' }}>
          {payment.staffname || 'N/A'}
        </div>
        {payment.staffemail && (
          <small className="text-light opacity-75 d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '120px' }}>
            {payment.staffemail}
          </small>
        )}
      </td>

      {canEditPayment && (
        <td
          style={{
            borderColor: 'rgba(255,255,255,0.1)',
            padding: '8px 6px',
            fontSize: '0.8rem'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="d-flex gap-1">
            {isSuperAdmin && (
              <Button
                variant="outline-info"
                size="sm"
                title={payment.refundStatus === "full" ? "Fully Refunded" : "Issue Refund"}
                disabled={payment.refundStatus === "full"}
                hidden={payment.createElement === "credit" || payment.category === "credit"}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPaymentForRefund(payment);
                  setShowRefundModal(true);
                }}
                style={{ padding: '2px 6px', fontSize: '0.75rem' }}
              >
                <i className="bi bi-arrow-counterclockwise"></i>
              </Button>
            )}
            <Button
              variant="outline-warning"
              size="sm"
              title="Edit Payment"
              hidden={payment.createElement === "credit" || payment.category === "credit"}
              onClick={(e) => handleOpenEditModal(payment, e)}
              style={{ padding: '2px 6px', fontSize: '0.75rem' }}
            >
              <i className="bi bi-pencil-square"></i>
            </Button>
            {isSuperAdmin && (
              <Button
                variant="outline-danger"
                size="sm"
                title="Delete Payment"
                // onClick={(e) => handleDeletePayment(payment._id, e)}
                 onClick={(e) => {
      e.stopPropagation();
      setSelectedPaymentIdForDelete(payment._id);
      setDeleteReason('');
      setShowDeleteConformationmodal(true);
    }}
                style={{ padding: '2px 6px', fontSize: '0.75rem' }}
              >
                <i className="bi bi-trash"></i>
              </Button>
            )}
          </div>
        </td>
      )}
    </tr>
  );


  const uniqueStudents = Array.from(
    new Map(
      [...rawPayments]
        .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
        .map(p => [p.clientId ? p.clientId : (p.formId || p.groupNo), p])
    ).values()
  );

  const getCategoryStats = (categoryName) => {
    const categoryLower = categoryName.toLowerCase();

    if (categoryLower === 'third_party') {
      const tpPayments = rawPayments.filter(p => p.category?.toLowerCase() === 'third_party');
      const collected = tpPayments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      return { totalFees: collected, collected, discount: 0, pending: 0 };
    }

    if (categoryLower === 'client') {
      const clientList = Array.isArray(clientsData) 
        ? clientsData 
        : (clientsData?.data && Array.isArray(clientsData.data) ? clientsData.data : []);

      if (clientList.length > 0) {
        let totalFees = 0;
        let collected = 0;
        let discount = 0;
        let pending = 0;

        clientList.forEach(c => {
          const expected = Number(c.projectCost) || 0;
          const paid = Number(c.paymentInfo?.totalPaid) || 0;
          const disc = Number(c.paymentInfo?.totalDiscount) || 0;
          const bal = c.paymentInfo?.balance !== undefined && c.paymentInfo?.balance !== null
            ? Number(c.paymentInfo.balance)
            : Math.max(0, expected - paid - disc);

          totalFees += expected;
          collected += paid;
          discount += disc;
          pending += bal;
        });

        return { totalFees, collected, discount, pending };
      } else {
        const clientPayments = rawPayments.filter(p => p.category?.toLowerCase() === 'client' || Boolean(p.clientId));
        const collected = clientPayments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
        const discount = clientPayments.reduce((sum, p) => sum + (p.discount || 0), 0);
        
        const uniqueClientMap = new Map();
        clientPayments.forEach(p => {
          if (p.clientId && !uniqueClientMap.has(p.clientId)) {
            uniqueClientMap.set(p.clientId, p);
          }
        });
        const totalFees = Array.from(uniqueClientMap.values()).reduce((sum, p) => sum + (p.fees || 0), 0);
        const pending = Math.max(0, totalFees - collected - discount);
        return { totalFees, collected, discount, pending };
      }
    }

    // Student categories: 'project', 'internship', 'academic internship'
    if (globalData && globalData.success && Array.isArray(globalData.data)) {
      const filteredStudents = globalData.data.filter(s => s.category?.toLowerCase() === categoryLower);
      let totalFees = 0;
      let collected = 0;
      let discount = 0;
      let pending = 0;

      filteredStudents.forEach(s => {
        const fee = Number(s.fees) || 0;
        const paid = Number(s.paymentInfo?.totalPaid) || 0;
        const disc = Number(s.paymentInfo?.totalDiscount) || 0;
        const bal = s.paymentInfo?.balance !== undefined && s.paymentInfo?.balance !== null
          ? Number(s.paymentInfo.balance)
          : Math.max(0, fee - paid - disc);

        totalFees += fee;
        collected += paid;
        discount += disc;
        pending += bal;
      });

      return { totalFees, collected, discount, pending };
    } else {
      const catPayments = rawPayments.filter(p => p.category?.toLowerCase() === categoryLower);
      const collected = catPayments.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
      const discount = catPayments.reduce((sum, p) => sum + (p.discount || 0), 0);
      const filteredUnique = uniqueStudents.filter(p => p.category?.toLowerCase() === categoryLower);
      const totalFees = filteredUnique.reduce((sum, p) => sum + (p.fees || 0), 0);
      const pending = Math.max(0, totalFees - collected - discount);
      return { totalFees, collected, discount, pending };
    }
  };

  const projectStats = getCategoryStats('project');
  const internshipStats = getCategoryStats('internship');
  const academicStats = getCategoryStats('academic internship');
  const clientStats = getCategoryStats('client');
  const thirdPartyStats = getCategoryStats('third_party');

  const overallStats = (() => {
    if (filters.category !== 'all') {
      const catStats = getCategoryStats(filters.category);
      return {
        totalAmount: catStats.totalFees,
        totalDiscount: catStats.discount,
        totalCollected: catStats.collected,
        totalPending: catStats.pending
      };
    }

    const totalAmount = projectStats.totalFees + internshipStats.totalFees + academicStats.totalFees + clientStats.totalFees + thirdPartyStats.totalFees;
    const totalCollected = projectStats.collected + internshipStats.collected + academicStats.collected + clientStats.collected + thirdPartyStats.collected;
    const totalDiscount = projectStats.discount + internshipStats.discount + academicStats.discount + clientStats.discount + thirdPartyStats.discount;
    const totalPending = projectStats.pending + internshipStats.pending + academicStats.pending + clientStats.pending + thirdPartyStats.pending;

    return {
      totalAmount,
      totalCollected,
      totalDiscount,
      totalPending
    };
  })();

  const setQuickDate = (period) => {
    if (period === 'all') {
      handleFilterChange('startDate', '');
      handleFilterChange('endDate', '');
    } else if (period === 'today') {
      const todayStr = getTodayISTDateString();
      handleFilterChange('startDate', todayStr);
      handleFilterChange('endDate', todayStr);
    } else if (period === 'week') {
      const { startDate: s, endDate: e } = getISTWeekRange();
      handleFilterChange('startDate', s);
      handleFilterChange('endDate', e);
    } else if (period === 'month') {
      const { startDate: s, endDate: e } = getISTMonthRange();
      handleFilterChange('startDate', s);
      handleFilterChange('endDate', e);
    }
  };

  return (
    <Container fluid className="px-1 px-sm-2 px-md-3 py-2">
      {/* Header Section */}
      <Row className="mb-2 mb-md-3">
        <Col>
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2">
            <div className="text-center text-sm-start">
              <h2 className="text-white mb-1 fs-5 fs-sm-4 fs-md-3">Payment History</h2>
              <p className="text-light mb-0 d-none d-md-block small">View and manage all payment transactions</p>
            </div>

            <div className="d-flex gap-1 gap-sm-2">
              <Button
                variant="primary"
                size="sm"
                className="d-flex align-items-center gap-1.5 shadow-sm fw-medium"
                onClick={() => setShowPayment(true)}
              >
                <i className="bi bi-plus-circle"></i>
                <span className="d-none d-sm-inline">Add Payment / Income</span>
                <span className="d-inline d-sm-none">Add</span>
              </Button>

              <Button
                variant="info"
                size="sm"
                className="d-flex align-items-center gap-1.5 shadow-sm fw-medium text-white"
                onClick={() => setShowTransferModal(true)}
              >
                <i className="bi bi-arrow-left-right"></i>
                <span className="d-none d-sm-inline">Transfer Funds</span>
                <span className="d-inline d-sm-none">Transfer</span>
              </Button>

              <Button
                variant="outline-warning"
                size="sm"
                className="d-flex align-items-center gap-1.5 shadow-sm fw-medium"
                onClick={() => setShowRefundHistory(true)}
              >
                <i className="bi bi-clock-history"></i>
                <span className="d-none d-sm-inline">Refunds History</span>
                <span className="d-inline d-sm-none">Refunds</span>
              </Button>

              {/* Export Dropdown */}
              <Dropdown>
                <Dropdown.Toggle
                  variant="success"
                  size="sm"
                  className="d-flex align-items-center gap-1 gap-sm-2"
                >
                  <i className="bi bi-download"></i>
                  <span className="d-none d-sm-inline">Export</span>
                </Dropdown.Toggle>
                <Dropdown.Menu className="bg-dark border-secondary">
                  <Dropdown.Item
                    className="text-white "
                    onClick={exportToExcel}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bs-secondary)';
                      e.currentTarget.style.color = 'white';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = 'white';
                    }}
                  >
                    <i className="bi bi-file-earmark-excel text-success me-2"></i>
                    Export to Excel
                  </Dropdown.Item>
                  <Dropdown.Item
                    className="text-white hover-bg-secondary"
                    onClick={exportToCSV}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bs-secondary)';
                      e.currentTarget.style.color = 'white';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = 'white';
                    }}
                  >
                    <i className="bi bi-file-earmark-text text-warning me-2"></i>
                    Export to CSV
                  </Dropdown.Item>
                  <Dropdown.Item
                    className="text-white hover-bg-secondary"
                    onClick={exportToPDF}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bs-secondary)';
                      e.currentTarget.style.color = 'white';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = 'white';
                    }}
                  >
                    <i className="bi bi-file-earmark-pdf text-danger me-2"></i>
                    Export to PDF
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </div>


            <Modal
              show={showPayment}
              onHide={() => { setShowPayment(false); fetchPayments(); }}
              centered
              backdrop="static"
              keyboard={false}
              size="lg"
              className="payment-modal"
            >
              {/* closebutton not visible only modal color is dark */}
              <Modal.Header closeButton className="border-0 pb-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                <Modal.Title className="fw-semibold text-white">Record Payment / Income</Modal.Title>
              </Modal.Header>
              <Modal.Body className="p-0">
                <Payment staffData={staffData} onSuccess={() => { setShowPayment(false); fetchPayments(); }} />
              </Modal.Body>
            </Modal>

            <TransferModal
              show={showTransferModal}
              onHide={() => setShowTransferModal(false)}
              onSuccess={() => {
                setShowTransferModal(false);
                fetchPayments();
                setActionSuccess("Account transfer recorded successfully!");
                setTimeout(() => setActionSuccess(""), 4000);
              }}
            />

            <TransferHistoryModal
              show={showTransferHistory}
              onHide={() => setShowTransferHistory(false)}
              onOpenNewTransfer={() => setShowTransferModal(true)}
            />

            <RefundModal
              show={showRefundModal}
              onHide={() => {
                setShowRefundModal(false);
                setSelectedPaymentForRefund(null);
              }}
              payment={selectedPaymentForRefund}
              onSuccess={() => {
                fetchPayments();
                setActionSuccess("Refund processed successfully!");
                setTimeout(() => setActionSuccess(""), 4000);
              }}
            />

            <RefundHistoryModal
              show={showRefundHistory}
              onHide={() => setShowRefundHistory(false)}
              onRefundChanged={() => fetchPayments()}
            />
          </div>
        </Col>
      </Row>

      {/* Stats Cards Overview - Perfectly Balanced */}
      <Row className="mb-2 g-1 g-sm-2 row-cols-2 row-cols-sm-3 row-cols-lg-5">
        <Col>
          <Card 
            className="bg-dark text-white h-100 border-secondary cursor-pointer"
            style={{ cursor: 'pointer' }}
            onClick={handleResetFilters}
            title="Click to clear filters"
          >
            <Card.Body className="p-2">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-0 fw-bold fs-6">{payments.length}</h6>
                  <small className="text-light opacity-75 d-block" style={{ fontSize: '0.68rem' }}>Total Payments</small>
                </div>
                <i className="bi bi-credit-card text-primary fs-6"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100 border-secondary">
            <Card.Body className="p-2">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-0 fw-bold fs-6">
                    {formatAmount(overallStats.totalAmount)}
                  </h6>
                  <small className="text-light opacity-75 d-block" style={{ fontSize: '0.68rem' }}>Total Amount (All)</small>
                </div>
                <i className="bi bi-cash-stack text-info fs-6"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100 border-secondary">
            <Card.Body className="p-2">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-0 fw-bold fs-6 text-warning">
                    {formatAmount(overallStats.totalDiscount)}
                  </h6>
                  <small className="text-light opacity-75 d-block" style={{ fontSize: '0.68rem' }}>Total Discount</small>
                </div>
                <i className="bi bi-tag text-warning fs-6"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100 border-secondary">
            <Card.Body className="p-2">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-0 fw-bold fs-6 text-success">
                    {formatAmount(overallStats.totalCollected)}
                  </h6>
                  <small className="text-light opacity-75 d-block" style={{ fontSize: '0.68rem' }}>Total Collected</small>
                </div>
                <i className="bi bi-wallet2 text-success fs-6"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100 border-secondary">
            <Card.Body className="p-2">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h6 className="mb-0 fw-bold fs-6 text-danger">
                    {formatAmount(overallStats.totalPending)}
                  </h6>
                  <small className="text-light opacity-75 d-block" style={{ fontSize: '0.68rem' }}>Total Pending</small>
                </div>
                <i className="bi bi-hourglass-split text-danger fs-6"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Category & Institution Breakdown (Row 2 - 7 Cards, Fully Balanced with Discounts) */}
      <Row className="mb-2 g-1 g-sm-2 row-cols-2 row-cols-sm-3 row-cols-md-4 row-cols-xl-7">
        {/* Project Card */}
        <Col xl={3} md={4} lg={3} xs={12}>
          <Card 
            className={`bg-dark text-white h-100 ${filters.category === 'project' ? 'border-warning shadow' : 'border-secondary'}`}
            style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
            onClick={() => handleFilterChange('category', filters.category === 'project' ? 'all' : 'project')}
            title="Click to filter Project payments"
          >
            <Card.Body className="p-2 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <div className="d-flex align-items-center gap-1.5">
                  <i className="bi bi-folder-fill text-warning fs-6"></i>
                  <span className="fw-bold text-warning" style={{ fontSize: '0.78rem' }}>Project</span>
                </div>
                {filters.category === 'project' && (
                  <Badge bg="warning" className="text-dark" style={{ fontSize: '0.6rem', padding: '2px 4px' }}>Active</Badge>
                )}
              </div>
              <div className="mb-1">
                <small className="text-light opacity-75 d-block" style={{ fontSize: '0.65rem' }}>Collected</small>
                <h6 className="mb-0 text-success fw-bold fs-6">
                  {formatAmount(projectStats.collected)}
                </h6>
              </div>
              <div className="d-flex justify-content-between align-items-center pt-1 border-top border-secondary opacity-90" style={{ fontSize: '0.65rem' }}>
                <div>
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Total</span>
                  <span className="fw-bold text-info">{formatAmount(projectStats.totalFees)}</span>
                </div>
                {projectStats.discount > 0 && (
                  <div className="text-center px-1">
                    <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Discount</span>
                    <span className="fw-bold text-warning">{formatAmount(projectStats.discount)}</span>
                  </div>
                )}
                <div className="text-end">
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Pending</span>
                  <span className="fw-bold text-danger">{formatAmount(projectStats.pending)}</span>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Internship Card */}
         <Col xl={3} md={4} lg={3} xs={12}>
          <Card 
            className={`bg-dark text-white h-100 ${filters.category === 'internship' ? 'border-primary shadow' : 'border-secondary'}`}
            style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
            onClick={() => handleFilterChange('category', filters.category === 'internship' ? 'all' : 'internship')}
            title="Click to filter Internship payments"
          >
            <Card.Body className="p-2 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <div className="d-flex align-items-center gap-1.5">
                  <i className="bi bi-briefcase-fill text-primary fs-6"></i>
                  <span className="fw-bold text-primary" style={{ fontSize: '0.78rem' }}>Internship</span>
                </div>
                {filters.category === 'internship' && (
                  <Badge bg="primary" style={{ fontSize: '0.6rem', padding: '2px 4px' }}>Active</Badge>
                )}
              </div>
              <div className="mb-1">
                <small className="text-light opacity-75 d-block" style={{ fontSize: '0.65rem' }}>Collected</small>
                <h6 className="mb-0 text-success fw-bold fs-6">
                  {formatAmount(internshipStats.collected)}
                </h6>
              </div>
              <div className="d-flex justify-content-between align-items-center pt-1 border-top border-secondary opacity-90" style={{ fontSize: '0.65rem' }}>
                <div>
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Total</span>
                  <span className="fw-bold text-info">{formatAmount(internshipStats.totalFees)}</span>
                </div>
                {internshipStats.discount > 0 && (
                  <div className="text-center px-1">
                    <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Discount</span>
                    <span className="fw-bold text-warning">{formatAmount(internshipStats.discount)}</span>
                  </div>
                )}
                <div className="text-end">
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Pending</span>
                  <span className="fw-bold text-danger">{formatAmount(internshipStats.pending)}</span>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Academic Internship Card */}
         <Col xl={3} md={4} lg={3} xs={12}>
          <Card 
            className={`bg-dark text-white h-100 ${filters.category === 'academic internship' ? 'border-info shadow' : 'border-secondary'}`}
            style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
            onClick={() => handleFilterChange('category', filters.category === 'academic internship' ? 'all' : 'academic internship')}
            title="Click to filter Academic Internship payments"
          >
            <Card.Body className="p-2 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <div className="d-flex align-items-center gap-1.5">
                  <i className="bi bi-mortarboard-fill text-info fs-6"></i>
                  <span className="fw-bold text-info" style={{ fontSize: '0.78rem' }}>Academic Intern</span>
                </div>
                {filters.category === 'academic internship' && (
                  <Badge bg="info" className="text-dark" style={{ fontSize: '0.6rem', padding: '2px 4px' }}>Active</Badge>
                )}
              </div>
              <div className="mb-1">
                <small className="text-light opacity-75 d-block" style={{ fontSize: '0.65rem' }}>Collected</small>
                <h6 className="mb-0 text-success fw-bold fs-6">
                  {formatAmount(academicStats.collected)}
                </h6>
              </div>
              <div className="d-flex justify-content-between align-items-center pt-1 border-top border-secondary opacity-90" style={{ fontSize: '0.65rem' }}>
                <div>
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Total</span>
                  <span className="fw-bold text-info">{formatAmount(academicStats.totalFees)}</span>
                </div>
                {academicStats.discount > 0 && (
                  <div className="text-center px-1">
                    <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Discount</span>
                    <span className="fw-bold text-warning">{formatAmount(academicStats.discount)}</span>
                  </div>
                )}
                <div className="text-end">
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Pending</span>
                  <span className="fw-bold text-danger">{formatAmount(academicStats.pending)}</span>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Client Card */}
         <Col xl={3} md={4} lg={3} xs={12}>
          <Card 
            className={`bg-dark text-white h-100 ${filters.category === 'client' ? 'border-success shadow' : 'border-secondary'}`}
            style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
            onClick={() => handleFilterChange('category', filters.category === 'client' ? 'all' : 'client')}
            title="Click to filter Client payments"
          >
            <Card.Body className="p-2 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <div className="d-flex align-items-center gap-1.5">
                  <i className="bi bi-person-badge-fill text-success fs-6"></i>
                  <span className="fw-bold text-success" style={{ fontSize: '0.78rem' }}>Client</span>
                </div>
                {filters.category === 'client' && (
                  <Badge bg="success" style={{ fontSize: '0.6rem', padding: '2px 4px' }}>Active</Badge>
                )}
              </div>
              <div className="mb-1">
                <small className="text-light opacity-75 d-block" style={{ fontSize: '0.65rem' }}>Collected</small>
                <h6 className="mb-0 text-success fw-bold fs-6">
                  {formatAmount(clientStats.collected)}
                </h6>
              </div>
              <div className="d-flex justify-content-between align-items-center pt-1 border-top border-secondary opacity-90" style={{ fontSize: '0.65rem' }}>
                <div>
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Total</span>
                  <span className="fw-bold text-info">{formatAmount(clientStats.totalFees)}</span>
                </div>
                {clientStats.discount > 0 && (
                  <div className="text-center px-1">
                    <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Discount</span>
                    <span className="fw-bold text-warning">{formatAmount(clientStats.discount)}</span>
                  </div>
                )}
                <div className="text-end">
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Pending</span>
                  <span className="fw-bold text-danger">{formatAmount(clientStats.pending)}</span>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Third Party / Direct Income Card */}
        <Col xl={3} md={4} lg={3} xs={12}>
          <Card 
            className={`bg-dark text-white h-100 ${filters.category === 'third_party' ? 'shadow' : 'border-secondary'}`}
            style={{ 
              cursor: 'pointer', 
              transition: 'all 0.2s ease-in-out',
              borderColor: filters.category === 'third_party' ? '#a78bfa' : '#495057' 
            }}
            onClick={() => handleFilterChange('category', filters.category === 'third_party' ? 'all' : 'third_party')}
            title="Click to filter Third-Party / Direct Income"
          >
            <Card.Body className="p-2 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <div className="d-flex align-items-center gap-1.5">
                  <i className="bi bi-cash-coin fs-6" style={{ color: '#a78bfa' }}></i>
                  <span className="fw-bold" style={{ fontSize: '0.78rem', color: '#c4b5fd' }}>Third Party</span>
                </div>
                {filters.category === 'third_party' && (
                  <Badge style={{ fontSize: '0.6rem', padding: '2px 4px', backgroundColor: '#7c3aed' }}>Active</Badge>
                )}
              </div>
              <div className="mb-1">
                <small className="text-light opacity-75 d-block" style={{ fontSize: '0.65rem' }}>Collected</small>
                <h6 className="mb-0 text-success fw-bold fs-6">
                  {formatAmount(thirdPartyStats.collected)}
                </h6>
              </div>
              <div className="d-flex justify-content-between align-items-center pt-1 border-top border-secondary opacity-90" style={{ fontSize: '0.65rem' }}>
                <div>
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Type</span>
                  <span className="fw-bold text-info">Direct Income</span>
                </div>
                <div className="text-end">
                  <span className="text-light opacity-75 d-block" style={{ fontSize: '0.58rem' }}>Records</span>
                  <span className="fw-bold text-light opacity-75">
                    {rawPayments.filter(p => p.category?.toLowerCase() === 'third_party').length} entries
                  </span>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Nexus Card */}
         <Col xl={3} md={4} lg={3} xs={12}>
          <Card 
            className={`bg-dark text-white h-100 ${filters.institution === 'nexus' ? 'border-info shadow' : 'border-secondary'}`}
            style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
            onClick={() => handleFilterChange('institution', filters.institution === 'nexus' ? 'all' : 'nexus')}
            title="Click to filter Nexus payments"
          >
            <Card.Body className="p-2 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <div className="d-flex align-items-center gap-1.5">
                  <i className="bi bi-building text-info fs-6"></i>
                  <span className="fw-bold text-info" style={{ fontSize: '0.78rem' }}>Nexus</span>
                </div>
                {filters.institution === 'nexus' && (
                  <Badge bg="info" className="text-dark" style={{ fontSize: '0.6rem', padding: '2px 4px' }}>Active</Badge>
                )}
              </div>
              <div className="mb-1">
                <small className="text-light opacity-75 d-block" style={{ fontSize: '0.65rem' }}>Collected</small>
                <h6 className="mb-0 text-success fw-bold fs-6">
                  {formatAmount(rawPayments.filter(p => p.institution?.toLowerCase() === 'nexus').reduce((sum, p) => sum + (p.paidAmount || 0), 0))}
                </h6>
              </div>
              <div className="pt-1 border-top border-secondary opacity-90 text-center" style={{ fontSize: '0.65rem' }}>
                <span className="text-light opacity-75" style={{ fontSize: '0.58rem' }}>Institution A/C</span>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Trycode Card */}
         <Col xl={3} md={4} lg={3} xs={12}>
          <Card 
            className={`bg-dark text-white h-100 ${filters.institution === 'trycode' ? 'border-info shadow' : 'border-secondary'}`}
            style={{ cursor: 'pointer', transition: 'all 0.2s ease-in-out' }}
            onClick={() => handleFilterChange('institution', filters.institution === 'trycode' ? 'all' : 'trycode')}
            title="Click to filter Trycode payments"
          >
            <Card.Body className="p-2 d-flex flex-column justify-content-between">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <div className="d-flex align-items-center gap-1.5">
                  <i className="bi bi-building text-info fs-6"></i>
                  <span className="fw-bold text-info" style={{ fontSize: '0.78rem' }}>Trycode</span>
                </div>
                {filters.institution === 'trycode' && (
                  <Badge bg="info" className="text-dark" style={{ fontSize: '0.6rem', padding: '2px 4px' }}>Active</Badge>
                )}
              </div>
              <div className="mb-1">
                <small className="text-light opacity-75 d-block" style={{ fontSize: '0.65rem' }}>Collected</small>
                <h6 className="mb-0 text-success fw-bold fs-6">
                  {formatAmount(rawPayments.filter(p => p.institution?.toLowerCase() === 'trycode').reduce((sum, p) => sum + (p.paidAmount || 0), 0))}
                </h6>
              </div>
              <div className="pt-1 border-top border-secondary opacity-90 text-center" style={{ fontSize: '0.65rem' }}>
                <span className="text-light opacity-75" style={{ fontSize: '0.58rem' }}>Institution A/C</span>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Streamlined & Compact Filter Toolbar */}
      <div className="hub-filter-toolbar p-2 p-md-2.5 mb-2 mb-md-3 shadow-sm">
        <Row className="g-2 align-items-center">
          {/* Search */}
          <Col xl={2} xs={12} sm={12} md={5}>
            <InputGroup size="sm">
              <InputGroup.Text style={{ padding: "4px 8px" }}>
                <i className="bi bi-search"></i>
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Search payments..."
                value={filters.search}
                onChange={(e) => {
                  const value = e.target.value;
                  const newFilters = { ...filters, search: value };
                  setFilters(newFilters);
                  applyLocalFilters(rawPayments, newFilters);
                }}
                style={{ fontSize: "0.82rem" }}
              />
              {filters.search && (
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => {
                    const newFilters = { ...filters, search: '' };
                    setFilters(newFilters);
                    applyLocalFilters(rawPayments, newFilters);
                  }}
                >
                  ✕
                </Button>
              )}
            </InputGroup>
          </Col>

          {/* Category Filter */}
         <Col xl={2} xs={6} sm={3} md={4}>
           <Dropdown>
             <Dropdown.Toggle
               variant="outline-secondary"
               size="sm"
               className="w-100"
             >
               {filters.category === 'all'
                 ? 'Category: All'
                 : filters.category}
             </Dropdown.Toggle>         

             <Dropdown.Menu className="w-100"data-bs-theme={isLight ? "light" : "dark"}>
               {[
                 { value: 'all', label: 'Category: All' },
                 { value: 'project', label: 'Project' },
                 { value: 'internship', label: 'Internship' },
                 { value: 'academic internship', label: 'Academic Intern' },
                 { value: 'client', label: 'Client Only' },
                 { value: 'third_party', label: 'Third Party' },
               ].map((item) => (
                 <Dropdown.Item
                   key={item.value}
                   active={filters.category === item.value}
                   onClick={() => handleFilterChange('category', item.value)}
                 >
                   {item.label}
                 </Dropdown.Item>
               ))}
             </Dropdown.Menu>
           </Dropdown>
         </Col>

          {/* Payment Method / Account Filter */}
          <Col xl={2} xs={6} sm={3} md={3}>
            <Dropdown>
              <Dropdown.Toggle
                variant="outline-secondary"
                size="sm"
                className="w-100 text-start d-flex justify-content-between align-items-center"
                style={{ fontSize: "0.82rem" }}
              >
                {[
                  { value: 'all', label: 'Mode: All' },
                  { value: 'cash', label: 'Cash Only' },
                  { value: 'gpay', label: 'GPay (All)' },
                  { value: 'nsib', label: 'NSIB Bank' },
                  { value: 'tsib', label: 'TSIB Bank' },
                  { value: 'bank', label: 'Bank Transfer' },
                  { value: 'other', label: 'Other Account' },
                  { value: 'split', label: 'Split (Dual)' },
                ].find(item => item.value === filters.paymentMethod)?.label || 'Mode: All'}
              </Dropdown.Toggle>          

              <Dropdown.Menu className="w-100 shadow-sm" data-bs-theme={isLight ? "light" : "dark"}>
                {[
                  { value: 'all', label: 'Mode: All' },
                  { value: 'cash', label: 'Cash Only' },
                  { value: 'gpay', label: 'GPay (All)' },
                  { value: 'nsib', label: 'NSIB Bank' },
                  { value: 'tsib', label: 'TSIB Bank' },
                  { value: 'bank', label: 'Bank Transfer' },
                  { value: 'other', label: 'Other Account' },
                  { value: 'split', label: 'Split (Dual)' },
                ].map(item => (
                  <Dropdown.Item
                    key={item.value}
                    active={filters.paymentMethod === item.value}
                    onClick={() => handleFilterChange('paymentMethod', item.value)}
                    style={{ fontSize: "0.82rem" }}
                  >
                    {item.label}
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown>
          </Col>
          {/* Completion Percentage Filter */}
         <Col xl={2} xs={6} sm={3} md={3}>
           <Dropdown>
             <Dropdown.Toggle
               variant="outline-secondary"
               size="sm"
               className="w-100 text-start d-flex justify-content-between align-items-center"
               style={{ fontSize: "0.82rem" }}
             >
               {[
                 { value: 'all', label: 'Completion: All' },
                 { value: '0-20', label: '0% - 20% Paid' },
                 { value: '20-50', label: '20% - 50% Paid' },
                 { value: '50-80', label: '50% - 80% Paid' },
                 { value: '100', label: '100% Paid' },
               ].find(item => item.value === (filters.paymentPercentage || 'all'))?.label || 'Completion: All'}
             </Dropdown.Toggle>
         
             <Dropdown.Menu className="w-100 shadow-sm" data-bs-theme={isLight ? "light" : "dark"}>
               {[
                 { value: 'all', label: 'Completion: All' },
                 { value: '0-20', label: '0% - 20% Paid' },
                 { value: '20-50', label: '20% - 50% Paid' },
                 { value: '50-80', label: '50% - 80% Paid' },
                 { value: '100', label: '100% Paid' },
               ].map(item => (
                 <Dropdown.Item
                   key={item.value}
                   active={(filters.paymentPercentage || 'all') === item.value}
                   onClick={() => handleFilterChange('paymentPercentage', item.value)}
                   style={{ fontSize: "0.82rem" }}
                 >
                   {item.label}
                 </Dropdown.Item>
               ))}
             </Dropdown.Menu>
           </Dropdown>
         </Col>
         {/* Institution Filter */}
         <Col xl={2} xs={6} sm={3} md={3}>
           <Dropdown>
             <Dropdown.Toggle
               variant="outline-secondary"
               size="sm"
               className="w-100 text-start d-flex justify-content-between align-items-center"
               style={{ fontSize: "0.82rem" }}
             >
               {[
                 { value: 'all', label: 'Inst: All' },
                 { value: 'nexus', label: 'Nexus' },
                 { value: 'trycode', label: 'Trycode' },
               ].find(item => item.value === filters.institution)?.label || 'Inst: All'}
             </Dropdown.Toggle>
         
             <Dropdown.Menu className="w-100 shadow-sm"data-bs-theme={isLight ? "light" : "dark"}>
               {[
                 { value: 'all', label: 'Inst: All' },
                 { value: 'nexus', label: 'Nexus' },
                 { value: 'trycode', label: 'Trycode' },
               ].map(item => (
                 <Dropdown.Item
                   key={item.value}
                   active={filters.institution === item.value}
                   onClick={() => handleFilterChange('institution', item.value)}
                   style={{ fontSize: "0.82rem" }}
                 >
                   {item.label}
                 </Dropdown.Item>
               ))}
             </Dropdown.Menu>
           </Dropdown>
         </Col>

          {/* Quick Date Chips & Date Range */}
          <Col xl={2} xs={12} md={5} className="d-flex align-items-center gap-1 justify-content-md-end flex-wrap">
            <div className="btn-group btn-group-sm" role="group">
              <Button
                variant={!filters.startDate && !filters.endDate ? "primary" : "outline-secondary"}
                size="sm"
                onClick={() => setQuickDate('all')}
                style={{ fontSize: "0.72rem", padding: "2px 6px" }}
              >
                All
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => setQuickDate('today')}
                style={{ fontSize: "0.72rem", padding: "2px 6px" }}
              >
                Today
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => setQuickDate('week')}
                style={{ fontSize: "0.72rem", padding: "2px 6px" }}
              >
                Week
              </Button>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => setQuickDate('month')}
                style={{ fontSize: "0.72rem", padding: "2px 6px" }}
              >
                Month
              </Button>
            </div>

            <Button
              variant="outline-danger"
              size="sm"
              onClick={handleResetFilters}
              title="Reset all filters"
              style={{ fontSize: "0.72rem", padding: "2px 6px" }}
            >
              <i className="bi bi-arrow-counterclockwise"></i>
            </Button>
          </Col>
        </Row>
      </div>

      {/* Success Alert */}
      {actionSuccess && (
        <Alert variant="success" className="mb-2 mb-md-3 small py-2">
          <i className="bi bi-check-circle-fill me-2"></i>
          {actionSuccess}
        </Alert>
      )}

      {/* Error Alert */}
      {error && (
        <Alert variant="danger" className="mb-2 mb-md-3 small py-2">
          {error}
        </Alert>
      )}

      {/* Mobile Payments List */}
      <div className="d-block d-md-none">
        <Row>
          <Col>
            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="light" />
                <p className="text-light mt-2 small">Loading payments...</p>
              </div>
            ) : payments.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-credit-card fs-1 text-light opacity-50"></i>
                <h5 className="text-light mt-2 fs-6">No payments found</h5>
                <p className="text-light opacity-75 small">
                  No payments match your current filters
                </p>
                <Button variant="primary" onClick={handleResetFilters} size="sm">
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div>
                {payments.map((payment, index) => (
                  <MobilePaymentCard key={payment._id || index} payment={payment} index={index} />
                ))}
              </div>
            )}
          </Col>
        </Row>
      </div>

      {/* Desktop Payments Table */}
      <div className="d-none d-md-block">
        <Card className="bg-dark text-white border-secondary">
          <Card.Body className="p-0">
            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="light" />
                <p className="text-light mt-2 small">Loading payments...</p>
              </div>
            ) : payments.length === 0 ? (
              <div className="text-center py-4">
                <i className="bi bi-credit-card display-1 text-light opacity-50"></i>
                <h5 className="text-light mt-2">No payments found</h5>
                <p className="text-light opacity-75 small">
                  No payments match your current filters
                </p>
                <Button variant="primary" onClick={handleResetFilters} size="sm">
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div className="table-responsive">
                <Table
                  hover
                  variant={isLight ? undefined : "dark"}
                  className="mb-0"
                  style={{
                    border: 'none',
                    minWidth: '700px',
                    fontSize: '0.875rem'
                  }}
                >
                  <thead style={{ position: 'sticky', top: 0, zIndex: 1, background: isLight ? "#f1f5f9" : "#1e293b" }} className={isLight ? "" : "table-dark"}>
                    <tr>
                      <th className="border-secondary py-2 small">Date (Txn / Added)</th>
                      <th className="border-secondary py-2 small">Name</th>
                      <th className="border-secondary py-2 small">Category</th>
                      <th className="border-secondary py-2 small">Form ID</th>
                      <th className="border-secondary py-2 small">Amount</th>
                      <th className="border-secondary py-2 small">Total Fees</th>
                      <th className="border-secondary py-2 small">Pending</th>
                      <th className="border-secondary py-2 small">Method</th>
                      <th className="border-secondary py-2 small">Status</th>
                      <th className="border-secondary py-2 small">Institution</th>
                      <th className="border-secondary py-2 small">Added by</th>
                      {canEditPayment && <th className="border-secondary py-2 small text-center">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment, index) => (
                      <DesktopTableRow key={payment._id || index} payment={payment} index={index} />
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card.Body>
        </Card>
      </div>

      {/* Summary Footer */}
      {payments.length > 0 && (
        <Row className="mt-2 mt-md-3">
          <Col>
            <Card className="bg-dark text-white border-success">
              <Card.Body className="py-1 py-sm-2">
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center">
                  <div>
                    <small className="text-light opacity-75 small">
                      Showing {payments.length} payments
                    </small>
                  </div>
                  <div className="text-center text-sm-end mt-1 mt-sm-0">
                    <small className="text-light opacity-75 small">Total Amount: </small>
                    <strong className="text-success fs-6">
                      {formatAmount(payments.reduce((sum, payment) => sum + payment.paidAmount, 0))}
                    </strong>
                  </div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      {/* Payment History Detail Modal */}
      <Modal
        show={showDetailModal}
        onHide={() => {
          setShowDetailModal(false);
          setSelectedPaymentGroup([]);
          setSelectedInstallment(null);
          setSelectedStudentName('');
          setSelectedFormId('');
        }}
        size="lg"
        centered
        contentClassName="bg-dark text-white"
        scrollable
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary py-2">
          <Modal.Title className="fs-6 fw-bold">
            <i className="bi bi-clock-history me-2 text-success"></i>
            Payment History - {selectedStudentName} ({selectedFormId})
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-3">
          {selectedPaymentGroup.length === 0 ? (
            <div className="text-center py-3">No payments recorded.</div>
          ) : (
            <>

             {selectedPaymentGroup[0]?.category === 'credit' && (() => {
               const credit = selectedPaymentGroup[0];
               const repayments = credit.creditRepayments || [];
             
               return (
                 <div className="mb-3">
                   <div
                     className="p-3 rounded border border-info mb-3"
                     style={{ backgroundColor: "rgba(13, 202, 240, 0.05)" }}
                   >
                     <h6 className="text-info fw-bold mb-3">
                       <i className="bi bi-wallet2 me-2"></i>
                       Credit Summary
                     </h6>
             
                     <Row className="g-2 text-center">
                       <Col xs={4}>
                         <small className="text-light opacity-75 d-block">Borrowed</small>
                         <strong className="text-info">
                           {formatAmount(credit.creditBorrowedAmount)}
                         </strong>
                       </Col>
             
                       <Col xs={4}>
                         <small className="text-light opacity-75 d-block">Repaid</small>
                         <strong className="text-success">
                           {formatAmount(credit.creditTotalRepaid)}
                         </strong>
                       </Col>
             
                       <Col xs={4}>
                         <small className="text-light opacity-75 d-block">Balance</small>
                         <strong className="text-danger">
                           {formatAmount(credit.creditBalance)}
                         </strong>
                       </Col>
                     </Row>
             
                     <div className="mt-3 pt-2 border-top border-secondary d-flex justify-content-between">
                       <span className="small text-light opacity-75">Status</span>
                       <Badge bg={credit.status === 'paid' ? 'success' : 'warning'}>
                         {credit.status || 'Pending'}
                       </Badge>
                     </div>
                   </div>
             
                   <h6 className="text-success fw-bold mb-2">
                     <i className="bi bi-clock-history me-2"></i>
                     Repayment History ({repayments.length})
                   </h6>
             
                   {repayments.length === 0 ? (
                     <div className="text-center text-light opacity-50 py-3">
                       No repayments recorded.
                     </div>
                   ) : (
                     <div className="table-responsive">
                       <Table hover variant="dark" className="mb-0 text-center"
                         style={{ fontSize: '0.82rem' }}>
                         <thead>
                           <tr>
                             <th>Date</th>
                             <th>Repayment ID</th>
                             <th>Amount</th>
                             <th>Method</th>
                             <th>Recorded By</th>
                           </tr>
                         </thead>
                         <tbody>
                           {repayments.map((repayment, index) => (
                             <tr key={repayment._id || index}>
                               <td>
                                 {repayment.repaymentDate
                                   ? formatISTDateTime(repayment.repaymentDate)
                                   : 'N/A'}
                               </td>
                               <td className="text-info">
                                 {repayment.repaymentId || 'N/A'}
                               </td>
                               <td className="text-success fw-bold">
                                 {formatAmount(repayment.amount)}
                               </td>
                               <td className="text-capitalize">
                                 {repayment.paymentMethod || 'N/A'}
                                 {repayment.gpayAccount && (
                                   <small className="d-block text-info">
                                     {repayment.gpayAccount === 'other'
                                       ? repayment.otherAccount
                                       : repayment.gpayAccount.toUpperCase()}
                                   </small>
                                 )}
                               </td>
                               <td>
                                 {repayment.recordedByName || 'N/A'}
                                 <small className="d-block text-light opacity-50">
                                   {repayment.recordedByRole || ''}
                                 </small>
                               </td>
                             </tr>
                           ))}
                         </tbody>
                       </Table>
                     </div>
                   )}
                 </div>
               );
             })()}

              <div className="table-responsive">
                <Table hover variant="dark" className="mb-0 text-center" style={{ fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th className="border-secondary bg-dark py-2 small">Date (Txn / Added)</th>
                      <th className="border-secondary bg-dark py-2 small">Amount Paid</th>
                      <th className="border-secondary bg-dark py-2 small">Method</th>
                      <th className="border-secondary bg-dark py-2 small">Balance Left</th>
                      <th className="border-secondary bg-dark py-2 small">Added By</th>
                      {canEditPayment && <th className="border-secondary bg-dark py-2 small">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPaymentGroup.map((pay, idx) => (
                      <tr 
                        key={pay._id || idx} 
                        style={{ 
                          borderBottom: '1px solid rgba(255,255,255,0.05)',
                          cursor: 'pointer',
                          backgroundColor: selectedInstallment?._id === pay._id ? 'rgba(255, 255, 255, 0.05)' : 'transparent'
                        }}
                        onClick={() => setSelectedInstallment(selectedInstallment?._id === pay._id ? null : pay)}
                      >
                        <td className="py-2">
                          <div>
                            <span className="fw-bold">{formatDate(pay.paymentDate)}</span>
                            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>
                              {getDisplayTime(pay)}
                            </small>
                            {pay.addedDate && formatDate(pay.paymentDate) !== formatDate(pay.addedDate) && (
                              <small className="text-info opacity-75 d-block" style={{ fontSize: '0.65rem' }}>
                                Added: {formatDate(pay.addedDate)}
                              </small>
                            )}
                          </div>
                        </td>
                        <td className="py-2 fw-bold">
                          <span className={pay.refundStatus === 'full' ? 'text-decoration-line-through text-muted' : 'text-success'}>
                            {formatAmount(
                              pay.category === "credit"
                                ? pay.creditTotalRepaid
                                : pay.paidAmount
                            )}
                          </span>
                          {pay.refundStatus === 'full' && (
                            <Badge bg="danger" className="ms-1 d-block mt-0.5" style={{ fontSize: '0.62rem', width: 'fit-content' }}>
                              Refunded
                            </Badge>
                          )}
                          {pay.refundStatus === 'partial' && (
                            <Badge bg="warning" text="dark" className="ms-1 d-block mt-0.5" style={{ fontSize: '0.62rem', width: 'fit-content' }}>
                              -₹{Number(pay.refundedAmount || 0).toLocaleString('en-IN')}
                            </Badge>
                          )}
                        </td>
                        <td className="py-2 text-capitalize">
                          <div className="d-flex flex-column align-items-center gap-1">
                            <Badge 
                              bg={pay.paymentMethod === 'cash' ? 'success' : pay.paymentMethod === 'gpay' ? 'info' : 'secondary'} 
                              style={{ fontSize: '0.7rem' }}
                            >
                              {pay.paymentMethod}
                            </Badge>
                            {(pay.paymentMethod === 'gpay' || pay.paymentMethod === 'bank') && pay.gpayAccount && (
                              <Badge 
                                bg={pay.gpayAccount === 'nsib' ? 'info' : pay.gpayAccount === 'tsib' ? 'success' : 'secondary'} 
                                className={pay.gpayAccount === 'nsib' || pay.gpayAccount === 'tsib' ? 'text-dark' : 'text-white'}
                                style={{ fontSize: '0.62rem' }}
                                title={pay.gpayAccount === 'other' ? pay.otherAccount : undefined}
                              >
                                {pay.gpayAccount === 'other' ? (pay.otherAccount ? `Other: ${pay.otherAccount}` : 'Other') : pay.gpayAccount.toUpperCase()}
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="py-2 text-danger fw-bold">
                         {formatAmount(
                           pay.category === "credit"
                             ? pay.creditBalance
                             : pay.balance
                         )}
                        </td>
                        <td className="py-2">
                          <div>
                            <span className="fw-semibold">{pay.staffname || 'N/A'}</span>
                            {pay.staffemail && (
                              <small className="text-light opacity-50 d-block text-truncate" style={{ fontSize: '0.65rem', maxWidth: '150px' }}>
                                {pay.staffemail}
                              </small>
                            )}
                          </div>
                        </td>
                        {canEditPayment && (
                          <td className="py-2" onClick={(e) => e.stopPropagation()}>
                            <div className="d-flex justify-content-center gap-1">
                              {isSuperAdmin && (
                                <Button
                                  variant="outline-info"
                                  size="sm"
                                  title={pay.refundStatus === "full" ? "Fully Refunded" : "Issue Refund"}
                                  disabled={pay.refundStatus === "full"}
                                  hidden={pay.category === "credit"}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedPaymentForRefund(pay);
                                    setShowRefundModal(true);
                                  }}
                                  style={{ padding: '1px 5px', fontSize: '0.7rem' }}
                                >
                                  <i className="bi bi-arrow-counterclockwise"></i>
                                </Button>
                              )}
                              <Button
                                variant="outline-warning"
                                size="sm"
                                title="Edit Payment"
                                onClick={(e) => handleOpenEditModal(pay, e)}
                                hidden={pay.category === "credit"}
                                style={{ padding: '1px 5px', fontSize: '0.7rem' }}
                              >
                                <i className="bi bi-pencil-square"></i>
                              </Button>
                             {isSuperAdmin && (
                            <Button
                              variant="outline-danger"
                              size="sm"
                              title="Delete Payment"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedPaymentIdForDelete(pay._id);
                                setDeleteReason('');
                                setShowDeleteConformationmodal(true);
                              }}
                              style={{ padding: '1px 5px', fontSize: '0.7rem' }}
                            >
                              <i className="bi bi-trash"></i>
                            </Button>
                          )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>

              {/* Detailed Installment Description */}
              {selectedInstallment && (
                <div 
                  className="mt-2 p-2 rounded border border-info" 
                  style={{ 
                    backgroundColor: "rgba(13, 202, 240, 0.05)",
                    fontSize: "0.8rem",
                    color: "var(--text-primary)"
                  }}
                >
                  <div className="fw-bold text-info mb-1"><i className="bi bi-info-circle me-1"></i>Installment Details:</div>
                  <div>• <strong>Paid Amount:</strong> ₹{selectedInstallment.paidAmount.toLocaleString("en-IN")} via <span className="text-uppercase">{selectedInstallment.paymentMethod}</span> {selectedInstallment.paymentMethod === "gpay" && selectedInstallment.gpayAccount ? `(${selectedInstallment.gpayAccount === 'other' ? (selectedInstallment.otherAccount || 'Other A/C') : selectedInstallment.gpayAccount.toUpperCase()})` : ""}</div>
                  <div>• <strong>Transaction Date:</strong> {formatISTDate(selectedInstallment.paymentDate)}</div>
                  {(selectedInstallment.addedDate || selectedInstallment.createdAt) && (
                    <div>• <strong>System Entry Date:</strong> {formatISTDateTime(selectedInstallment.addedDate || selectedInstallment.createdAt)}</div>
                  )}
                  <div>• <strong>Recorded By:</strong> {selectedInstallment.staffname} ({selectedInstallment.staffemail})</div>
                  {selectedInstallment.discount > 0 && (
                    <div className="text-warning">• <strong>Discount:</strong> ₹{selectedInstallment.discount.toLocaleString("en-IN")} given by <strong>{selectedInstallment.staffname}</strong> (Reason: <em>{selectedInstallment.discountReason || "None"}</em>)</div>
                  )}
                  {selectedInstallment.refundedAmount > 0 && (
                    <div className="text-warning">
                      • <strong>Refunded:</strong> ₹{Number(selectedInstallment.refundedAmount).toLocaleString("en-IN")}
                      {selectedInstallment.refundStatus === "full" ? " (Fully Refunded)" : " (Partially Refunded)"}
                    </div>
                  )}
                  {selectedInstallment.remarks && (
                    <div>• <strong>Remarks:</strong> {selectedInstallment.remarks}</div>
                  )}
                  {selectedInstallment.editHistory?.length > 0 && (
                    <div className="mt-2 pt-2 border-top border-secondary">
                      <div className="fw-semibold text-warning mb-1">
                        <i className="bi bi-pencil-square me-1"></i>Edit History ({selectedInstallment.editHistory.length}):
                      </div>
                      {selectedInstallment.editHistory.map((edit, eIdx) => (
                        <div key={edit._id || eIdx} className="ps-2 mb-1 small" style={{ borderLeft: '2px solid rgba(245, 158, 11, 0.5)' }}>
                          <div>
                            <strong>{edit.editedByName || 'Admin'}</strong>
                            {edit.editedByRole ? <span className="opacity-75"> ({edit.editedByRole})</span> : null}
                            {edit.timestamp ? <span className="opacity-75"> — {formatISTDateTime(edit.timestamp)}</span> : null}
                          </div>
                          {edit.reason && (
                            <div className="text-warning fst-italic">Remark: "{edit.reason}"</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedInstallment.refundStatus !== "full" && (
                    <div className="mt-2 pt-2 border-top border-secondary text-end">
                      <Button
                        variant="outline-warning"
                        size="sm"
                        className="d-inline-flex align-items-center gap-1"
                        style={{ fontSize: "0.75rem", padding: "3px 8px" }}
                        onClick={() => {
                          setSelectedPaymentForRefund(selectedInstallment);
                          setShowRefundModal(true);
                        }}
                      >
                        <i className="bi bi-arrow-counterclockwise"></i>
                        Issue Refund on this Installment
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {(() => {
                const studentMatch = globalData?.data?.find(s => 
                  (selectedFormId && (s.formId === selectedFormId || s.groupNo === selectedFormId))
                );
               const isCredit = selectedPaymentGroup[0]?.category === "credit";

const totalFees = isCredit
  ? Number(selectedPaymentGroup[0]?.creditBorrowedAmount) || 0
  : selectedPaymentGroup[0]?.fees || studentMatch?.fees || 0;

const totalPaidGross = isCredit
  ? Number(selectedPaymentGroup[0]?.creditTotalRepaid) || 0
  : selectedPaymentGroup.reduce(
      (sum, p) => sum + (Number(p.paidAmount) || 0),
      0
    );
                const totalRefunded = selectedPaymentGroup.reduce((sum, p) => sum + (Number(p.refundedAmount) || 0), 0);
                const netPaid = Math.max(0, totalPaidGross - totalRefunded);
                const totalDiscount = selectedPaymentGroup.reduce((sum, p) => sum + (Number(p.discount) || 0), 0);
                const remainingBalance = totalFees > 0 
                  ? Math.max(0, totalFees - netPaid - totalDiscount) 
                  : (selectedPaymentGroup[0]?.balance !== undefined ? selectedPaymentGroup[0].balance : 0);

                const isThirdParty = selectedPaymentGroup[0]?.category === 'third_party';
                if (isThirdParty) {
                  return (
                    <div 
                      className="mt-3 p-3 rounded" 
                      style={{ 
                        backgroundColor: 'rgba(255,255,255,0.05)', 
                        border: '1px solid rgba(255,255,255,0.1)' 
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="small text-light opacity-75">Direct Income Amount:</span>
                        <span className="fw-bold text-success fs-6">
                          {formatAmount(totalPaidGross)}
                        </span>
                      </div>
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="small text-light opacity-75">Category / Purpose:</span>
                        <span className="fw-medium text-info">
                          {selectedPaymentGroup[0]?.subCategory || 'Direct Income'}
                        </span>
                      </div>
                      {totalRefunded > 0 && (
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="small text-warning">Refunded:</span>
                          <span className="fw-bold text-warning">
                            -{formatAmount(totalRefunded)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div 
                    className="mt-3 p-3 rounded" 
                    style={{ 
                      backgroundColor: 'rgba(255,255,255,0.05)', 
                      border: '1px solid rgba(255,255,255,0.1)' 
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="small text-light opacity-75">Total Fees:</span>
                      <span className="fw-bold">
                        {totalFees ? formatAmount(totalFees) : 'N/A'}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="small text-light opacity-75">Total Paid (Gross):</span>
                      <span className="fw-bold text-success">
                        {formatAmount(totalPaidGross)}
                      </span>
                    </div>
                    {totalRefunded > 0 && (
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="small text-warning">Total Refunded:</span>
                        <span className="fw-bold text-warning">
                          -{formatAmount(totalRefunded)}
                        </span>
                      </div>
                    )}
                    {totalRefunded > 0 && (
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span className="small text-light opacity-75">Net Received:</span>
                        <span className="fw-bold text-info">
                          {formatAmount(netPaid)}
                        </span>
                      </div>
                    )}
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <span className="small text-light opacity-75">Total Discount:</span>
                      <span className="fw-bold text-warning">
                        {formatAmount(totalDiscount)}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center pt-2 border-top border-secondary">
                      <span className="small text-light opacity-75 fw-bold">Remaining Balance:</span>
                      <span className="fw-bold text-danger">
                        {formatAmount(remainingBalance)}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </>
          )}
        </Modal.Body>
        <Modal.Footer className="border-secondary py-1">
          <Button 
            variant="secondary" 
            size="sm" 
            onClick={() => {
              setShowDetailModal(false);
              setSelectedPaymentGroup([]);
              setSelectedInstallment(null);
              setSelectedStudentName('');
              setSelectedFormId('');
            }}
          >
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Payment Modal (Super Admin & Admin) */}
      <Modal
        show={showEditModal}
        onHide={() => { setShowEditModal(false); setEditingPayment(null); setEditError(''); }}
        centered
        backdrop="static"
        keyboard={false}
        size="lg"
        contentClassName="bg-dark text-white"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title className="fs-6 fw-bold">
            <i className="bi bi-pencil-square text-warning me-2"></i>
            Edit Payment Details
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSaveEdit}>
          <Modal.Body className="p-3" style={{ fontSize: '0.875rem' }}>
            {editError && (
              <Alert variant="danger" className="py-2 small mb-3">
                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                {editError}
              </Alert>
            )}
            <Row className="g-3">
              <Col xs={12} md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Member Name</Form.Label>
                  <Form.Control
                    type="text"
                    value={editFormData.memberName}
                    onChange={(e) => setEditFormData({ ...editFormData, memberName: e.target.value })}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  />
                </Form.Group>
              </Col>
              <Col xs={12} md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Member Email / Phone</Form.Label>
                  <Form.Control
                    type="text"
                    value={editFormData.memberEmail}
                    onChange={(e) => setEditFormData({ ...editFormData, memberEmail: e.target.value })}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  />
                </Form.Group>
              </Col>
              <Col xs={12} md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Form ID / Group No / Client ID</Form.Label>
                  <Form.Control
                    type="text"
                    value={editFormData.formId || editFormData.groupNo || editFormData.clientId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (editFormData.category === 'client') {
                        setEditFormData({ ...editFormData, clientId: val });
                      } else if (editFormData.category === 'project') {
                        setEditFormData({ ...editFormData, groupNo: val });
                      } else {
                        setEditFormData({ ...editFormData, formId: val });
                      }
                    }}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  />
                  <Form.Text className="text-light opacity-50" style={{ fontSize: '0.75rem' }}>
                    Change if payment was credited under the wrong person's ID
                  </Form.Text>
                </Form.Group>
              </Col>
              <Col xs={6} md={3}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Category</Form.Label>
                  <Form.Select
                    value={editFormData.category}
                    onChange={(e) => setEditFormData({ ...editFormData, category: e.target.value })}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  >
                    <option value="project">Project</option>
                    <option value="internship">Internship</option>
                    <option value="academic internship">Academic Internship</option>
                    <option value="client">Client</option>
                    <option value="third_party">Third Party</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col xs={6} md={3}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Institution</Form.Label>
                  <Form.Select
                    value={editFormData.institution}
                    onChange={(e) => setEditFormData({ ...editFormData, institution: e.target.value })}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  >
                    <option value="trycode">Trycode</option>
                    <option value="nexus">Nexus</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              <Col xs={12} md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Paid Amount (₹) <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    type="number"
                    required
                    min="1"
                    value={editFormData.paidAmount}
                    onChange={(e) => setEditFormData({ ...editFormData, paidAmount: e.target.value })}
                    onWheel={(e) => e.target.blur()}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  />
                </Form.Group>
              </Col>

              <Col xs={12} md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Payment Method <span className="text-danger">*</span></Form.Label>
                  <Form.Select
                    value={editFormData.paymentMethod}
                    onChange={(e) => setEditFormData({ ...editFormData, paymentMethod: e.target.value })}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  >
                    <option value="cash">Cash</option>
                    <option value="gpay">GPay</option>
                    <option value="bank">Bank Transfer</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {editFormData.paymentMethod === 'gpay' && (
                <Col xs={12}>
                  <div className="p-2 rounded border border-secondary mb-2" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <Row className="g-2">
                      <Col xs={12} md={editFormData.gpayAccount === 'other' ? 6 : 12}>
                        <Form.Label className="small fw-semibold text-light">Receiving Account <span className="text-danger">*</span></Form.Label>
                        <Form.Select
                          value={editFormData.gpayAccount || (editFormData.institution === 'nexus' ? 'nsib' : 'tsib')}
                          onChange={(e) => setEditFormData({ ...editFormData, gpayAccount: e.target.value })}
                          className="bg-dark text-white border-secondary"
                          size="sm"
                        >
                          <option value="nsib">NSIB (Nexus South Indian Bank)</option>
                          <option value="tsib">TSIB (TryCode South Indian Bank)</option>
                          <option value="other">Other Account (Specify)</option>
                        </Form.Select>
                      </Col>
                      {editFormData.gpayAccount === 'other' && (
                        <Col xs={12} md={6}>
                          <Form.Label className="small fw-semibold text-light">Account Name / Details <span className="text-danger">*</span></Form.Label>
                          <Form.Control
                            type="text"
                            required
                            placeholder="e.g., Federal Bank / Personal A/C"
                            value={editFormData.otherAccount || ''}
                            onChange={(e) => setEditFormData({ ...editFormData, otherAccount: e.target.value })}
                            className="bg-dark text-white border-secondary"
                            size="sm"
                          />
                        </Col>
                      )}
                    </Row>
                  </div>
                </Col>
              )}

              <Col xs={6} md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Discount Amount (₹)</Form.Label>
                  <Form.Control
                    type="number"
                    min="0"
                    value={editFormData.discount}
                    onChange={(e) => setEditFormData({ ...editFormData, discount: e.target.value })}
                    onWheel={(e) => e.target.blur()}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  />
                </Form.Group>
              </Col>

              <Col xs={6} md={6}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Transaction Date</Form.Label>
                  <Form.Control
                    type="date"
                    value={editFormData.paymentDate}
                    onChange={(e) => setEditFormData({ ...editFormData, paymentDate: e.target.value })}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  />
                  {editingPayment && (editingPayment.addedDate || editingPayment.createdAt) && (
                    <small className="text-light opacity-50 d-block mt-1" style={{ fontSize: '0.68rem' }}>
                      System Entry Date: {formatDate(editingPayment.addedDate || editingPayment.createdAt)}
                    </small>
                  )}
                </Form.Group>
              </Col>

              {Number(editFormData.discount) > 0 && (
                <Col xs={12}>
                  <Form.Group>
                    <Form.Label className="small fw-semibold text-warning">Discount Reason <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="text"
                      required={Number(editFormData.discount) > 0}
                      placeholder="Reason for discount..."
                      value={editFormData.discountReason}
                      onChange={(e) => setEditFormData({ ...editFormData, discountReason: e.target.value })}
                      className="bg-dark text-white border-warning"
                      size="sm"
                    />
                  </Form.Group>
                </Col>
              )}

              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-light">Remarks</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    placeholder="Additional notes..."
                    value={editFormData.remarks}
                    onChange={(e) => setEditFormData({ ...editFormData, remarks: e.target.value })}
                    className="bg-dark text-white border-secondary"
                    size="sm"
                  />
                </Form.Group>
              </Col>

              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="small fw-semibold text-warning">
                    Edit Remark / Reason <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    required
                    minLength={3}
                    placeholder="Explain why this payment is being edited (e.g., Corrected amount, payment mode updated)..."
                    value={editFormData.editReason}
                    onChange={(e) => {
                      setEditFormData({ ...editFormData, editReason: e.target.value });
                      if (editError) setEditError('');
                    }}
                    className="bg-dark text-white border-warning"
                    size="sm"
                  />
                  <Form.Text className="text-warning opacity-75 d-block mt-1" style={{ fontSize: '0.73rem' }}>
                    <i className="bi bi-shield-check me-1"></i>
                    Mandatory for audit trail: Your name, modified fields, and this remark will be permanently recorded and sent to Super Admin.
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer className="border-secondary py-2">
            <Button variant="secondary" size="sm" onClick={() => { setShowEditModal(false); setEditingPayment(null); setEditError(''); }} disabled={savingEdit}>
              Cancel
            </Button>
            <Button variant="warning" size="sm" type="submit" disabled={savingEdit}>
              {savingEdit ? <><Spinner animation="border" size="sm" className="me-1" /> Saving...</> : <><i className="bi bi-check-lg me-1"></i> Save Changes</>}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
     
      <Modal
        show={showDeleteConformationmodal}
        onHide={() => {
          setShowDeleteConformationmodal(false);
          setSelectedPaymentIdForDelete(null);
          setDeleteReason('');
        }}
        centered
        backdrop="static"
        keyboard={false}
        contentClassName="bg-dark text-white"
      >
        <Modal.Header closeButton closeVariant="white" className="border-secondary">
          <Modal.Title>Delete Payment</Modal.Title>
        </Modal.Header>
      
        <Modal.Body>
          <Alert variant="warning" className="small">
            Are you sure you want to delete this payment? This action cannot be undone.
          </Alert>
      
          <Form.Group className="mb-3">
            <Form.Label className="fw-semibold">
              Reason for deletion <span className="text-danger">*</span>
            </Form.Label>
      
            <Form.Control
              as="textarea"
              rows={3}
              placeholder="Enter the reason for deleting this payment..."
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              className="bg-dark text-white border-secondary"
            />
      
            <Form.Text className="text-warning">
              Minimum 4 characters required.
            </Form.Text>
          </Form.Group>
        </Modal.Body>
      
        <Modal.Footer className="border-secondary">
          <Button
            variant="secondary"
            onClick={() => {
              setShowDeleteConformationmodal(false);
              setSelectedPaymentIdForDelete(null);
              setDeleteReason('');
            }}
          >
            Cancel
          </Button>
      <Button
        variant="danger"
        onClick={async () => {
          if (!selectedPaymentIdForDelete || deleteReason.trim().length < 4) return;
      
          const success = await handleDeletePayment(
            selectedPaymentIdForDelete,
            null,
            deleteReason.trim()
          );
      
          if (success) {
            setShowDeleteConformationmodal(false);
            setSelectedPaymentIdForDelete(null);
            setDeleteReason('');
          }
        }}
        disabled={
          !selectedPaymentIdForDelete ||
          deleteReason.trim().length < 4 ||
          loading
        }
      >
        {loading ? 'Deleting...' : 'Delete Payment'}
      </Button>
        </Modal.Footer>
      </Modal>
      
          </Container>
        );
      };
      
export default PaymentView;
