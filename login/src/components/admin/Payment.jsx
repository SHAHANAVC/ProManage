
import React, { useState } from "react";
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
} from "react-bootstrap";
import api from "../../api";
import { useNavigate } from "react-router-dom";

function Payment({staffData, onSuccess}) {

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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [internName, setInternName] = useState("");
  const [category, setCategory] = useState("");
  const [formData, setFormData] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [searchAttempted, setSearchAttempted] = useState(false);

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
    setInternName("");
    setCategory("");
    setFormData(null);
    setShowPaymentForm(false);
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
    
    let message = `🎉 *Payment Receipt* 🎉\n\n`;
    message += `Dear ${name},\n\n`;
    message += `Your payment has been successfully processed!\n\n`;
    message += `*Payment Details:*\n`;
    message += `📧 *ID:* ${paymentId}\n`;
    message += `💰 *Amount Paid:* ₹${paymentAmount}\n`;
    message += `🏫 *College:* ${college}\n`;
    message += `🏢 *Institution:* ${institution === 'trycode' ? 'TryCode' : 'Nexus'}\n`;
    message += `📋 *Program:* ${category === 'project' ? 'Project' : 'Internship'}\n`;
    
    if (category === "project" && projectName) {
      message += `🔧 *Project Name:* ${projectName}\n`;
    }
    
    message += `💳 *Payment Method:* ${paymentMethod === 'cash' ? 'Cash' : 'GPay'}\n`;
    message += `📊 *Balance Remaining:* ₹${balanceRemaining}\n\n`;
    message += `Thank you for your payment! 🎊\n\n`;
    message += `Best regards,\nTeam Innovate Tech`;
    
    return message;
  };

  // Get phone number based on type and selected member
  const getPhoneNumber = () => {
    if (type === "internship") {
      console.log('ggggggggggggggg', formData?.phone);
      return formData?.phone || "";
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
    if (type === "internship") {
      return formData?.studentName || formData?.name || "Student";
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
  };  const handleSearch = async () => {
    setSearchAttempted(true);
    setError("");
    
    if (!id.trim()) {
      setError("Please enter an ID or phone number to search");
      return;
    }

    if (id.trim().length < 3) {
      setError("Please enter at least 3 characters to search");
      return;
    }

    setLoading(true);
    setSuccess("");

    try {
      const cleanedInput = id.trim().replace(/\s+/g, "");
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
      setInstitution(formData.institution || "");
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

      // Set intern name for internships
      if (detectedType === "internship") {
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

    if (parseFloat(payingAmount) > balance) {
      alert("Paying amount cannot exceed balance");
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
        category: category,
        institution: institution,
        memberName: type === "project" ? selectedMember : internName,
        formId: formData?.formId || id,
        ...(type === "project" && { 
          groupMember: selectedMember 
        }),
        ...(type === "internship" && { 
          internName: internName 
        }),
        staffemail:staffData.email,
        staffname:staffData.name
      };

      console.log("Submitting payment:", paymentData);
      const response = await api.post("/payment", paymentData);
      
      if (response.status === 201) {
        // Update balance from backend response
        const updatedBalance = response.data.registrationPaymentInfo?.balance ?? (balance - parseFloat(payingAmount));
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
  };

  // Debug: Log when type changes
  React.useEffect(() => {
    console.log("Current type:", type);
    console.log("Current formData:", formData);
  }, [type, formData]);

  return (
    <Container fluid className="px-3 px-md-4 px-lg-5">
      <Row>
        <Col className="mx-auto">
          <Card className="custom-card">
            <Card.Body className="p-3 p-md-4">
              <Form onSubmit={handleSubmit}>
                {/* ID Input Row */}
                <Row className="mb-4">
                  <Col md={8} lg={6}>
                    <Form.Group>
                      <Form.Label className="labels">ID Number</Form.Label>
                      <InputGroup>
                        <Form.Control
                          type="text"
                          placeholder="Enter Form ID or Phone Number"
                          value={id}
                          onChange={handleIdChange}
                          onKeyPress={handleKeyPress}
                          className="custom-input"
                          disabled={loading}
                          style={{
                            background: "rgba(255, 255, 255, 0.1)",
                            border: "1px solid rgba(255, 255, 255, 0.2)",
                            color: "white",
                          }}
                        />
                        <Button
                          type="button"
                          variant="outline-light"
                          onClick={handleSearch}
                          disabled={loading || !id.trim()}
                          style={{
                            background: "rgba(255, 255, 255, 0.1)",
                            border: "1px solid rgba(255, 255, 255, 0.2)",
                            color: "white",
                            minWidth: "10px",
                          }}
                        >
                          {loading ? (
                            <Spinner animation="border" size="sm" variant="light" />
                          ) : (
                            <i className="bi bi-search me-1"></i>
                          )}
                        </Button>
                      </InputGroup>
                      {error && (
                        <Alert variant="danger" className="mt-2 py-2 text-dark">
                          {error}
                        </Alert>
                      )}
                      <Form.Text className="text-secondary">
                        Search by Form ID (e.g. NEX27001) or phone number
                      </Form.Text>
                    </Form.Group>
                  </Col>
                </Row>

                {/* Conditional Fields based on Type - Only show when showPaymentForm is true */}
                {showPaymentForm && type && (
                  <>
                    {/* Institution and Type Info */}
                    <Row className="mb-3">
                      <Col md={8} lg={6}>
                        <div className="d-flex flex-wrap gap-4">
                          <div className="mb-2 mb-md-0">
                            <small className="text-light">College</small>
                            <div className="text-white fw-bold">{formData?.college || "N/A"}</div>
                          </div>
                          <div className="mb-2 mb-md-0">
                            <small className="text-light">Institution</small>
                            <div className="text-white fw-bold text-capitalize">
                              {institution === 'trycode' ? 'TryCode' : 'Nexus'}
                            </div>
                          </div>
                          <div className="mb-2 mb-md-0">
                            <small className="text-light">Type</small>
                            <div className="text-white fw-bold text-capitalize">{type}</div>
                          </div>
                          {type === "internship" && internName && (
                            <div className="mb-2 mb-md-0">
                              <small className="text-light">Student Name</small>
                              <div className="text-white fw-bold">{internName}</div>
                            </div>
                          )}
                          {type === "project" && formData?.projectName && (
                            <div className="mb-2 mb-md-0">
                              <small className="text-light">Project Name</small>
                              <div className="text-white fw-bold">{formData.projectName}</div>
                            </div>
                          )}
                        </div>
                      </Col>
                    </Row>

                    {/* Group Member Dropdown for Projects */}
                    {type === "project" && groupMembers.length > 0 && (
                      <Row className="mb-4">
                        <Col md={8} lg={6}>
                          <Form.Group>
                            <Form.Label className="labels">Select Group Member</Form.Label>
                            <Form.Select
                              value={selectedMember}
                              onChange={(e) => setSelectedMember(e.target.value)}
                              className="custom-input"
                              disabled={loading}
                              style={{
                                background: "#000000",
                                border: "1px solid rgba(255, 255, 255, 0.3)",
                                color: "white",
                                appearance: "none",
                              }}
                            >
                              <option value="" style={{ background: "#000000", color: "white" }}>
                                Choose a member...
                              </option>
                              {groupMembers.map((member, index) => (
                                <option 
                                  key={index} 
                                  value={member._id || member.regNumber || member.name}
                                  style={{ background: "#000000", color: "white" }}
                                >
                                  {member.name || member.regNumber || `Member ${index + 1}`} 
                                  {member.phone ? ` - 📱 ${member.phone}` : ' - No phone'}
                                </option>
                              ))}
                            </Form.Select>
                            <Form.Text className="text-secondary">
                              WhatsApp receipt will be sent to the selected member's phone number
                            </Form.Text>
                          </Form.Group>
                        </Col>
                      </Row>
                    )}

                    {/* Phone Number Display for Internship */}
                    {type === "internship" && (
                      <Row className="mb-3">
                        <Col md={8} lg={6}>
                          <div className="mb-2">
                            <small className="text-light">Phone Number</small>
                            <div className="text-white fw-bold">
                              {formData?.phone || "No phone number available"}
                            </div>
                            <Form.Text className="text-secondary">
                              WhatsApp receipt will be sent to this number
                            </Form.Text>
                          </div>
                        </Col>
                      </Row>
                    )}

                    {/* Total Amount Display */}
                    <Row className="mb-3">
                      <Col md={8} lg={6}>
                        <Form.Group>
                          <Form.Label className="labels">Total Amount</Form.Label>
                          <Form.Control
                            type="text"
                            value={`₹${totalAmount.toLocaleString()}`}
                            className="custom-input"
                            readOnly
                            style={{
                              background: "rgba(255, 255, 255, 0.1)",
                              border: "1px solid rgba(255, 255, 255, 0.2)",
                              color: "white",
                            }}
                          />
                        </Form.Group>
                      </Col>
                    </Row>

                    {/* Balance Display */}
                    <Row className="mb-3">
                      <Col md={8} lg={6}>
                        <Form.Group>
                          <Form.Label className="labels">Current Balance</Form.Label>
                          <Form.Control
                            type="text"
                            value={`₹${balance.toLocaleString()}`}
                            className="custom-input"
                            readOnly
                            style={{
                              background: "rgba(255, 255, 255, 0.1)",
                              border: "1px solid rgba(255, 255, 255, 0.2)",
                              color: "white",
                            }}
                          />
                        </Form.Group>
                      </Col>
                    </Row>

                    {/* Payment Amount Input */}
                    <Row className="mb-4">
                      <Col md={8} lg={6}>
                        <Form.Group>
                          <Form.Label className="labels">Amount to Pay</Form.Label>
                          <InputGroup>
                            <InputGroup.Text 
                              style={{
                                background: "rgba(255, 255, 255, 0.1)",
                                border: "1px solid rgba(255, 255, 255, 0.2)",
                                color: "white",
                                borderRight: "none"
                              }}
                            >
                              ₹
                            </InputGroup.Text>
                            <Form.Control
                              type="number"
                              placeholder="Enter amount"
                              value={payingAmount}
                              onChange={handleAmountChange}
                              className="custom-input"
                              disabled={loading || balance === 0}
                              min="1"
                              max={balance}
                              style={{
                                background: "rgba(255, 255, 255, 0.1)",
                                border: "1px solid rgba(255, 255, 255, 0.2)",
                                color: "white",
                                borderLeft: "none"
                              }}
                            />
                          </InputGroup>
                          {balance === 0 && (
                            <Form.Text className="text-success">
                              Payment completed! No balance remaining.
                            </Form.Text>
                          )}
                        </Form.Group>
                      </Col>
                    </Row>

                    {/* Payment Method Radio */}
                    <Row className="mb-4">
                      <Col md={8} lg={6}>
                        <Form.Label className="labels">Payment Method</Form.Label>
                        <div className="d-flex flex-wrap gap-3">
                          <Form.Check
                            type="radio"
                            label="Cash"
                            name="paymentMethod"
                            value="cash"
                            checked={paymentMethod === "cash"}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="text-light"
                            disabled={loading}
                          />
                          <Form.Check
                            type="radio"
                            label="GPay"
                            name="paymentMethod"
                            value="gpay"
                            checked={paymentMethod === "gpay"}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="text-light"
                            disabled={loading}
                          />
                        </div>
                      </Col>
                    </Row>

                    {/* WhatsApp Notification Info */}
                    <Row className="mb-3">
                      <Col md={8} lg={6}>
                        <Alert variant="info" className="py-2">
                          <small>
                            <i className="bi bi-whatsapp me-2"></i>
                            After successful payment, WhatsApp will open with the payment receipt. You need to click send to deliver the message.
                          </small>
                        </Alert>
                      </Col>
                    </Row>

                    {/* Action Buttons */}
                    <Row className="mb-3">
                      <Col>
                        <div className="d-flex flex-wrap gap-2">
                          <Button
                            variant="primary"
                            type="submit"
                            className="buttons me-2"
                            disabled={loading || !payingAmount || payingAmount <= 0 || payingAmount > balance || balance === 0}
                            style={{ minWidth: "140px" }}
                          >
                            {loading ? (
                              <>
                                <Spinner
                                  animation="border"
                                  size="sm"
                                  className="me-2"
                                />
                                Processing...
                              </>
                            ) : (
                              "Update Payment"
                            )}
                          </Button>
                          <Button
                            variant="outline-light"
                            onClick={handleCancel}
                            disabled={loading}
                            className="buttons2"
                            style={{ minWidth: "100px" }}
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
                    <Col>
                      <Alert variant="warning" className="text-dark mt-3">
                        No data found for ID: <strong>{id}</strong>. Please check the ID and try again.
                      </Alert>
                    </Col>
                  </Row>
                )}
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}

export default Payment;