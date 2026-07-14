import React, { useState, useEffect } from 'react';
import './App.css';
import { api } from './services/api';
import AuthScreen from './components/AuthScreen';
import Sidebar from './components/Sidebar';
import EmployeeDashboard from './components/EmployeeDashboard';
import AdminDashboard from './components/AdminDashboard';
import EditModal from './components/EditModal';

function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Loaders
  const [activeRequests, setActiveRequests] = useState(0);
  const [globalLoaderText, setGlobalLoaderText] = useState('');

  // Toasts
  const [toasts, setToasts] = useState([]);

  // Editing User
  const [editingEmployee, setEditingEmployee] = useState(null);

  // Setup default tabs based on role
  useEffect(() => {
    if (user) {
      if (user.role_id === 1) {
        setActiveTab('overview');
      } else {
        setActiveTab('attendance');
      }
    } else {
      setActiveTab('');
    }
  }, [user]);

  // Request Management
  const beginProgress = (loaderText = '') => {
    setActiveRequests(prev => prev + 1);
    if (loaderText) {
      setGlobalLoaderText(loaderText);
    }
  };

  const endProgress = () => {
    setActiveRequests(prev => Math.max(0, prev - 1));
  };

  useEffect(() => {
    if (activeRequests === 0) {
      setGlobalLoaderText('');
    }
  }, [activeRequests]);

  // Toast Handler
  const showToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    const icons = { success: '✅', error: '⚠️', info: 'ℹ️' };
    setToasts(prev => [...prev, { id, message, type, icon: icons[type] || 'ℹ️' }]);
    
    // Auto-remove toast after 3.2s
    setTimeout(() => {
      // Mark for removal animations
      setToasts(prev => prev.map(t => t.id === id ? { ...t, removing: true } : t));
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 300);
    }, 2900);
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    setUser(null);
    setSidebarOpen(false);
    showToast('Logged out successfully', 'info');
  };

  const getPageTitle = () => {
    if (!user) return '';
    if (user.role_id !== 1) {
      return activeTab === 'attendance' ? "Today's Attendance" : 'Apply for Leave';
    } else {
      const titles = {
        overview: 'System Overview',
        manager: 'Manager Approval Panel',
        hr: 'HR Leave Finalization',
        boss: 'Master Leave Records',
        employees: 'Employee Management Directory',
        audit: 'Security Audit Logs'
      };
      return titles[activeTab] || 'Overview';
    }
  };

  // Close sidebar on clicks elsewhere
  const closeSidebars = () => {
    setSidebarOpen(false);
  };

  return (
    <>
      {/* 1. Animated Progress Bar on Top */}
      <div 
        className="top-progress" 
        style={{ 
          width: activeRequests > 0 ? '40%' : '0%', 
          opacity: activeRequests > 0 ? 1 : 0, 
          transition: 'width 0.3s ease, opacity 0.3s ease' 
        }} 
      />

      {/* 2. Floating Toast System */}
      <div className="toast-container" id="toastContainer">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast ${toast.type} ${toast.removing ? 'removing' : ''}`}>
            <span className="toast-icon">{toast.icon}</span>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>

      {/* 3. Global Loading Overlay Blocker */}
      {globalLoaderText && (
        <div id="globalLoader" className="loader-overlay">
          <div className="loader-ring"></div>
          <div className="loader-text">{globalLoaderText}</div>
        </div>
      )}

      {/* 4. Authenticated / Guest Routing Shell */}
      {!user ? (
        <AuthScreen 
          onLoginSuccess={handleLoginSuccess}
          showToast={showToast}
          beginProgress={beginProgress}
          endProgress={endProgress}
        />
      ) : (
        <div className="app-shell">
          {/* Sidebar Overlay */}
          <div 
            className={`sidebar-overlay ${sidebarOpen ? 'show' : ''}`} 
            onClick={closeSidebars}
          />

          {/* Nav Sidebar component */}
          <Sidebar 
            user={user} 
            activeTab={activeTab} 
            setActiveTab={setActiveTab} 
            onLogout={handleLogout}
            isOpen={sidebarOpen}
            closeSidebars={closeSidebars}
          />

          {/* Main Workspace Frame */}
          <div className="main-content">
            {/* Sidebar toggle button for mobile */}
            <button className="menu-toggle" onClick={() => setSidebarOpen(prev => !prev)}>
              ☰ Menu
            </button>

            {/* Header topbar */}
            <div className="topbar">
              <h2>{getPageTitle()}</h2>
              <div className="user-chip">
                <div className="avatar">
                  {user.full_name ? user.full_name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '13px' }}>
                    {user.full_name}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--muted)' }}>
                    {user.role_id === 1 ? 'Administrator' : user.employee_code}
                  </div>
                </div>
              </div>
            </div>

            {/* Inner Dashboard Viewports */}
            {user.role_id !== 1 ? (
              <EmployeeDashboard 
                user={user}
                activeTab={activeTab}
                showToast={showToast}
                beginProgress={beginProgress}
                endProgress={endProgress}
              />
            ) : (
              <AdminDashboard 
                user={user}
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                showToast={showToast}
                beginProgress={beginProgress}
                endProgress={endProgress}
                onEditEmployee={(target) => setEditingEmployee(target)}
              />
            )}
          </div>
        </div>
      )}

      {/* 5. User Edit Dialog Box */}
      {user && user.role_id === 1 && editingEmployee && (
        <EditModal 
          adminUserId={user.user_id}
          targetUser={editingEmployee}
          onClose={() => setEditingEmployee(null)}
          onSave={() => {
            // Re-fetch directory items
            if (activeTab === 'employees') {
              // Trigger reload in AdminDashboard by updating employees,
              // which is handled since we pass down setEmployees or re-trigger activeTab reload.
              // In this case, AdminDashboard has a useEffect that triggers when activeTab changes,
              // but since activeTab remains 'employees', we reload inside AdminDashboard.
              // We pass a callback that AdminDashboard triggers. To make this reload easily,
              // we can simply toggle activeTab slightly or let AdminDashboard handle state updates.
              // To handle this cleanly, we can trigger a state reload by changing reference,
              // or let the EditModal directly resolve it and trigger a parent reload.
              // To reload, let's just trigger a reload event by re-fetching.
              // Our loadEmployees is triggered inside AdminDashboard's useEffect.
              // We can pass a refresh function, or simply force a tab reload:
              setActiveTab('');
              setTimeout(() => setActiveTab('employees'), 50);
            }
          }}
          beginProgress={beginProgress}
          endProgress={endProgress}
          showToast={showToast}
        />
      )}
    </>
  );
}

export default App;
