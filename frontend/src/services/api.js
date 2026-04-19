import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 15000,
})

// Request interceptor: attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Response interceptor: handle auth errors
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ─── Area APIs ────────────────────────────────────────────────────────────────

export const areaAPI = {
  getAll: (params = {}) => api.get('/areas', { params }),
  getById: (id) => api.get(`/areas/${id}`),
  create: (data) => api.post('/areas', data),
  update: (id, data) => api.put(`/areas/${id}`, data),
  delete: (id) => api.delete(`/areas/${id}`),
  compare: (ids) => api.post('/areas/compare/multi', { ids }),
  upload: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post('/areas/upload/file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  predict: (features) => api.get('/areas/predict', { params: features }),
  refreshPredictions: () => api.post('/areas/predict/refresh'),
  getCityStats: () => api.get('/areas/stats/cities'),
}

// ─── Auth APIs ────────────────────────────────────────────────────────────────

export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
}

export default api
