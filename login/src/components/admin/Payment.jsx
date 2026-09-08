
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
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function Payment({staffData, onSuccess, initialStudentId}) {
  const { auth } = useAuth();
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
  const [success, setSuccess] = useState("");
  const [internName, setInternName] = useState("");
  const [category, setCategory] = useState("");
  const [formData, setFormData] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [studentPayments, setStudentPayments] = useState([]);

  // Reset form function
  const resetForm = () => {
    setType("");
    setInstitution("");
    setGroupMembers([]);
    setSelectedMember("");
    setTotalAmount(0);
    setBalance(0);
    setPayingAmount("");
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
  };

  const navigate = useNavigate();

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

  // Function to construct WhatsApp message
  const constructWhatsAppMessage = (paymentDetails) => {
    const { paymentAmount, institution, category, name, projectName, balanceRemaining, paymentId, college } = paymentDetails;
    
    let message = ` *Payment Receipt* \n\n`;
    message += `Dear ${name},\n\n`;
    message += `Your payment has been successfully processed!\n\n`;
    message += `*Payment Details:*\n`;
    message += `📧 *ID:* ${paymentId}\n`;
    message += `💰 *Amount Paid:* ₹${paymentAmount}\n`;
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
    const methodStr = paymentMethod === 'cash' ? 'Cash' : `GPay (${accountLabel})`;
    message += `💳 *Payment Method:* ${methodStr}\n`;
    message += `📊 *Balance Remaining:* ₹${balanceRemaining}\n\n`;
    message += `Thank you for your payment! 🎊\n\n`;
    
    
    return message;
  };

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
          ).sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));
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
    
    if (!payingAmount || payingAmount <= 0) {
      alert("Please enter a valid payment amount");
      return;
    }

    const discountVal = parseFloat(discount || 0);
    if (discountVal > 0 && !discountReason.trim()) {
      alert("Discount reason is mandatory when discount is applied");
      return;
    }

    if (parseFloat(payingAmount) + discountVal > balance) {
      alert("Paying amount + discount cannot exceed the remaining balance");
      return;
    }

    if (paymentMethod === "gpay" && gpayAccount === "other" && !otherAccount.trim()) {
      alert("Please specify the account name for 'Other' payment");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const paymentData = {
        id: formData?.formId || id,
        type: type,
        paidAmount: parseFloat(payingAmount),
        paymentMethod: paymentMethod,
        gpayAccount: paymentMethod === "gpay" ? gpayAccount : "",
        otherAccount: paymentMethod === "gpay" && gpayAccount === "other" ? otherAccount.trim() : "",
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
        staffname: currentUser.name || staffData?.name || ""
      };

      console.log("Submitting payment:", paymentData);
      const response = await api.post("/payment", paymentData);
      
      if (response.status === 201) {
        // Update balance from backend response
        const updatedBalance = response.data.registrationPaymentInfo?.balance ?? (balance - parseFloat(payingAmount) - discountVal);
        setBalance(Math.round(updatedBalance));

        // Send WhatsApp notification after successful payment
        const phoneNumber = getPhoneNumber();
        const recipientName = getRecipientName();
        const projectName = getProjectName();
        const college = getCollege();
        
        if (phoneNumber && phoneNumber.length >= 10) {
          const paymentDetails = {
            paymentAmount: payingAmount,
            institution: institution,
            category: category,
            name: recipientName,
            projectName: projectName,
            balanceRemaining: updatedBalance,
            paymentId: formData?.formId || id,
            college: college
          };
          
          const whatsappMessage = constructWhatsAppMessage(paymentDetails);
          
          // Open WhatsApp with the message
          const whatsappOpened = openWhatsAppWithMessage(phoneNumber, whatsappMessage);
          
          if (whatsappOpened) {
            console.log("WhatsApp opened successfully with message");
            // Show success message with WhatsApp info
            alert(`Payment of ₹${payingAmount} processed successfully!\n\nWhatsApp has been opened with the payment receipt. Please click send to deliver the message to ${recipientName}.`);
          } else {
            console.warn("Payment successful but WhatsApp failed to open");
            alert(`Payment of ₹${payingAmount} processed successfully!\n\nNote: Could not open WhatsApp automatically.`);
          }
        } else {
          console.warn("No valid phone number found for WhatsApp");
          alert(`Payment of ₹${payingAmount} processed successfully!\n\nNote: No phone number available for WhatsApp notification.`);
        }

        // Clear the payment amount input after successful payment
        setPayingAmount("");
        // Optionally keep the form open to show updated balance
        // If you want to close the form, uncomment the next lines:
        // setShowPaymentForm(false);
        // setId("");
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
    <Form onSubmit={handleSubmit} className="p-3">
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

          {/* Payment Amount Input */}
          <Row className="mb-4">
            <Col xs={12}>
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
                    value={payingAmount}
                    onChange={handleAmountChange}
                    disabled={loading || balance === 0}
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
                {balance === 0 && (
                  <Form.Text className="text-success fw-bold">
                    Payment completed! No balance remaining.
                  </Form.Text>
                )}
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
              <div className="d-flex gap-4 mb-2">
                <Form.Check
                  type="radio"
                  label="Cash"
                  name="paymentMethod"
                  value="cash"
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
                  checked={paymentMethod === "gpay"}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  disabled={loading}
                  style={{ color: "var(--text-primary)" }}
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
                              {new Date(pay.paymentDate).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric"
                              })}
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
                  disabled={loading || !payingAmount || payingAmount <= 0 || parseFloat(payingAmount) > balance || balance === 0}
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
    </Form>
  );
}

export default Payment;