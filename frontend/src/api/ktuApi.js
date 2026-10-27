import api from "../api.jsx";

// Public route for registration
export const registerStudent = async (data) => {
    const response = await api.post('/ktu/register', data);
    return response.data;
};

// Protected routes (Admin / SuperAdmin)
export const getRegistrations = async (params) => {
    // params can include: status, search, page, limit
    const response = await api.get('/ktu/registrations', { params });
    return response.data;
};

export const getStudentById = async (id) => {
    const response = await api.get(`/ktu/registrations/${id}`);
    return response.data;
};

export const updateStudentDetails = async (id, data) => {
    const response = await api.patch(`/ktu/registrations/${id}`, data);
    return response.data;
};

export const updateStatus = async (id, data) => {
    // data: { status, rejectionReason, fees, dateOfJoining }
    const response = await api.patch(`/ktu/registrations/${id}/status`, data);
    return response.data;
};

export const addPayment = async (id, data) => {
    // data: { amount, paymentMethod }
    const response = await api.post(`/ktu/registrations/${id}/payment`, data);
    return response.data;
};
