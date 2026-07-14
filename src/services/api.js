// React API layer for Attendance & Leave Management System
// Connected directly to Google Sheets backend via Google Apps Script Web App POST endpoints.

// 1. Set this to false to connect to your live Google Sheets backend!
// Set to true if you want to run offline using browser localStorage database simulation.
const USE_MOCK = false;

// 2. Google Apps Script Web App Deployment URL
const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbyKwUi4DE2xFZyzoGkqaaO3wvMLERopXjc7EP2lBBAj_cS_MptRQOe5-cRDMBUR_5GbMA/exec";

// Helper to make POST request to Apps Script Web App using Content-Type text/plain to avoid preflight CORS blockers
const callWebAPI = async (action, payload = {}) => {
  try {
    const response = await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({ action, payload })
    });
    if (!response.ok) {
      throw new Error(`Server returned HTTP status ${response.status}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error(`API Call failed [${action}]:`, error);
    return { success: false, message: `Network error: ${error.message}` };
  }
};

// Helper to format date-time string "yyyy-MM-dd HH:mm:ss" to human-readable "hh:mm AM/PM"
const formatTimeHelper = (dateTimeStr) => {
  if (!dateTimeStr || dateTimeStr === '-' || dateTimeStr === 'null') return '-';
  // If it's already in 12-hour AM/PM format, return it
  if (dateTimeStr.includes('AM') || dateTimeStr.includes('PM')) return dateTimeStr;
  
  try {
    // Expected: "2026-07-02 14:35:10"
    const parts = dateTimeStr.split(' ');
    if (parts.length >= 2) {
      const timeParts = parts[1].split(':');
      let hr = parseInt(timeParts[0], 10);
      const min = timeParts[1];
      const ampm = hr >= 12 ? 'PM' : 'AM';
      hr = hr % 12 || 12;
      return `${String(hr).padStart(2, '0')}:${min} ${ampm}`;
    }
  } catch (e) {}
  return dateTimeStr;
};

/* ======================================================================
   LOCAL STORAGE DATABASE MOCK FALLBACK (Runs when USE_MOCK is true)
   ====================================================================== */
const initMockDB = () => {
  if (!USE_MOCK) return;

  const getOrSet = (key, defaultVal) => {
    const val = localStorage.getItem(key);
    if (!val) {
      localStorage.setItem(key, JSON.stringify(defaultVal));
      return defaultVal;
    }
    return JSON.parse(val);
  };

  getOrSet('att_users', [
    {
      user_id: 1,
      employee_code: "EMP0001",
      full_name: "System Admin",
      email: "admin@company.com",
      phone: "9999999999",
      password: "admin123",
      role_id: 1,
      department: "Management",
      designation: "Administrator",
      joining_date: "2026-07-02",
      status: "active"
    },
    {
      user_id: 2,
      employee_code: "EMP0002",
      full_name: "Alice Employee",
      email: "employee@company.com",
      phone: "9876543210",
      password: "password123",
      role_id: 2,
      department: "Engineering",
      designation: "Software Engineer",
      joining_date: "2026-07-02",
      status: "active"
    }
  ]);

  getOrSet('att_logs', []);
  getOrSet('att_leaves', []);
  getOrSet('att_audits', []);
};

initMockDB();

const getLocalData = (key) => JSON.parse(localStorage.getItem(key));
const setLocalData = (key, data) => localStorage.setItem(key, JSON.stringify(data));

const writeLocalAudit = (userId, action, module, oldValue, newValue) => {
  const audits = getLocalData('att_audits') || [];
  audits.unshift({
    log_id: Date.now(),
    user_id: userId,
    action,
    module,
    old_value: String(oldValue),
    new_value: String(newValue),
    ip_address: '127.0.0.1',
    created_at: new Date().toISOString().replace('T', ' ').substring(0, 19)
  });
  setLocalData('att_audits', audits);
};

/* ======================================================================
   API EXPORTS
   ====================================================================== */
export const api = {
  // 1. Authentication
  loginUser: async (email, password) => {
    if (!USE_MOCK) {
      return callWebAPI('login', { email, password });
    } else {
      await new Promise(r => setTimeout(r, 600));
      const users = getLocalData('att_users') || [];
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      if (user) {
        if (user.status !== 'active') {
          return { success: false, message: "Account is inactive. Please contact admin." };
        }
        writeLocalAudit(user.user_id, 'LOGIN', 'mas_users', '', '');
        return { success: true, user };
      }
      return { success: false, message: "Invalid email or password" };
    }
  },

  registerEmployee: async (data) => {
    if (!USE_MOCK) {
      return callWebAPI('register', data);
    } else {
      await new Promise(r => setTimeout(r, 600));
      const users = getLocalData('att_users') || [];
      const email = data.email.trim().toLowerCase();
      if (users.some(u => u.email.toLowerCase() === email)) {
        return { success: false, message: "Email already registered" };
      }
      const nextId = users.length > 0 ? Math.max(...users.map(u => u.user_id)) + 1 : 1;
      const empCode = `EMP${String(nextId).padStart(4, '0')}`;
      const newUser = {
        user_id: nextId,
        employee_code: empCode,
        full_name: data.full_name,
        email,
        phone: data.phone || '',
        password: data.password,
        role_id: 2,
        department: data.department || '',
        designation: data.designation || '',
        joining_date: data.joining_date || new Date().toISOString().substring(0, 10),
        status: 'active'
      };
      users.push(newUser);
      setLocalData('att_users', users);
      writeLocalAudit(nextId, 'REGISTER', 'mas_users', '', email);
      return { success: true, message: 'Registration successful', user_id: nextId, employee_code: empCode };
    }
  },

  resetPassword: async (email, newPassword) => {
    if (!USE_MOCK) {
      return callWebAPI('resetPassword', { email, newPassword });
    } else {
      await new Promise(r => setTimeout(r, 600));
      const users = getLocalData('att_users') || [];
      const idx = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
      if (idx !== -1) {
        users[idx].password = newPassword;
        setLocalData('att_users', users);
        writeLocalAudit(users[idx].user_id, 'RESET_PASSWORD', 'mas_users', '', '');
        return { success: true, message: 'Password reset successful' };
      }
      return { success: false, message: 'Email not found' };
    }
  },

  // 2. Attendance (Employee Portal)
  getTodayAttendance: async (userId) => {
    if (!USE_MOCK) {
      const res = await callWebAPI('todayAttendance', { userId });
      if (res) {
        return {
          ...res,
          check_in: formatTimeHelper(res.check_in),
          check_out: formatTimeHelper(res.check_out)
        };
      }
      return null;
    } else {
      const logs = getLocalData('att_logs') || [];
      const today = new Date().toISOString().substring(0, 10);
      const log = logs.find(l => String(l.user_id) === String(userId) && l.attendance_date === today);
      return log || null;
    }
  },

  markCheckIn: async (userId) => {
    if (!USE_MOCK) {
      return callWebAPI('checkIn', { userId });
    } else {
      await new Promise(r => setTimeout(r, 500));
      const logs = getLocalData('att_logs') || [];
      const today = new Date().toISOString().substring(0, 10);
      const exists = logs.some(l => String(l.user_id) === String(userId) && l.attendance_date === today);
      if (exists) return { success: false, message: 'Already checked in today' };
      
      const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      logs.push({
        attendance_id: Date.now(),
        user_id: userId,
        attendance_date: today,
        check_in: ts,
        check_out: '',
        working_hours: '',
        attendance_status: 'Present'
      });
      setLocalData('att_logs', logs);
      writeLocalAudit(userId, 'CHECK_IN', 'emp_attendance', '', ts);
      return { success: true, message: 'Checked in successfully', time: ts };
    }
  },

  markCheckOut: async (userId) => {
    if (!USE_MOCK) {
      return callWebAPI('checkOut', { userId });
    } else {
      await new Promise(r => setTimeout(r, 500));
      const logs = getLocalData('att_logs') || [];
      const today = new Date().toISOString().substring(0, 10);
      const idx = logs.findIndex(l => String(l.user_id) === String(userId) && l.attendance_date === today);
      if (idx === -1) return { success: false, message: 'Please check in first' };
      if (logs[idx].check_out) return { success: false, message: 'Already checked out today' };

      const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      logs[idx].check_out = ts;
      logs[idx].working_hours = '8.00';
      setLocalData('att_logs', logs);
      writeLocalAudit(userId, 'CHECK_OUT', 'emp_attendance', '', ts);
      return { success: true, message: 'Checked out successfully', time: ts, hours: '8.00' };
    }
  },

  getMyAttendanceHistory: async (userId) => {
    if (!USE_MOCK) {
      const res = await callWebAPI('myAttendanceHistory', { userId });
      if (Array.isArray(res)) {
        return res.map(l => ({
          ...l,
          check_in: formatTimeHelper(l.check_in),
          check_out: formatTimeHelper(l.check_out)
        }));
      }
      return [];
    } else {
      const logs = getLocalData('att_logs') || [];
      return logs.filter(l => String(l.user_id) === String(userId)).reverse();
    }
  },

  // 3. Leaves (Employee Portal)
  submitLeaveRequest: async (userId, data) => {
    if (!USE_MOCK) {
      return callWebAPI('applyLeave', { userId, data });
    } else {
      await new Promise(r => setTimeout(r, 600));
      const leaves = getLocalData('att_leaves') || [];
      const users = getLocalData('att_users') || [];
      const u = users.find(user => user.user_id === userId);
      
      const d1 = new Date(data.from_date);
      const d2 = new Date(data.to_date);
      const days = Math.round((d2 - d1) / 86400000) + 1;
      const token = 'LR-' + new Date().toISOString().substring(0, 10).replace(/-/g, '') + '-' + String(leaves.length + 1).padStart(4, '0');
      
      const newLeave = {
        leave_id: Date.now(),
        user_id: userId,
        employee_name: u ? u.full_name : 'Unknown',
        leave_type: data.leave_type,
        from_date: data.from_date,
        to_date: data.to_date,
        total_days: days,
        reason: data.reason,
        manager_status: 'Pending',
        manager_remark: '',
        manager_action_date: '',
        hr_status: 'Pending',
        hr_remark: '',
        hr_action_date: '',
        final_status: 'Pending',
        token_request: token
      };
      leaves.push(newLeave);
      setLocalData('att_leaves', leaves);
      writeLocalAudit(userId, 'APPLY_LEAVE', 'emp_leaves', '', data.leave_type);
      return { success: true, message: 'Leave applied successfully', leave_id: newLeave.leave_id, token_request: token };
    }
  },

  getMyLeaveRequests: async (userId) => {
    if (!USE_MOCK) {
      const res = await callWebAPI('myLeaves', { userId });
      if (Array.isArray(res)) {
        return res.map(l => ({
          ...l,
          days: l.total_days, // Map total_days -> days
          manager_approval: l.manager_status, // Map manager_status -> manager_approval
          hr_approval: l.hr_status // Map hr_status -> hr_approval
        }));
      }
      return [];
    } else {
      const leaves = getLocalData('att_leaves') || [];
      return leaves.filter(l => String(l.user_id) === String(userId)).map(l => ({
        ...l,
        days: l.total_days,
        manager_approval: l.manager_status,
        hr_approval: l.hr_status
      })).reverse();
    }
  },

  // 4. Admin Portal Stats & Records
  getOverviewStats: async () => {
    if (!USE_MOCK) {
      const res = await callWebAPI('dashboardStats');
      if (res) {
        return {
          total_users: res.totalUsers,
          admins: res.admins,
          employees: res.employees,
          pending_leaves: res.pendingLeaves
        };
      }
      return { total_users: 0, admins: 0, employees: 0, pending_leaves: 0 };
    } else {
      const users = getLocalData('att_users') || [];
      const leaves = getLocalData('att_leaves') || [];
      return {
        total_users: users.length,
        admins: users.filter(u => u.role_id === 1).length,
        employees: users.filter(u => u.role_id === 2).length,
        pending_leaves: leaves.filter(l => l.final_status === 'Pending').length
      };
    }
  },

  getPendingManagerLeaves: async () => {
    if (!USE_MOCK) {
      const res = await callWebAPI('managerPendingLeaves');
      if (Array.isArray(res)) {
        return res.map(l => ({
          ...l,
          days: l.total_days // Map total_days -> days
        }));
      }
      return [];
    } else {
      const leaves = getLocalData('att_leaves') || [];
      return leaves.filter(l => l.manager_status === 'Pending').map(l => ({
        ...l,
        days: l.total_days
      }));
    }
  },

  getPendingHrLeaves: async () => {
    if (!USE_MOCK) {
      const res = await callWebAPI('hrPendingLeaves');
      if (Array.isArray(res)) {
        return res.map(l => ({
          ...l,
          days: l.total_days,
          manager_approval: l.manager_status,
          hr_approval: l.hr_status
        }));
      }
      return [];
    } else {
      const leaves = getLocalData('att_leaves') || [];
      return leaves.filter(l => l.manager_status === 'Approved' && l.hr_status === 'Pending').map(l => ({
        ...l,
        days: l.total_days,
        manager_approval: l.manager_status,
        hr_approval: l.hr_status
      }));
    }
  },

  getAllLeaveRecords: async () => {
    if (!USE_MOCK) {
      const res = await callWebAPI('allLeavesForBoss');
      if (Array.isArray(res)) {
        return res.map(l => ({
          ...l,
          days: l.total_days,
          manager_approval: l.manager_status,
          hr_approval: l.hr_status
        }));
      }
      return [];
    } else {
      const leaves = getLocalData('att_leaves') || [];
      return leaves.map(l => ({
        ...l,
        days: l.total_days,
        manager_approval: l.manager_status,
        hr_approval: l.hr_status
      }));
    }
  },

  getEmployees: async () => {
    if (!USE_MOCK) {
      return callWebAPI('allEmployees');
    } else {
      return getLocalData('att_users') || [];
    }
  },

  getAuditLogs: async () => {
    if (!USE_MOCK) {
      const res = await callWebAPI('auditLogs');
      if (Array.isArray(res)) {
        return res.map(l => ({
          ...l,
          timestamp: l.created_at // Map created_at -> timestamp
        }));
      }
      return [];
    } else {
      const audits = getLocalData('att_audits') || [];
      return audits.map(a => ({
        ...a,
        timestamp: a.created_at
      }));
    }
  },

  // 5. Approval Actions
  approveLeaveManager: async (adminUserId, leaveId, remark) => {
    if (!USE_MOCK) {
      return callWebAPI('managerAction', { leaveId, status: 'Approved', remark });
    } else {
      await new Promise(r => setTimeout(r, 500));
      const leaves = getLocalData('att_leaves') || [];
      const idx = leaves.findIndex(l => l.leave_id === leaveId);
      if (idx !== -1) {
        leaves[idx].manager_status = 'Approved';
        leaves[idx].manager_remark = remark;
        leaves[idx].manager_action_date = new Date().toISOString().replace('T', ' ').substring(0, 19);
        leaves[idx].hr_status = 'Pending';
        setLocalData('att_leaves', leaves);
        writeLocalAudit(adminUserId, 'MANAGER_ACTION', 'emp_leaves', 'Pending', 'Approved');
        return { success: true, message: 'Leave Approved by manager' };
      }
      return { success: false, message: 'Leave request not found' };
    }
  },

  rejectLeaveManager: async (adminUserId, leaveId, remark) => {
    if (!USE_MOCK) {
      return callWebAPI('managerAction', { leaveId, status: 'Rejected', remark });
    } else {
      await new Promise(r => setTimeout(r, 500));
      const leaves = getLocalData('att_leaves') || [];
      const idx = leaves.findIndex(l => l.leave_id === leaveId);
      if (idx !== -1) {
        leaves[idx].manager_status = 'Rejected';
        leaves[idx].manager_remark = remark;
        leaves[idx].manager_action_date = new Date().toISOString().replace('T', ' ').substring(0, 19);
        leaves[idx].hr_status = 'Not Applicable';
        leaves[idx].final_status = 'Rejected';
        setLocalData('att_leaves', leaves);
        writeLocalAudit(adminUserId, 'MANAGER_ACTION', 'emp_leaves', 'Pending', 'Rejected');
        return { success: true, message: 'Leave Rejected by manager' };
      }
      return { success: false, message: 'Leave request not found' };
    }
  },

  approveLeaveHr: async (adminUserId, leaveId, remark) => {
    if (!USE_MOCK) {
      return callWebAPI('hrAction', { leaveId, status: 'Approved', remark });
    } else {
      await new Promise(r => setTimeout(r, 500));
      const leaves = getLocalData('att_leaves') || [];
      const idx = leaves.findIndex(l => l.leave_id === leaveId);
      if (idx !== -1) {
        leaves[idx].hr_status = 'Approved';
        leaves[idx].hr_remark = remark;
        leaves[idx].hr_action_date = new Date().toISOString().replace('T', ' ').substring(0, 19);
        leaves[idx].final_status = 'Approved';
        setLocalData('att_leaves', leaves);
        writeLocalAudit(adminUserId, 'HR_ACTION', 'emp_leaves', 'Pending', 'Approved');
        return { success: true, message: 'Leave Approved by HR' };
      }
      return { success: false, message: 'Leave request not found' };
    }
  },

  rejectLeaveHr: async (adminUserId, leaveId, remark) => {
    if (!USE_MOCK) {
      return callWebAPI('hrAction', { leaveId, status: 'Rejected', remark });
    } else {
      await new Promise(r => setTimeout(r, 500));
      const leaves = getLocalData('att_leaves') || [];
      const idx = leaves.findIndex(l => l.leave_id === leaveId);
      if (idx !== -1) {
        leaves[idx].hr_status = 'Rejected';
        leaves[idx].hr_remark = remark;
        leaves[idx].hr_action_date = new Date().toISOString().replace('T', ' ').substring(0, 19);
        leaves[idx].final_status = 'Rejected';
        setLocalData('att_leaves', leaves);
        writeLocalAudit(adminUserId, 'HR_ACTION', 'emp_leaves', 'Pending', 'Rejected');
        return { success: true, message: 'Leave Rejected by HR' };
      }
      return { success: false, message: 'Leave request not found' };
    }
  },

  // 6. User Management
  updateEmployee: async (adminUserId, employeeId, data) => {
    if (!USE_MOCK) {
      return callWebAPI('updateEmployee', { userId: employeeId, data });
    } else {
      await new Promise(r => setTimeout(r, 600));
      const users = getLocalData('att_users') || [];
      const idx = users.findIndex(u => u.user_id === employeeId);
      if (idx !== -1) {
        const oldVal = JSON.stringify({ name: users[idx].full_name, dept: users[idx].department, desig: users[idx].designation });
        users[idx].full_name = data.full_name;
        users[idx].phone = data.phone;
        users[idx].department = data.department;
        users[idx].designation = data.designation;
        setLocalData('att_users', users);
        writeLocalAudit(adminUserId, 'UPDATE_EMPLOYEE', 'mas_users', oldVal, JSON.stringify(data));
        return { success: true, message: 'Employee updated successfully' };
      }
      return { success: false, message: 'Employee not found' };
    }
  },

  toggleEmployeeStatus: async (adminUserId, employeeId) => {
    if (!USE_MOCK) {
      return callWebAPI('toggleEmployeeStatus', { userId: employeeId });
    } else {
      await new Promise(r => setTimeout(r, 500));
      const users = getLocalData('att_users') || [];
      const idx = users.findIndex(u => u.user_id === employeeId);
      if (idx !== -1) {
        const oldVal = users[idx].status;
        const newStatus = oldVal === 'active' ? 'inactive' : 'active';
        users[idx].status = newStatus;
        setLocalData('att_users', users);
        writeLocalAudit(adminUserId, 'TOGGLE_STATUS', 'mas_users', oldVal, newStatus);
        return { success: true, message: `Status updated to ${newStatus}`, status: newStatus };
      }
      return { success: false, message: 'Employee not found' };
    }
  }
};
