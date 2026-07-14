import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function EmployeeDashboard({ user, activeTab, showToast, beginProgress, endProgress }) {
  // Attendance States
  const [todayStatus, setTodayStatus] = useState(null);
  const [todayLoading, setTodayLoading] = useState(false);
  
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Leave Request States
  const [leaveType, setLeaveType] = useState('Casual');
  const [leaveFrom, setLeaveFrom] = useState('');
  const [leaveTo, setLeaveTo] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveSubmitLoading, setLeaveSubmitLoading] = useState(false);

  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leavesLoading, setLeavesLoading] = useState(false);

  // Loaders
  const loadTodayAttendance = async () => {
    setTodayLoading(true);
    try {
      const res = await api.getTodayAttendance(user.user_id);
      setTodayStatus(res);
    } catch (e) {
      showToast("Could not load today's attendance status", "error");
    } finally {
      setTodayLoading(false);
    }
  };

  const loadAttendanceHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await api.getMyAttendanceHistory(user.user_id);
      setAttendanceHistory(res);
    } catch (e) {
      showToast("Failed to load attendance history", "error");
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadMyLeaves = async () => {
    setLeavesLoading(true);
    try {
      const res = await api.getMyLeaveRequests(user.user_id);
      setLeaveRequests(res);
    } catch (e) {
      showToast("Failed to load leave requests", "error");
    } finally {
      setLeavesLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'attendance') {
      loadTodayAttendance();
      loadAttendanceHistory();
    } else if (activeTab === 'leave') {
      loadMyLeaves();
    }
  }, [activeTab]);

  // Actions
  const handleCheckIn = async (e) => {
    e.preventDefault();
    beginProgress('Marking Check In...');
    try {
      const res = await api.markCheckIn(user.user_id);
      if (res.success) {
        showToast(res.message, 'success');
        loadTodayAttendance();
        loadAttendanceHistory();
      } else {
        showToast(res.message, 'error');
      }
    } catch (err) {
      showToast('Check In action failed', 'error');
    } finally {
      endProgress();
    }
  };

  const handleCheckOut = async (e) => {
    e.preventDefault();
    beginProgress('Marking Check Out...');
    try {
      const res = await api.markCheckOut(user.user_id);
      if (res.success) {
        showToast(res.message, 'success');
        loadTodayAttendance();
        loadAttendanceHistory();
      } else {
        showToast(res.message, 'error');
      }
    } catch (err) {
      showToast('Check Out action failed', 'error');
    } finally {
      endProgress();
    }
  };

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    if (!leaveFrom || !leaveTo || !leaveReason.trim()) {
      showToast('Please fill all fields for leave request', 'error');
      return;
    }

    setLeaveSubmitLoading(true);
    beginProgress('Submitting leave request...');
    try {
      const payload = {
        leave_type: leaveType,
        from_date: leaveFrom,
        to_date: leaveTo,
        reason: leaveReason.trim()
      };
      const res = await api.submitLeaveRequest(user.user_id, payload);
      if (res.success) {
        showToast(res.message, 'success');
        setLeaveFrom('');
        setLeaveTo('');
        setLeaveReason('');
        loadMyLeaves();
      } else {
        showToast(res.message, 'error');
      }
    } catch (err) {
      showToast('Failed to apply for leave', 'error');
    } finally {
      setLeaveSubmitLoading(false);
      endProgress();
    }
  };

  return (
    <div>
      {activeTab === 'attendance' && (
        <div className="tab-fade">
          <div className="card-box">
            <h3>Today's Status</h3>
            <div style={{ marginBottom: '16px', fontSize: '13px', color: 'var(--muted)' }}>
              {todayLoading ? (
                'Loading current status...'
              ) : todayStatus ? (
                <span>
                  Check In: <b>{todayStatus.check_in || '-'}</b>
                  &nbsp;&nbsp;|&nbsp;&nbsp;
                  Check Out: <b>{todayStatus.check_out || '-'}</b>
                  &nbsp;&nbsp;|&nbsp;&nbsp;
                  Hours: <b>{todayStatus.working_hours || '-'}</b>
                </span>
              ) : (
                'No attendance marked for today yet.'
              )}
            </div>
            <div className="grid-2">
              <button 
                className="btn btn-success" 
                onClick={handleCheckIn}
                disabled={todayLoading || (todayStatus && todayStatus.check_in)}
              >
                Check In
              </button>
              <button 
                className="btn btn-danger" 
                onClick={handleCheckOut}
                disabled={todayLoading || !todayStatus || (todayStatus && todayStatus.check_out)}
              >
                Check Out
              </button>
            </div>
          </div>

          <div className="card-box">
            <h3>Attendance History</h3>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Check In</th>
                    <th>Check Out</th>
                    <th>Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {historyLoading ? (
                    // Skeleton loader
                    Array.from({ length: 3 }).map((_, idx) => (
                      <tr key={idx} className="skeleton-row">
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                      </tr>
                    ))
                  ) : attendanceHistory.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="empty-state">No attendance records found</td>
                    </tr>
                  ) : (
                    attendanceHistory.map((item, idx) => (
                      <tr key={item.log_id || idx} style={{ animationDelay: `${idx * 0.03}s` }}>
                        <td>{item.attendance_date}</td>
                        <td>{item.check_in || '-'}</td>
                        <td>{item.check_out || '-'}</td>
                        <td>{item.working_hours || '-'}</td>
                        <td>
                          <span className={`badge ${item.attendance_status === 'Present' ? 'active' : 'inactive'}`}>
                            {item.attendance_status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'leave' && (
        <div className="tab-fade">
          <div className="card-box">
            <h3>Apply for Leave</h3>
            <form onSubmit={handleSubmitLeave}>
              <div className="grid-2">
                <div className="field">
                  <label>Leave Type</label>
                  <select value={leaveType} onChange={(e) => setLeaveType(e.target.value)} disabled={leaveSubmitLoading}>
                    <option value="Casual">Casual Leave</option>
                    <option value="Sick">Sick Leave</option>
                    <option value="Earned">Earned Leave</option>
                    <option value="Unpaid">Unpaid Leave</option>
                  </select>
                </div>
                <div className="field" style={{ display: 'none' }}><label>&nbsp;</label></div>
                <div className="field">
                  <label>From Date</label>
                  <input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} disabled={leaveSubmitLoading} />
                </div>
                <div className="field">
                  <label>To Date</label>
                  <input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} disabled={leaveSubmitLoading} />
                </div>
              </div>
              
              <div className="field">
                <label>Reason</label>
                <textarea 
                  rows="3" 
                  placeholder="Reason for leave" 
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  disabled={leaveSubmitLoading}
                />
              </div>
              
              <button type="submit" className="btn" disabled={leaveSubmitLoading}>
                {leaveSubmitLoading && <span className="btn-spinner"></span>}
                Submit Leave Request
              </button>
            </form>
          </div>

          <div className="card-box">
            <h3>My Leave Requests</h3>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Days</th>
                    <th>Manager Status</th>
                    <th>HR Status</th>
                    <th>Final Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leavesLoading ? (
                    // Skeleton loader
                    Array.from({ length: 3 }).map((_, idx) => (
                      <tr key={idx} className="skeleton-row">
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                        <td><div className="skeleton-bar"></div></td>
                      </tr>
                    ))
                  ) : leaveRequests.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="empty-state">No leave requests found</td>
                    </tr>
                  ) : (
                    leaveRequests.map((item, idx) => (
                      <tr key={item.leave_id || idx} style={{ animationDelay: `${idx * 0.03}s` }}>
                        <td>{item.leave_type} Leave</td>
                        <td>{item.from_date}</td>
                        <td>{item.to_date}</td>
                        <td>{item.days}</td>
                        <td>
                          <span className={`badge ${item.manager_approval}`}>
                            {item.manager_approval}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${item.hr_approval}`}>
                            {item.hr_approval}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${item.final_status}`}>
                            {item.final_status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
