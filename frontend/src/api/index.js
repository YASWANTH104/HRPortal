import client from './client';

export const authAPI = {
  login: (data) => client.post('/auth/login', data),
  logout: (refresh_token) => client.post('/auth/logout', { refresh_token }),
  refresh: (refresh_token) => client.post('/auth/refresh', { refresh_token }),
  changePassword: (data) => client.post('/auth/change-password', data),
  getMe: () => client.get('/auth/me'),
};

export const employeeAPI = {
  list: (params) => client.get('/employees', { params }),
  get: (id) => client.get(`/employees/${id}`),
  create: (data) => client.post('/employees', data),
  update: (id, data) => client.put(`/employees/${id}`, data),
  delete: (id) => client.delete(`/employees/${id}`),
  getTeam: (id) => client.get(`/employees/${id}/team`),
  getOrgChart: () => client.get('/employees/org-chart'),
  getDirectory: (params) => client.get('/employees/directory', { params }),
};

export const departmentAPI = {
  list: () => client.get('/departments'),
  get: (id) => client.get(`/departments/${id}`),
  create: (data) => client.post('/departments', data),
  update: (id, data) => client.put(`/departments/${id}`, data),
  delete: (id) => client.delete(`/departments/${id}`),
};

export const designationAPI = {
  list: (params) => client.get('/designations', { params }),
  create: (data) => client.post('/designations', data),
  update: (id, data) => client.put(`/designations/${id}`, data),
};

export const attendanceAPI = {
  clockIn: (data) => client.post('/attendance/clock-in', data || {}),
  clockOut: (data) => client.post('/attendance/clock-out', data || {}),
  getToday: () => client.get('/attendance/today'),
  getMy: (params) => client.get('/attendance/my', { params }),
  getSummary: (params) => client.get('/attendance/summary', { params }),
  getTeam: (params) => client.get('/attendance/team', { params }),
};

export const leaveAPI = {
  getTypes: () => client.get('/leaves/types'),
  getBalance: (params) => client.get('/leaves/balance', { params }),
  apply: (data) => client.post('/leaves/apply', data),
  getMy: (params) => client.get('/leaves/my', { params }),
  getApprovals: () => client.get('/leaves/approvals'),
  approve: (id) => client.put(`/leaves/${id}/approve`),
  reject: (id, data) => client.put(`/leaves/${id}/reject`, data),
  cancel: (id) => client.put(`/leaves/${id}/cancel`),
  getTeamCalendar: (params) => client.get('/leaves/team-calendar', { params }),
};

export const helpdeskAPI = {
  getCategories: () => client.get('/helpdesk/categories'),
  listTickets: (params) => client.get('/helpdesk/tickets', { params }),
  getTicket: (id) => client.get(`/helpdesk/tickets/${id}`),
  createTicket: (data) => client.post('/helpdesk/tickets', data),
  updateTicket: (id, data) => client.put(`/helpdesk/tickets/${id}`, data),
  addComment: (id, data) => client.post(`/helpdesk/tickets/${id}/comments`, data),
  getStats: () => client.get('/helpdesk/stats'),
};

export const dashboardAPI = {
  getEmployee: () => client.get('/dashboard/employee'),
  getManager: () => client.get('/dashboard/manager'),
  getAdmin: () => client.get('/dashboard/admin'),
};
