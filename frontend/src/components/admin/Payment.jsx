
import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Form,
  Button,
  Alert,
  Spinner,
  InputGroup,
  Table,
  Badge,
} from "react-bootstrap";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import TransferHistoryModal from "./TransferHistoryModal";
import { formatISTDateTime, getPaymentDisplayTime, getTodayISTDateString } from "../../utils/dateUtils";

function Payment({staffData, onSuccess, initialStudentId}) {
  const { auth } = useAuth();
  const { theme } = useTheme();
  const isLight = theme === "light";
  const currentUser = auth?.user || staffData || {};

  // console.log(staffData, 'staff data in payment post pageeeeeeeeeeeeeeeeeeeeeee');
  
  // State management
  const [id, setId] = useState("");
  const [type, setType] = useState(""); // 'project' or 'internship'
  const [institution, setInstitution] = useState("");
  const [groupMembers, setGroupMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState("");
  const [totalAmount, setTotalAmount] = useState(0);
  const [balance, setBalance] = useState(0);
  const [payingAmount, setPayingAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [gpayAccount, setGpayAccount] = useState("tsib");
  const [otherAccount, setOtherAccount] = useState("");
  const [discount, setDiscount] = useState("");
  const [discountReason, setDiscountReason] = useState("");
  const [remarks, setRemarks] = useState("");
  const [selectedInstallment, setSelectedInstallment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [, setSuccess] = useState("");
  const [internName, setInternName] = useState("");
  const [category, setCategory] = useState("");
  const [formData, setFormData] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [studentPayments, setStudentPayments] = useState([]);

  // Date State: Transaction Date (actual date payment received)
  const [studentPaymentDate, setStudentPaymentDate] = useState(getTodayISTDateString());

  // Split Payment States (Student / Client)
  const [splitCashAmount, setSplitCashAmount] = useState("");
  const [splitOnlineAmount, setSplitOnlineAmount] = useState("");
  const [splitOnlineMethod, setSplitOnlineMethod] = useState("gpay");
  const [splitGpayAccount, setSplitGpayAccount] = useState("tsib");
  const [splitOtherAccount, setSplitOtherAccount] = useState("");

  // Third-Party / Direct Income State
  const [entryMode, setEntryMode] = useState("student"); // 'student' or 'third_party'
  const [tpPayerName, setTpPayerName] = useState("");
  const [tpPayerContact, setTpPayerContact] = useState("");
  const [tpSubCategory, setTpSubCategory] = useState("Workshop / Seminar");
  const [tpCustomSubCategory, setTpCustomSubCategory] = useState("");
  const [tpInstitution, setTpInstitution] = useState("trycode");
  const [tpTransactionDate, setTpTransactionDate] = useState(getTodayISTDateString());
  const [tpAmount, setTpAmount] = useState("");
  const [tpPaymentMethod, setTpPaymentMethod] = useState("cash");
  const [tpGpayAccount, setTpGpayAccount] = useState("tsib");
  const [tpOtherAccount, setTpOtherAccount] = useState("");
  const [tpRemarks, setTpRemarks] = useState("");
  // Third-Party Split Payment States
  const [tpSplitCashAmount, setTpSplitCashAmount] = useState("");
  const [tpSplitOnlineAmount, setTpSplitOnlineAmount] = useState("");
  const [tpSplitOnlineMethod, setTpSplitOnlineMethod] = useState("gpay");
  const [tpSplitGpayAccount, setTpSplitGpayAccount] = useState("tsib");
  const [tpSplitOtherAccount, setTpSplitOtherAccount] = useState("");

  // Account Transfer States (Cash ⇄ Bank)
  const [trFromAccount, setTrFromAccount] = useState("cash");
  const [trToAccount, setTrToAccount] = useState("tsib");
  const [trFromOther, setTrFromOther] = useState("");
  const [trToOther, setTrToOther] = useState("");
  const [trAmount, setTrAmount] = useState("");
  const [trInstitution, setTrInstitution] = useState("trycode");
  const [trDate, setTrDate] = useState(getTodayISTDateString());
  const [trRemarks, setTrRemarks] = useState("");
  const [showTransferHistoryModal, setShowTransferHistoryModal] = useState(false);
  const [recentTransfers, setRecentTransfers] = useState([]);
  const [fetchingRecentTransfers, setFetchingRecentTransfers] = useState(false);

  const fetchRecentTransfers = async () => {
    setFetchingRecentTransfers(true);
    try {
      const res = await api.get("/transfers", { params: { limit: 5 } });
      if (res.data?.success) {
        setRecentTransfers(res.data.data?.transfers || []);
      }
    } catch (err) {
      console.error("Error fetching recent transfers:", err);
    } finally {
      setFetchingRecentTransfers(false);
    }
  };

  useEffect(() => {
    if (entryMode === "transfer") {
      fetchRecentTransfers();
    }
  }, [entryMode]);

  // Reset form function
  const resetForm = () => {
    setType("");
    setInstitution("");
    setGroupMembers([]);
    setSelectedMember("");
    setTotalAmount(0);
    setBalance(0);
    setPayingAmount("");
    setStudentPaymentDate(getTodayISTDateString());
    setPaymentMethod("cash");
    setGpayAccount("tsib");
    setOtherAccount("");
    setDiscount("");
    setDiscountReason("");
    setRemarks("");
    setSelectedInstallment(null);
    setInternName("");
    setCategory("");
    setFormData(null);
    setShowPaymentForm(false);
    setStudentPayments([]);
    // Reset student split
    setSplitCashAmount("");
    setSplitOnlineAmount("");
    setSplitOnlineMethod("gpay");
    setSplitGpayAccount("tsib");
    setSplitOtherAccount("");
    // Reset third party
    setTpPayerName("");
    setTpPayerContact("");
    setTpSubCategory("Workshop / Seminar");
    setTpCustomSubCategory("");
    setTpInstitution("trycode");
    setTpTransactionDate(getTodayISTDateString());
    setTpAmount("");
    setTpPaymentMethod("cash");
    setTpGpayAccount("tsib");
    setTpOtherAccount("");
    setTpRemarks("");
    setTpSplitCashAmount("");
    setTpSplitOnlineAmount("");
    setTpSplitOnlineMethod("gpay");
    setTpSplitGpayAccount("tsib");
    setTpSplitOtherAccount("");
    // Reset transfer
    setTrFromAccount("cash");
    setTrToAccount(trInstitution === "nexus" ? "nsib" : "tsib");
    setTrFromOther("");
    setTrToOther("");
    setTrAmount("");
    setTrRemarks("");
    setTrDate(getTodayISTDateString());
  };

  // Function to create WhatsApp deep link
  const createWhatsAppLink = (phoneNumber, message) => {
    // Clean phone number - remove any non-digit characters
    let cleanPhone = phoneNumber.replace(/\D/g, '');
    
    // If phone number doesn't start with country code and is 10 digits, add 91 for India
    if (!cleanPhone.startsWith('91') && cleanPhone.length === 10) {
      cleanPhone = '91' + cleanPhone;
    }
    
    // URL encode the message
    const encodedMessage = encodeURIComponent(message);
    
    // Create WhatsApp deep link
    const whatsappLink = `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
    
    console.log("WhatsApp Link Created:", whatsappLink);
    return whatsappLink;
  };

  // Function to open WhatsApp with message
  const openWhatsAppWithMessage = (phoneNumber, message) => {
    const whatsappLink = createWhatsAppLink(phoneNumber, message);
    
    // Open WhatsApp in new tab
    window.open(whatsappLink, '_blank', 'noopener,noreferrer');
    
    return true;
  };

  // Helper function to format date for display in messages
  const formatDisplayDate = (d) => {
    if (!d) return new Date().toLocaleDateString('en-GB');
    if (typeof d === 'string' && d.includes('-')) {
      const parts = d.split('T')[0].split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
    }
    return new Date(d).toLocaleDateString('en-GB');
  };

  // Function to construct WhatsApp message for student/client payment
  const constructWhatsAppMessage = (paymentDetails) => {
    const { paymentAmount, institution, category, name, projectName, balanceRemaining, paymentId, college, paymentDate, paymentMethod: pm, splitDetails: sDetails } = paymentDetails;
    
    let message = `🧾 *Payment Receipt*\n\n`;
    message += `Dear ${name},\n\n`;
    message += `Your payment has been successfully processed!\n\n`;
    message += `*Payment Details:*\n`;
    const formattedDate = formatDisplayDate(paymentDate);
    message += `📅 *Date:* ${formattedDate}\n`;
    message += `📧 *ID:* ${paymentId}\n`;
    message += `💰 *Amount Paid:* ₹${parseFloat(paymentAmount).toLocaleString('en-IN')}\n`;
    let programName = "Internship";
    if (category === "project") programName = "Project";
    else if (category === "academic internship") programName = "Academic Internship";

    if (category === "project" || category === "academic internship") {
      message += `🏫 *College:* ${college || 'N/A'}\n`;
    }
    
    message += `🏢 *Institution:* ${institution === 'trycode' ? 'TryCode' : 'Nexus'}\n`;
    message += `📋 *Program:* ${programName}\n`;
    
    if (category === "project" && projectName) {
      message += `🔧 *Project Name:* ${projectName}\n`;
    }
    
    const accountLabel = gpayAccount === "other" ? (otherAccount || "Other A/C") : gpayAccount.toUpperCase();
    let methodStr = (pm || paymentMethod) === 'cash' ? 'Cash' : (pm || paymentMethod) === 'bank' ? 'Bank Transfer' : `GPay (${accountLabel})`;
    if ((pm || paymentMethod) === "split") {
      const details = sDetails || {
        cashAmount: splitCashAmount,
        onlineAmount: splitOnlineAmount,
        onlineMethod: splitOnlineMethod,
        gpayAccount: splitGpayAccount,
        otherAccount: splitOtherAccount
      };
      const cAmt = Number(details.cashAmount || 0).toLocaleString('en-IN');
      const oAmt = Number(details.onlineAmount || 0).toLocaleString('en-IN');
      const oMethod = (details.onlineMethod || 'gpay').toUpperCase();
      const oAcc = details.onlineMethod === 'gpay' 
        ? ` (${details.gpayAccount === 'other' ? (details.otherAccount || 'Other A/C') : (details.gpayAccount || '').toUpperCase()})` 
        : '';
      methodStr = `Split (Cash: ₹${cAmt} + ${oMethod}${oAcc}: ₹${oAmt})`;
    }
    message += `💳 *Payment Method:* ${methodStr}\n`;
    message += `📊 *Balance Remaining:* ₹${Number(balanceRemaining || 0).toLocaleString('en-IN')}\n\n`;
    message += `Thank you for your payment! 🎊\n`;
    
    return message;
  };

  // Function to construct WhatsApp message for Third-Party / Direct Income
  const constructThirdPartyWhatsAppMessage = ({
    payerName,
    subCategory,
    amount,
    institution,
    paymentMethod,
    gpayAccount,
    otherAccount,
    transactionDate,
    remarks,
    splitDetails
  }) => {
    let message = `🧾 *Payment / Income Receipt*\n\n`;
    message += `Dear *${payerName}*,\n\n`;
    message += `Your payment has been successfully recorded!\n\n`;
    message += `*Transaction Details:*\n`;
    const formattedDate = formatDisplayDate(transactionDate);
    message += `📅 *Date:* ${formattedDate}\n`;
    message += `💰 *Amount Paid:* ₹${parseFloat(amount).toLocaleString('en-IN')}\n`;
    message += `🏷️ *Category / Purpose:* ${subCategory || 'Direct Income'}\n`;
    message += `🏢 *Institution:* ${institution === 'trycode' ? 'TryCode' : 'Nexus'}\n`;
    const accountLabel = gpayAccount === "other" ? (otherAccount || "Other A/C") : (gpayAccount || "").toUpperCase();
    let methodStr = paymentMethod === 'cash' 
      ? 'Cash' 
      : paymentMethod === 'bank' 
        ? `Bank Transfer (${accountLabel || (institution === 'nexus' ? 'NSIB' : 'TSIB')})` 
        : `GPay (${accountLabel})`;
    if (paymentMethod === "split" && splitDetails) {
      const cAmt = Number(splitDetails.cashAmount || 0).toLocaleString('en-IN');
      const oAmt = Number(splitDetails.onlineAmount || 0).toLocaleString('en-IN');
      const oMethod = (splitDetails.onlineMethod || 'gpay').toUpperCase();
      const oAcc = (splitDetails.gpayAccount ? ` (${splitDetails.gpayAccount === 'other' ? (splitDetails.otherAccount || 'Other A/C') : splitDetails.gpayAccount.toUpperCase()})` : '');
      methodStr = `Split (Cash: ₹${cAmt} + ${oMethod}${oAcc}: ₹${oAmt})`;
    }
    message += `💳 *Payment Method:* ${methodStr}\n`;
    if (remarks) {
      message += `📝 *Remarks:* ${remarks}\n`;
    }
    message += `\nThank you for your payment! 🎊\n`;
    return message;
  };

  const getDisplayTime = (payment) => getPaymentDisplayTime(payment);

  // Get phone number based on type and selected member
  const getPhoneNumber = () => {
    if (type !== "project") {
      return formData?.phone || formData?.studentPhone || "";
    } else if (type === "project" && selectedMember) {
      const member = groupMembers.find(member => 
        member._id === selectedMember || 
        member.regNumber === selectedMember ||
        member.name === selectedMember
      );
      return member?.phone || "";
    }
    return "";
  };

  // Get recipient name for WhatsApp
  const getRecipientName = () => {
    if (type !== "project") {
      return formData?.studentName || formData?.name || internName || "Student";
    } else if (type === "project" && selectedMember) {
      const member = groupMembers.find(member => 
        member._id === selectedMember || 
        member.regNumber === selectedMember ||
        member.name === selectedMember
      );
      return member?.name || selectedMember || "Member";
    }
    return "Student";
  };

  // Get project name if available
  const getProjectName = () => {
    return formData?.projectName || "";
  };

  // Get college name
  const getCollege = () => {
    return formData?.college || "";
  };

  // Handle ID input change
  const handleIdChange = (e) => {
    setId(e.target.value.toUpperCase());
    if (error) setError("");
  };

  // Handle Enter key press in ID field
  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleSearch = async (searchId = null) => {
    const activeId = searchId || id;
    setSearchAttempted(true);
    setError("");
    
    if (!activeId || !activeId.trim()) {
      setError("Please enter an ID or phone number to search");
      return;
    }

    if (activeId.trim().length < 3) {
      setError("Please enter at least 3 characters to search");
      return;
    }

    setLoading(true);
    setSuccess("");

    try {
      const cleanedInput = activeId.trim().replace(/\s+/g, "");
      console.log("Searching for ID:", cleanedInput);
      const response = await api.get(`/registrations/names?id=${cleanedInput}`);
      
      const data = response.data.data;

      if (!data || data.length === 0) {
        setError("No data found for this ID");
        setLoading(false);
        return;
      }

      const formData = data[0];
      console.log("Form Data:", formData);
      
      // Store complete form data
      setFormData(formData);

      // Use category directly from the model
      const detectedType = formData.category;
      
      setType(detectedType);
      const inst = formData.institution || "";
      setInstitution(inst);
      setGpayAccount(inst.toLowerCase() === "nexus" ? "nsib" : "tsib");
      setCategory(formData.category || "");
      
      // Set group members for projects
      if (detectedType === "project" && formData.groupMembers && formData.groupMembers.length > 0) {
        const members = formData.groupMembers.map(member => ({
          ...member,
          phone: member.phone || ""
        }));
        setGroupMembers(members);
        // Set first member as default selected
        const firstMember = members[0];
        setSelectedMember(firstMember._id || firstMember.regNumber || firstMember.name);
      } else {
        setGroupMembers([]);
      }

      // Set intern name for non-project types
      if (detectedType !== "project") {
        setInternName(formData.studentName || formData.name || "");
      }

      // Set amounts
      setTotalAmount(formData.fees || 0);
      setBalance(formData.balance ?? formData.paymentInfo?.balance ?? formData.fees ?? 0);

      console.log("Set state - Type:", detectedType, "College:", formData.college, "Balance:", formData.paymentInfo?.balance);

      // Show payment form after successful search
      setShowPaymentForm(true);

    } catch (err) {
      console.error("Search error:", err);
      setError(err.response?.data?.message || "Failed to fetch data. Please check the ID and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialStudentId) {
      setId(initialStudentId);
      handleSearch(initialStudentId);
    }
  }, [initialStudentId]);

  useEffect(() => {
    const fetchInstallments = async () => {
      const studentId = formData?.formId || id;
      if (!studentId || !showPaymentForm) return;
      try {
        const response = await api.get('/payment');
        if (response.data.success) {
          const filtered = (response.data.data || []).filter(
            p => p.formId === studentId || p.groupNo === studentId
          ).sort((a, b) => {
            const dateA = new Date(a.paymentDate).toISOString().slice(0, 10);
            const dateB = new Date(b.paymentDate).toISOString().slice(0, 10);
            if (dateB !== dateA) return dateB.localeCompare(dateA);
            const timeA = new Date(a.createdAt || a.addedDate || a.paymentDate).getTime();
            const timeB = new Date(b.createdAt || b.addedDate || b.paymentDate).getTime();
            return timeB - timeA;
          });
          setStudentPayments(filtered);
          
          // Dynamically recalculate balance based on actual payments to fix any DB inconsistencies
          if (formData?.fees) {
            const totalPaid = filtered.reduce((sum, p) => sum + (p.paidAmount || 0), 0);
            const totalDiscount = filtered.reduce((sum, p) => sum + (p.discount || 0), 0);
            setBalance(Math.max(formData.fees - totalPaid - totalDiscount, 0));
          }
        }
      } catch (err) {
        console.error("Error fetching installments in modal:", err);
      }
    };
    fetchInstallments();
  }, [formData, showPaymentForm, id]);

  // Handle payment amount change
  const handleAmountChange = (e) => {
    const amount = e.target.value;
    setPayingAmount(amount);

    if (amount > balance) {
      setError("Paying amount cannot exceed balance");
    } else {
      setError("");
    }
  };

  // Handle form submission with WhatsApp integration
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const isSplit = paymentMethod === "split";
    const finalPayingAmount = isSplit
      ? (parseFloat(splitCashAmount || 0) + parseFloat(splitOnlineAmount || 0))
      : parseFloat(payingAmount || 0);

    if (!finalPayingAmount || finalPayingAmount <= 0) {
      alert(isSplit ? "Please enter valid Cash and Online amounts" : "Please enter a valid payment amount");
      return;
    }

    if (isSplit) {
      if (!splitCashAmount || parseFloat(splitCashAmount) <= 0) {
        alert("Please enter a valid Cash amount greater than 0");
        return;
      }
      if (!splitOnlineAmount || parseFloat(splitOnlineAmount) <= 0) {
        alert("Please enter a valid Online/GPay amount greater than 0");
        return;
      }
      if (splitOnlineMethod === "gpay" && splitGpayAccount === "other" && !splitOtherAccount.trim()) {
        alert("Please specify the account name for 'Other' payment");
        return;
      }
    } else {
      if (paymentMethod === "gpay" && gpayAccount === "other" && !otherAccount.trim()) {
        alert("Please specify the account name for 'Other' payment");
        return;
      }
    }

    const discountVal = parseFloat(discount || 0);
    if (discountVal > 0 && !discountReason.trim()) {
      alert("Discount reason is mandatory when discount is applied");
      return;
    }

    if (finalPayingAmount + discountVal > balance) {
      alert("Paying amount + discount cannot exceed the remaining balance");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const paymentData = {
        id: formData?.formId || id,
        type: type,
        paidAmount: finalPayingAmount,
        paymentMethod: (paymentMethod === "nsib" || paymentMethod === "tsib" || paymentMethod === "bank") ? "bank" : paymentMethod,
        gpayAccount: (paymentMethod === "nsib") ? "nsib" : (paymentMethod === "tsib") ? "tsib" : ((paymentMethod === "gpay" || paymentMethod === "bank") ? gpayAccount : ""),
        otherAccount: (paymentMethod === "gpay" || paymentMethod === "bank") && gpayAccount === "other" ? otherAccount.trim() : "",
        ...(isSplit && {
          splitDetails: {
            cashAmount: parseFloat(splitCashAmount),
            onlineAmount: parseFloat(splitOnlineAmount),
            onlineMethod: (splitOnlineMethod === "nsib" || splitOnlineMethod === "tsib") ? "bank" : splitOnlineMethod,
            gpayAccount: splitOnlineMethod === "nsib" ? "nsib" : (splitOnlineMethod === "tsib" ? "tsib" : (splitOnlineMethod === "gpay" ? splitGpayAccount : "")),
            otherAccount: splitOnlineMethod === "gpay" && splitGpayAccount === "other" ? splitOtherAccount.trim() : "",
          }
        }),
        discount: discountVal,
        discountReason: discountReason,
        remarks: remarks,
        category: category,
        institution: institution,
        memberName: getRecipientName(),
        formId: formData?.formId || id,
        ...(type === "project" && { 
          groupMember: selectedMember 
        }),
        ...(type === "internship" && { 
          internName: internName 
        }),
        staffemail: currentUser.email || staffData?.email || "",
        staffname: currentUser.name || staffData?.name || "",
        paymentDate: studentPaymentDate,
      };

      console.log("Submitting payment:", paymentData);
      const response = await api.post("/payment", paymentData);
      
      if (response.status === 201) {
        // Update balance from backend response
        const updatedBalance = response.data.registrationPaymentInfo?.balance ?? (balance - finalPayingAmount - discountVal);
        setBalance(Math.round(updatedBalance));

        // Send WhatsApp notification after successful payment
        const phoneNumber = getPhoneNumber();
        const recipientName = getRecipientName();
        const projectName = getProjectName();
        const college = getCollege();
        
        if (phoneNumber && phoneNumber.length >= 10) {
          const paymentDetails = {
            paymentAmount: finalPayingAmount,
            institution: institution,
            category: category,
            name: recipientName,
            projectName: projectName,
            balanceRemaining: updatedBalance,
            paymentId: formData?.formId || id,
            college: college,
            paymentDate: studentPaymentDate,
            paymentMethod: paymentMethod,
            splitDetails: isSplit ? {
              cashAmount: parseFloat(splitCashAmount),
              onlineAmount: parseFloat(splitOnlineAmount),
              onlineMethod: splitOnlineMethod,
              gpayAccount: splitGpayAccount,
              otherAccount: splitOtherAccount
            } : null,
          };
          
          const whatsappMessage = constructWhatsAppMessage(paymentDetails);
          
          // Open WhatsApp with the message
          const whatsappOpened = openWhatsAppWithMessage(phoneNumber, whatsappMessage);
          
          if (whatsappOpened) {
            console.log("WhatsApp opened successfully with message");
            // Show success message with WhatsApp info
            alert(`Payment of ₹${finalPayingAmount.toLocaleString('en-IN')} processed successfully!\n\nWhatsApp has been opened with the payment receipt. Please click send to deliver the message to ${recipientName}.`);
          } else {
            console.warn("Payment successful but WhatsApp failed to open");
            alert(`Payment of ₹${finalPayingAmount.toLocaleString('en-IN')} processed successfully!\n\nNote: Could not open WhatsApp automatically.`);
          }
        } else {
          console.warn("No valid phone number found for WhatsApp");
          alert(`Payment of ₹${finalPayingAmount.toLocaleString('en-IN')} processed successfully!\n\nNote: No phone number available for WhatsApp notification.`);
        }

        // Clear the payment amount input after successful payment
        setPayingAmount("");
        window.dispatchEvent(new CustomEvent("payment-updated"));
        window.dispatchEvent(new CustomEvent("cashflow-updated"));
        if (onSuccess) {
          onSuccess();
        }
        
      } else {
        alert(response.data.message || "Failed to update payment");
      }
    } catch (err) {
      console.error("Payment error:", err);
      alert(err.response?.data?.message || "Failed to process payment");
    } finally {
      setLoading(false);
    }
  };

  // Handle Third-Party / Direct Income submission
  const handleThirdPartySubmit = async (e) => {
    e.preventDefault();

    if (!tpPayerName.trim()) {
      alert("Please enter the payer or organization name");
      return;
    }

    const isTpSplit = tpPaymentMethod === "split";
    const finalTpAmount = isTpSplit
      ? (parseFloat(tpSplitCashAmount || 0) + parseFloat(tpSplitOnlineAmount || 0))
      : parseFloat(tpAmount || 0);

    if (!finalTpAmount || finalTpAmount <= 0) {
      alert(isTpSplit ? "Please enter valid Cash and Online amounts" : "Please enter a valid amount greater than 0");
      return;
    }

    if (isTpSplit) {
      if (!tpSplitCashAmount || parseFloat(tpSplitCashAmount) <= 0) {
        alert("Please enter a valid Cash amount greater than 0");
        return;
      }
      if (!tpSplitOnlineAmount || parseFloat(tpSplitOnlineAmount) <= 0) {
        alert("Please enter a valid Online/GPay amount greater than 0");
        return;
      }
      if (tpSplitOnlineMethod === "gpay" && tpSplitGpayAccount === "other" && !tpSplitOtherAccount.trim()) {
        alert("Please specify the account name for 'Other' payment");
        return;
      }
    } else {
      if ((tpPaymentMethod === "gpay" && tpGpayAccount === "other") || tpPaymentMethod === "bank_other") {
        if (!tpOtherAccount.trim()) {
          alert("Please specify the account name for 'Other' payment");
          return;
        }
      }
    }

    const cleanedPhone = tpPayerContact.replace(/\D/g, "");
    if (cleanedPhone && cleanedPhone.length !== 10) {
      alert("Please enter a valid 10-digit phone number (or leave it empty)");
      return;
    }

    if (tpSubCategory === "Other" && !tpCustomSubCategory.trim()) {
      alert("Please enter the custom category / source name");
      return;
    }

    const resolvedSubCategory = tpSubCategory === "Other" 
      ? tpCustomSubCategory.trim() 
      : tpSubCategory;

    setLoading(true);
    setError("");

    try {
      const resolvedPaymentMethod = (tpPaymentMethod === "nsib" || tpPaymentMethod === "tsib" || tpPaymentMethod === "bank_other" || tpPaymentMethod === "bank") 
        ? "bank" 
        : tpPaymentMethod;
      const resolvedGpayAccount = (tpPaymentMethod === "nsib") 
        ? "nsib" 
        : (tpPaymentMethod === "tsib") 
          ? "tsib" 
          : (tpPaymentMethod === "bank_other")
            ? "other"
            : (tpPaymentMethod === "gpay" ? tpGpayAccount : "");
      const resolvedOtherAccount = (tpPaymentMethod === "bank_other" || (tpPaymentMethod === "gpay" && tpGpayAccount === "other")) 
        ? tpOtherAccount.trim() 
        : "";

      const payload = {
        category: "third_party",
        payerName: tpPayerName.trim(),
        memberName: tpPayerName.trim(),
        memberEmail: cleanedPhone,
        payerContact: cleanedPhone,
        subCategory: resolvedSubCategory,
        institution: tpInstitution,
        paidAmount: finalTpAmount,
        paymentMethod: resolvedPaymentMethod,
        gpayAccount: resolvedGpayAccount,
        otherAccount: resolvedOtherAccount,
        ...(isTpSplit && {
          splitDetails: {
            cashAmount: parseFloat(tpSplitCashAmount),
            onlineAmount: parseFloat(tpSplitOnlineAmount),
            onlineMethod: (tpSplitOnlineMethod === "nsib" || tpSplitOnlineMethod === "tsib") ? "bank" : tpSplitOnlineMethod,
            gpayAccount: tpSplitOnlineMethod === "nsib" ? "nsib" : (tpSplitOnlineMethod === "tsib" ? "tsib" : (tpSplitOnlineMethod === "gpay" ? tpSplitGpayAccount : "")),
            otherAccount: tpSplitOnlineMethod === "gpay" && tpSplitGpayAccount === "other" ? tpSplitOtherAccount.trim() : "",
          }
        }),
        remarks: tpRemarks.trim(),
        staffemail: currentUser?.email || staffData?.email || "",
        staffname: currentUser?.name || staffData?.name || "",
        paymentDate: tpTransactionDate,
      };

      const response = await api.post("/payment", payload);
      if (response.status === 201) {
        if (cleanedPhone && cleanedPhone.length === 10) {
          const tpMsg = constructThirdPartyWhatsAppMessage({
            payerName: tpPayerName.trim(),
            subCategory: resolvedSubCategory,
            amount: finalTpAmount,
            institution: tpInstitution,
            paymentMethod: tpPaymentMethod,
            gpayAccount: tpGpayAccount,
            otherAccount: tpOtherAccount,
            transactionDate: tpTransactionDate,
            remarks: tpRemarks.trim(),
            splitDetails: isTpSplit ? {
              cashAmount: parseFloat(tpSplitCashAmount),
              onlineAmount: parseFloat(tpSplitOnlineAmount),
              onlineMethod: tpSplitOnlineMethod,
              gpayAccount: tpSplitGpayAccount,
              otherAccount: tpSplitOtherAccount
            } : null,
          });
          const whatsappOpened = openWhatsAppWithMessage(cleanedPhone, tpMsg);
          if (whatsappOpened) {
            alert(`Income of ₹${finalTpAmount.toLocaleString('en-IN')} from ${tpPayerName} recorded successfully!\n\nWhatsApp has been opened with the payment receipt. Please click send to deliver to ${tpPayerName}.`);
          } else {
            alert(`Income of ₹${finalTpAmount.toLocaleString('en-IN')} from ${tpPayerName} recorded successfully!\n\nNote: Could not open WhatsApp automatically.`);
          }
        } else {
          alert(`Income of ₹${finalTpAmount.toLocaleString('en-IN')} from ${tpPayerName} recorded successfully!`);
        }
        resetForm();
        window.dispatchEvent(new CustomEvent("payment-updated"));
        window.dispatchEvent(new CustomEvent("cashflow-updated"));
        if (onSuccess) {
          onSuccess();
        }
      } else {
        alert(response.data?.message || "Failed to record income");
      }
    } catch (err) {
      console.error("Third party income submission error:", err);
      alert(err.response?.data?.message || "Failed to record income");
    } finally {
      setLoading(false);
    }
  };

  // Handle Account Transfer Submit
  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!trAmount || parseFloat(trAmount) <= 0) {
      alert("Please enter a valid transfer amount greater than 0");
      return;
    }
    if (trFromAccount === trToAccount) {
      alert("Source account and destination account cannot be the same");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        transferDate: trDate,
        institution: trInstitution,
        fromAccount: trFromAccount,
        toAccount: trToAccount,
        fromOtherDetails: trFromOther.trim(),
        toOtherDetails: trToOther.trim(),
        amount: parseFloat(trAmount),
        remarks: trRemarks.trim(),
      };

      const response = await api.post("/transfers", payload);
      if (response.data?.success) {
        alert(`Account Transfer of ₹${parseFloat(trAmount).toLocaleString('en-IN')} recorded successfully!`);
        resetForm();
        fetchRecentTransfers();
        window.dispatchEvent(new CustomEvent("payment-updated"));
        window.dispatchEvent(new CustomEvent("cashflow-updated"));
        if (onSuccess) {
          onSuccess();
        }
      } else {
        alert(response.data?.message || "Failed to record transfer");
      }
    } catch (err) {
      console.error("Transfer submission error:", err);
      alert(err.response?.data?.message || "Failed to record transfer");
    } finally {
      setLoading(false);
    }
  };

  // Handle cancel
  const handleCancel = () => {
    resetForm();
    setId("");
    setError("");
    setSuccess("");
    setSearchAttempted(false);
    if (initialStudentId && onSuccess) {
      onSuccess();
    }
  };

  // Debug: Log when type changes
  React.useEffect(() => {
    console.log("Current type:", type);
    console.log("Current formData:", formData);
  }, [type, formData]);

  return (
    <Form onSubmit={entryMode === "third_party" ? handleThirdPartySubmit : (entryMode === "transfer" ? handleTransferSubmit : handleSubmit)} className="p-3">
      {/* Entry Mode Switcher (Only when not opened directly for a specific student) */}
      {!initialStudentId && (
        <div
          className="d-flex p-1 mb-4 rounded-3 gap-1 shadow-sm"
          style={{
            maxWidth: '680px',
            background: isLight ? '#f1f5f9' : 'rgba(15, 23, 42, 0.8)',
            border: isLight ? '1px solid #cbd5e1' : '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <Button
            type="button"
            size="sm"
            className="flex-fill rounded-2 text-nowrap py-2 fw-semibold d-flex align-items-center justify-content-center gap-1.5 border-0 transition-all"
            style={{
              background: entryMode === 'student'
                ? 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'
                : 'transparent',
              color: entryMode === 'student'
                ? '#ffffff'
                : (isLight ? '#334155' : '#cbd5e1'),
              boxShadow: entryMode === 'student' ? '0 2px 8px rgba(37, 99, 235, 0.35)' : 'none',
              fontSize: '0.84rem',
            }}
            onClick={() => {
              setEntryMode('student');
              setError('');
            }}
          >
            <i className={`bi bi-mortarboard-fill ${entryMode === 'student' ? 'text-white' : 'text-primary'}`}></i>
            <span>Student / Client Payment</span>
          </Button>

          <Button
            type="button"
            size="sm"
            className="flex-fill rounded-2 text-nowrap py-2 fw-semibold d-flex align-items-center justify-content-center gap-1.5 border-0 transition-all"
            style={{
              background: entryMode === 'third_party'
                ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                : 'transparent',
              color: entryMode === 'third_party'
                ? '#ffffff'
                : (isLight ? '#334155' : '#cbd5e1'),
              boxShadow: entryMode === 'third_party' ? '0 2px 8px rgba(5, 150, 105, 0.35)' : 'none',
              fontSize: '0.84rem',
            }}
            onClick={() => {
              setEntryMode('third_party');
              setError('');
            }}
          >
            <i className={`bi bi-building-fill ${entryMode === 'third_party' ? 'text-white' : 'text-success'}`}></i>
            <span>Third-Party / Direct Income</span>
          </Button>

          <Button
            type="button"
            size="sm"
            className="flex-fill rounded-2 text-nowrap py-2 fw-semibold d-flex align-items-center justify-content-center gap-1.5 border-0 transition-all"
            style={{
              background: entryMode === 'transfer'
                ? 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)'
                : 'transparent',
              color: entryMode === 'transfer'
                ? '#ffffff'
                : (isLight ? '#334155' : '#cbd5e1'),
              boxShadow: entryMode === 'transfer' ? '0 2px 8px rgba(8, 145, 178, 0.35)' : 'none',
              fontSize: '0.84rem',
            }}
            onClick={() => {
              setEntryMode('transfer');
              setError('');
            }}
          >
            <i className={`bi bi-arrow-left-right ${entryMode === 'transfer' ? 'text-white' : 'text-info'}`}></i>
            <span>Account Transfer</span>
          </Button>
        </div>
      )}

      {/* THIRD-PARTY / DIRECT INCOME FORM */}
      {entryMode === "third_party" && (
        <div className="third-party-form">
          <div className="p-3 mb-3 rounded border border-secondary" style={{ background: "rgba(255,255,255,0.03)" }}>
            <h6 className="text-info fw-bold mb-3" style={{ fontSize: "0.85rem", letterSpacing: "0.5px" }}>
              <i className="bi bi-building me-2"></i>Third-Party / Direct Income Details
            </h6>

            <Row className="g-3">
              {/* Payer / Organization Name */}
              <Col xs={12} md={7}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Payer / Organization Name <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. MES College, Tech Corp, Sponsor Name"
                    value={tpPayerName}
                    onChange={(e) => setTpPayerName(e.target.value)}
                    disabled={loading}
                    required
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  />
                </Form.Group>
              </Col>

              {/* Contact Phone Number */}
              <Col xs={12} md={5}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Contact Phone Number <small className="text-muted fw-normal">(Optional)</small>
                  </Form.Label>
                  <Form.Control
                    type="tel"
                    placeholder="10-digit phone number"
                    maxLength={10}
                    value={tpPayerContact}
                    onChange={(e) => {
                      const numericVal = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setTpPayerContact(numericVal);
                    }}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  />
                  {tpPayerContact && tpPayerContact.length > 0 && tpPayerContact.length < 10 && (
                    <Form.Text className="text-warning small d-block mt-1" style={{ fontSize: "0.72rem" }}>
                      <i className="bi bi-exclamation-circle me-1"></i>
                      {10 - tpPayerContact.length} digits remaining (must be 10 digits)
                    </Form.Text>
                  )}
                  {tpPayerContact && tpPayerContact.length === 10 && (
                    <Form.Text className="text-success small d-block mt-1" style={{ fontSize: "0.72rem" }}>
                      <i className="bi bi-check-circle me-1"></i>Valid 10-digit phone number
                    </Form.Text>
                  )}
                </Form.Group>
              </Col>

              {/* Income Source / SubCategory */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Income Category / Source
                  </Form.Label>
                  <Form.Select
                    value={tpSubCategory}
                    onChange={(e) => setTpSubCategory(e.target.value)}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  >
                    <option value="Workshop / Seminar">Workshop / Seminar</option>
                    <option value="Consultancy / Tech Service">Consultancy / Tech Service</option>
                    <option value="Sponsorship">Sponsorship</option>
                    <option value="Direct Client Service">Direct Client Service</option>
                    <option value="Miscellaneous Income">Miscellaneous Income</option>
                    <option value="Other">Other / Custom Category...</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Custom Category Input if "Other" */}
              {tpSubCategory === "Other" && (
                <Col xs={12}>
                  <Form.Group>
                    <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                      Custom Category Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. Incubation Grant, Lab Equipment Sale, Event Registration"
                      value={tpCustomSubCategory}
                      onChange={(e) => setTpCustomSubCategory(e.target.value)}
                      disabled={loading}
                      required
                      style={{
                        background: "var(--input-bg)",
                        border: "1px solid var(--input-border)",
                        color: "var(--text-primary)",
                        borderRadius: "10px",
                      }}
                    />
                  </Form.Group>
                </Col>
              )}

              {/* Institution */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Institution <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={tpInstitution}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTpInstitution(val);
                      setTpGpayAccount(val === "nexus" ? "nsib" : "tsib");
                    }}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  >
                    <option value="trycode">Trycode</option>
                    <option value="nexus">Nexus</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Amount Received */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Amount Received (₹) <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="number"
                    placeholder="0"
                    min="1"
                    value={tpPaymentMethod === "split" 
                      ? ((parseFloat(tpSplitCashAmount || 0) + parseFloat(tpSplitOnlineAmount || 0)) || "")
                      : tpAmount}
                    onChange={(e) => setTpAmount(e.target.value)}
                    onWheel={(e) => e.target.blur()}
                    disabled={loading || tpPaymentMethod === "split"}
                    required={tpPaymentMethod !== "split"}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                      fontSize: "1.1rem",
                      fontWeight: "bold",
                    }}
                  />
                  {tpPaymentMethod === "split" && (
                    <Form.Text className="text-info small" style={{ fontSize: "0.72rem" }}>
                      <i className="bi bi-info-circle me-1"></i>Auto-calculated from Split Breakdown below
                    </Form.Text>
                  )}
                </Form.Group>
              </Col>

              {/* Transaction Date */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    <i className="bi bi-calendar-event me-1 text-info"></i>Transaction Date <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    type="date"
                    value={tpTransactionDate}
                    max={getTodayISTDateString()}
                    onChange={(e) => setTpTransactionDate(e.target.value)}
                    disabled={loading}
                    required
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                      padding: "8px 12px"
                    }}
                  />
                  <Form.Text className="text-muted small" style={{ fontSize: "0.7rem" }}>
                    Actual date when income was received
                  </Form.Text>
                </Form.Group>
              </Col>

              {/* Transaction Adding Date (System Entry Date) */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    <i className="bi bi-clock-history me-1 text-warning"></i>Transaction Adding Date <small className="text-muted fw-normal">(Auto Recorded)</small>
                  </Form.Label>
                  <div
                    className="d-flex align-items-center justify-content-between px-3"
                    style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                      height: "42px",
                      fontSize: "0.85rem"
                    }}
                  >
                    <span>{new Date().toLocaleDateString('en-GB')}</span>
                    <Badge bg="secondary" style={{ fontSize: '0.65rem' }}>System Today</Badge>
                  </div>
                  <Form.Text className="text-muted small" style={{ fontSize: "0.7rem" }}>
                    Current date & time when record is entered into system
                  </Form.Text>
                </Form.Group>
              </Col>

              {/* Payment Method */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Payment Method <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Select
                    value={tpPaymentMethod}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTpPaymentMethod(val);
                      if (val === "nsib") setTpGpayAccount("nsib");
                      else if (val === "tsib") setTpGpayAccount("tsib");
                    }}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  >
                    <option value="cash">Cash</option>
                    <option value="gpay">GPay / Online</option>
                    {tpInstitution === "nexus" ? (
                      <>
                        <option value="nsib">NSIB (Nexus Bank Transfer)</option>
                        <option value="tsib">TSIB (TryCode Bank Transfer)</option>
                      </>
                    ) : (
                      <>
                        <option value="tsib">TSIB (TryCode Bank Transfer)</option>
                        <option value="nsib">NSIB (Nexus Bank Transfer)</option>
                      </>
                    )}
                    <option value="bank_other">Other Bank Account</option>
                    <option value="split">Split (Cash + Online / GPay)</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* GPay Account conditional for single payment */}
              {tpPaymentMethod === "gpay" && (
                <Col xs={12} sm={6}>
                  <Form.Group>
                    <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                      GPay Account <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Select
                      value={tpGpayAccount}
                      onChange={(e) => setTpGpayAccount(e.target.value)}
                      disabled={loading}
                      style={{
                        background: "var(--input-bg)",
                        border: "1px solid var(--input-border)",
                        color: "var(--text-primary)",
                        borderRadius: "10px",
                      }}
                    >
                      {tpInstitution === "nexus" ? (
                        <>
                          <option value="nsib">Nexus South Indian Bank (NSIB)</option>
                          <option value="tsib">Trycode South Indian Bank (TSIB)</option>
                          <option value="other">Other Account</option>
                        </>
                      ) : (
                        <>
                          <option value="tsib">Trycode South Indian Bank (TSIB)</option>
                          <option value="nsib">Nexus South Indian Bank (NSIB)</option>
                          <option value="other">Other Account</option>
                        </>
                      )}
                    </Form.Select>
                  </Form.Group>
                </Col>
              )}

              {/* Other Account Name for single GPay or Other Bank */}
              {((tpPaymentMethod === "gpay" && tpGpayAccount === "other") || tpPaymentMethod === "bank_other") && (
                <Col xs={12} sm={6}>
                  <Form.Group>
                    <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                      Specify Other Bank / Account <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Enter bank / account name"
                      value={tpOtherAccount}
                      onChange={(e) => setTpOtherAccount(e.target.value)}
                      disabled={loading}
                      required
                      style={{
                        background: "var(--input-bg)",
                        border: "1px solid var(--input-border)",
                        color: "var(--text-primary)",
                        borderRadius: "10px",
                      }}
                    />
                  </Form.Group>
                </Col>
              )}

              {/* Third-Party Split Payment Breakdown */}
              {tpPaymentMethod === "split" && (
                <Col xs={12}>
                  <div
                    className="p-3 rounded-3 border"
                    style={{
                      background: "rgba(124, 58, 237, 0.06)",
                      borderColor: "rgba(124, 58, 237, 0.3)"
                    }}
                  >
                    <div className="d-flex align-items-center mb-2">
                      <i className="bi bi-pie-chart-fill text-warning me-2 fs-6"></i>
                      <strong className="text-warning small">Split Payment Breakdown</strong>
                    </div>
                    <Row className="g-3">
                      <Col xs={12} sm={6}>
                        <Form.Group>
                          <Form.Label className="small fw-bold" style={{ color: "var(--text-primary)" }}>
                            Cash Amount (₹) <span className="text-danger">*</span>
                          </Form.Label>
                          <Form.Control
                            type="number"
                            placeholder="0"
                            min="1"
                            value={tpSplitCashAmount}
                            onChange={(e) => setTpSplitCashAmount(e.target.value)}
                            onWheel={(e) => e.target.blur()}
                            disabled={loading}
                            required
                            style={{
                              background: "var(--input-bg)",
                              border: "1px solid var(--input-border)",
                              color: "var(--text-primary)",
                              borderRadius: "10px",
                              fontWeight: "bold"
                            }}
                          />
                        </Form.Group>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Form.Group>
                          <Form.Label className="small fw-bold" style={{ color: "var(--text-primary)" }}>
                            Online / Digital Amount (₹) <span className="text-danger">*</span>
                          </Form.Label>
                          <Form.Control
                            type="number"
                            placeholder="0"
                            min="1"
                            value={tpSplitOnlineAmount}
                            onChange={(e) => setTpSplitOnlineAmount(e.target.value)}
                            onWheel={(e) => e.target.blur()}
                            disabled={loading}
                            required
                            style={{
                              background: "var(--input-bg)",
                              border: "1px solid var(--input-border)",
                              color: "var(--text-primary)",
                              borderRadius: "10px",
                              fontWeight: "bold"
                            }}
                          />
                        </Form.Group>
                      </Col>
                      <Col xs={12} sm={6}>
                        <Form.Group>
                          <Form.Label className="small fw-bold" style={{ color: "var(--text-primary)" }}>
                            Online Payment Mode <span className="text-danger">*</span>
                          </Form.Label>
                          <Form.Select
                            size="sm"
                            value={tpSplitOnlineMethod}
                            onChange={(e) => setTpSplitOnlineMethod(e.target.value)}
                            disabled={loading}
                            style={{
                              background: "var(--input-bg)",
                              border: "1px solid var(--input-border)",
                              color: "var(--text-primary)",
                              borderRadius: "10px"
                            }}
                          >
                            <option value="gpay">GPay / UPI</option>
                            {tpInstitution === "nexus" ? (
                              <>
                                <option value="nsib">NSIB (Nexus Bank Transfer)</option>
                                <option value="tsib">TSIB (TryCode Bank Transfer)</option>
                              </>
                            ) : (
                              <>
                                <option value="tsib">TSIB (TryCode Bank Transfer)</option>
                                <option value="nsib">NSIB (Nexus Bank Transfer)</option>
                              </>
                            )}
                          </Form.Select>
                        </Form.Group>
                      </Col>
                      {tpSplitOnlineMethod === "gpay" && (
                        <Col xs={12} sm={6}>
                          <Form.Group>
                            <Form.Label className="small fw-bold" style={{ color: "var(--text-primary)" }}>
                              Receiving GPay Account <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Select
                              size="sm"
                              value={tpSplitGpayAccount}
                              onChange={(e) => setTpSplitGpayAccount(e.target.value)}
                              disabled={loading}
                              style={{
                                background: "var(--input-bg)",
                                border: "1px solid var(--input-border)",
                                color: "var(--text-primary)",
                                borderRadius: "10px"
                              }}
                            >
                              {tpInstitution === "nexus" ? (
                                <>
                                  <option value="nsib">Nexus South Indian Bank (NSIB)</option>
                                  <option value="tsib">Trycode South Indian Bank (TSIB)</option>
                                  <option value="other">Other Account</option>
                                </>
                              ) : (
                                <>
                                  <option value="tsib">Trycode South Indian Bank (TSIB)</option>
                                  <option value="nsib">Nexus South Indian Bank (NSIB)</option>
                                  <option value="other">Other Account</option>
                                </>
                              )}
                            </Form.Select>
                          </Form.Group>
                        </Col>
                      )}
                      {tpSplitOnlineMethod === "gpay" && tpSplitGpayAccount === "other" && (
                        <Col xs={12}>
                          <Form.Group>
                            <Form.Label className="small fw-bold" style={{ color: "var(--text-primary)" }}>
                              Specify Other Account <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                              type="text"
                              placeholder="Enter account name"
                              value={tpSplitOtherAccount}
                              onChange={(e) => setTpSplitOtherAccount(e.target.value)}
                              disabled={loading}
                              required
                              style={{
                                background: "var(--input-bg)",
                                border: "1px solid var(--input-border)",
                                color: "var(--text-primary)",
                                borderRadius: "10px"
                              }}
                            />
                          </Form.Group>
                        </Col>
                      )}
                    </Row>
                    <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top border-secondary">
                      <span className="small text-muted">Total Combined Income:</span>
                      <span className="fw-bold text-success fs-6">
                        ₹{(parseFloat(tpSplitCashAmount || 0) + parseFloat(tpSplitOnlineAmount || 0)).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </Col>
              )}

              {/* Remarks / Description */}
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Remarks / Description <small className="text-muted fw-normal">(Optional)</small>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    placeholder="e.g. Received for 2-day hands-on workshop session"
                    value={tpRemarks}
                    onChange={(e) => setTpRemarks(e.target.value)}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  />
                </Form.Group>
              </Col>
            </Row>
          </div>

          {/* Third Party Action Buttons */}
          <div className="d-flex gap-2 mb-2">
            <Button
              variant="primary"
              type="submit"
              className="buttons py-2 flex-grow-1"
              disabled={loading || !tpPayerName.trim() || !tpAmount || parseFloat(tpAmount) <= 0}
            >
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Recording Income...
                </>
              ) : (
                <>
                  <i className="bi bi-check-circle me-1.5"></i>
                  Record Income
                </>
              )}
            </Button>
            <Button
              variant="outline-secondary"
              onClick={handleCancel}
              disabled={loading}
              className="py-2 px-4"
              style={{ borderRadius: "12px" }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* ACCOUNT TRANSFER FORM (CASH ⇄ BANK) */}
      {entryMode === "transfer" && (
        <div className="account-transfer-form mb-4">
          <div className="p-3 mb-3 rounded border border-secondary" style={{ background: "rgba(255,255,255,0.03)" }}>
            <h6 className="text-info fw-bold mb-3 d-flex align-items-center gap-2" style={{ fontSize: "0.85rem", letterSpacing: "0.5px" }}>
              <i className="bi bi-arrow-left-right text-info"></i>
              Internal Account Transfer Details (Cash ⇄ Bank)
            </h6>

            {/* Visual Pathway Banner */}
            <div
              className="p-3 rounded-3 mb-3 text-center border border-secondary"
              style={{
                background: "linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(6, 182, 212, 0.15) 100%)",
              }}
            >
              <div className="d-flex align-items-center justify-content-center gap-2 flex-wrap">
                <Badge bg="success" className="p-2 fs-7 text-uppercase">
                  <i className="bi bi-box-arrow-up-right me-1"></i>
                  From: {trFromAccount.toUpperCase()}
                </Badge>
                <i className="bi bi-arrow-right fs-5 text-info"></i>
                <Badge bg="info" className="p-2 fs-7 text-uppercase">
                  <i className="bi bi-box-arrow-in-down-left me-1"></i>
                  To: {trToAccount.toUpperCase()}
                </Badge>
              </div>
              {trAmount && parseFloat(trAmount) > 0 && (
                <div className="mt-2 text-warning small fw-bold">
                  Transfer Amount: ₹{parseFloat(trAmount).toLocaleString("en-IN")}
                </div>
              )}
              <small className="text-muted d-block mt-1">
                Contra Entry: Moves money between internal accounts without affecting overall institute revenue.
              </small>
            </div>

            <Row className="g-3">
              {/* Institution */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Institution *
                  </Form.Label>
                  <Form.Select
                    value={trInstitution}
                    onChange={(e) => {
                      const inst = e.target.value;
                      setTrInstitution(inst);
                      if (trFromAccount === "cash") {
                        setTrToAccount(inst === "nexus" ? "nsib" : "tsib");
                      }
                    }}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  >
                    <option value="trycode">TryCode</option>
                    <option value="nexus">Nexus</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Transaction Date */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    <i className="bi bi-calendar-event me-1 text-info"></i>Transfer Date *
                  </Form.Label>
                  <Form.Control
                    type="date"
                    value={trDate}
                    onChange={(e) => setTrDate(e.target.value)}
                    disabled={loading}
                    required
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  />
                </Form.Group>
              </Col>

              {/* From Account */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    From Account (Source) *
                  </Form.Label>
                  <Form.Select
                    value={trFromAccount}
                    onChange={(e) => setTrFromAccount(e.target.value)}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  >
                    <option value="cash">Cash in Hand</option>
                    <option value="nsib">GPay / Bank - NSIB</option>
                    <option value="tsib">GPay / Bank - TSIB</option>
                    <option value="bank">Direct Bank Account</option>
                    <option value="other">Other Account</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* To Account */}
              <Col xs={12} sm={6}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    To Account (Destination) *
                  </Form.Label>
                  <Form.Select
                    value={trToAccount}
                    onChange={(e) => setTrToAccount(e.target.value)}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  >
                    <option value="nsib" disabled={trFromAccount === "nsib"}>GPay / Bank - NSIB</option>
                    <option value="tsib" disabled={trFromAccount === "tsib"}>GPay / Bank - TSIB</option>
                    <option value="cash" disabled={trFromAccount === "cash"}>Cash in Hand</option>
                    <option value="bank" disabled={trFromAccount === "bank"}>Direct Bank Account</option>
                    <option value="other" disabled={trFromAccount === "other"}>Other Account</option>
                  </Form.Select>
                </Form.Group>
              </Col>

              {/* Other details if selected */}
              {trFromAccount === "other" && (
                <Col xs={12} sm={6}>
                  <Form.Group>
                    <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                      Source Account Details
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. Petty Cash Box"
                      value={trFromOther}
                      onChange={(e) => setTrFromOther(e.target.value)}
                      disabled={loading}
                      style={{
                        background: "var(--input-bg)",
                        border: "1px solid var(--input-border)",
                        color: "var(--text-primary)",
                        borderRadius: "10px",
                      }}
                    />
                  </Form.Group>
                </Col>
              )}

              {trToAccount === "other" && (
                <Col xs={12} sm={6}>
                  <Form.Group>
                    <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                      Destination Account Details
                    </Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="e.g. Special Account"
                      value={trToOther}
                      onChange={(e) => setTrToOther(e.target.value)}
                      disabled={loading}
                      style={{
                        background: "var(--input-bg)",
                        border: "1px solid var(--input-border)",
                        color: "var(--text-primary)",
                        borderRadius: "10px",
                      }}
                    />
                  </Form.Group>
                </Col>
              )}

              {/* Amount */}
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Transfer Amount (₹) *
                  </Form.Label>
                  <Form.Control
                    type="number"
                    placeholder="Enter amount to transfer (e.g. 5000)"
                    min="1"
                    step="any"
                    value={trAmount}
                    onChange={(e) => setTrAmount(e.target.value)}
                    onWheel={(e) => e.target.blur()}
                    disabled={loading}
                    required
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                      fontSize: "1.1rem",
                      fontWeight: "bold",
                    }}
                  />
                </Form.Group>
              </Col>

              {/* Remarks */}
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                    Remarks / Deposit Slip Details <small className="text-muted fw-normal">(Optional)</small>
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    placeholder="e.g. Cash collected today deposited into NSIB bank branch"
                    value={trRemarks}
                    onChange={(e) => setTrRemarks(e.target.value)}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "10px",
                    }}
                  />
                </Form.Group>
              </Col>
            </Row>
          </div>

          {/* Transfer Action Buttons */}
          <div className="d-flex gap-2 mb-2">
            <Button
              variant="info"
              type="submit"
              className="buttons py-2 flex-grow-1 text-white fw-bold"
              disabled={loading || !trAmount || parseFloat(trAmount) <= 0 || trFromAccount === trToAccount}
            >
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Recording Transfer...
                </>
              ) : (
                <>
                  <i className="bi bi-arrow-left-right me-1.5"></i>
                  Record Account Transfer
                </>
              )}
            </Button>
            <Button
              variant="outline-secondary"
              onClick={handleCancel}
              disabled={loading}
              className="py-2 px-4"
              style={{ borderRadius: "12px" }}
            >
              Cancel
            </Button>
          </div>

          {/* RECENT TRANSFERS SECTION */}
          <div className="mt-4 p-3 rounded border border-secondary" style={{ background: "rgba(255,255,255,0.02)" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h6 className="text-white fw-bold mb-0 d-flex align-items-center gap-2">
                <i className="bi bi-clock-history text-info"></i>
                Recent Account Transfers
              </h6>
              <Button
                variant="outline-info"
                size="sm"
                className="d-flex align-items-center gap-1 text-info fw-semibold"
                onClick={() => setShowTransferHistoryModal(true)}
                style={{ borderRadius: "8px" }}
              >
                <i className="bi bi-arrows-fullscreen"></i>
                <span>View Full History</span>
              </Button>
            </div>

            {fetchingRecentTransfers ? (
              <div className="text-center py-3 text-light opacity-75 small">
                <Spinner animation="border" size="sm" className="me-2 text-info" />
                Loading recent transfers...
              </div>
            ) : recentTransfers.length === 0 ? (
              <div className="text-center py-3 text-light opacity-50 small">
                No recent transfers found. Completed transfers will appear here.
              </div>
            ) : (
              <div className="table-responsive" style={{ maxHeight: "260px", overflowY: "auto" }}>
                <Table hover variant="dark" size="sm" className="mb-0 align-middle" style={{ fontSize: "0.82rem" }}>
                  <thead>
                    <tr className="text-light opacity-75">
                      <th>Date</th>
                      <th>Institution</th>
                      <th>Pathway (From ➔ To)</th>
                      <th className="text-end">Amount</th>
                      <th>Transferred By</th>
                      <th>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentTransfers.map((tr) => (
                      <tr key={tr._id}>
                        <td>{new Date(tr.transferDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</td>
                        <td>
                          <Badge bg={tr.institution === "trycode" ? "primary" : "info"} className="text-uppercase" style={{ fontSize: "0.7rem" }}>
                            {tr.institution}
                          </Badge>
                        </td>
                        <td>
                          <Badge bg="success" className="me-1 text-uppercase" style={{ fontSize: "0.72rem" }}>
                            {tr.fromAccount}
                          </Badge>
                          <i className="bi bi-arrow-right text-info mx-1"></i>
                          <Badge bg="info" className="text-uppercase" style={{ fontSize: "0.72rem" }}>
                            {tr.toAccount}
                          </Badge>
                        </td>
                        <td className="text-end fw-bold text-success">
                          ₹{Number(tr.amount || 0).toLocaleString("en-IN")}
                        </td>
                        <td>{tr.transferredBy || "Staff"}</td>
                        <td className="text-truncate" style={{ maxWidth: "160px" }} title={tr.remarks}>
                          {tr.remarks || "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STUDENT / CLIENT PAYMENT FLOW */}
      {entryMode === "student" && (
        <>
          {/* ID Input Row */}
      {!initialStudentId && (
        <Row className="mb-4">
          <Col xs={12}>
            <Form.Group>
              <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>ID Number / Phone Number</Form.Label>
              <InputGroup>
                <Form.Control
                  type="text"
                  placeholder="Enter Form ID (e.g. NEX27001) or Phone Number"
                  value={id}
                  onChange={handleIdChange}
                  onKeyPress={handleKeyPress}
                  disabled={loading}
                  style={{
                    background: "var(--input-bg)",
                    border: "1px solid var(--input-border)",
                    color: "var(--text-primary)",
                    borderRadius: "12px 0 0 12px"
                  }}
                />
                <Button
                  type="button"
                  variant="primary"
                  onClick={() => handleSearch()}
                  disabled={loading || !id.trim()}
                  style={{
                    minWidth: "60px",
                    borderRadius: "0 12px 12px 0"
                  }}
                >
                  {loading ? (
                    <Spinner animation="border" size="sm" variant="light" />
                  ) : (
                    <i className="bi bi-search"></i>
                  )}
                </Button>
              </InputGroup>
              {error && (
                <Alert variant="danger" className="mt-2 py-2">
                  {error}
                </Alert>
              )}
              <Form.Text className="text-muted small">
                Search by Form ID or student phone number to load details.
              </Form.Text>
            </Form.Group>
          </Col>
        </Row>
      )}

      {initialStudentId && loading && !showPaymentForm && (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" className="me-2" />
          <span className="text-light">Loading student details...</span>
        </div>
      )}

      {initialStudentId && error && !showPaymentForm && (
        <Row className="mb-4">
          <Col xs={12}>
            <Alert variant="danger" className="py-2">
              {error}
            </Alert>
          </Col>
        </Row>
      )}

      {/* Conditional Fields based on Type - Only show when showPaymentForm is true */}
      {showPaymentForm && type && (
        <>
          {/* Student Info Box */}
          <Row className="mb-4">
            <Col xs={12}>
              <div 
                className="p-3 rounded border" 
                style={{ 
                  background: "var(--table-hover)", 
                  borderColor: "var(--card-border)" 
                }}
              >
                <h6 className="mb-3 text-uppercase fw-bold text-info" style={{ fontSize: "0.8rem", letterSpacing: "1px" }}>
                  <i className="bi bi-person-badge me-2"></i>Student Information
                </h6>
                <Row className="g-3">
                  <Col xs={6} md={3}>
                    <small className="text-muted d-block" style={{ fontSize: "0.7rem" }}>Student Name</small>
                    <span className="fw-bold" style={{ color: "var(--text-primary)", fontSize: "0.9rem" }}>
                      {type === "project" ? (selectedMember ? groupMembers.find(m => m._id === selectedMember || m.regNumber === selectedMember || m.name === selectedMember)?.name || selectedMember : (internName || "N/A")) : (internName || "N/A")}
                    </span>
                  </Col>
                  <Col xs={6} md={3}>
                    <small className="text-muted d-block" style={{ fontSize: "0.7rem" }}>College</small>
                    <span className="fw-semibold" style={{ color: "var(--text-primary)", fontSize: "0.9rem" }}>
                      {formData?.college || "N/A"}
                    </span>
                  </Col>
                  <Col xs={6} md={3}>
                    <small className="text-muted d-block" style={{ fontSize: "0.7rem" }}>Institution</small>
                    <span className="fw-semibold text-capitalize" style={{ color: "var(--text-primary)", fontSize: "0.9rem" }}>
                      {institution === 'trycode' ? 'TryCode' : 'Nexus'}
                    </span>
                  </Col>
                  <Col xs={6} md={3}>
                    <small className="text-muted d-block" style={{ fontSize: "0.7rem" }}>Category / Type</small>
                    <span className="fw-semibold text-capitalize" style={{ color: "var(--text-primary)", fontSize: "0.9rem" }}>
                      {type}
                    </span>
                  </Col>
                  {type === "project" && formData?.projectName && (
                    <Col xs={12}>
                      <small className="text-muted d-block" style={{ fontSize: "0.7rem" }}>Project Name</small>
                      <span className="fw-bold text-warning" style={{ fontSize: "0.9rem" }}>
                        {formData.projectName}
                      </span>
                    </Col>
                  )}
                </Row>
              </div>
            </Col>
          </Row>

          {/* Group Member Dropdown for Projects */}
          {type === "project" && groupMembers.length > 0 && (
            <Row className="mb-4">
              <Col xs={12}>
                <Form.Group>
                  <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>Select Group Member</Form.Label>
                  <Form.Select
                    value={selectedMember}
                    onChange={(e) => setSelectedMember(e.target.value)}
                    disabled={loading}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRadius: "12px",
                      padding: "10px 16px"
                    }}
                  >
                    <option value="">Choose a member...</option>
                    {groupMembers.map((member, index) => (
                      <option 
                        key={index} 
                        value={member._id || member.regNumber || member.name}
                        style={{ background: "var(--bg-primary)", color: "var(--text-primary)" }}
                      >
                        {member.name || member.regNumber || `Member ${index + 1}`} 
                        {member.phone ? ` - 📱 ${member.phone}` : ' - No phone'}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Text className="text-muted small">
                    WhatsApp receipt will be sent to the selected member's phone number.
                  </Form.Text>
                </Form.Group>
              </Col>
            </Row>
          )}

          {/* Phone Number Display for Internship */}
          {type === "internship" && (
            <Row className="mb-4">
              <Col xs={12}>
                <div className="p-2 px-3 rounded border" style={{ background: "var(--table-hover)", borderColor: "var(--card-border)" }}>
                  <small className="text-muted d-block" style={{ fontSize: "0.7rem" }}>WhatsApp Contact</small>
                  <span className="fw-bold" style={{ color: "var(--text-primary)", fontSize: "0.9rem" }}>
                    <i className="bi bi-whatsapp text-success me-2"></i>
                    {formData?.phone || "No phone number available"}
                  </span>
                </div>
              </Col>
            </Row>
          )}

          {/* Total Amount, Discount & Balance Side-by-Side */}
          <Row className="mb-4 g-3">
            <Col xs={4}>
              <Form.Group>
                <Form.Label className="labels fw-semibold" style={{ color: "var(--text-primary)" }}>Total Fees</Form.Label>
                <Form.Control
                  type="text"
                  value={`₹${totalAmount.toLocaleString('en-IN')}`}
                  readOnly
                  style={{
                    background: "var(--input-bg)",
                    border: "1px solid var(--input-border)",
                    color: "var(--text-primary)",
                    fontWeight: "bold",
                    borderRadius: "12px",
                    opacity: 0.85
                  }}
                />
              </Form.Group>
            </Col>
            <Col xs={4}>
              <Form.Group>
                <Form.Label className="labels fw-semibold" style={{ color: "var(--text-primary)" }}>Total Discount</Form.Label>
                <Form.Control
                  type="text"
                  value={`₹${studentPayments.reduce((sum, p) => sum + (p.discount || 0), 0).toLocaleString('en-IN')}`}
                  readOnly
                  style={{
                    background: "var(--input-bg)",
                    border: "1px solid var(--input-border)",
                    color: "#ffc107",
                    fontWeight: "bold",
                    borderRadius: "12px",
                    opacity: 0.85
                  }}
                />
              </Form.Group>
            </Col>
            <Col xs={4}>
              <Form.Group>
                <Form.Label className="labels fw-semibold" style={{ color: "var(--text-primary)" }}>Current Balance</Form.Label>
                <Form.Control
                  type="text"
                  value={`₹${balance.toLocaleString('en-IN')}`}
                  readOnly
                  style={{
                    background: "var(--input-bg)",
                    border: "1px solid var(--input-border)",
                    color: balance > 0 ? "#dc3545" : "#28a745",
                    fontWeight: "bold",
                    borderRadius: "12px",
                    opacity: 0.85
                  }}
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Payment Amount and Dates Input */}
          <Row className="mb-4 g-3">
            <Col xs={12} md={6} xl={3}>
              <Form.Group>
                <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>Amount to Pay</Form.Label>
                <InputGroup>
                  <InputGroup.Text 
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRight: "none",
                      borderRadius: "12px 0 0 12px"
                    }}
                  >
                    ₹
                  </InputGroup.Text>
                  <Form.Control
                    type="number"
                    placeholder="Enter amount to pay"
                    value={paymentMethod === "split" 
                      ? ((parseFloat(splitCashAmount || 0) + parseFloat(splitOnlineAmount || 0)) || "")
                      : payingAmount}
                    onChange={handleAmountChange}
                    onWheel={(e) => e.target.blur()}
                    disabled={loading || balance === 0 || paymentMethod === "split"}
                    min="1"
                    max={balance}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderLeft: "none",
                      borderRadius: "0 12px 12px 0",
                      fontWeight: "bold",
                      fontSize: "1.1rem"
                    }}
                  />
                </InputGroup>
                {paymentMethod === "split" ? (
                  <Form.Text className="text-info small" style={{ fontSize: "0.72rem" }}>
                    <i className="bi bi-info-circle me-1"></i>Auto-calculated from Split Breakdown below
                  </Form.Text>
                ) : (balance === 0 && (
                  <Form.Text className="text-success fw-bold">
                    Payment completed! No balance remaining.
                  </Form.Text>
                ))}
              </Form.Group>
            </Col>
            <Col xs={12} sm={6} md={6} xl={4}>
              <Form.Group>
                <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                  <i className="bi bi-calendar-event me-1 text-info"></i>Transaction Date
                </Form.Label>
                <Form.Control
                  type="date"
                  value={studentPaymentDate}
                  max={getTodayISTDateString()}
                  onChange={(e) => setStudentPaymentDate(e.target.value)}
                  disabled={loading || balance === 0}
                  style={{
                    background: "var(--input-bg)",
                    border: "1px solid var(--input-border)",
                    color: "var(--text-primary)",
                    borderRadius: "12px",
                    padding: "9px 12px"
                  }}
                />
                <Form.Text className="text-muted small" style={{ fontSize: "0.7rem" }}>
                  Actual date payment was received
                </Form.Text>
              </Form.Group>
            </Col>
            <Col xs={12} sm={6} md={6} xl={5}>
              <Form.Group>
                <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                  <i className="bi bi-clock-history me-1 text-warning"></i>Transaction Adding Date <small className="text-muted fw-normal">(Auto)</small>
                </Form.Label>
                <div
                  className="d-flex align-items-center justify-content-between px-3"
                  style={{
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid var(--input-border)",
                    color: "var(--text-primary)",
                    borderRadius: "12px",
                    height: "44px",
                    fontSize: "0.85rem"
                  }}
                >
                  <span>{new Date().toLocaleDateString('en-GB')}</span>
                  <Badge bg="secondary" style={{ fontSize: '0.65rem' }}>System Today</Badge>
                </div>
                <Form.Text className="text-muted small" style={{ fontSize: "0.7rem" }}>
                  System date recorded in database
                </Form.Text>
              </Form.Group>
            </Col>
          </Row>

          {/* Discount & Discount Reason & Remarks */}
          <Row className="mb-4 g-3">
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>Discount</Form.Label>
                <InputGroup>
                  <InputGroup.Text 
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderRight: "none",
                      borderRadius: "12px 0 0 12px"
                    }}
                  >
                    ₹
                  </InputGroup.Text>
                  <Form.Control
                    type="number"
                    placeholder="Enter discount amount"
                    value={discount}
                    onChange={(e) => {
                      setDiscount(e.target.value);
                      if (!e.target.value || parseFloat(e.target.value) === 0) {
                        setDiscountReason("");
                      }
                    }}
                    onWheel={(e) => e.target.blur()}
                    disabled={loading || balance === 0}
                    min="0"
                    max={balance}
                    style={{
                      background: "var(--input-bg)",
                      border: "1px solid var(--input-border)",
                      color: "var(--text-primary)",
                      borderLeft: "none",
                      borderRadius: "0 12px 12px 0"
                    }}
                  />
                </InputGroup>
              </Form.Group>
            </Col>
            
            <Col xs={12} md={6}>
              <Form.Group>
                <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>
                  Discount Reason {parseFloat(discount || 0) > 0 && <span className="text-danger">*</span>}
                </Form.Label>
                <Form.Control
                  type="text"
                  placeholder={parseFloat(discount || 0) > 0 ? "Reason is mandatory" : "Optional"}
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                  disabled={loading || !discount || parseFloat(discount) === 0}
                  required={parseFloat(discount || 0) > 0}
                  style={{
                    background: "var(--input-bg)",
                    border: "1px solid var(--input-border)",
                    color: "var(--text-primary)",
                    borderRadius: "12px"
                  }}
                />
              </Form.Group>
            </Col>

            <Col xs={12}>
              <Form.Group>
                <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>Remarks</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  placeholder="Optional remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  disabled={loading}
                  style={{
                    background: "var(--input-bg)",
                    border: "1px solid var(--input-border)",
                    color: "var(--text-primary)",
                    borderRadius: "12px"
                  }}
                />
              </Form.Group>
            </Col>
          </Row>

          {/* Payment Method Radio */}
          <Row className="mb-4">
            <Col xs={12}>
              <Form.Label className="labels fw-semibold" style={{ color: "var(--text-primary)" }}>Payment Method</Form.Label>
              <div className="d-flex flex-wrap gap-3 mb-2">
                <Form.Check
                  type="radio"
                  label="Cash"
                  name="paymentMethod"
                  value="cash"
                  id="pm-cash"
                  checked={paymentMethod === "cash"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={loading}
                  style={{ color: "var(--text-primary)" }}
                />
                <Form.Check
                  type="radio"
                  label="GPay / UPI"
                  name="paymentMethod"
                  value="gpay"
                  id="pm-gpay"
                  checked={paymentMethod === "gpay"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={loading}
                  style={{ color: "var(--text-primary)" }}
                />
                <Form.Check
                  type="radio"
                  label="NSIB (Bank)"
                  name="paymentMethod"
                  value="nsib"
                  id="pm-nsib"
                  checked={paymentMethod === "nsib" || (paymentMethod === "bank" && gpayAccount === "nsib")}
                  onChange={() => {
                    setPaymentMethod("bank");
                    setGpayAccount("nsib");
                  }}
                  disabled={loading}
                  style={{ color: "var(--text-primary)" }}
                />
                <Form.Check
                  type="radio"
                  label="TSIB (Bank)"
                  name="paymentMethod"
                  value="tsib"
                  id="pm-tsib"
                  checked={paymentMethod === "tsib" || (paymentMethod === "bank" && gpayAccount === "tsib")}
                  onChange={() => {
                    setPaymentMethod("bank");
                    setGpayAccount("tsib");
                  }}
                  disabled={loading}
                  style={{ color: "var(--text-primary)" }}
                />
                <Form.Check
                  type="radio"
                  label="🔀 Split (Cash + Online)"
                  name="paymentMethod"
                  value="split"
                  id="pm-split"
                  checked={paymentMethod === "split"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={loading}
                  style={{ color: "var(--text-primary)", fontWeight: "600" }}
                />
              </div>

              {/* GPay Account Selector */}
              {paymentMethod === "gpay" && (
                <div
                  className="p-3 rounded-3 mt-2 border"
                  style={{
                    background: "rgba(13, 202, 240, 0.05)",
                    borderColor: "rgba(13, 202, 240, 0.25)"
                  }}
                >
                  <Row className="g-2 align-items-center">
                    <Col xs={12} md={gpayAccount === "other" ? 6 : 12}>
                      <Form.Label className="small fw-bold mb-1" style={{ color: "var(--text-primary)" }}>
                        Receiving GPay / UPI Account <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        size="sm"
                        value={gpayAccount}
                        onChange={(e) => setGpayAccount(e.target.value)}
                        disabled={loading}
                        style={{
                          background: "var(--input-bg)",
                          border: "1px solid var(--input-border)",
                          color: "var(--text-primary)",
                          borderRadius: "8px"
                        }}
                      >
                        <option value="nsib">NSIB (Nexus South Indian Bank)</option>
                        <option value="tsib">TSIB (TryCode South Indian Bank)</option>
                        <option value="other">Other Account (Specify)</option>
                      </Form.Select>
                    </Col>
                    {gpayAccount === "other" && (
                      <Col xs={12} md={6}>
                        <Form.Label className="small fw-bold mb-1" style={{ color: "var(--text-primary)" }}>
                          Account Name / Details <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="text"
                          size="sm"
                          placeholder="e.g., Federal Bank / Personal A/C"
                          value={otherAccount}
                          onChange={(e) => setOtherAccount(e.target.value)}
                          disabled={loading}
                          required
                          style={{
                            background: "var(--input-bg)",
                            border: "1px solid var(--input-border)",
                            color: "var(--text-primary)",
                            borderRadius: "8px"
                          }}
                        />
                      </Col>
                    )}
                  </Row>
                  <small className="text-muted d-block mt-1" style={{ fontSize: "0.75rem" }}>
                    Default auto-selected based on institution (Nexus &rarr; NSIB, TryCode &rarr; TSIB).
                  </small>
                </div>
              )}

              {/* Student Split Payment Breakdown Box */}
              {paymentMethod === "split" && (
                <div
                  className="p-3 rounded-3 mt-2 border"
                  style={{
                    background: "rgba(13, 110, 253, 0.05)",
                    borderColor: "rgba(13, 110, 253, 0.3)"
                  }}
                >
                  <div className="d-flex align-items-center mb-2">
                    <i className="bi bi-pie-chart-fill text-primary me-2 fs-6"></i>
                    <span className="fw-bold small text-uppercase" style={{ letterSpacing: "0.5px", color: "var(--text-primary)" }}>
                      Split Payment Breakdown
                    </span>
                    <Badge bg="primary" className="ms-auto" style={{ fontSize: "0.65rem" }}>Dual Mode</Badge>
                  </div>
                  <Row className="g-3">
                    <Col xs={12} sm={6}>
                      <Form.Group>
                        <Form.Label className="small fw-bold mb-1" style={{ color: "var(--text-primary)" }}>
                          Cash Portion (₹) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          placeholder="e.g. 1500"
                          value={splitCashAmount}
                          onChange={(e) => setSplitCashAmount(e.target.value)}
                          onWheel={(e) => e.target.blur()}
                          disabled={loading}
                          min="1"
                          style={{
                            background: "var(--input-bg)",
                            border: "1px solid var(--input-border)",
                            color: "var(--text-primary)",
                            borderRadius: "10px"
                          }}
                        />
                      </Form.Group>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Form.Group>
                        <Form.Label className="small fw-bold mb-1" style={{ color: "var(--text-primary)" }}>
                          Online / Bank Portion (₹) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                          type="number"
                          placeholder="e.g. 500"
                          value={splitOnlineAmount}
                          onChange={(e) => setSplitOnlineAmount(e.target.value)}
                          onWheel={(e) => e.target.blur()}
                          disabled={loading}
                          min="1"
                          style={{
                            background: "var(--input-bg)",
                            border: "1px solid var(--input-border)",
                            color: "var(--text-primary)",
                            borderRadius: "10px"
                          }}
                        />
                      </Form.Group>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Form.Group>
                        <Form.Label className="small fw-bold mb-1" style={{ color: "var(--text-primary)" }}>
                          Online Payment Method
                        </Form.Label>
                        <Form.Select
                          value={splitOnlineMethod}
                          onChange={(e) => setSplitOnlineMethod(e.target.value)}
                          disabled={loading}
                          style={{
                            background: "var(--input-bg)",
                            border: "1px solid var(--input-border)",
                            color: "var(--text-primary)",
                            borderRadius: "10px"
                          }}
                        >
                          <option value="gpay">GPay / UPI</option>
                          <option value="nsib">NSIB (Nexus Bank Transfer)</option>
                          <option value="tsib">TSIB (TryCode Bank Transfer)</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>
                    {splitOnlineMethod === "gpay" && (
                      <Col xs={12} sm={6}>
                        <Form.Group>
                          <Form.Label className="small fw-bold mb-1" style={{ color: "var(--text-primary)" }}>
                            Receiving GPay Account
                          </Form.Label>
                          <Form.Select
                            value={splitGpayAccount}
                            onChange={(e) => setSplitGpayAccount(e.target.value)}
                            disabled={loading}
                            style={{
                              background: "var(--input-bg)",
                              border: "1px solid var(--input-border)",
                              color: "var(--text-primary)",
                              borderRadius: "10px"
                            }}
                          >
                            <option value="nsib">NSIB (Nexus South Indian Bank)</option>
                            <option value="tsib">TSIB (TryCode South Indian Bank)</option>
                            <option value="other">Other Account (Specify)</option>
                          </Form.Select>
                        </Form.Group>
                      </Col>
                    )}
                    {splitOnlineMethod === "gpay" && splitGpayAccount === "other" && (
                      <Col xs={12}>
                        <Form.Group>
                          <Form.Label className="small fw-bold mb-1" style={{ color: "var(--text-primary)" }}>
                            Other Account Name / Details <span className="text-danger">*</span>
                          </Form.Label>
                          <Form.Control
                            type="text"
                            placeholder="e.g., Federal Bank / Personal A/C"
                            value={splitOtherAccount}
                            onChange={(e) => setSplitOtherAccount(e.target.value)}
                            disabled={loading}
                            required
                            style={{
                              background: "var(--input-bg)",
                              border: "1px solid var(--input-border)",
                              color: "var(--text-primary)",
                              borderRadius: "10px"
                            }}
                          />
                        </Form.Group>
                      </Col>
                    )}
                  </Row>
                  <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top border-secondary">
                    <span className="small text-muted">Total Calculated Amount:</span>
                    <span className="fw-bold text-success fs-6">
                      ₹{(parseFloat(splitCashAmount || 0) + parseFloat(splitOnlineAmount || 0)).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}
            </Col>
          </Row>

          {/* Previous Payments History */}
          {studentPayments.length > 0 && (
            <Row className="mb-4">
              <Col xs={12}>
                <Form.Label className="labels fw-bold" style={{ color: "var(--text-primary)" }}>Previous Installments History</Form.Label>
                <div 
                  className="rounded border" 
                  style={{ 
                    backgroundColor: "var(--table-bg)", 
                    borderColor: "var(--card-border)",
                    overflow: "hidden"
                  }}
                >
                  <div className="table-responsive" style={{ maxHeight: "150px", overflowY: "auto" }}>
                    <Table hover size="sm" className="mb-0 text-center" style={{ fontSize: "0.8rem", color: "var(--text-primary)" }}>
                      <thead style={{ position: "sticky", top: 0, background: "var(--input-bg)", zIndex: 1, color: "var(--text-primary)" }}>
                        <tr>
                          <th className="border-secondary py-2 small">Date</th>
                          <th className="border-secondary py-2 small">Paid By</th>
                          <th className="border-secondary py-2 small">Amount</th>
                          <th className="border-secondary py-2 small">Method</th>
                          <th className="border-secondary py-2 small">Added By</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentPayments.map((pay, idx) => (
                          <tr 
                            key={idx} 
                            style={{ 
                              borderBottom: "1px solid var(--card-border)",
                              cursor: "pointer",
                              backgroundColor: selectedInstallment?._id === pay._id ? "rgba(255, 255, 255, 0.05)" : "transparent"
                            }}
                            onClick={() => setSelectedInstallment(selectedInstallment?._id === pay._id ? null : pay)}
                          >
                            <td className="py-2" style={{ color: "var(--text-primary)", verticalAlign: "middle" }}>
                              <div>
                                {new Date(pay.paymentDate).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "numeric"
                                })}
                              </div>
                              {getDisplayTime(pay) && (
                                <small className="text-muted d-block" style={{ fontSize: "0.68rem" }}>
                                  {getDisplayTime(pay)}
                                </small>
                              )}
                            </td>
                            <td className="py-2 text-truncate" style={{ color: "var(--text-primary)", maxWidth: "120px", verticalAlign: "middle" }} title={pay.memberName}>
                              {pay.memberName || "N/A"}
                            </td>
                            <td className="py-2 text-success fw-bold" style={{ verticalAlign: "middle" }}>
                              ₹{pay.paidAmount.toLocaleString("en-IN")}
                            </td>
                            <td className="py-2 text-capitalize" style={{ color: "var(--text-primary)", verticalAlign: "middle" }}>
                              <div className="d-flex flex-column align-items-center gap-1">
                                <Badge bg={pay.paymentMethod === 'cash' ? 'success' : 'info'} style={{ fontSize: '0.7rem' }}>
                                  {pay.paymentMethod}
                                </Badge>
                                {pay.paymentMethod === 'gpay' && pay.gpayAccount && (
                                  <Badge 
                                    bg={pay.gpayAccount === 'nsib' ? 'info' : pay.gpayAccount === 'tsib' ? 'success' : 'secondary'} 
                                    className={pay.gpayAccount === 'nsib' || pay.gpayAccount === 'tsib' ? 'text-dark' : 'text-white'}
                                    style={{ fontSize: '0.65rem' }}
                                    title={pay.gpayAccount === 'other' ? pay.otherAccount : undefined}
                                  >
                                    {pay.gpayAccount === 'other' ? (pay.otherAccount ? `Other: ${pay.otherAccount}` : 'Other') : pay.gpayAccount.toUpperCase()}
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="py-2 text-truncate" style={{ color: "var(--text-primary)", maxWidth: "120px", verticalAlign: "middle" }} title={pay.staffname}>
                              {pay.staffname || "N/A"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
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
                    <div>• <strong>Date:</strong> {formatISTDateTime(selectedInstallment.paymentDate || selectedInstallment.addedDate || selectedInstallment.createdAt)}</div>
                    <div>• <strong>Recorded By:</strong> {selectedInstallment.staffname} ({selectedInstallment.staffemail})</div>
                    {selectedInstallment.discount > 0 && (
                      <div className="text-warning">• <strong>Discount:</strong> ₹{selectedInstallment.discount.toLocaleString("en-IN")} given by <strong>{selectedInstallment.staffname}</strong> (Reason: <em>{selectedInstallment.discountReason || "None"}</em>)</div>
                    )}
                    {selectedInstallment.remarks && (
                      <div>• <strong>Remarks:</strong> {selectedInstallment.remarks}</div>
                    )}
                  </div>
                )}
              </Col>
            </Row>
          )}

          {/* WhatsApp Notification Info */}
          <Row className="mb-4">
            <Col xs={12}>
              <Alert variant="info" className="py-2 mb-0 d-flex align-items-center gap-2 bg-dark bg-opacity-50 border border-info">
                <i className="bi bi-whatsapp text-success fs-5"></i>
                <small className="text-light">
                  After successful payment, WhatsApp will open with the payment receipt. You need to click send to deliver.
                </small>
              </Alert>
            </Col>
          </Row>

          {/* Action Buttons */}
          <Row className="mb-2">
            <Col xs={12}>
              <div className="d-flex gap-2">
                <Button
                  variant="primary"
                  type="submit"
                  className="buttons py-2 flex-grow-1"
                  // disabled={loading || !payingAmount || payingAmount <= 0 || parseFloat(payingAmount) > balance || balance === 0}
                  disabled={
                      loading ||
                      balance === 0 ||
                      (
                        paymentMethod === "split"
                          ? (
                              !splitCashAmount ||
                              !splitOnlineAmount ||
                              parseFloat(splitCashAmount) <= 0 ||
                              parseFloat(splitOnlineAmount) <= 0 ||
                              (parseFloat(splitCashAmount) + parseFloat(splitOnlineAmount)) > balance
                            )
                          : (
                              !payingAmount ||
                              parseFloat(payingAmount) <= 0 ||
                              parseFloat(payingAmount) > balance
                            )
                      )
                    }
                >
                  {loading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Processing...
                    </>
                  ) : (
                    "Update Payment"
                  )}
                </Button>
                <Button
                  variant="outline-secondary"
                  onClick={handleCancel}
                  disabled={loading}
                  className="py-2 px-4"
                  style={{
                    borderRadius: "12px",
                  }}
                >
                  Cancel
                </Button>
              </div>
            </Col>
          </Row>
        </>
      )}

      {/* Show message when no data is found but search was attempted */}
      {searchAttempted && !showPaymentForm && !loading && id && (
        <Row>
          <Col xs={12}>
            <Alert variant="warning" className="text-dark mt-3">
              No data found for ID: <strong>{id}</strong>. Please check the ID and try again.
            </Alert>
          </Col>
        </Row>
      )}
        </>
      )}

      {/* Transfer History Full Modal */}
      <TransferHistoryModal
        show={showTransferHistoryModal}
        onHide={() => {
          setShowTransferHistoryModal(false);
          fetchRecentTransfers();
        }}
      />
    </Form>
  );
}

export default Payment;