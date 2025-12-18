import api from './api';

export const complaintService = {
  // PUBLIC ENDPOINTS (No authentication required)
  
  // Create complaint without login
  createPublicComplaint: async (complaintData) => {
    const response = await api.post('/complaints/public', complaintData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Track complaint by ID (public)
  trackComplaint: async (complaintId) => {
    const response = await api.get(`/complaints/public/track/${complaintId}`);
    return response.data;
  },

  // Get all complaints (public view)
  getPublicComplaints: async (filters = {}) => {
    const response = await api.get('/complaints/public/all', { params: filters });
    return response.data;
  },

  // Verify complaint on blockchain (public)
  verifyPublicComplaint: async (id) => {
    const response = await api.get(`/complaints/public/verify/${id}`);
    return response.data;
  },

  // Add feedback for public complaint (no auth required)
  addPublicFeedback: async (id, feedbackData) => {
    const response = await api.post(`/complaints/public/${id}/feedback`, feedbackData);
    return response.data;
  },

  // AUTHENTICATED ENDPOINTS
  
  // Create complaint
  createComplaint: async (complaintData) => {
    const response = await api.post('/complaints', complaintData);
    return response.data;
  },

  // Upload complaint image
  uploadImage: async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const response = await api.post('/complaints/upload-image', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Get all complaints (with filters)
  getComplaints: async (filters = {}) => {
    const response = await api.get('/complaints', { params: filters });
    return response.data;
  },

  // Get single complaint
  getComplaint: async (id) => {
    const response = await api.get(`/complaints/${id}`);
    return response.data;
  },

  // Update complaint status
  updateStatus: async (id, statusData) => {
    const response = await api.patch(`/complaints/${id}/status`, statusData);
    return response.data;
  },

  // Assign complaint
  assignComplaint: async (id, assignedTo) => {
    const response = await api.patch(`/complaints/${id}/assign`, { assignedTo });
    return response.data;
  },

  // Add feedback/rating
  addFeedback: async (id, feedbackData) => {
    const response = await api.post(`/complaints/${id}/feedback`, feedbackData);
    return response.data;
  },

  // Get statistics
  getStats: async () => {
    const response = await api.get('/complaints/stats');
    return response.data;
  }
};

