import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      const isAuthPublic =
        url.includes('/api/auth/login') ||
        url.includes('/api/auth/register') ||
        url.includes('/api/auth/forgot-password') ||
        url.includes('/api/auth/verify-otp') ||
        url.includes('/api/auth/reset-password');
      if (!isAuthPublic) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => {
    const formData = new FormData();
    formData.append('username', data.username);
    formData.append('password', data.password);
    return api.post('/api/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },
  getMe: () => api.get('/api/auth/me'),
  updateProfile: (data) => api.patch('/api/auth/me', data),
  changePassword: (data) => api.post('/api/auth/change-password', data),
  forgotPassword: (email) => api.post('/api/auth/forgot-password', { email }),
  verifyOtp: (email, otp) => api.post('/api/auth/verify-otp', { email, otp }),
  resetPassword: (data) => api.post('/api/auth/reset-password', data),
};

// Semester API
export const semesterAPI = {
  getAll: () => api.get('/api/semesters/'),
  getOne: (id) => api.get(`/api/semesters/${id}`),
  create: (data) => api.post('/api/semesters/', data),
  update: (id, data) => api.put(`/api/semesters/${id}`, data),
  delete: (id) => api.delete(`/api/semesters/${id}`),
};

// Course API
export const courseAPI = {
  getBySemester: (semesterId) => api.get(`/api/courses/semester/${semesterId}`),
  getOne: (id) => api.get(`/api/courses/${id}`),
  create: (data) => api.post('/api/courses/', data),
  update: (id, data) => api.put(`/api/courses/${id}`, data),
  delete: (id) => api.delete(`/api/courses/${id}`),
};

// GPA API
export const gpaAPI = {
  getSummary: () => api.get('/api/gpa/summary'),
  getGradeTable: () => api.get('/api/gpa/grade-table'),
};

// Goal API (mục tiêu GPA tốt nghiệp)
export const goalAPI = {
  get: () => api.get('/api/goals/me'),
  save: (data) => api.put('/api/goals/me', data),
  delete: () => api.delete('/api/goals/me'),
  saveCourse: (code, letterGrade) =>
    api.put(`/api/goals/me/courses/${encodeURIComponent(code)}`, { letter_grade: letterGrade }),
  deleteCourse: (code) => api.delete(`/api/goals/me/courses/${encodeURIComponent(code)}`),
};

// Announcement API (thông báo)
export const announcementAPI = {
  // Công khai, dùng ở trang đăng nhập.
  getPublic: () => api.get('/api/announcements/public'),
  getAll: () => api.get('/api/announcements/'),
};

// Transcript API (nhập bảng điểm PDF)
export const transcriptAPI = {
  preview: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/api/transcripts/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  import: (data) => api.post('/api/transcripts/import', data),
};

// Catalog API
export const catalogAPI = {
  getAll: (search = '') => api.get(`/api/catalog/${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  bulkAdd: (data) => api.post('/api/catalog/bulk-add', data),
  getCount: () => api.get('/api/catalog/count'),
};

// Curriculum API (chương trình đào tạo)
export const curriculumAPI = {
  // Môn chung + môn ngành của user đang đăng nhập.
  getMine: () => api.get('/api/curriculum/me'),
};

// Cohort API (khóa học)
export const cohortAPI = {
  getAll: () => api.get('/api/cohorts/'),
};

// Major API (ngành học)
export const majorAPI = {
  getAll: (params = {}) =>
    api.get('/api/majors/', {
      params: {
        ...(params.majorType ? { major_type: params.majorType } : {}),
        ...(params.cohortId ? { cohort_id: params.cohortId } : {}),
      },
    }),
};

