import React, { useState, useEffect } from "react";
import { useKTU } from "../../context/KTUContext";

const KTUStudentModal = ({ isOpen, onClose, studentId }) => {
    const { selectedStudent, fetchStudentById, updateStatus, addPayment, loading } = useKTU();
    const [activeTab, setActiveTab] = useState("info");

    // Approval / Rejection States
    const [actionType, setActionType] = useState(null); // 'approve' or 'reject'
    const [fees, setFees] = useState("");
    const [dateOfJoining, setDateOfJoining] = useState("");
    const [rejectionReason, setRejectionReason] = useState("");

    // Payment States
    const [paymentAmount, setPaymentAmount] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("Cash");

    useEffect(() => {
        if (isOpen && studentId) {
            fetchStudentById(studentId);
            setActiveTab("info");
            setActionType(null);
            setFees("");
            setDateOfJoining("");
            setRejectionReason("");
            setPaymentAmount("");
            setPaymentMethod("Cash");
        }
    }, [isOpen, studentId, fetchStudentById]);

    if (!isOpen) return null;

    const student = selectedStudent;

    const handleStatusUpdate = async () => {
        try {
            if (actionType === "approve") {
                await updateStatus(studentId, { status: "approved", fees: Number(fees), dateOfJoining });
            } else if (actionType === "reject") {
                await updateStatus(studentId, { status: "rejected", rejectionReason });
            }
            setActionType(null);
            fetchStudentById(studentId); // refresh data
        } catch (error) {
            alert(error?.response?.data?.message || "Failed to update status");
        }
    };

    const handleAddPayment = async (e) => {
        e.preventDefault();
        try {
            await addPayment(studentId, { amount: Number(paymentAmount), paymentMethod });
            setPaymentAmount("");
            fetchStudentById(studentId); // refresh
        } catch (error) {
            alert(error?.response?.data?.message || "Failed to add payment");
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case "pending": return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium uppercase">PENDING</span>;
            case "approved": return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium uppercase">APPROVED</span>;
            case "rejected": return <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium uppercase">REJECTED</span>;
            default: return <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-medium uppercase">{status}</span>;
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto outline-none focus:outline-none bg-black bg-opacity-50 backdrop-blur-sm">
            <div className="relative w-full max-w-4xl mx-auto my-6">
                <div className="relative flex flex-col w-full bg-white border-0 rounded-lg shadow-lg outline-none focus:outline-none">
                    
                    {/* Header */}
                    <div className="flex items-start justify-between p-5 border-b border-solid rounded-t border-blueGray-200">
                        <h3 className="text-xl font-semibold">
                            Student Details {student && `- ${student.formId}`}
                        </h3>
                        <button
                            className="p-1 ml-auto bg-transparent border-0 text-black opacity-5 float-right text-3xl leading-none font-semibold outline-none focus:outline-none"
                            onClick={onClose}
                        >
                            <span className="bg-transparent text-black opacity-5 h-6 w-6 text-2xl block outline-none focus:outline-none">
                                ×
                            </span>
                        </button>
                        <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                    </div>

                    {loading || !student ? (
                        <div className="p-10 text-center text-gray-500">Loading...</div>
                    ) : (
                        <>
                            {/* Tabs */}
                            <div className="flex border-b">
                                <button
                                    className={`flex-1 py-3 text-sm font-medium text-center ${activeTab === 'info' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                                    onClick={() => setActiveTab('info')}
                                >
                                    Student Info
                                </button>
                                <button
                                    className={`flex-1 py-3 text-sm font-medium text-center ${activeTab === 'history' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                                    onClick={() => setActiveTab('history')}
                                >
                                    Edit History
                                </button>
                                {student.registrationStatus === 'approved' && (
                                    <button
                                        className={`flex-1 py-3 text-sm font-medium text-center ${activeTab === 'payments' ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                                        onClick={() => setActiveTab('payments')}
                                    >
                                        Payments
                                    </button>
                                )}
                            </div>

                            {/* Content */}
                            <div className="relative p-6 flex-auto max-h-[60vh] overflow-y-auto">
                                
                                {/* TAB 1: INFO */}
                                {activeTab === 'info' && (
                                    <div className="space-y-6">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div><p className="text-xs text-gray-500">Name</p><p className="font-medium">{student.name}</p></div>
                                            <div><p className="text-xs text-gray-500">Mobile</p><p className="font-medium">{student.phone}</p></div>
                                            <div><p className="text-xs text-gray-500">College</p><p className="font-medium">{student.college}</p></div>
                                            <div><p className="text-xs text-gray-500">Department</p><p className="font-medium">{student.department}</p></div>
                                            <div><p className="text-xs text-gray-500">Semester</p><p className="font-medium">{student.semester}</p></div>
                                            <div><p className="text-xs text-gray-500">Batch / Academic Year</p><p className="font-medium">{student.academicYear || student.batchYear || 'N/A'}</p></div>
                                            <div><p className="text-xs text-gray-500">Exam Reg No</p><p className="font-medium">{student.examRegistrationNumber}</p></div>
                                            <div><p className="text-xs text-gray-500">Technology</p><p className="font-medium">{student.technologyPreferred}</p></div>
                                            <div><p className="text-xs text-gray-500">Preferred Date</p><p className="font-medium">{new Date(student.preferredDate).toLocaleDateString()}</p></div>
                                            <div><p className="text-xs text-gray-500">Laptop</p><p className="font-medium">{student.laptopAvailable ? 'Yes' : 'No'}</p></div>
                                            <div><p className="text-xs text-gray-500">Status</p><p className="font-medium mt-1">{getStatusBadge(student.registrationStatus)}</p></div>
                                        </div>

                                        {/* Status Specific Info */}
                                        {student.registrationStatus === 'approved' && (
                                            <div className="bg-green-50 p-4 rounded mt-4">
                                                <p className="text-sm"><strong>Approved By:</strong> {student.approvedBy?.name || 'Admin'}</p>
                                                <p className="text-sm"><strong>Approved At:</strong> {new Date(student.approvedAt).toLocaleString()}</p>
                                                <p className="text-sm"><strong>Date of Joining:</strong> {new Date(student.dateOfJoining).toLocaleDateString()}</p>
                                                <p className="text-sm"><strong>Total Fees:</strong> ₹{student.fees}</p>
                                            </div>
                                        )}
                                        {student.registrationStatus === 'rejected' && (
                                            <div className="bg-red-50 p-4 rounded mt-4">
                                                <p className="text-sm text-red-800"><strong>Rejection Reason:</strong> {student.rejectionReason}</p>
                                            </div>
                                        )}

                                        {/* Pending Actions */}
                                        {student.registrationStatus === 'pending' && !actionType && (
                                            <div className="flex space-x-4 mt-6 pt-4 border-t">
                                                <button onClick={() => setActionType('approve')} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition">Approve Student</button>
                                                <button onClick={() => setActionType('reject')} className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition">Reject Student</button>
                                            </div>
                                        )}

                                        {/* Approve Form */}
                                        {actionType === 'approve' && (
                                            <div className="mt-6 p-4 bg-gray-50 rounded border border-gray-200">
                                                <h4 className="font-semibold mb-4 text-green-700">Approve Registration</h4>
                                                <div className="space-y-4">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Total Fees (₹)</label>
                                                        <input type="number" value={fees} onChange={e => setFees(e.target.value)} className="w-full px-3 py-2 border rounded" placeholder="Enter amount" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Date of Joining</label>
                                                        <input type="date" value={dateOfJoining} onChange={e => setDateOfJoining(e.target.value)} className="w-full px-3 py-2 border rounded" />
                                                    </div>
                                                    <div className="flex space-x-2 pt-2">
                                                        <button onClick={handleStatusUpdate} disabled={!fees || !dateOfJoining} className="px-4 py-2 bg-green-600 text-white rounded disabled:opacity-50">Confirm Approval</button>
                                                        <button onClick={() => setActionType(null)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded">Cancel</button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Reject Form */}
                                        {actionType === 'reject' && (
                                            <div className="mt-6 p-4 bg-gray-50 rounded border border-gray-200">
                                                <h4 className="font-semibold mb-4 text-red-700">Reject Registration</h4>
                                                <div className="space-y-4">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Rejection</label>
                                                        <textarea value={rejectionReason} onChange={e => setRejectionReason(e.target.value)} className="w-full px-3 py-2 border rounded" rows="3" placeholder="Explain why..." />
                                                    </div>
                                                    <div className="flex space-x-2 pt-2">
                                                        <button onClick={handleStatusUpdate} disabled={!rejectionReason} className="px-4 py-2 bg-red-600 text-white rounded disabled:opacity-50">Confirm Rejection</button>
                                                        <button onClick={() => setActionType(null)} className="px-4 py-2 bg-gray-200 text-gray-800 rounded">Cancel</button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* TAB 2: HISTORY */}
                                {activeTab === 'history' && (
                                    <div>
                                        {(!student.history || student.history.length === 0) ? (
                                            <p className="text-gray-500 italic">No edits made yet.</p>
                                        ) : (
                                            <div className="space-y-4">
                                                {[...student.history].reverse().map((entry, idx) => (
                                                    <div key={idx} className="bg-gray-50 p-4 rounded border border-gray-200">
                                                        <div className="flex justify-between text-sm text-gray-600 mb-2">
                                                            <span><strong>By:</strong> {entry.updatedBy}</span>
                                                            <span><strong>At:</strong> {new Date(entry.updatedAt).toLocaleString()}</span>
                                                        </div>
                                                        <div className="text-sm">
                                                            <strong>Changes:</strong>
                                                            <ul className="list-disc list-inside mt-1 space-y-1">
                                                                {Object.entries(entry.changes || {}).map(([field, vals]) => (
                                                                    <li key={field} className="text-gray-700">
                                                                        <span className="font-medium capitalize">{field}</span>: 
                                                                        {typeof vals === 'object' && vals !== null && 'from' in vals ? (
                                                                            <span className="ml-1">changed from <span className="line-through text-red-500">{String(vals.from)}</span> to <span className="text-green-600">{String(vals.to)}</span></span>
                                                                        ) : (
                                                                            <span className="ml-1">updated</span>
                                                                        )}
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* TAB 3: PAYMENTS */}
                                {activeTab === 'payments' && student.registrationStatus === 'approved' && (
                                    <div className="space-y-6">
                                        <div className="grid grid-cols-3 gap-4 mb-6">
                                            <div className="bg-gray-50 p-4 rounded text-center border">
                                                <p className="text-xs text-gray-500 uppercase">Total Fee</p>
                                                <p className="text-2xl font-bold text-gray-800">₹{student.fees}</p>
                                            </div>
                                            <div className="bg-green-50 p-4 rounded text-center border border-green-200">
                                                <p className="text-xs text-green-600 uppercase">Paid</p>
                                                <p className="text-2xl font-bold text-green-700">₹{student.paymentInfo?.totalPaid || 0}</p>
                                            </div>
                                            <div className="bg-red-50 p-4 rounded text-center border border-red-200">
                                                <p className="text-xs text-red-600 uppercase">Balance</p>
                                                <p className="text-2xl font-bold text-red-700">₹{student.paymentInfo?.balance || 0}</p>
                                            </div>
                                        </div>

                                        {(student.paymentInfo?.balance || 0) > 0 && (
                                            <form onSubmit={handleAddPayment} className="bg-white p-4 border border-blue-100 rounded-lg shadow-sm">
                                                <h4 className="font-semibold text-gray-800 mb-4">Add Payment</h4>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Amount (₹)</label>
                                                        <input 
                                                            type="number" 
                                                            required 
                                                            max={student.paymentInfo?.balance}
                                                            min={1}
                                                            value={paymentAmount} 
                                                            onChange={e => setPaymentAmount(e.target.value)} 
                                                            className="w-full px-3 py-2 border rounded" 
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
                                                        <select 
                                                            value={paymentMethod} 
                                                            onChange={e => setPaymentMethod(e.target.value)}
                                                            className="w-full px-3 py-2 border rounded"
                                                        >
                                                            <option value="Cash">Cash</option>
                                                            <option value="GPay">GPay</option>
                                                            <option value="Bank Transfer">Bank Transfer</option>
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <button type="submit" className="w-full py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700 transition font-medium">Submit Payment</button>
                                                    </div>
                                                </div>
                                            </form>
                                        )}
                                    </div>
                                )}

                            </div>
                        </>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-end p-6 border-t border-solid rounded-b border-blueGray-200">
                        <button
                            className="text-gray-500 background-transparent font-bold uppercase px-6 py-2 text-sm outline-none focus:outline-none mr-1 mb-1 ease-linear transition-all duration-150"
                            type="button"
                            onClick={onClose}
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default KTUStudentModal;
