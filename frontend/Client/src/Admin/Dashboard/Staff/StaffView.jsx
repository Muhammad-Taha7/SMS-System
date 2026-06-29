import React, { useState, useEffect } from 'react';

const BACKEND_BASE = "";
const BACKEND_URL = `${BACKEND_BASE}/api/staff`;

const rolesList = ['All', 'Sweeper', 'Security', 'Peon', 'Gardener', 'Cook', 'Driver', 'Other'];
const formRolesList = ['Sweeper', 'Security', 'Peon', 'Gardener', 'Cook', 'Driver', 'Other'];
const statusList = ['Active', 'On Leave', 'Terminated'];

export default function StaffView() {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });

  // Add/Edit Modal
  const [formModal, setFormModal] = useState({ show: false, editing: null });
  const [formData, setFormData] = useState({ name: '', cnic: '', phone: '', address: '', role: '', salary: '', joiningDate: '', status: 'Active' });
  const [staffFile, setStaffFile] = useState(null);
  const [formLoading, setFormLoading] = useState(false);

  // Delete Modal
  const [deleteModal, setDeleteModal] = useState({ show: false, staffId: null });

  // Status Modal
  const [statusModal, setStatusModal] = useState({ show: false, staffId: null, currentStatus: '' });

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 4000);
  };

  const getImageUrl = (imagePath) => {
    if (!imagePath || typeof imagePath !== 'string' || imagePath.trim() === '') {
      return null;
    }
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) return imagePath;
    let cleanPath = imagePath.replace(/\\/g, '/');
    if (!cleanPath.startsWith('uploads/') && !cleanPath.startsWith('/uploads/')) {
      cleanPath = `uploads/${cleanPath}`;
    }
    cleanPath = cleanPath.replace(/^\/+/, '');
    return `${BACKEND_BASE}/${cleanPath}`;
  };

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}?role=${selectedRole}`);
      const result = await response.json();
      if (result.success) setStaff(result.data);
      else triggerNotification(result.message || 'Failed to load staff.', 'error');
    } catch {
      triggerNotification('Connection to server failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStaff(); }, [selectedRole]);

  const filteredStaff = staff.filter(s => {
    const q = searchQuery.toLowerCase();
    return s.name?.toLowerCase().includes(q) || s.cnic?.toLowerCase().includes(q) || s.phone?.includes(q);
  });

  // Open Add Modal
  const openAddModal = () => {
    setFormModal({ show: true, editing: null });
    setFormData({ name: '', cnic: '', phone: '', address: '', role: '', salary: '', joiningDate: '', status: 'Active' });
    setStaffFile(null);
  };

  // Open Edit Modal
  const openEditModal = (s) => {
    setFormModal({ show: true, editing: s });
    setFormData({
      name: s.name || '', cnic: s.cnic || '', phone: s.phone || '', address: s.address || '',
      role: s.role || '', salary: s.salary || '', joiningDate: s.joiningDate ? s.joiningDate.split('T')[0] : '', status: s.status || 'Active'
    });
    setStaffFile(null);
  };

  // Submit Add/Edit
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormLoading(true);

    const cnicRegex = /^\d{5}-\d{7}-\d{1}$/;
    if (formData.cnic && !cnicRegex.test(formData.cnic)) {
      triggerNotification('CNIC must match format: 12345-1234567-1', 'error');
      setFormLoading(false);
      return;
    }

    if (formData.phone && formData.phone.replace(/\D/g, '').length < 11) {
      triggerNotification('Phone number must be at least 11 digits.', 'error');
      setFormLoading(false);
      return;
    }

    const data = new FormData();
    Object.keys(formData).forEach(key => data.append(key, formData[key]));
    if (staffFile) data.append('staffImage', staffFile);

    try {
      const isEditing = !!formModal.editing;
      const url = isEditing ? `${BACKEND_URL}/${formModal.editing._id}` : BACKEND_URL;
      const method = isEditing ? 'PUT' : 'POST';

      const response = await fetch(url, { method, body: data });
      const result = await response.json();

      if (result.success) {
        setFormModal({ show: false, editing: null });
        triggerNotification(isEditing ? 'Staff updated successfully!' : 'Staff member added successfully!');
        fetchStaff();
      } else {
        triggerNotification(result.message || 'Operation failed.', 'error');
      }
    } catch {
      triggerNotification('Network error occurred.', 'error');
    } finally {
      setFormLoading(false);
    }
  };

  // Delete
  const confirmDelete = async () => {
    const id = deleteModal.staffId;
    setDeleteModal({ show: false, staffId: null });
    try {
      const response = await fetch(`${BACKEND_URL}/${id}`, { method: 'DELETE' });
      const result = await response.json();
      if (result.success) {
        setStaff(staff.filter(s => s._id !== id));
        triggerNotification('Staff member removed permanently.');
      } else triggerNotification(result.message || 'Delete failed.', 'error');
    } catch {
      triggerNotification('Delete failed.', 'error');
    }
  };

  // Status Toggle
  const confirmStatusChange = async (newStatus) => {
    const id = statusModal.staffId;
    setStatusModal({ show: false, staffId: null, currentStatus: '' });
    try {
      const response = await fetch(`${BACKEND_URL}/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const result = await response.json();
      if (result.success) {
        setStaff(staff.map(s => s._id === id ? { ...s, status: newStatus } : s));
        triggerNotification(`Status changed to ${newStatus}!`);
      }
    } catch {
      triggerNotification('Status update failed.', 'error');
    }
  };

  // Generate PDF Report
  const generateReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const rows = filteredStaff.map((s, i) => `
      <tr>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${i + 1}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">
          ${getImageUrl(s.image) ? `<img src="${getImageUrl(s.image)}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;" />` : `<div style="width:40px;height:40px;border-radius:50%;background:#e0e7ff;color:#4f46e5;display:flex;align-items:center;justify-content:center;font-weight:bold;margin:auto;">${s.name?.charAt(0)}</div>`}
        </td>
        <td style="padding:10px; border:1px solid #cbd5e1; font-weight:bold;">${s.name}</td>
        <td style="padding:10px; border:1px solid #cbd5e1;">${s.role}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; font-family:monospace;">${s.cnic}</td>
        <td style="padding:10px; border:1px solid #cbd5e1;">${s.phone}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:right;">Rs. ${s.salary}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center; font-weight:bold; color:${s.status === 'Active' ? '#047857' : s.status === 'On Leave' ? '#b45309' : '#dc2626'}">${s.status}</td>
      </tr>
    `).join('');

    printWindow.document.write(`<html><head><title>Staff Roster Report</title>
      <style>
        body { font-family: 'Segoe UI', system-ui, sans-serif; margin: 30px; color: #1e293b; }
        h2 { color: #1e3a8a; text-align: center; font-size: 26px; margin-bottom: 5px; text-transform: uppercase; }
        .meta { text-align: center; color: #64748b; font-size: 14px; margin-bottom: 30px; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th { background-color: #4f46e5; color: white; padding: 12px; border: 1px solid #cbd5e1; text-transform: uppercase; font-size: 11px; }
      </style></head><body>
      <h2>Staff Roster Report</h2>
      <div class="meta">Generated on: ${new Date().toLocaleDateString()} | Role: ${selectedRole} | Total: ${filteredStaff.length}</div>
      <table><thead><tr><th>S.No</th><th>Photo</th><th>Name</th><th>Role</th><th>CNIC</th><th>Phone</th><th>Salary</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.onload=function(){setTimeout(function(){window.print();},500);};</script>
    </body></html>`);
    printWindow.document.close();
  };

  const statusColor = (s) => s === 'Active' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' : s === 'On Leave' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';

  return (
    <div className="w-full p-6 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 relative">
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
      `}</style>

      {/* Toast */}
      {notification.show && (
        <div className={`fixed top-5 right-5 z-[60] flex items-center p-4 rounded-xl shadow-lg text-sm font-medium border text-white animate-fade-in ${notification.type === 'success' ? 'bg-emerald-600 border-emerald-500' : 'bg-rose-600 border-rose-500'}`}>
          {notification.type === 'success' ? (
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
          ) : (
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          )}
          {notification.message}
        </div>
      )}

      {/* Add/Edit Modal */}
      {formModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm overflow-y-auto" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl max-w-xl w-full mx-4 my-8 shadow-2xl border dark:border-slate-700 max-h-[90vh] overflow-y-auto" style={{ animation: 'slideUp 0.3s ease-out' }}>
            <div className="flex justify-between items-center mb-6 pb-4 border-b dark:border-slate-700">
              <h3 className="font-bold text-2xl text-slate-900 dark:text-white">{formModal.editing ? 'Edit Staff Member' : 'Add New Staff Member'}</h3>
              <button onClick={() => setFormModal({ show: false, editing: null })} className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-full text-slate-500 dark:text-slate-300 transition">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Image Upload */}
              <div className="bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border dark:border-slate-800">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-2">Staff Photo</label>
                {formModal.editing && getImageUrl(formModal.editing.image) && !staffFile && (
                  <img src={getImageUrl(formModal.editing.image)} className="w-16 h-16 rounded-xl object-cover border-2 border-slate-200 mb-2" alt="" />
                )}
                <input type="file" accept="image/*" onChange={e => setStaffFile(e.target.files[0] || null)} className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-slate-700 dark:file:text-slate-200 cursor-pointer" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Full Name *</label>
                  <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">CNIC *</label>
                  <input type="text" required placeholder="xxxxx-xxxxxxx-x" value={formData.cnic} onChange={e => setFormData({...formData, cnic: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Phone *</label>
                  <input type="tel" required placeholder="03001234567" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Role *</label>
                  <select required value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                    <option value="">Select Role</option>
                    {formRolesList.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Monthly Salary (Rs) *</label>
                  <input type="number" required min="0" value={formData.salary} onChange={e => setFormData({...formData, salary: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Joining Date *</label>
                  <input type="date" required value={formData.joiningDate} onChange={e => setFormData({...formData, joiningDate: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Address *</label>
                <textarea rows="2" required value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"></textarea>
              </div>

              <div className="flex justify-end space-x-3 pt-4 mt-2 border-t dark:border-slate-700">
                <button type="button" onClick={() => setFormModal({ show: false, editing: null })} className="px-5 py-2.5 border border-slate-200 dark:border-slate-600 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition">Cancel</button>
                <button type="submit" disabled={formLoading} className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/30 transition transform hover:-translate-y-0.5 disabled:opacity-50">
                  {formLoading ? 'Saving...' : formModal.editing ? 'Save Changes' : 'Add Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {deleteModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl max-w-sm w-full mx-4 shadow-2xl border dark:border-slate-700 text-center" style={{ animation: 'scaleIn 0.2s ease-out' }}>
            <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center mx-auto mb-5">
              <svg className="w-8 h-8 text-rose-600 dark:text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <h3 className="font-bold text-xl text-slate-900 dark:text-white mb-2">Delete Staff Member?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">This action is irreversible. The record will be permanently removed.</p>
            <div className="flex justify-center space-x-3">
              <button type="button" onClick={() => setDeleteModal({ show: false, staffId: null })} className="px-5 py-2.5 border border-slate-200 dark:border-slate-600 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition">Cancel</button>
              <button type="button" onClick={confirmDelete} className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-rose-500/30 transition transform hover:-translate-y-0.5">Remove</button>
            </div>
          </div>
        </div>
      )}

      {/* Status Modal */}
      {statusModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl max-w-sm w-full mx-4 shadow-2xl border dark:border-slate-700" style={{ animation: 'scaleIn 0.2s ease-out' }}>
            <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">Change Staff Status</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">Current: <span className="font-bold">{statusModal.currentStatus}</span></p>
            <div className="space-y-2 mb-5">
              {statusList.filter(s => s !== statusModal.currentStatus).map(s => (
                <button key={s} onClick={() => confirmStatusChange(s)} className={`w-full px-4 py-2.5 rounded-xl text-sm font-medium border transition hover:-translate-y-0.5 ${s === 'Active' ? 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400' : s === 'On Leave' ? 'border-amber-200 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400' : 'border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400'}`}>
                  Set as {s}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setStatusModal({ show: false, staffId: null, currentStatus: '' })} className="w-full px-4 py-2.5 border border-slate-200 dark:border-slate-600 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition">Cancel</button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold dark:text-white">Staff Management</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage non-teaching staff: sweepers, security, peons, and more.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="text" placeholder="Search name, CNIC, phone..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm w-48 focus:ring-2 focus:ring-blue-500 focus:outline-none" />
          <select value={selectedRole} onChange={e => setSelectedRole(e.target.value)} className="px-3 py-2 border dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white rounded-xl text-sm">
            {rolesList.map(r => <option key={r} value={r}>{r === 'All' ? 'All Roles' : r}</option>)}
          </select>
          <button type="button" onClick={generateReport} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition shadow-sm">
            Export Report
          </button>
          <button type="button" onClick={openAddModal} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition shadow-sm">
            + Add Staff
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex h-64 items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div></div>
      ) : filteredStaff.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4">
            <svg className="w-10 h-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          </div>
          <p className="text-slate-400 font-medium">No staff members found.</p>
          <p className="text-slate-400 text-sm mt-1">Click "Add Staff" to get started.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 dark:text-slate-300">
                <th className="p-4">Photo</th>
                <th className="p-4">Name</th>
                <th className="p-4">Role</th>
                <th className="p-4">CNIC</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Salary</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-800 dark:text-slate-300">
              {filteredStaff.map(s => (
                <tr key={s._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="p-4">
                    {getImageUrl(s.image) ? (
                      <img src={getImageUrl(s.image)} className="w-10 h-10 rounded-full object-cover border-2 border-slate-200" alt={s.name} />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">{s.name?.charAt(0)}</div>
                    )}
                  </td>
                  <td className="p-4 font-semibold text-slate-900 dark:text-slate-100">{s.name}</td>
                  <td className="p-4">
                    <span className="px-2 py-1 rounded-lg text-xs font-medium bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">{s.role}</span>
                  </td>
                  <td className="p-4 font-mono text-xs">{s.cnic}</td>
                  <td className="p-4">{s.phone}</td>
                  <td className="p-4 font-semibold">Rs. {s.salary?.toLocaleString()}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${statusColor(s.status)}`}>{s.status}</span>
                  </td>
                  <td className="p-4 text-center space-x-2 whitespace-nowrap">
                    <button onClick={() => setStatusModal({ show: true, staffId: s._id, currentStatus: s.status })} className="text-xs bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold px-3 py-1.5 rounded-lg border dark:border-slate-700 transition" title="Change Status">
                      <svg className="w-4 h-4 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                    </button>
                    <button onClick={() => openEditModal(s)} className="text-xs bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-500 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-bold px-3 py-1.5 rounded-lg transition" title="Edit">
                      <svg className="w-4 h-4 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button onClick={() => setDeleteModal({ show: true, staffId: s._id })} className="text-xs bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-bold px-3 py-1.5 rounded-lg transition" title="Delete">
                      <svg className="w-4 h-4 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
