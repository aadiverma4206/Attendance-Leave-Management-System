import React from 'react';

export default function Sidebar({ user, activeTab, setActiveTab, onLogout, isOpen, closeSidebars }) {
  if (!user) return null;

  const isAdmin = user.role_id === 1;

  const handleNavClick = (tabCode) => {
    setActiveTab(tabCode);
    closeSidebars();
  };

  return (
    <div className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="brand">Attendance &amp; Leave</div>
      
      {!isAdmin ? (
        // Employee Sidebar Items
        <>
          <div 
            className={`nav-item ${activeTab === 'attendance' ? 'active' : ''}`}
            onClick={() => handleNavClick('attendance')}
          >
            🕒 Today Attendance
          </div>
          <div 
            className={`nav-item ${activeTab === 'leave' ? 'active' : ''}`}
            onClick={() => handleNavClick('leave')}
          >
            📝 Apply for Leave
          </div>
        </>
      ) : (
        // Admin Sidebar Items
        <>
          <div 
            className={`nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => handleNavClick('overview')}
          >
            📊 Overview
          </div>
          <div 
            className={`nav-item ${activeTab === 'manager' ? 'active' : ''}`}
            onClick={() => handleNavClick('manager')}
          >
            👔 Manager Approval
          </div>
          <div 
            className={`nav-item ${activeTab === 'hr' ? 'active' : ''}`}
            onClick={() => handleNavClick('hr')}
          >
            🧾 HR Approval
          </div>
          <div 
            className={`nav-item ${activeTab === 'boss' ? 'active' : ''}`}
            onClick={() => handleNavClick('boss')}
          >
            👑 Boss Overview
          </div>
          <div 
            className={`nav-item ${activeTab === 'employees' ? 'active' : ''}`}
            onClick={() => handleNavClick('employees')}
          >
            👥 Employees
          </div>
          <div 
            className={`nav-item ${activeTab === 'audit' ? 'active' : ''}`}
            onClick={() => handleNavClick('audit')}
          >
            📜 Audit Logs
          </div>
        </>
      )}

      {/* Shared Logout */}
      <div className="nav-item" style={{ marginTop: 'auto' }} onClick={onLogout}>
        🚪 Logout
      </div>
    </div>
  );
}
