import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function AdminDashboard({ 
  user, 
  activeTab, 
  setActiveTab,
  showToast, 
  beginProgress, 
  endProgress,
  onEditEmployee 
}) {
  // Stats
  const [stats, setStats] = useState({ total_users: 0, admins: 0, employees: 0, pending_leaves: 0 });
  const [statsLoading, setStatsLoading] = useState(false);

  // Leave Approvals / Records
  const [managerLeaves, setManagerLeaves] = useState([]);
  const [hrLeaves, setHrLeaves] = useState([]);
  const [allLeaves, setAllLeaves] = useState([]);
  const [leavesLoading, setLeavesLoading] = useState(false);

  // Remarks state for approvals (mapping leave_id to text input value)
  const [remarks, setRemarks] = useState({});

  // Employee Directory
  const [employees, setEmployees] = useState([]);
  const [filteredEmployees, setFilteredEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [uniqueDepts, setUniqueDepts] = useState([]);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // Loaders
  const loadOverviewStats = async () => {
    setStatsLoading(true);
    try {
      const res = await api.getOverviewStats();
      setStats(res);
    } catch (e) {
      showToast('Failed to load overview statistics', 'error');
    } finally {
      setStatsLoading(false);
    }
  };

  const loadManagerApprovals = async () => {
    setLeavesLoading(true);
    try {
      const res = await api.getPendingManagerLeaves();
      setManagerLeaves(res);
    } catch (e) {
      showToast('Failed to load manager approvals', 'error');
    } finally {
      setLeavesLoading(false);
    }
  };

  const loadHrApprovals = async () => {
    setLeavesLoading(true);
    try {
      const res = await api.getPendingHrLeaves();
      setHrLeaves(res);
    } catch (e) {
      showToast('Failed to load HR approvals', 'error');
    } finally {
      setLeavesLoading(false);
    }
  };

  const loadAllLeaveRecords = async () => {
    setLeavesLoading(true);
    try {
      const res = await api.getAllLeaveRecords();
      setAllLeaves(res.reverse());
    } catch (e) {
      showToast('Failed to load leave log records', 'error');
    } finally {
      setLeavesLoading(false);
    }
  };

  const loadEmployees = async () => {
    setEmployeesLoading(true);
    try {
      const res = await api.getEmployees();
      setEmployees(res);
      setFilteredEmployees(res);
      
      // Calculate unique departments for filter dropdown
      const depts = [...new Set(res.map(u => u.department).filter(Boolean))];
      setUniqueDepts(depts);
    } catch (e) {
      showToast('Failed to load employee list', 'error');
    } finally {
      setEmployeesLoading(false);
    }
  };

  const loadAuditLogs = async () => {
    setAuditLoading(true);
    try {
      const res = await api.getAuditLogs();
      setAuditLogs(res);
    } catch (e) {
      showToast('Failed to load audit logs', 'error');
    } finally {
      setAuditLoading(false);
    }
  };

  // Switch loaders based on active section
  useEffect(() => {
    if (activeTab === 'overview') {
      loadOverviewStats();
    } else if (activeTab === 'manager') {
      loadManagerApprovals();
    } else if (activeTab === 'hr') {
      loadHrApprovals();
    } else if (activeTab === 'boss') {
      loadAllLeaveRecords();
    } else if (activeTab === 'employees') {
      loadEmployees();
    } else if (activeTab === 'audit') {
      loadAuditLogs();
    }
  }, [activeTab]);

  // Approval/Rejection Handlers
  const handleRemarkChange = (leaveId, val) => {
    setRemarks(prev => ({ ...prev, [leaveId]: val }));
  };

  const handleManagerAction = async (leaveId, approve) => {
    const remark = remarks[leaveId] || '';
    beginProgress(approve ? 'Approving leave request...' : 'Rejecting leave request...');
    try {
      let res;
      if (approve) {
        res = await api.approveLeaveManager(user.user_id, leaveId, remark);
      } else {
        res = await api.rejectLeaveManager(user.user_id, leaveId, remark);
      }

      if (res.success) {
        showToast(res.message, 'success');
        // Clear remark
        handleRemarkChange(leaveId, '');
        loadManagerApprovals();
      } else {
        showToast(res.message, 'error');
      }
    } catch (err) {
      showToast('Action failed', 'error');
    } finally {
      endProgress();
    }
  };

  const handleHrAction = async (leaveId, approve) => {
    const remark = remarks[leaveId] || '';
    beginProgress(approve ? 'Finalizing leave approval...' : 'Rejecting leave request...');
    try {
      let res;
      if (approve) {
        res = await api.approveLeaveHr(user.user_id, leaveId, remark);
      } else {
        res = await api.rejectLeaveHr(user.user_id, leaveId, remark);
      }

      if (res.success) {
        showToast(res.message, 'success');
        handleRemarkChange(leaveId, '');
        loadHrApprovals();
      } else {
        showToast(res.message, 'error');
      }
    } catch (err) {
      showToast('Action failed', 'error');
    } finally {
      endProgress();
    }
  };

  // Status toggle handler
  const handleToggleStatus = async (employeeId) => {
    beginProgress('Updating employee status...');
    try {
      const res = await api.toggleEmployeeStatus(user.user_id, employeeId);
      if (res.success) {
        showToast(res.message, 'success');
        loadEmployees();
      } else {
        showToast(res.message, 'error');
      }
    } catch (err) {
      showToast('Action failed', 'error');
    } finally {
      endProgress();
    }
  };

  // Searching & Filtering
  const runSearchAndFilter = () => {
    let result = [...employees];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(u => 
        (u.full_name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.employee_code || '').toLowerCase().includes(q)
      );
    }

    if (filterDept) {
      result = result.filter(u => u.department === filterDept);
    }

    if (filterStatus) {
      result = result.filter(u => u.status === filterStatus);
    }

    setFilteredEmployees(result);
  };

  useEffect(() => {
    runSearchAndFilter();
  }, [searchQuery, filterDept, filterStatus, employees]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterDept('');
    setFilterStatus('');
    setFilteredEmployees(employees);
  };

  return (
    <div>
      {/* 1. Overview Tab */}
      {activeTab === 'overview' && (
        <div className="tab-fade">
          <div className="stat-cards">
            <div className="stat-card">
              <h3>{statsLoading ? '...' : stats.total_users}</h3>
              <p>Total Users</p>
            </div>
            <div className="stat-card">
              <h3>{statsLoading ? '...' : stats.admins}</h3>
              <p>Admins</p>
            </div>
            <div className="stat-card">
              <h3>{statsLoading ? '...' : stats.employees}</h3>
              <p>Employees</p>
            </div>
            <div className="stat-card">
              <h3>{statsLoading ? '...' : stats.pending_leaves}</h3>
              <p>Pending Leaves</p>
            </div>
          </div>

          <div className="option-cards">
            <div className="option-card" onClick={() => setActiveTab('manager')}>
              <div className="icon">👔</div>
              <h4>Manager Approvals</h4>
              <p>Review pending leave requests</p>
            </div>
            <div className="option-card" onClick={() => setActiveTab('hr')}>
              <div className="icon">🧾</div>
              <h4>HR Approvals</h4>
              <p>Finalize approved leaves</p>
            </div>
            <div className="option-card" onClick={() => setActiveTab('boss')}>
              <div className="icon">👑</div>
              <h4>Boss Overview</h4>
              <p>View all leave records</p>
            </div>
            <div className="option-card" onClick={() => setActiveTab('employees')}>
              <div className="icon">👥</div>
              <h4>Employees</h4>
              <p>Search, filter and manage</p>
            </div>
          </div>
        </div>
      )}

      {/* 2. Manager Approvals Tab */}
      {activeTab === 'manager' && (
        <div className="tab-fade card-box">
          <h3>Pending Manager Approvals</h3>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Days</th>
                  <th>Reason</th>
                  <th>Remark</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {leavesLoading ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <tr key={idx} className="skeleton-row">
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                    </tr>
                  ))
                ) : managerLeaves.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="empty-state">No leaves pending Manager approvals</td>
                  </tr>
                ) : (
                  managerLeaves.map((item, idx) => (
                    <tr key={item.leave_id || idx}>
                      <td><b>{item.employee_name}</b></td>
                      <td>{item.leave_type}</td>
                      <td>{item.from_date}</td>
                      <td>{item.to_date}</td>
                      <td>{item.days}</td>
                      <td>{item.reason}</td>
                      <td>
                        <input 
                          type="text" 
                          placeholder="remark" 
                          className="remark-input"
                          value={remarks[item.leave_id] || ''}
                          onChange={(e) => handleRemarkChange(item.leave_id, e.target.value)}
                        />
                      </td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn btn-success btn-sm" onClick={() => handleManagerAction(item.leave_id, true)}>Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleManagerAction(item.leave_id, false)}>Reject</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. HR Approvals Tab */}
      {activeTab === 'hr' && (
        <div className="tab-fade card-box">
          <h3>Pending HR Approvals</h3>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Days</th>
                  <th>Manager Remark</th>
                  <th>Remark</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {leavesLoading ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <tr key={idx} className="skeleton-row">
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                    </tr>
                  ))
                ) : hrLeaves.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="empty-state">No leaves pending HR approvals</td>
                  </tr>
                ) : (
                  hrLeaves.map((item, idx) => (
                    <tr key={item.leave_id || idx}>
                      <td><b>{item.employee_name}</b></td>
                      <td>{item.leave_type}</td>
                      <td>{item.from_date}</td>
                      <td>{item.to_date}</td>
                      <td>{item.days}</td>
                      <td><i>{item.manager_remark || '(None)'}</i></td>
                      <td>
                        <input 
                          type="text" 
                          placeholder="remark" 
                          className="remark-input"
                          value={remarks[item.leave_id] || ''}
                          onChange={(e) => handleRemarkChange(item.leave_id, e.target.value)}
                        />
                      </td>
                      <td style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn btn-success btn-sm" onClick={() => handleHrAction(item.leave_id, true)}>Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleHrAction(item.leave_id, false)}>Reject</button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Boss Overview Tab */}
      {activeTab === 'boss' && (
        <div className="tab-fade card-box">
          <h3>All Leave Records</h3>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Days</th>
                  <th>Manager Approval</th>
                  <th>HR Approval</th>
                  <th>Final Status</th>
                  <th>Token Request</th>
                </tr>
              </thead>
              <tbody>
                {leavesLoading ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={idx} className="skeleton-row">
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                    </tr>
                  ))
                ) : allLeaves.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="empty-state">No leave logs found in database</td>
                  </tr>
                ) : (
                  allLeaves.map((item, idx) => (
                    <tr key={item.leave_id || idx} style={{ animationDelay: `${idx * 0.02}s` }}>
                      <td><b>{item.employee_name}</b></td>
                      <td>{item.leave_type} Leave</td>
                      <td>{item.from_date}</td>
                      <td>{item.to_date}</td>
                      <td>{item.days}</td>
                      <td>
                        <span className={`badge ${item.manager_approval}`}>
                          {item.manager_approval}
                        </span>
                        {item.manager_remark && <div style={{ fontSize: '10px', color: 'var(--muted)', marginTop: '2px' }}>"{item.manager_remark}"</div>}
                      </td>
                      <td>
                        <span className={`badge ${item.hr_approval}`}>
                          {item.hr_approval}
                        </span>
                        {item.hr_remark && <div style={{ fontSize: '10px', color: 'var(--muted)', marginTop: '2px' }}>"{item.hr_remark}"</div>}
                      </td>
                      <td>
                        <span className={`badge ${item.final_status}`}>
                          {item.final_status}
                        </span>
                      </td>
                      <td>{item.token_request || 'None'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Employees Directory Tab */}
      {activeTab === 'employees' && (
        <div className="tab-fade card-box">
          <h3>Manage Employees</h3>
          
          <div className="filters-row">
            <input 
              type="text" 
              placeholder="Search name, email, code"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            
            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
              <option value="">All Departments</option>
              {uniqueDepts.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>
            
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            
            <button className="btn btn-outline btn-sm" onClick={handleResetFilters}>
              Reset Filters
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {employeesLoading ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={idx} className="skeleton-row">
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                    </tr>
                  ))
                ) : filteredEmployees.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="empty-state">No matching employees found</td>
                  </tr>
                ) : (
                  filteredEmployees.map((item, idx) => (
                    <tr key={item.user_id || idx} style={{ animationDelay: `${idx * 0.02}s` }}>
                      <td><code>{item.employee_code}</code></td>
                      <td><b>{item.full_name}</b></td>
                      <td>{item.email}</td>
                      <td>{item.phone || '-'}</td>
                      <td>{item.role_id === 1 ? 'Admin' : 'Employee'}</td>
                      <td>{item.department || '-'}</td>
                      <td>{item.designation || '-'}</td>
                      <td>
                        <span className={`badge ${item.status}`}>
                          {item.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button 
                            className="btn btn-outline btn-sm" 
                            style={{ padding: '4px 8px' }}
                            onClick={() => onEditEmployee(item)}
                          >
                            Edit
                          </button>
                          <button 
                            className={`btn btn-sm ${item.status === 'active' ? 'btn-danger' : 'btn-success'}`}
                            style={{ padding: '4px 8px' }}
                            onClick={() => handleToggleStatus(item.user_id)}
                          >
                            {item.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Audit Logs Tab */}
      {activeTab === 'audit' && (
        <div className="tab-fade card-box">
          <h3>Audit Logs</h3>
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>User ID</th>
                  <th>Action</th>
                  <th>Module</th>
                  <th>Old Value</th>
                  <th>New Value</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {auditLoading ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={idx} className="skeleton-row">
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                      <td><div className="skeleton-bar"></div></td>
                    </tr>
                  ))
                ) : auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-state">No audit logs found in system</td>
                  </tr>
                ) : (
                  auditLogs.map((item, idx) => (
                    <tr key={item.audit_id || idx} style={{ animationDelay: `${idx * 0.02}s` }}>
                      <td>User #{item.user_id}</td>
                      <td><b>{item.action}</b></td>
                      <td><code>{item.module}</code></td>
                      <td><span style={{ color: 'var(--muted)', fontSize: '12px' }}>{item.old_value || '-'}</span></td>
                      <td><span style={{ color: 'var(--success)', fontSize: '12px', fontWeight: '500' }}>{item.new_value || '-'}</span></td>
                      <td>{item.timestamp}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
