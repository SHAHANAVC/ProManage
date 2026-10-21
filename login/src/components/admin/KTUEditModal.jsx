import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useKTU } from "../../context/KTUContext";
import { toISTDateInputString } from "../../utils/dateUtils";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  department: z.string().min(1, "Department is required"),
  semester: z.string().min(1, "Semester is required"),
  college: z.string().min(1, "College is required"),
  phone: z.string().regex(/^\d{10}$/, "Mobile No must be exactly 10 digits"),
  technologyPreferred: z.enum([
    "AI & Machine Learning",
    "AI & Robotics",
    "AI & Data Science",
    "Web Application Development (Python Django)",
    "Web Development (MERN Stack)",
    "Static Website Development (HTML5, CSS, Bootstrap, JS)",
    "UI / Frontend Development (React.js)",
    "Backend Development (Node.js, Express.js)",
    "Mobile Application Development (Flutter Dart)",
    "Embedded Systems Development",
    "IoT with Python",
    "Digital Marketing"
  ], { required_error: "Please select a technology" }),
  preferredDate: z.string().min(1, "Preferred Date is required"),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  examRegistrationNumber: z.string().min(10, "Exam Registration Number must be at least 10 characters long"),
  academicYear: z.string().optional(),
});

const KTUEditModal = ({ isOpen, onClose, studentId }) => {
    const { selectedStudent, fetchStudentById, updateStudentDetails, loading } = useKTU();
    const [serverError, setServerError] = useState("");

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm({
        resolver: zodResolver(schema),
    });

    useEffect(() => {
        if (isOpen && studentId) {
            fetchStudentById(studentId);
        }
    }, [isOpen, studentId, fetchStudentById]);

    useEffect(() => {
        if (selectedStudent && isOpen) {
            // Formatting preferredDate for the date input (YYYY-MM-DD)
            const formattedDate = selectedStudent.preferredDate 
                ? toISTDateInputString(selectedStudent.preferredDate)
                : "";

            reset({
                name: selectedStudent.name || "",
                department: selectedStudent.department || "",
                semester: selectedStudent.semester || "",
                college: selectedStudent.college || "",
                phone: selectedStudent.phone || "",
                technologyPreferred: selectedStudent.technologyPreferred || "",
                preferredDate: formattedDate,
                gender: selectedStudent.gender ? (selectedStudent.gender.charAt(0).toUpperCase() + selectedStudent.gender.slice(1).toLowerCase()) : "Male",
                examRegistrationNumber: selectedStudent.examRegistrationNumber || "",
                academicYear: selectedStudent.academicYear || selectedStudent.batchYear || "",
            });
        }
    }, [selectedStudent, reset, isOpen]);

    if (!isOpen) return null;

    const onSubmit = async (data) => {
        try {
            setServerError("");
            const payload = {
                ...data,
                gender: data.gender ? data.gender.toLowerCase() : "male",
                academicYear: data.academicYear || "",
                batchYear: data.academicYear || "",
            };
            
            await updateStudentDetails(studentId, payload);
            alert("Student details updated successfully");
            onClose();
        } catch (error) {
            setServerError(error?.response?.data?.message || "Failed to update details.");
        }
    };

    const student = selectedStudent;
    const lastHistory = student?.history?.length > 0 ? student.history[student.history.length - 1] : null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden overflow-y-auto outline-none focus:outline-none bg-black bg-opacity-50 backdrop-blur-sm">
            <div className="relative w-full max-w-4xl mx-auto my-6">
                <div className="relative flex flex-col w-full bg-white border-0 rounded-lg shadow-lg outline-none focus:outline-none">
                    
                    {/* Header */}
                    <div className="flex items-start justify-between p-5 border-b border-solid rounded-t border-blueGray-200 bg-gray-50">
                        <h3 className="text-xl font-semibold text-gray-800">
                            Edit Student - {student ? student.formId : "Loading..."}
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
                        <div className="relative p-6 flex-auto max-h-[70vh] overflow-y-auto">
                            
                            {serverError && (
                                <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-sm">
                                    <p>{serverError}</p>
                                </div>
                            )}

                            {/* Non-editable Info Header */}
                            <div className="bg-gray-100 p-4 rounded-md mb-6 flex flex-wrap gap-6 text-sm">
                                <div><span className="text-gray-500">Form ID:</span> <span className="font-semibold text-gray-800">{student.formId}</span></div>
                                <div><span className="text-gray-500">Status:</span> <span className="font-semibold text-gray-800 uppercase">{student.registrationStatus}</span></div>
                                <div><span className="text-gray-500">Registered On:</span> <span className="font-semibold text-gray-800">{new Date(student.createdAt).toLocaleDateString()}</span></div>
                            </div>

                            <form id="edit-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                                        <input type="text" {...register("name")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.name ? 'border-red-500' : 'border-gray-300'}`} />
                                        {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Mobile No</label>
                                        <input type="text" {...register("phone")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.phone ? 'border-red-500' : 'border-gray-300'}`} />
                                        {errors.phone && <p className="mt-1 text-sm text-red-600">{errors.phone.message}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">College</label>
                                        <input type="text" {...register("college")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.college ? 'border-red-500' : 'border-gray-300'}`} />
                                        {errors.college && <p className="mt-1 text-sm text-red-600">{errors.college.message}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                                        <input type="text" {...register("department")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.department ? 'border-red-500' : 'border-gray-300'}`} />
                                        {errors.department && <p className="mt-1 text-sm text-red-600">{errors.department.message}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                                        <input type="text" {...register("semester")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.semester ? 'border-red-500' : 'border-gray-300'}`} />
                                        {errors.semester && <p className="mt-1 text-sm text-red-600">{errors.semester.message}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Academic Year / Batch</label>
                                        <input type="text" placeholder="e.g. 2026-2029" {...register("academicYear")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.academicYear ? 'border-red-500' : 'border-gray-300'}`} />
                                        {errors.academicYear && <p className="mt-1 text-sm text-red-600">{errors.academicYear.message}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">KTU Exam Reg No</label>
                                        <input type="text" {...register("examRegistrationNumber")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.examRegistrationNumber ? 'border-red-500' : 'border-gray-300'}`} />
                                        {errors.examRegistrationNumber && <p className="mt-1 text-sm text-red-600">{errors.examRegistrationNumber.message}</p>}
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Technology Preferred</label>
                                        <select {...register("technologyPreferred")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.technologyPreferred ? 'border-red-500' : 'border-gray-300'}`}>
                                            <option value="">Select Technology</option>
                                            <option value="AI & Machine Learning">AI & Machine Learning</option>
                                            <option value="AI & Robotics">AI & Robotics</option>
                                            <option value="AI & Data Science">AI & Data Science</option>
                                            <option value="Web Application Development (Python Django)">Web Application Development (Python Django)</option>
                                            <option value="Web Development (MERN Stack)">Web Development (MERN Stack)</option>
                                            <option value="Static Website Development (HTML5, CSS, Bootstrap, JS)">Static Website Development (HTML5, CSS, Bootstrap, JS)</option>
                                            <option value="UI / Frontend Development (React.js)">UI / Frontend Development (React.js)</option>
                                            <option value="Backend Development (Node.js, Express.js)">Backend Development (Node.js, Express.js)</option>
                                            <option value="Mobile Application Development (Flutter Dart)">Mobile Application Development (Flutter Dart)</option>
                                            <option value="Embedded Systems Development">Embedded Systems Development</option>
                                            <option value="IoT with Python">IoT with Python</option>
                                            <option value="Digital Marketing">Digital Marketing</option>
                                        </select>
                                        {errors.technologyPreferred && <p className="mt-1 text-sm text-red-600">{errors.technologyPreferred.message}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Date</label>
                                        <input type="date" {...register("preferredDate")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.preferredDate ? 'border-red-500' : 'border-gray-300'}`} />
                                        {errors.preferredDate && <p className="mt-1 text-sm text-red-600">{errors.preferredDate.message}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                                        <select {...register("gender")} className={`w-full px-3 py-2 border rounded-md focus:ring-blue-500 focus:border-blue-500 ${errors.gender ? 'border-red-500' : 'border-gray-300'}`}>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                        {errors.gender && <p className="mt-1 text-sm text-red-600">{errors.gender.message}</p>}
                                    </div>

                                </div>
                            </form>

                            {/* Edit History Note */}
                            {lastHistory && (
                                <div className="mt-8 pt-4 border-t border-gray-200 text-sm text-gray-500 italic">
                                    Last edited by {lastHistory.updatedBy} on {new Date(lastHistory.updatedAt).toLocaleString()}
                                </div>
                            )}

                        </div>
                    )}

                    {/* Footer */}
                    <div className="flex items-center justify-end p-4 border-t border-solid rounded-b border-blueGray-200 bg-gray-50">
                        <button
                            className="text-gray-500 hover:text-gray-700 background-transparent font-bold uppercase px-6 py-2 text-sm outline-none focus:outline-none mr-1 mb-1"
                            type="button"
                            onClick={onClose}
                        >
                            Cancel
                        </button>
                        <button
                            form="edit-form"
                            type="submit"
                            disabled={isSubmitting || loading}
                            className={`bg-blue-600 text-white font-bold uppercase text-sm px-6 py-3 rounded shadow hover:shadow-lg outline-none focus:outline-none mr-1 mb-1 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {isSubmitting ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default KTUEditModal;
