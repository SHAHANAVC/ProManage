import React, { createContext, useState, useContext, useCallback } from 'react';
import * as ktuApi from '../api/ktuApi.js';
import { dispatchFinancialSync } from '../utils/syncEvents.js';


const KTUContext = createContext();

export const useKTU = () => useContext(KTUContext);

export const KTUProvider = ({ children }) => {
    const [registrations, setRegistrations] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const fetchRegistrations = useCallback(async (filters = {}) => {
        setLoading(true);
        setError(null);
        try {
            const data = await ktuApi.getRegistrations(filters);
            if (data.success) {
                setRegistrations(data.registrations);
                setTotalCount(data.totalCount);
            }
        } catch (err) {
            setError(err?.response?.data?.message || 'Failed to fetch registrations');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchStudentById = useCallback(async (id) => {
        setLoading(true);
        setError(null);
        try {
            const data = await ktuApi.getStudentById(id);
            if (data.success) {
                setSelectedStudent(data.student);
            }
        } catch (err) {
            setError(err?.response?.data?.message || 'Failed to fetch student details');
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    const updateStudentDetails = async (id, updatedData) => {
        try {
            const data = await ktuApi.updateStudentDetails(id, updatedData);
            if (data.success) {
                setSelectedStudent(data.student);
                // Also update the list if needed or let the component refetch
                return data;
            }
        } catch (err) {
            console.error(err);
            throw err;
        }
    };

    const updateStatus = async (id, statusData) => {
        try {
            const data = await ktuApi.updateStatus(id, statusData);
            if (data.success) {
                setSelectedStudent(data.student);
                return data;
            }
        } catch (err) {
            console.error(err);
            throw err;
        }
    };

    const addPayment = async (id, paymentData) => {
        try {
            const data = await ktuApi.addPayment(id, paymentData);
            if (data.success) {
                // Payment updates paymentInfo. We can fetchStudentById again or just update local state.
                setSelectedStudent((prev) => prev ? { ...prev, paymentInfo: data.paymentInfo } : prev);
                dispatchFinancialSync("payment-updated", data);
                return data;
            }
        } catch (err) {
            console.error(err);
            throw err;
        }
    };

    return (
        <KTUContext.Provider
            value={{
                registrations,
                totalCount,
                selectedStudent,
                loading,
                error,
                fetchRegistrations,
                fetchStudentById,
                updateStudentDetails,
                updateStatus,
                addPayment
            }}
        >
            {children}
        </KTUContext.Provider>
    );
};
