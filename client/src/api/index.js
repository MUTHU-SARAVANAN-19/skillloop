import api from './axios';

// All API calls in one place, grouped by module.
// Each returns the `data` part of the server's { success, message, data } response.
const get = (url, params) => api.get(url, { params }).then((res) => res.data.data);
const post = (url, body) => api.post(url, body).then((res) => res.data.data);
const put = (url, body) => api.put(url, body).then((res) => res.data.data);
const patch = (url, body) => api.patch(url, body).then((res) => res.data.data);
const del = (url) => api.delete(url).then((res) => res.data.data);

export const authApi = {
  register: (values) => post('/auth/register', values),
  login: (values) => post('/auth/login', values),
  logout: () => post('/auth/logout'),
  me: () => get('/auth/me'),
};

export const walletApi = {
  get: () => get('/wallet'),
  transactions: (params) => get('/wallet/transactions', params),
};

export const helpApi = {
  create: (values) => post('/help-requests', values),
  list: (params) => get('/help-requests', params),
  getById: (id) => get(`/help-requests/${id}`),
  offer: (id, values) => post(`/help-requests/${id}/offers`, values),
  respondToOffer: (offerId, status) => patch(`/help-offers/${offerId}/status`, { status }),
  markDone: (id) => post(`/help-requests/${id}/mark-done`),
  complete: (id) => post(`/help-requests/${id}/complete`),
  cancel: (id) => post(`/help-requests/${id}/cancel`),
};

export const usersApi = {
  myProfile: () => get('/users/me'),
  updateProfile: (changes) => put('/users/me', changes),
  changePassword: (values) => put('/users/me/password', values),
  search: (params) => get('/users', params),
  getById: (id) => get(`/users/${id}`),
};

export const skillsApi = {
  list: (params) => get('/skills', params),
  create: (values) => post('/skills', values),
  addToProfile: (values) => post('/user-skills', values),
  removeFromProfile: (id) => del(`/user-skills/${id}`),
};

export const exchangesApi = {
  create: (values) => post('/exchanges', values),
  list: (params) => get('/exchanges', params),
  setStatus: (id, status) => patch(`/exchanges/${id}/status`, { status }),
  complete: (id) => post(`/exchanges/${id}/complete`),
  feedback: (id, values) => post(`/exchanges/${id}/feedback`, values),
};

export const challengesApi = {
  create: (values) => post('/challenges', values),
  list: (params) => get('/challenges', params),
  getById: (id) => get(`/challenges/${id}`),
  setStatus: (id, status) => patch(`/challenges/${id}`, { status }),
  apply: (id, values) => post(`/challenges/${id}/applications`, values),
  applications: (id) => get(`/challenges/${id}/applications`),
  respondToApplication: (appId, status) => patch(`/applications/${appId}/status`, { status }),
  team: (id) => get(`/challenges/${id}/team`),
  myTeams: () => get('/teams/me'),
  tasks: (teamId) => get(`/teams/${teamId}/tasks`),
  createTask: (teamId, values) => post(`/teams/${teamId}/tasks`, values),
  updateTask: (taskId, changes) => patch(`/tasks/${taskId}`, changes),
  deleteTask: (taskId) => del(`/tasks/${taskId}`),
};

export const matchesApi = {
  people: (params) => get('/matches/people', params),
  challenges: (params) => get('/matches/challenges', params),
};

export const postsApi = {
  create: (values) => post('/posts', values),
  list: (params) => get('/posts', params),
  getById: (id) => get(`/posts/${id}`),
  remove: (id) => del(`/posts/${id}`),
  comment: (id, values) => post(`/posts/${id}/comments`, values),
  removeComment: (commentId) => del(`/comments/${commentId}`),
  like: (id) => post(`/posts/${id}/likes`),
  unlike: (id) => del(`/posts/${id}/likes`),
  report: (values) => post('/reports', values),
};

export const notificationsApi = {
  list: (params) => get('/notifications', params),
  markRead: (id) => patch(`/notifications/${id}/read`),
  markAllRead: () => patch('/notifications/read-all'),
};

export const adminApi = {
  dashboard: () => get('/admin/dashboard'),
  users: (params) => get('/admin/users', params),
  setUserStatus: (id, status) => patch(`/admin/users/${id}/status`, { status }),
  transactions: (params) => get('/admin/transactions', params),
  reports: (params) => get('/admin/reports', params),
  decideReport: (id, status) => patch(`/admin/reports/${id}`, { status }),
};
