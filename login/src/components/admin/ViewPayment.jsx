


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
import { Modal } from 'react-bootstrap';
import * as XLSX from 'xlsx';

// Import jsPDF and autoTable correctly
import { jsPDF } from 'jspdf';

// Import autoTable function separately
import autoTable from 'jspdf-autotable';

const PaymentView = ({ staffData }) => {
  // console.log(staffData,'staffdata in payment pageeeeeeeeeeeeeeeeeeeeeeeee');


  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [rawPayments, setRawPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    category: 'all',
    paymentMethod: 'all',
    institution: 'all',
    startDate: '',
    endDate: '',
    search: ''
  });
  const [showPayment, setShowPayment] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedPaymentGroup, setSelectedPaymentGroup] = useState([]);
  const [selectedInstallment, setSelectedInstallment] = useState(null);
  const [selectedStudentName, setSelectedStudentName] = useState('');
  const [selectedFormId, setSelectedFormId] = useState('');
  const [globalStats, setGlobalStats] = useState({ totalFees: 0, totalPending: 0, pendingStudentsCount: 0 });

  const handleViewPaymentDetails = (payment) => {
    const identifier = payment.clientId || payment.formId || payment.groupNo;
    if (!identifier) return;
    
    // Find all payments with the same identifier in rawPayments
    const studentPayments = rawPayments
      .filter(p => p.clientId === identifier || p.formId === identifier || p.groupNo === identifier)
      .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate)); // Sort newest first
       
    setSelectedPaymentGroup(studentPayments);
    setSelectedStudentName(payment.memberName || 'N/A');
    setSelectedFormId(identifier);
    setShowDetailModal(true);
  };

  const { data: globalData } = useSWR('/registrations', fetcher);
  
  useEffect(() => {
    if (globalData && globalData.success) {
      const students = globalData.data;
      let fees = 0;
      let pending = 0;
      let pendingCount = 0;
      students.forEach(s => {
        if (s.projectStatus === "dropped") return;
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

  const applyLocalFilters = (data, currentFilters) => {
    let filteredData = [...data];

    if (currentFilters.category !== 'all') {
      filteredData = filteredData.filter(payment => payment.category === currentFilters.category);
    }

    if (currentFilters.paymentMethod !== 'all') {
      filteredData = filteredData.filter(payment => payment.paymentMethod === currentFilters.paymentMethod);
    }

    if (currentFilters.institution !== 'all') {
      filteredData = filteredData.filter(payment => payment.institution === currentFilters.institution);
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
    // This is kept for backward compatibility if child components call it
    // SWR handles data fetching, so we just mutate to re-fetch
    if (overrideFilters) {
      setFilters(overrideFilters);
    }
    mutatePayments();
  };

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
      search: ''
    };
    setFilters(resetFilters);
    fetchPayments(resetFilters);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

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
      const worksheet = XLSX.utils.json_to_sheet(payments.map(payment => ({
        'Date': formatDate(payment.paymentDate),
        'Time': formatTime(payment.paymentDate),
        'Name': payment.memberName || 'N/A',
        'Category': payment.category,
        'Form ID': payment.formId || payment.groupNo || 'N/A',
        'Amount': payment.paidAmount,
        'Payment Method': payment.paymentMethod,
        'Institution': payment.institution,
        'Remarks': getPaymentRemark(payment)
      })));

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Payments');
      XLSX.writeFile(workbook, `payments_${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (error) {
      console.error('Excel export error:', error);
      setError('Failed to export Excel file');
    }
  };

  const exportToCSV = () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(payments.map(payment => ({
        'Date': formatDate(payment.paymentDate),
        'Time': formatTime(payment.paymentDate),
        'Name': payment.memberName || 'N/A',
        'Category': payment.category,
        'Form ID': payment.formId || payment.groupNo || 'N/A',
        'Amount': payment.paidAmount,
        'Payment Method': payment.paymentMethod,
        'Institution': payment.institution
      })));

      const csv = XLSX.utils.sheet_to_csv(worksheet);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `payments_${new Date().toISOString().split('T')[0]}.csv`);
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
        payment.memberName || 'N/A',
        payment.category.toUpperCase(),
        payment.formId || payment.groupNo || 'N/A',
        `₹${payment.paidAmount.toLocaleString('en-IN')}`,
        payment.paymentMethod.toUpperCase(),
        payment.institution,
        getPaymentRemark(payment)
      ]);

      // ✅ FIXED: Use autoTable as a separate function, not as doc.autoTable
      autoTable(doc, {
        startY: 45,
        head: [
          ['#', 'Date', 'Name', 'Category', 'Form ID', 'Amount', 'Method', 'Institution', 'Remarks']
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
      doc.save(`payments_${new Date().toISOString().split('T')[0]}.pdf`);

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
            <small className="text-light opacity-75" style={{ fontSize: '0.7rem' }}>
              {formatTime(payment.paymentDate)}
            </small>
          </div>
          <Badge
            bg={payment.category === 'project' ? 'warning' : 'primary'}
            className="text-capitalize"
            style={{ fontSize: '0.7rem' }}
          >
            {payment.category}
          </Badge>
        </div>

        <div className="mb-2">
          <div className="fw-bold text-truncate text-capitalize small">{payment.memberName || 'N/A'}</div>
          <code className="text-info small" style={{ fontSize: '0.75rem' }}>
            {payment.formId || payment.groupNo || 'N/A'}
          </code>
        </div>
        <div className="row g-2 mb-2">
          <Col xs={4}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Amount</small>
            <span className="fw-bold text-success small">{formatAmount(payment.paidAmount)}</span>
          </Col>
          <Col xs={4}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Total Fees</small>
            <span className="fw-bold text-info small">{payment.fees ? `₹${payment.fees?.toLocaleString()}` : 'N/A'}</span>
          </Col>
          <Col xs={4}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Pending</small>
            <span className="fw-bold" style={{ color: payment.balance > 0 ? '#ff6b6b' : '#51cf66' }}>
              {payment.balance !== undefined && payment.balance !== null ? (payment.balance === 0 ? '₹00' : `₹${payment.balance.toLocaleString()}`) : 'N/A'}
            </span>
          </Col>
        </div>
        <div className="row g-2 mb-2">
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Method</small>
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
          </Col>
          <Col xs={6}>
            <small className="text-light opacity-75 d-block" style={{ fontSize: '0.7rem' }}>Status</small>
            <span className="text-capitalize small">
              {payment.projectStatus || 'N/A'}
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
      </Card.Body>
    </Card>
  );

  // Desktop Table Row
  const DesktopTableRow = ({ payment, index }) => (
    <tr
      key={payment._id || index}
      className="align-middle cursor-pointer"
      style={{
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        cursor: 'pointer'
      }}
      onClick={() => handleViewPaymentDetails(payment)}
    >
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <div>
          <div className="fw-bold small">{formatDate(payment.paymentDate)}</div>
          <small className="text-light opacity-75" style={{ fontSize: '0.7rem' }}>
            {formatTime(payment.paymentDate)}
          </small>
        </div>
      </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <div className="fw-bold text-truncate text-capitalize small" style={{ maxWidth: '120px' }}>
          {payment.memberName || 'N/A'}
        </div>
        {payment.memberEmail && (
          <small className="text-light opacity-75 d-block text-truncate" style={{ fontSize: '0.7rem', maxWidth: '120px' }}>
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
          bg={payment.category === 'project' ? 'warning' : 'primary'}
          className="text-capitalize small"
        >
          {payment.category}
        </Badge>
      </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <code className="text-info small">{payment.formId || payment.groupNo || 'N/A'}</code>
      </td>
      <td style={{
            borderColor: 'rgba(255,255,255,0.1)',
            padding: '8px 6px',
            fontSize: '0.8rem'
          }}>
            <span className="fw-bold text-success small">
              {formatAmount(payment.paidAmount)}
            </span>
          </td>
          <td style={{
            borderColor: 'rgba(255,255,255,0.1)',
            padding: '8px 6px',
            fontSize: '0.8rem'
          }}>
            {payment.fees ? `₹${payment.fees?.toLocaleString()}` : 'N/A'}
          </td>
          <td style={{
            borderColor: 'rgba(255,255,255,0.1)',
            padding: '8px 6px',
            fontSize: '0.8rem',
            color: payment.balance > 0 ? '#ff6b6b' : '#51cf66'
          }}>
            {payment.balance !== undefined && payment.balance !== null ? (payment.balance === 0 ? '₹00' : `₹${payment.balance.toLocaleString()}`) : 'N/A'}
          </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <Badge
          bg={
            payment.paymentMethod === 'cash' ? 'success' :
              payment.paymentMethod === 'gpay' ? 'info' : 'secondary'
          }
          className="text-capitalize small"
        >
          {payment.paymentMethod}
        </Badge>
      </td>
      <td
        style={{
          borderColor: 'rgba(255,255,255,0.1)',
          padding: '8px 6px',
          fontSize: '0.8rem'
        }}
      >
        <span className="text-capitalize small fw-medium">
          {payment.projectStatus || 'N/A'}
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
    </tr>
  );

  const uniqueStudents = Array.from(
    new Map(
      [...payments]
        .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
        .map(p => [p.clientId ? p.clientId : (p.formId || p.groupNo), p])
    ).values()
  );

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
                <Modal.Title className="fw-semibold text-white">Make a Payment</Modal.Title>
              </Modal.Header>
              <Modal.Body className="p-0">
                <Payment staffData={staffData} onSuccess={() => { setShowPayment(false); fetchPayments(); }} />
              </Modal.Body>
            </Modal>
          </div>
        </Col>
      </Row>

      {/* Stats Cards */}
      <Row className="mb-2 mb-md-3 g-1 g-sm-2 g-md-3 row-cols-2 row-cols-sm-3 row-cols-lg-5">
        <Col>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">{payments.length}</h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Total Payments</small>
                </div>
                <i className="bi bi-credit-card text-primary fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(globalStats.totalFees)}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Total Amount (All Students)</small>
                </div>
                <i className="bi bi-cash-stack text-success fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
          {/* Discount & Categories Metrics */}
        <Col xs={6} sm={2}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(payments.reduce((sum, p) => sum + (p.discount || 0), 0))}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Total Discount</small>
                </div>
                <i className="bi bi-tag text-warning fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(payments.reduce((sum, p) => sum + (p.paidAmount || 0), 0))}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Total Collected</small>
                </div>
                <i className="bi bi-wallet2 text-success fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(globalStats.totalPending)}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Total Pending </small>
                </div>
                <i className="bi bi-hourglass-split text-danger fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>

      
        <Col xs={6} sm={2}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(payments.filter(p => p.category?.toLowerCase() === 'project').reduce((sum, p) => sum + (p.paidAmount || 0), 0))}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Project Collected</small>
                </div>
                <i className="bi bi-folder text-info fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(payments.filter(p => p.category?.toLowerCase() === 'internship').reduce((sum, p) => sum + (p.paidAmount || 0), 0))}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Internship Collected</small>
                </div>
                <i className="bi bi-briefcase text-info fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(payments.filter(p => p.category?.toLowerCase() === 'academic internship').reduce((sum, p) => sum + (p.paidAmount || 0), 0))}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Academic Internship</small>
                </div>
                <i className="bi bi-mortarboard text-info fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>

        {/* Institution Specific Collected */}
        <Col xs={6} sm={2}>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(payments.filter(p => p.institution?.toLowerCase() === 'nexus').reduce((sum, p) => sum + (p.paidAmount || 0), 0))}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Nexus Collected</small>
                </div>
                <i className="bi bi-building text-info fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col>
          <Card className="bg-dark text-white h-100" style={{ border: 'none' }}>
            <Card.Body className="p-2 p-sm-3">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-0 fs-6 fs-sm-5 fs-md-4">
                    {formatAmount(payments.filter(p => p.institution?.toLowerCase() === 'trycode').reduce((sum, p) => sum + (p.paidAmount || 0), 0))}
                  </h4>
                  <small className="text-light" style={{ fontSize: '0.75rem' }}>Trycode Collected</small>
                </div>
                <i className="bi bi-building text-info fs-6 fs-sm-5 fs-md-4"></i>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Filters Section */}
      <Card className="bg-dark text-white mb-2 mb-md-3 border-secondary">
        <Card.Body className="p-2 p-sm-3">
          <Row className="g-1 g-sm-2 g-md-3">
            {/* Search */}
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="fw-medium mb-1 small">Search</Form.Label>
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
                  className="bg-dark text-white border-secondary"
                  size="sm"
                  style={{ fontSize: '0.875rem' }}
                />
              </Form.Group>
            </Col>

            {/* Category Filter */}
            <Col xs={6} sm={4} md={2}>
              <Form.Group>
                <Form.Label className="fw-medium mb-1 small">Category</Form.Label>
                <Form.Select
                  value={filters.category}
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                  className="bg-dark text-white border-secondary"
                  size="sm"
                  style={{ fontSize: '0.875rem' }}
                >
                  <option value="all">All </option>
                  <option value="project">Project</option>
                  <option value="internship">Internship</option>
                  <option value="academic internship">Academic Internship</option>
                  <option value="client">Client</option>
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Institution Filter */}
            <Col xs={6} sm={4} md={2}>
              <Form.Group>
                <Form.Label className="fw-medium mb-1 small">Institution</Form.Label>
                <Form.Select
                  value={filters.institution}
                  onChange={(e) => handleFilterChange('institution', e.target.value)}
                  className="bg-dark text-white border-secondary"
                  size="sm"
                  style={{ fontSize: '0.875rem' }}
                >
                  <option value="all">All</option>
                  <option value="nexus">Nexus</option>
                  <option value="trycode">Trycode</option>
                </Form.Select>
              </Form.Group>
            </Col>


            {/* Payment Method Filter */}
            <Col xs={6} sm={4} md={2}>
              <Form.Group>
                <Form.Label className="fw-medium mb-1 small">Method</Form.Label>
                <Form.Select
                  value={filters.paymentMethod}
                  onChange={(e) => handleFilterChange('paymentMethod', e.target.value)}
                  className="bg-dark text-white border-secondary"
                  size="sm"
                  style={{ fontSize: '0.875rem' }}
                >
                  <option value="all">All</option>
                  <option value="cash">Cash</option>
                  <option value="gpay">GPay</option>
                </Form.Select>
              </Form.Group>
            </Col>

            {/* Date Range Filters */}
            <Col xs={6} sm={6} md={4}>
              <Form.Group>
                <Form.Label className="fw-medium mb-1 small">From Date</Form.Label>
                <Form.Control
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="bg-dark text-white border-secondary"
                  size="sm"
                  style={{ fontSize: '0.875rem' }}
                />
              </Form.Group>
            </Col>

            <Col xs={6} sm={6} md={4}>
              <Form.Group>
                <Form.Label className="fw-medium mb-1 small">To Date</Form.Label>
                <Form.Control
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="bg-dark text-white border-secondary"
                  size="sm"
                  style={{ fontSize: '0.875rem' }}
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Filter Actions */}
          <Row className="mt-2 mt-sm-3">
            <Col>
              <div className="d-flex flex-column flex-sm-row gap-1 gap-sm-2 justify-content-end">
                <Button
                  variant="outline-light"
                  onClick={handleResetFilters}
                  size="sm"
                  className="flex-grow-1 flex-sm-grow-0"
                >
                  <i className="bi bi-arrow-clockwise me-1"></i>
                  <span className="small">Remove Filter</span>
                </Button>
              </div>
            </Col>
          </Row>
        </Card.Body>
      </Card>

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
              <div
                className="table-responsive"
                style={{
                  maxHeight: '500px',
                  overflowY: 'auto'
                }}
              >
                <Table
                  hover
                  variant="dark"
                  className="mb-0"
                  style={{
                    border: 'none',
                    minWidth: '700px',
                    fontSize: '0.875rem'
                  }}
                >
                  <thead style={{ position: 'sticky', top: 0, zIndex: 1 }} className="table-dark">
                    <tr>
                      <th className="border-secondary py-2 small">Date & Time</th>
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
              <div className="table-responsive">
                <Table hover variant="dark" className="mb-0 text-center" style={{ fontSize: '0.85rem' }}>
                  <thead>
                    <tr>
                      <th className="border-secondary bg-dark py-2 small">Date & Time</th>
                      <th className="border-secondary bg-dark py-2 small">Amount Paid</th>
                      <th className="border-secondary bg-dark py-2 small">Method</th>
                      <th className="border-secondary bg-dark py-2 small">Balance Left</th>
                      <th className="border-secondary bg-dark py-2 small">Added By</th>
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
                              {formatTime(pay.paymentDate)}
                            </small>
                          </div>
                        </td>
                        <td className="py-2 text-success fw-bold">
                          {formatAmount(pay.paidAmount)}
                        </td>
                        <td className="py-2 text-capitalize">
                          <Badge 
                            bg={pay.paymentMethod === 'cash' ? 'success' : pay.paymentMethod === 'gpay' ? 'info' : 'secondary'} 
                            style={{ fontSize: '0.7rem' }}
                          >
                            {pay.paymentMethod}
                          </Badge>
                        </td>
                        <td className="py-2 text-danger fw-bold">
                          {pay.balance !== undefined ? `₹${pay.balance.toLocaleString('en-IN')}` : 'N/A'}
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
                  <div>• <strong>Paid Amount:</strong> ₹{selectedInstallment.paidAmount.toLocaleString("en-IN")} via <span className="text-uppercase">{selectedInstallment.paymentMethod}</span></div>
                  <div>• <strong>Date:</strong> {new Date(selectedInstallment.paymentDate).toLocaleDateString("en-IN")} {new Date(selectedInstallment.paymentDate).toLocaleTimeString("en-IN", { hour: '2-digit', minute: '2-digit' })}</div>
                  <div>• <strong>Recorded By:</strong> {selectedInstallment.staffname} ({selectedInstallment.staffemail})</div>
                  {selectedInstallment.discount > 0 && (
                    <div className="text-warning">• <strong>Discount:</strong> ₹{selectedInstallment.discount.toLocaleString("en-IN")} given by <strong>{selectedInstallment.staffname}</strong> (Reason: <em>{selectedInstallment.discountReason || "None"}</em>)</div>
                  )}
                  {selectedInstallment.remarks && (
                    <div>• <strong>Remarks:</strong> {selectedInstallment.remarks}</div>
                  )}
                </div>
              )}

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
                    {selectedPaymentGroup[0]?.fees ? formatAmount(selectedPaymentGroup[0].fees) : 'N/A'}
                  </span>
                </div>
                 <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="small text-light opacity-75">Total Paid So Far:</span>
                  <span className="fw-bold text-success">
                    {formatAmount(selectedPaymentGroup.reduce((sum, p) => sum + p.paidAmount, 0))}
                  </span>
                </div>
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="small text-light opacity-75">Total Discount:</span>
                  <span className="fw-bold text-warning">
                    {formatAmount(selectedPaymentGroup.reduce((sum, p) => sum + (p.discount || 0), 0))}
                  </span>
                </div>
                <div className="d-flex justify-content-between align-items-center pt-2 border-top border-secondary">
                  <span className="small text-light opacity-75 fw-bold">Remaining Balance:</span>
                  <span className="fw-bold text-danger">
                    {selectedPaymentGroup[0]?.balance !== undefined ? formatAmount(selectedPaymentGroup[0].balance) : 'N/A'}
                  </span>
                </div>
              </div>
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
    </Container>
  );
};

export default PaymentView;