import React, { useState } from 'react';
import { api } from '../services/api';

export default function AuthScreen({ onLoginSuccess, showToast, beginProgress, endProgress }) {
  const [screen, setScreen] = useState('login'); // 'login' | 'register' | 'forgot'
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: '' }); // type: 'error' | 'success'

  // Input states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDept, setRegDept] = useState('');
  const [regDesignation, setRegDesignation] = useState('');
  const [regJoining, setRegJoining] = useState('');

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotPassword, setForgotPassword] = useState('');

  const clearMessages = () => setMsg({ text: '', type: '' });

  const switchScreen = (newScreen) => {
    clearMessages();
    setScreen(newScreen);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setMsg({ text: 'Please enter email and password', type: 'error' });
      return;
    }
    
    setLoading(true);
    beginProgress('Signing you in...');
    clearMessages();

    try {
      const res = await api.loginUser(loginEmail.trim(), loginPassword);
      if (res.success) {
        showToast(`Welcome back, ${res.user.full_name}!`, 'success');
        onLoginSuccess(res.user);
      } else {
        setMsg({ text: res.message || 'Invalid credentials', type: 'error' });
      }
    } catch (err) {
      setMsg({ text: 'Something went wrong. Please try again.', type: 'error' });
    } finally {
      setLoading(false);
      endProgress();
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      setMsg({ text: 'Name, Email, and Password are required fields.', type: 'error' });
      return;
    }

    setLoading(true);
    beginProgress('Creating employee account...');
    clearMessages();

    const payload = {
      full_name: regName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim(),
      password: regPassword,
      department: regDept.trim(),
      designation: regDesignation.trim(),
      joining_date: regJoining
    };

    try {
      const res = await api.registerEmployee(payload);
      if (res.success) {
        setMsg({ text: res.message, type: 'success' });
        showToast('Account created successfully!', 'success');
        // Reset fields
        setRegName('');
        setRegEmail('');
        setRegPhone('');
        setRegPassword('');
        setRegDept('');
        setRegDesignation('');
        setRegJoining('');
        // Send to login screen
        setTimeout(() => switchScreen('login'), 2000);
      } else {
        setMsg({ text: res.message || 'Registration failed', type: 'error' });
      }
    } catch (err) {
      setMsg({ text: 'Something went wrong. Please try again.', type: 'error' });
    } finally {
      setLoading(false);
      endProgress();
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    if (!forgotEmail.trim() || !forgotPassword) {
      setMsg({ text: 'Please fill out all fields', type: 'error' });
      return;
    }

    setLoading(true);
    beginProgress('Resetting password...');
    clearMessages();

    try {
      const res = await api.resetPassword(forgotEmail.trim(), forgotPassword);
      if (res.success) {
        setMsg({ text: 'Password reset successful. You may now login.', type: 'success' });
        showToast('Password updated', 'success');
        setForgotEmail('');
        setForgotPassword('');
        setTimeout(() => switchScreen('login'), 2000);
      } else {
        setMsg({ text: res.message || 'Reset failed', type: 'error' });
      }
    } catch (err) {
      setMsg({ text: 'Something went wrong. Please try again.', type: 'error' });
    } finally {
      setLoading(false);
      endProgress();
    }
  };

  return (
    <div id="authScreen" class="center-screen">
      {screen === 'login' && (
        <form className="auth-card" onSubmit={handleLogin}>
          <h1>Attendance &amp; Leave System</h1>
          <p className="sub">Sign in to continue</p>
          
          {msg.text && <div className={`msg ${msg.type}`}>{msg.text}</div>}
          
          <div className="field" style={{ animationDelay: '0.05s' }}>
            <label>Email</label>
            <input 
              type="email" 
              placeholder="you@company.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="field" style={{ animationDelay: '0.1s' }}>
            <label>Password</label>
            <input 
              type="password" 
              placeholder="Enter password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              disabled={loading}
            />
          </div>
          
          <button type="submit" className="btn" disabled={loading}>
            {loading && <span className="btn-spinner"></span>}
            {loading ? 'Please wait...' : 'Login'}
          </button>
          
          <div className="link-row">
            <a onClick={() => switchScreen('forgot')}>Forgot Password?</a>
            &nbsp;|&nbsp;&nbsp;
            <a onClick={() => switchScreen('register')}>Register as Employee</a>
          </div>
        </form>
      )}

      {screen === 'register' && (
        <form className="auth-card" onSubmit={handleRegister} style={{ maxWidth: '480px' }}>
          <h1>Employee Registration</h1>
          <p className="sub">Fill your details to create an account</p>
          
          {msg.text && <div className={`msg ${msg.type}`}>{msg.text}</div>}
          
          <div className="field"><label>Full Name *</label><input type="text" placeholder="John Doe" value={regName} onChange={(e) => setRegName(e.target.value)} disabled={loading} /></div>
          <div className="field"><label>Email *</label><input type="email" placeholder="you@company.com" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} disabled={loading} /></div>
          <div className="field"><label>Phone</label><input type="text" placeholder="9876543210" value={regPhone} onChange={(e) => setRegPhone(e.target.value)} disabled={loading} /></div>
          <div className="field"><label>Password *</label><input type="password" placeholder="Create password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} disabled={loading} /></div>
          
          <div className="grid-2">
            <div className="field"><label>Department</label><input type="text" placeholder="e.g. Engineering" value={regDept} onChange={(e) => setRegDept(e.target.value)} disabled={loading} /></div>
            <div className="field"><label>Designation</label><input type="text" placeholder="e.g. Developer" value={regDesignation} onChange={(e) => setRegDesignation(e.target.value)} disabled={loading} /></div>
          </div>
          
          <div className="field"><label>Joining Date</label><input type="date" value={regJoining} onChange={(e) => setRegJoining(e.target.value)} disabled={loading} /></div>
          
          <button type="submit" className="btn" disabled={loading}>
            {loading && <span className="btn-spinner"></span>}
            {loading ? 'Please wait...' : 'Register'}
          </button>
          
          <div className="link-row">
            <a onClick={() => switchScreen('login')}>Back to Login</a>
          </div>
        </form>
      )}

      {screen === 'forgot' && (
        <form className="auth-card" onSubmit={handleForgot}>
          <h1>Reset Password</h1>
          <p className="sub">Enter your email and set a new password</p>
          
          {msg.text && <div className={`msg ${msg.type}`}>{msg.text}</div>}
          
          <div className="field">
            <label>Registered Email</label>
            <input 
              type="email" 
              placeholder="you@company.com"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="field">
            <label>New Password</label>
            <input 
              type="password" 
              placeholder="New password"
              value={forgotPassword}
              onChange={(e) => setForgotPassword(e.target.value)}
              disabled={loading}
            />
          </div>
          
          <button type="submit" className="btn" disabled={loading}>
            {loading && <span className="btn-spinner"></span>}
            {loading ? 'Please wait...' : 'Reset Password'}
          </button>
          
          <div className="link-row">
            <a onClick={() => switchScreen('login')}>Back to Login</a>
          </div>
        </form>
      )}
    </div>
  );
}
