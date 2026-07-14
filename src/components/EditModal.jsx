import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function EditModal({ adminUserId, targetUser, onClose, onSave, beginProgress, endProgress, showToast }) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [dept, setDept] = useState('');
  const [desig, setDesig] = useState('');

  useEffect(() => {
    if (targetUser) {
      setName(targetUser.full_name || '');
      setPhone(targetUser.phone || '');
      setDept(targetUser.department || '');
      setDesig(targetUser.designation || '');
    }
  }, [targetUser]);

  if (!targetUser) return null;

  const handleSave = async () => {
    if (!name.trim()) {
      showToast('Name cannot be empty', 'error');
      return;
    }

    setLoading(true);
    beginProgress('Saving employee details...');
    
    try {
      const payload = {
        full_name: name.trim(),
        phone: phone.trim(),
        department: dept.trim(),
        designation: desig.trim()
      };
      
      const res = await api.updateEmployee(adminUserId, targetUser.user_id, payload);
      if (res.success) {
        showToast(res.message, 'success');
        onSave();
        onClose();
      } else {
        showToast(res.message || 'Failed to update employee', 'error');
      }
    } catch (err) {
      showToast('Error updating employee profile', 'error');
    } finally {
      setLoading(false);
      endProgress();
    }
  };

  return (
    <div id="editModal" className="modal-overlay">
      <div className="modal-box">
        <h3>Edit Employee</h3>
        <p style={{ fontSize: '11px', color: 'var(--muted)', marginBottom: '14px' }}>
          Code: <b>{targetUser.employee_code}</b>
        </p>

        <div className="field">
          <label>Full Name</label>
          <input 
            type="text" 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            disabled={loading}
          />
        </div>
        <div className="field">
          <label>Phone</label>
          <input 
            type="text" 
            value={phone} 
            onChange={(e) => setPhone(e.target.value)} 
            disabled={loading}
          />
        </div>
        <div className="field">
          <label>Department</label>
          <input 
            type="text" 
            value={dept} 
            onChange={(e) => setDept(e.target.value)} 
            disabled={loading}
          />
        </div>
        <div className="field">
          <label>Designation</label>
          <input 
            type="text" 
            value={desig} 
            onChange={(e) => setDesig(e.target.value)} 
            disabled={loading}
          />
        </div>

        <div className="modal-actions">
          <button className="btn btn-outline" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button className="btn" onClick={handleSave} disabled={loading}>
            {loading && <span className="btn-spinner"></span>}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
