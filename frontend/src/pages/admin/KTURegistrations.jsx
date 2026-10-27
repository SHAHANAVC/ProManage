import React, { useEffect, useState } from "react";
import { useKTU } from "../../context/KTUContext";
import KTUStudentModal from "../../components/admin/KTUStudentModal";
import KTUEditModal from "../../components/admin/KTUEditModal";
import { updateStatus } from "../../api/ktuApi";
import useSWR from "swr";
import { fetcher } from "../../api";

const KTURegistrations = () => {
    const { fetchRegistrations } = useKTU();

    const [statusFilter, setStatusFilter] = useState("All");
    const [searchTerm, setSearchTerm] = useState("");
    const [page, setPage] = useState(1);
    const limit = 10;

    // Modal states
    const [isViewModalOpen, setIsViewModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedStudentId, setSelectedStudentId] = useState(null);
    
    // Construct URL with filters
    const queryParams = new URLSearchParams({
        status: statusFilter,
        search: searchTerm,
        page,
        limit
    }).toString();
    
    const { data, isLoading: loading, mutate } = useSWR(`/ktu-registrations?${queryParams}`, fetcher);
    
    const registrations = data?.registrations || [];
    const totalCount = data?.totalCount || 0;

    useEffect(() => {
        // Refetch when filters change using SWR's reactive keys
    }, [statusFilter, searchTerm, page]);

    const handleView = (id) => {
        setSelectedStudentId(id);
        setIsViewModalOpen(true);
    };

    const handleEdit = (id) => {
        setSelectedStudentId(id);
        setIsEditModalOpen(true);
    };

    const handleApprove = async (id) => {
        // Quick approve requires fees and dateOfJoining, so it's better to do this in the modal where admin can enter these fields.
        // For now, if they click approve here, we can open the View modal which has the approve form logic.
        setSelectedStudentId(id);
        setIsViewModalOpen(true);
    };

    const handleReject = async (id) => {
        // Same as approve, needs rejectionReason. Open View modal instead.
        setSelectedStudentId(id);
        setIsViewModalOpen(true);
    };

    const totalPages = Math.ceil(totalCount / limit) || 1;

    const getStatusBadge = (status) => {
        switch (status) {
            case "pending": return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium uppercase">PENDING</span>;
            case "approved": return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium uppercase">APPROVED</span>;
            case "rejected": return <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium uppercase">REJECTED</span>;
            default: return <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded-full text-xs font-medium uppercase">{status}</span>;
        }
    };

    return (
        <div className="p-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-gray-800"> Internship Registrations</h1>
            </div>

            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
                <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                    {/* Tabs */}
                    <div className="flex space-x-2">
                        {["All", "pending", "approved", "rejected"].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => { setStatusFilter(tab); setPage(1); }}
                                className={`px-4 py-2 rounded-md text-sm font-medium capitalize transition-colors ${
                                    statusFilter === tab
                                        ? "bg-blue-600 text-white"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                            >
                                {tab.toUpperCase()}
                            </button>
                        ))}
                    </div>

                    {/* Search */}
                    <div className="w-full md:w-64">
                        <input
                            type="text"
                            placeholder="Search name, phone, reg no..."
                            value={searchTerm}
                            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                            className="w-full px-4 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Form ID</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student Details</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Academic Details</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tech & Pref Date</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">Loading...</td>
                                </tr>
                            ) : registrations.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">No registrations found.</td>
                                </tr>
                            ) : (
                                registrations.map((student) => (
                                    <tr key={student._id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                            {student.formId}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900 capitalize">{student.name}</div>
                                            <div className="text-sm text-gray-500">{student.phone}</div>
                                            <div className="text-sm text-gray-500">{student.examRegistrationNumber}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-gray-900 capitalize">{student.college}</div>
                                            <div className="text-sm text-gray-500">{student.department} - {student.semester}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-gray-900 capitalize">{student.technologyPreferred}</div>
                                            <div className="text-sm text-gray-500">{new Date(student.preferredDate).toLocaleDateString()}</div>
                                            <div className="text-xs text-gray-400">Laptop: {student.laptopAvailable ? 'Yes' : 'No'}</div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getStatusBadge(student.registrationStatus)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium flex space-x-2">
                                            <button onClick={() => handleView(student._id)} className="text-blue-600 hover:text-blue-900 p-1 border rounded hover:bg-blue-50">View</button>
                                            <button onClick={() => handleEdit(student._id)} className="text-indigo-600 hover:text-indigo-900 p-1 border rounded hover:bg-indigo-50">Edit</button>
                                            
                                            {student.registrationStatus === "pending" && (
                                                <>
                                                    <button onClick={() => handleApprove(student._id)} className="text-green-600 hover:text-green-900 p-1 border rounded hover:bg-green-50">Approve</button>
                                                    <button onClick={() => handleReject(student._id)} className="text-red-600 hover:text-red-900 p-1 border rounded hover:bg-red-50">Reject</button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                
                {/* Pagination */}
                <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
                    <div className="flex-1 flex justify-between sm:hidden">
                        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">Previous</button>
                        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50">Next</button>
                    </div>
                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm text-gray-700">
                                Showing page <span className="font-medium">{page}</span> of <span className="font-medium">{totalPages}</span> ({totalCount} total results)
                            </p>
                        </div>
                        <div>
                            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
                                    Previous
                                </button>
                                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50">
                                    Next
                                </button>
                            </nav>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modals */}
            {isViewModalOpen && (
                <KTUStudentModal 
                    isOpen={isViewModalOpen} 
                    onClose={() => { setIsViewModalOpen(false); setSelectedStudentId(null); mutate(); }} 
                    studentId={selectedStudentId} 
                />
            )}

            {isEditModalOpen && (
                <KTUEditModal 
                    isOpen={isEditModalOpen} 
                    onClose={() => { setIsEditModalOpen(false); setSelectedStudentId(null); mutate(); }} 
                    studentId={selectedStudentId} 
                />
            )}
        </div>
    );
};

export default KTURegistrations;
