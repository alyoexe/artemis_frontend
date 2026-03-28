import api from './axiosInstance';

// Auth APIs
export const registerUser = (payload) => api.post('auth/register/', payload);
export const obtainToken = (credentials) => api.post('auth/token/', credentials);
export const refreshToken = (refresh) => api.post('auth/token/refresh/', { refresh });

// User APIs (System Administrator only)
export const getUsers = (params) => api.get('users/', { params });
export const createUser = (userData) => api.post('users/', userData);

export const getUserById = (id) => api.get(`users/${id}/`);
export const patchUserById = (id, userData) => api.patch(`users/${id}/`, userData);
export const deleteUserById = (id) => api.delete(`users/${id}/`);

// User helper APIs (System Administrator / Data Steward)
export const getTechnicians = () => api.get('users/technicians/');

// Document APIs
export const createDocument = (documentData) => api.post('documents/', documentData);

export const getDocuments = ({ status, ...rest } = {}) => {
  // Field Technician should see READY only; backend should enforce this.
  // Frontend may pass explicit status to make request as intended.
  const params = { ...rest };
  if (status) params.status = status;
  return api.get('documents/', { params });
};

export const getDocumentById = (id) => api.get(`documents/${id}/`);
export const patchDocumentById = (id, data) => api.patch(`documents/${id}/`, data);
export const putDocumentById = (id, data) => api.put(`documents/${id}/`, data);
export const deleteDocumentById = (id) => api.delete(`documents/${id}/`);

// Maintenance (System Administrator only)
export const cleanupOrphanDocuments = (payload = {}) => api.post('documents/cleanup-orphans/', payload);

export const patchDocumentStatus = (id, statusData, { pipelineToken } = {}) => {
  const headers = {};
  if (pipelineToken) {
    headers['X-PIPELINE-TOKEN'] = pipelineToken;
  }
  return api.patch(`documents/${id}/status/`, statusData, { headers });
};

// Lookup APIs
export const getVendors = () => api.get('vendors/');
export const createVendor = (data) => api.post('vendors/', data);
export const getVendorById = (id) => api.get(`vendors/${id}/`);
export const patchVendorById = (id, data) => api.patch(`vendors/${id}/`, data);
export const deleteVendorById = (id) => api.delete(`vendors/${id}/`);

export const getEquipmentCategories = () => api.get('equipment-categories/');
export const createEquipmentCategory = (data) => api.post('equipment-categories/', data);
export const getEquipmentCategoryById = (id) => api.get(`equipment-categories/${id}/`);
export const patchEquipmentCategoryById = (id, data) => api.patch(`equipment-categories/${id}/`, data);
export const deleteEquipmentCategoryById = (id) => api.delete(`equipment-categories/${id}/`);

// Optional helpers (frontend role gating)
export const shouldAllowDocumentStatusUpdate = (user) => {
  return user?.role === 'SYSTEM_ADMINISTRATOR' || user?.role === 'DATA_STEWARD';
};
