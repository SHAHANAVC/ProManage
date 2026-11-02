import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Button, Badge, Form, Modal, Table, Spinner } from 'react-bootstrap';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api';
import { useAuth } from '../../context/AuthContext';
import { dispatchFinancialSync } from '../../utils/syncEvents';


const ClientDetails = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { auth } = useAuth();
  const isTeamLead = auth.user?.role === 'teamlead';
  
  const [client, setClient] = useState(location.state?.client || null);
  const [noteText, setNoteText] = useState('');
  
  // Payment state
  const [payments, setPayments] = useState([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState({
    paidAmount: '',
    paymentMethod: 'cash',
    gpayAccount: 'tsib',
    otherAccount: '',
    discount: '',
    discountReason: '',
    remarks: ''
  });
  const [submittingPayment, setSubmittingPayment] = useState(false);

  useEffect(() => {
    if (!client) {
      navigate(-1); // Go back if no client data
    } else {
      fetchPaymentHistory();
    }
  }, [client, navigate]);

  const fetchPaymentHistory = async () => {
    try {
      const response = await api.get('/payment');
      if (response.data.success) {
        const clientPayments = response.data.data.filter(p => p.clientId && p.clientId.toString() === client._id.toString());
        setPayments(clientPayments);
      }
    } catch (error) {
      console.error('Error fetching payments:', error);
    }
  };

  const fetchClientDetails = async () => {
     try {
        const response = await api.get('/clients');
        const updatedClient = response.data.find(c => c._id === client._id);
        if (updatedClient) setClient(updatedClient);
     } catch (e) { console.error(e); }
  }

  const handleUpdateStatus = async (newStatus) => {
    try {
      const response = await api.put(`/clients/${client._id}`, { status: newStatus });
      setClient(response.data);
      alert('Status updated successfully');
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update status');
    }
  };

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    try {
      const response = await api.put(`/clients/${client._id}`, { note: noteText });
      setClient(response.data);
      setNoteText('');
    } catch (error) {
      console.error('Error adding note:', error);
      alert('Failed to add note');
    }
  };

  const handleRecordPayment = async () => {
    if (submittingPayment) return;

    if (!paymentData.paidAmount) {
      alert("Amount is required");
      return;
    }

    if (paymentData.paymentMethod === 'gpay' && paymentData.gpayAccount === 'other' && !paymentData.otherAccount.trim()) {
      alert("Please specify the account name for 'Other' payment");
      return;
    }
    
    // Get logged in staff details from auth context or userData
    const storedUserData = JSON.parse(localStorage.getItem("userData") || "{}");
    const staffName = auth.user?.name || storedUserData.name || 'Staff';
    const staffEmail = auth.user?.email || storedUserData.email || '';

    try {
      setSubmittingPayment(true);
      const payload = {
        category: 'client',
        id: client._id,
        paidAmount: Number(paymentData.paidAmount),
        paymentMethod: paymentData.paymentMethod,
        gpayAccount: paymentData.paymentMethod === 'gpay' ? paymentData.gpayAccount : '',
        otherAccount: paymentData.paymentMethod === 'gpay' && paymentData.gpayAccount === 'other' ? paymentData.otherAccount.trim() : '',
        discount: paymentData.discount ? Number(paymentData.discount) : 0,
        discountReason: paymentData.discountReason,
        remarks: paymentData.remarks,
        staffname: staffName,
        staffemail: staffEmail
      };

      await api.post('/payment', payload);
      dispatchFinancialSync('payment-updated');
      alert('Payment recorded successfully');
      setShowPaymentModal(false);
      setPaymentData({ paidAmount: '', paymentMethod: 'cash', gpayAccount: 'tsib', otherAccount: '', discount: '', discountReason: '', remarks: '' });
      fetchPaymentHistory();
      fetchClientDetails();
    } catch (error) {
      console.error('Error recording payment:', error);
      alert(error.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmittingPayment(false);
    }
  };

  if (!client) return null;

  return (
    <Container fluid className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div className="d-flex align-items-center gap-3">
          <Button variant="outline-light" onClick={() => navigate(-1)} className="rounded-circle px-2 py-1 border-secondary">
            <i className="bi bi-arrow-left"></i>
          </Button>
          <h2 className="text-white mb-0">Client Details</h2>
        </div>
      </div>

      <Row>
        <Col md={8}>
          <Card className="bg-dark text-white border-secondary mb-4">
            <Card.Header className="border-secondary py-3 d-flex justify-content-between align-items-start gap-2">
              <h5 className="mb-0 fw-bold text-capitalize flex-grow-1 min-w-0 text-wrap-break">{client.clientName}</h5>
              <Badge bg={client.status === 'Completed' ? 'success' : client.status === 'Ongoing' ? 'primary' : 'warning'} className="flex-shrink-0 align-self-start">
                {client.status}
              </Badge>
            </Card.Header>
            <Card.Body>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Project Name:</span></Col>
                <Col sm={8} className="fw-bold text-capitalize text-wrap-break">{client.projectName}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Project Type:</span></Col>
                <Col sm={8} className="text-wrap-break">{client.type}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Phone Number:</span></Col>
                <Col sm={8}>{client.phoneNumber}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Email:</span></Col>
                <Col sm={8}>{client.email ? <a href={`mailto:${client.email}`} className="text-info text-decoration-none">{client.email}</a> : <span className="text-muted fst-italic">Not provided</span>}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">GST Number:</span></Col>
                <Col sm={8}>{client.gstNumber ? <Badge bg="secondary" className="fw-mono">{client.gstNumber}</Badge> : <span className="text-muted fst-italic">Not provided</span>}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Company Address:</span></Col>
                <Col sm={8}>{client.companyAddress || 'N/A'}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Joining Date:</span></Col>
                <Col sm={8}>{new Date(client.joiningDate).toLocaleDateString()}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Expected Completion:</span></Col>
                <Col sm={8}>{client.expectedCompletionDate ? new Date(client.expectedCompletionDate).toLocaleDateString() : 'Not Set'}</Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Billing Plan:</span></Col>
                <Col sm={8}>
                  {client.billingType === 'monthly' ? (
                    <Badge bg="warning" text="dark" className="fs-6">
                      Monthly Retainer (₹{client.monthlyAmount || client.projectCost || 0} / month)
                    </Badge>
                  ) : (
                    <Badge bg="info" className="fs-6">
                      Fixed Project Cost (₹{client.projectCost || 0})
                    </Badge>
                  )}
                </Col>
              </Row>
              <Row className="mb-3">
                <Col sm={4}><span className="text-muted">Assigned To:</span></Col>
                <Col sm={8}>
                  {Array.isArray(client.assignedTo) && client.assignedTo.length > 0 ? (
                    client.assignedTo.map((staff, idx) => (
                      <Badge key={idx} bg="info" className="me-1 mb-1 text-capitalize">
                        {typeof staff === 'object' ? staff.name : staff}
                      </Badge>
                    ))
                  ) : client.assignedTo?.name ? (
                    <Badge bg="info" className="text-capitalize">{client.assignedTo.name}</Badge>
                  ) : (
                    <span className="text-muted fst-italic">Unassigned</span>
                  )}
                </Col>
              </Row>
            </Card.Body>
          </Card>

          {/* Payment History Section */}
          {!isTeamLead && (
          <Card className="bg-dark text-white border-secondary mb-4">
            <Card.Header className="border-secondary py-3 d-flex justify-content-between align-items-center">
               <h5 className="mb-0 fw-bold">Financial Details</h5>
               <Button variant="success" size="sm" onClick={() => setShowPaymentModal(true)}>
                  <i className="bi bi-cash-coin me-2"></i>Record Payment
               </Button>
            </Card.Header>
            <Card.Body>
               <Row className="mb-4 text-center">
                  <Col>
                     <div className="text-muted mb-1">
                       {client.billingType === 'monthly' ? 'Monthly Retainer' : 'Total Agreed Cost'}
                     </div>
                     <div className="fs-4 fw-bold">
                       ₹{client.billingType === 'monthly' ? (client.monthlyAmount || client.projectCost || 0) : (client.projectCost || 0)}
                       {client.billingType === 'monthly' && <small className="fs-6 text-muted"> / mo</small>}
                     </div>
                  </Col>
                  <Col>
                     <div className="text-muted mb-1">Total Paid</div>
                     <div className="fs-4 fw-bold text-success">₹{client.paymentInfo?.totalPaid || 0}</div>
                  </Col>
                  <Col>
                     <div className="text-muted mb-1">Discount</div>
                     <div className="fs-4 fw-bold text-warning">₹{client.paymentInfo?.totalDiscount || 0}</div>
                  </Col>
                  <Col>
                     <div className="text-muted mb-1">Current Balance</div>
                     <div className="fs-4 fw-bold text-danger">₹{client.paymentInfo?.balance || 0}</div>
                  </Col>
                </Row>

                {client.billingType === 'monthly' && client.rateHistory && client.rateHistory.length > 1 && (
                  <div className="p-3 mb-4 rounded bg-secondary bg-opacity-10 border border-secondary border-opacity-50">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <i className="bi bi-clock-history text-info"></i>
                      <span className="fw-semibold small text-info">Rate Revision History:</span>
                    </div>
                    <div className="d-flex flex-wrap gap-2 align-items-center">
                      {client.rateHistory.map((h, i) => (
                        <div key={i} className="d-flex align-items-center gap-1">
                          {i > 0 && <i className="bi bi-arrow-right text-muted mx-1"></i>}
                          <span className={`badge ${i === client.rateHistory.length - 1 ? 'bg-primary' : 'bg-secondary bg-opacity-50 text-light'}`}>
                            ₹{(h.amount || 0).toLocaleString('en-IN')}/mo
                            <span className="ms-1 opacity-75 fw-normal">
                              ({new Date(h.effectiveFrom).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <h6 className="mt-4 mb-3">Payment History</h6>
               {payments.length === 0 ? (
                  <div className="text-center text-muted py-3">No payments recorded yet.</div>
               ) : (
                  <div className="table-responsive">
                     <Table hover variant="dark" size="sm" className="align-middle">
                        <thead>
                           <tr>
                              <th>Date</th>
                              <th>Amount</th>
                              <th>Method</th>
                              <th>Received By</th>
                              <th>Balance After</th>
                           </tr>
                        </thead>
                        <tbody>
                           {payments.map(p => (
                              <tr key={p._id}>
                                 <td>{new Date(p.paymentDate).toLocaleDateString()}</td>
                                 <td className="text-success fw-bold">₹{p.paidAmount}</td>
                                 <td className="text-capitalize">
                                   <div className="d-flex align-items-center gap-1">
                                     <span>{p.paymentMethod}</span>
                                     {p.paymentMethod === 'gpay' && p.gpayAccount && (
                                       <Badge 
                                         bg={p.gpayAccount === 'tsib' ? 'success' : p.gpayAccount === 'nsib' ? 'info' : 'secondary'} 
                                         className={p.gpayAccount === 'tsib' || p.gpayAccount === 'nsib' ? 'text-dark' : 'text-white'}
                                         style={{ fontSize: '0.65rem' }}
                                         title={p.gpayAccount === 'other' ? p.otherAccount : undefined}
                                       >
                                         {p.gpayAccount === 'other' ? (p.otherAccount ? `Other: ${p.otherAccount}` : 'Other') : p.gpayAccount.toUpperCase()}
                                       </Badge>
                                     )}
                                   </div>
                                 </td>
                                 <td className="text-capitalize">{p.staffname}</td>
                                 <td className="text-danger">₹{p.balance}</td>
                              </tr>
                           ))}
                        </tbody>
                      </Table>
                  </div>
               )}
            </Card.Body>
          </Card>
          )}

          {!isTeamLead && (
            <Card className="bg-dark text-white border-secondary">
              <Card.Header className="border-secondary">
                <h6 className="mb-0">Update Status</h6>
              </Card.Header>
              <Card.Body className="d-flex gap-2">
                {['Ongoing', 'Paused', 'Dropped', 'Rejoined', 'Completed'].map(s => (
                  <Button 
                    key={s} 
                    variant={client.status === s ? 'primary' : 'outline-secondary'}
                    size="sm"
                    onClick={() => handleUpdateStatus(s)}
                  >
                    {s}
                  </Button>
                ))}
              </Card.Body>
            </Card>
          )}
        </Col>

        <Col md={4}>
          <Card className="bg-dark text-white border-secondary h-100">
            <Card.Header className="border-secondary">
              <h6 className="mb-0">Project Progress / Notes</h6>
            </Card.Header>
            <Card.Body className="d-flex flex-column">
              <div className="flex-grow-1 mb-3" style={{maxHeight: '400px', overflowY: 'auto'}}>
                {client.notes && client.notes.length > 0 ? (
                  client.notes.map((note, index) => (
                    <div key={index} className="p-2 mb-2 rounded" style={{background: 'rgba(255,255,255,0.05)'}}>
                      <div className="d-flex justify-content-between mb-1">
                        <small className="text-info fw-bold">{note.addedBy?.name || 'User'}</small>
                        <small className="text-muted" style={{fontSize: '0.7rem'}}>
                          {new Date(note.date).toLocaleString()}
                        </small>
                      </div>
                      <div style={{fontSize: '0.85rem'}}>{note.text}</div>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-muted my-4">No updates yet.</div>
                )}
              </div>
              
              <Form.Group>
                <Form.Control 
                  as="textarea" 
                  rows={2} 
                  className="bg-dark text-white border-secondary mb-2" 
                  placeholder="Add a note or progress update..."
                  value={noteText}
                  onChange={e => setNoteText(e.target.value)}
                />
                <Button variant="primary" size="sm" className="w-100" onClick={handleAddNote}>
                  Post Update
                </Button>
              </Form.Group>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Payment Modal */}
      <Modal show={showPaymentModal} onHide={() => setShowPaymentModal(false)} contentClassName="bg-dark text-white border-secondary">
         <Modal.Header closeButton closeVariant="white" className="border-secondary">
            <Modal.Title>Record Payment for {client.clientName}</Modal.Title>
         </Modal.Header>
         <Modal.Body>
            <Form>
               <Form.Group className="mb-3">
                  <Form.Label>Paid Amount (₹)</Form.Label>
                  <Form.Control type="number" className="bg-dark text-white border-secondary" value={paymentData.paidAmount} onChange={e => setPaymentData({...paymentData, paidAmount: e.target.value})} />
               </Form.Group>
               <Form.Group className="mb-3">
                  <Form.Label>Payment Method</Form.Label>
                  <Form.Select className="bg-dark text-white border-secondary" value={paymentData.paymentMethod} onChange={e => setPaymentData({...paymentData, paymentMethod: e.target.value})}>
                     <option value="cash">Cash</option>
                     <option value="gpay">Google Pay / UPI</option>
                     <option value="bank">Bank Transfer</option>
                  </Form.Select>
               </Form.Group>
               {paymentData.paymentMethod === 'gpay' && (
                 <div className="p-3 rounded mb-3 border border-secondary" style={{ background: 'rgba(255,255,255,0.03)' }}>
                   <Form.Group className="mb-2">
                     <Form.Label className="small fw-bold">Receiving Account</Form.Label>
                     <Form.Select 
                       size="sm" 
                       className="bg-dark text-white border-secondary" 
                       value={paymentData.gpayAccount} 
                       onChange={e => setPaymentData({...paymentData, gpayAccount: e.target.value})}
                     >
                       <option value="tsib">TSIB (TryCode South Indian Bank)</option>
                       <option value="nsib">NSIB (Nexus South Indian Bank)</option>
                       <option value="other">Other Account (Specify)</option>
                     </Form.Select>
                   </Form.Group>
                   {paymentData.gpayAccount === 'other' && (
                     <Form.Group>
                       <Form.Label className="small fw-bold">Account Name / Details <span className="text-danger">*</span></Form.Label>
                       <Form.Control 
                         type="text" 
                         size="sm" 
                         className="bg-dark text-white border-secondary" 
                         placeholder="e.g., Federal Bank / Personal A/C" 
                         value={paymentData.otherAccount} 
                         onChange={e => setPaymentData({...paymentData, otherAccount: e.target.value})} 
                         required 
                       />
                     </Form.Group>
                   )}
                 </div>
               )}
               <Row>
                  <Col md={6}>
                     <Form.Group className="mb-3">
                        <Form.Label>Discount (Optional)</Form.Label>
                        <Form.Control type="number" className="bg-dark text-white border-secondary" value={paymentData.discount} onChange={e => setPaymentData({...paymentData, discount: e.target.value})} />
                     </Form.Group>
                  </Col>
                  <Col md={6}>
                     <Form.Group className="mb-3">
                        <Form.Label>Discount Reason</Form.Label>
                        <Form.Control type="text" className="bg-dark text-white border-secondary" value={paymentData.discountReason} onChange={e => setPaymentData({...paymentData, discountReason: e.target.value})} disabled={!paymentData.discount} />
                     </Form.Group>
                  </Col>
               </Row>
               <Form.Group className="mb-3">
                  <Form.Label>Remarks (Optional)</Form.Label>
                  <Form.Control as="textarea" rows={2} className="bg-dark text-white border-secondary" value={paymentData.remarks} onChange={e => setPaymentData({...paymentData, remarks: e.target.value})} />
               </Form.Group>
            </Form>
         </Modal.Body>
         <Modal.Footer className="border-secondary">
            <Button variant="secondary" onClick={() => setShowPaymentModal(false)} disabled={submittingPayment}>Cancel</Button>
            <Button variant="success" onClick={handleRecordPayment} disabled={submittingPayment}>
              {submittingPayment ? (
                <>
                  <Spinner animation="border" size="sm" className="me-1" />
                  Recording...
                </>
              ) : (
                "Record Payment"
              )}
            </Button>
         </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default ClientDetails;
