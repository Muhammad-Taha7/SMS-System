import React, { useState, useEffect } from 'react';

const BACKEND_BASE = "";
const BACKEND_URL = `${BACKEND_BASE}/api/students`;

export default function ShowStudentsView() {
  const [selectedClass, setSelectedClass] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });
  const [confirmModal, setConfirmModal] = useState({ show: false, studentId: null, currentStatus: '' });
  const [deleteModal, setDeleteModal] = useState({ show: false, studentId: null });
  
  // Edit Layer States
  const [editModal, setEditModal] = useState({ show: false, student: null });
  const [editForm, setEditForm] = useState({ 
    firstName: '', 
    lastName: '', 
    className: '', 
    cnicBForm: '', 
    address: '', 
    guardianPhone: '', 
    relation: '' 
  });
  
  // File states
  const [studentFile, setStudentFile] = useState(null);
  const [guardianFile, setGuardianFile] = useState(null);

  const classesList = ['All', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Metric', 'Inter'];
  const formClassesList = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Metric', 'Inter'];

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 4000);
  };

  const getImageUrl = (imagePath) => {
    if (!imagePath || typeof imagePath !== 'string' || imagePath.trim() === "") {
      return 'https://placehold.co/150?text=No+Image'; 
    }
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    let cleanPath = imagePath.replace(/\\/g, '/');
    if (!cleanPath.startsWith('uploads/') && !cleanPath.startsWith('/uploads/')) {
      cleanPath = `uploads/${cleanPath}`;
    }
    cleanPath = cleanPath.replace(/^\/+/, ''); 
    return `${BACKEND_BASE}/${cleanPath}`;
  };

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${BACKEND_URL}?classFilter=${selectedClass}`);
      const result = await response.json();
      if (result.success) {
        setStudents(result.data);
      } else {
        triggerNotification(result.message || "Failed to load list.", "error");
      }
    } catch (error) {
      triggerNotification("Connection to server failed.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [selectedClass]);

  const filteredStudents = students.filter(student => {
    const fullName = `${student.firstName || ''} ${student.lastName || ''}`.toLowerCase();
    const cnic = (student.cnicBForm || '').toLowerCase();
    return fullName.includes(searchQuery.toLowerCase()) || cnic.includes(searchQuery.toLowerCase());
  });

  const confirmToggleStatus = async () => {
    const { studentId, currentStatus } = confirmModal;
    const nextStatus = currentStatus === 'Active' ? 'Leave' : 'Active';
    setConfirmModal({ show: false, studentId: null, currentStatus: '' });

    try {
      const response = await fetch(`${BACKEND_URL}/${studentId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      const result = await response.json();
      if (result.success) {
        setStudents(students.map(std => std._id === studentId ? { ...std, status: nextStatus } : std));
        triggerNotification(`Status changed to ${nextStatus}!`, "success");
      }
    } catch (error) {
      triggerNotification("Status update failed.", "error");
    }
  };

  const handleOpenEditModal = (student) => {
    setEditModal({ show: true, student });
    setStudentFile(null);
    setGuardianFile(null);
    setEditForm({
      firstName: student.firstName || '',
      lastName: student.lastName || '',
      className: student.className || '',
      cnicBForm: student.cnicBForm || '',
      address: student.address || '',
      guardianPhone: student.guardianPhone || '',
      relation: student.relation || ''
    });
  };

  const handleUpdateStudentDirectly = async (e) => {
    e.preventDefault();
    
    // Improved Regex validation that alerts but allows submission or standard formats
    const cnicRegex = /^\d{5}-\d{7}-\d{1}$/;
    if (editForm.cnicBForm && !cnicRegex.test(editForm.cnicBForm)) {
      triggerNotification("CNIC must match format: 12345-1234567-1", "error");
      return;
    }

    if (editForm.guardianPhone && editForm.guardianPhone.replace(/\D/g, '').length < 11) {
      triggerNotification("Guardian Contact number must be at least 11 digits.", "error");
      return;
    }

    const studentId = editModal.student._id;
    const formData = new FormData();
    
    // Safely append form fields
    Object.keys(editForm).forEach(key => {
      formData.append(key, editForm[key]);
    });
    
    if (studentFile) formData.append('studentImage', studentFile);
    if (guardianFile) formData.append('guardianImage', guardianFile);

    try {
      const response = await fetch(`${BACKEND_URL}/${studentId}`, {
        method: 'PUT',
        body: formData // No Content-Type header so the browser sets boundary automatically
      });
      const result = await response.json();
      
      if (result.success) {
        setStudents(students.map(std => std._id === studentId ? { ...std, ...result.data } : std));
        setEditModal({ show: false, student: null });
        triggerNotification("Student profile updated successfully!", "success");
        fetchStudents(); // Synced refresh
      } else {
        triggerNotification(result.message || "Update transaction failed.", "error");
      }
    } catch (error) {
      triggerNotification("Network exception captured during profile update.", "error");
    }
  };

  const confirmDeleteStudent = async () => {
    const studentId = deleteModal.studentId;
    setDeleteModal({ show: false, studentId: null });
    try {
      const response = await fetch(`${BACKEND_URL}/${studentId}`, { method: 'DELETE' });
      const result = await response.json();
      if (result.success) {
        setStudents(students.filter(std => std._id !== studentId));
        triggerNotification("Record removed permanently.", "success");
      }
    } catch (error) {
      triggerNotification("Delete transaction failed.", "error");
    }
  };

  // Reports compilation methods
  const generateSingleReport = (student) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Admission Profile - ${student.firstName}</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, sans-serif; padding: 40px; color: #1e293b; background: #fff; }
            .card { border: 2px solid #e2e8f0; border-radius: 16px; padding: 30px; max-width: 700px; margin: 0 auto; position: relative; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; margin-bottom: 25px; }
            .header h1 { margin: 0; color: #1e3a8a; font-size: 24px; text-transform: uppercase; }
            .photos-container { display: flex; gap: 20px; }
            .photo-box { text-align: center; }
            .photo-box img { width: 110px; height: 110px; border-radius: 12px; object-fit: cover; border: 2px solid #cbd5e1; }
            .photo-box span { display: block; font-size: 11px; color: #64748b; font-weight: bold; margin-top: 5px; }
            .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin-bottom: 30px; }
            .info-item { background: #f8fafc; padding: 12px; border-radius: 8px; border-left: 4px solid #3b82f6; }
            .label { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600; }
            .value { font-size: 14px; font-weight: bold; color: #0f172a; margin-top: 2px; }
            .footer-sign { display: flex; justify-content: space-between; margin-top: 60px; padding-top: 20px; border-top: 1px dashed #cbd5e1; }
            .sign-space { text-align: center; font-size: 13px; font-weight: 600; color: #475569; }
            .badge { display: inline-block; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: bold; }
            .active { background: #dcfce7; color: #166534; }
            .leave { background: #fee2e2; color: #991b1b; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <div>
                <h1>The Global School</h1>
                <p style="margin:4px 0 0 0; font-size:13px; color:#64748b;">Official Student Enrollment Profile</p>
              </div>
              <div class="photos-container">
                <div class="photo-box">
                  <img src="${getImageUrl(student.studentImage)}" />
                  <span>STUDENT</span>
                </div>
                <div class="photo-box">
                  <img src="${getImageUrl(student.guardianImage)}" />
                  <span>GUARDIAN</span>
                </div>
              </div>
            </div>
            
            <div class="info-grid">
              <div class="info-item"><div class="label">Full Name</div><div class="value">${student.firstName} ${student.lastName}</div></div>
              <div class="info-item"><div class="label">Class Stream</div><div class="value">${student.className}</div></div>
              <div class="info-item"><div class="label">B-Form / CNIC Number</div><div class="value" style="font-family:monospace;">${student.cnicBForm}</div></div>
              <div class="info-item"><div class="label">Status</div><div class="value"><span class="badge ${student.status === 'Active' ? 'active' : 'leave'}">${student.status}</span></div></div>
              <div class="info-item"><div class="label">Guardian Contact</div><div class="value">${student.guardianPhone}</div></div>
              <div class="info-item"><div class="label">Relationship</div><div class="value">${student.relation || 'N/A'}</div></div>
              <div class="info-item" style="grid-column: span 2;"><div class="label">Residential Address</div><div class="value">${student.address || 'N/A'}</div></div>
            </div>

            <div class="footer-sign">
              <div class="sign-space"><br/>_______________________<br/>Issuing Authority</div>
              <div class="sign-space"><br/>_______________________<br/>Guardian Verification</div>
            </div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 400);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const generatePDFReport = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const rowsHtml = filteredStudents.map(student => `
      <tr>
        <td><img class="avatar" src="${getImageUrl(student.studentImage)}" /></td>
        <td><img class="avatar" src="${getImageUrl(student.guardianImage)}" /></td>
        <td style="font-weight:600;">${student.firstName} ${student.lastName}</td>
        <td>${student.className}</td>
        <td style="font-family:monospace;">${student.cnicBForm}</td>
        <td>${student.guardianPhone} (${student.relation})</td>
        <td><span class="badge ${student.status === 'Active' ? 'active' : 'leave'}">${student.status}</span></td>
      </tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>System Registry Ledger Report</title>
          <style>
            body { font-family: 'Segoe UI', Arial, sans-serif; padding: 30px; color: #1e293b; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; }
            .header h1 { margin: 0; color: #1e40af; font-size: 26px; }
            .meta { font-size: 13px; color: #64748b; margin-top: 5px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; font-size: 12px; vertical-align: middle; }
            th { background-color: #f1f5f9; font-weight: bold; color: #334155; }
            .avatar { width: 45px; height: 45px; border-radius: 50%; object-fit: cover; border: 1px solid #94a3b8; }
            .badge { padding: 4px 8px; border-radius: 12px; font-weight: bold; font-size: 10px; }
            .active { background-color: #dcfce7; color: #15803d; }
            .leave { background-color: #fee2e2; color: #b91c1c; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>The Global School Ledger Directory</h1>
            <div class="meta">Class Stream: <strong>${selectedClass}</strong> | Matches: <strong>${filteredStudents.length} Students</strong></div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Student Photo</th>
                <th>Guardian Photo</th>
                <th>Full Name</th>
                <th>Class</th>
                <th>B-Form / CNIC</th>
                <th>Guardian Contact</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 500);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="w-full p-6 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 relative">
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
      `}</style>
      
      {/* Toast Notification */}
      {notification.show && (
        <div className={`fixed top-5 right-5 z-50 flex items-center p-4 rounded-xl shadow-lg text-sm font-medium border text-white animate-fade-in ${notification.type === 'success' ? 'bg-emerald-600 border-emerald-500' : 'bg-rose-600 border-rose-500'}`}>
          {notification.message}
        </div>
      )}

      {/* Toggle Status Modal */}
      {confirmModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl max-w-sm w-full mx-4 shadow-xl border dark:border-slate-700">
            <h3 className="font-bold text-lg dark:text-white">Toggle Student Status</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Are you sure you want to alter the current enrollment status?</p>
            <div className="mt-5 flex justify-end space-x-2">
              <button type="button" className="px-4 py-2 border dark:border-slate-600 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700" onClick={() => setConfirmModal({ show: false, studentId: null, currentStatus: '' })}>Cancel</button>
              <button type="button" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium shadow-sm" onClick={confirmToggleStatus}>Update Status</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm overflow-y-auto" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl max-w-xl w-full mx-4 my-8 shadow-2xl border dark:border-slate-700 max-h-[90vh] overflow-y-auto" style={{ animation: 'slideUp 0.3s ease-out' }}>
            <div className="flex justify-between items-center mb-6 pb-4 border-b dark:border-slate-700">
              <h3 className="font-bold text-2xl text-slate-900 dark:text-white">Modify Student Profile</h3>
              <button onClick={() => setEditModal({ show: false, student: null })} className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 rounded-full text-slate-500 dark:text-slate-300 transition">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            
            <form onSubmit={handleUpdateStudentDirectly} className="space-y-5">
              
              {/* Photo Upload Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border dark:border-slate-800">
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Update Student Image</label>
                  <input type="file" accept="image/*" onChange={e => setStudentFile(e.target.files[0] || null)} className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-slate-700 dark:file:text-slate-200 cursor-pointer" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-1">Update Guardian Image</label>
                  <input type="file" accept="image/*" onChange={e => setGuardianFile(e.target.files[0] || null)} className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 dark:file:bg-slate-700 dark:file:text-slate-200 cursor-pointer" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">First Name</label>
                  <input type="text" required value={editForm.firstName} onChange={e => setEditForm({...editForm, firstName: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Last Name</label>
                  <input type="text" required value={editForm.lastName} onChange={e => setEditForm({...editForm, lastName: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Class Allocation</label>
                  <select required value={editForm.className} onChange={e => setEditForm({...editForm, className: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none">
                    <option value="">Select Stream</option>
                    {formClassesList.map(cls => <option key={cls} value={cls}>{cls}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">CNIC / B-Form</label>
                  <input type="text" required placeholder="xxxxx-xxxxxxx-x" value={editForm.cnicBForm} onChange={e => setEditForm({...editForm, cnicBForm: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Guardian Phone</label>
                  <input type="tel" required placeholder="e.g. 03001234567" value={editForm.guardianPhone} onChange={e => setEditForm({...editForm, guardianPhone: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Relation</label>
                  <input type="text" required placeholder="e.g. Father" value={editForm.relation} onChange={e => setEditForm({...editForm, relation: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Residential Address</label>
                <textarea rows="2" required value={editForm.address} onChange={e => setEditForm({...editForm, address: e.target.value})} className="w-full mt-1 px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none resize-none"></textarea>
              </div>

              <div className="flex justify-end space-x-3 pt-4 mt-6 border-t dark:border-slate-700">
                <button type="button" className="px-5 py-2.5 border border-slate-200 dark:border-slate-600 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition" onClick={() => setEditModal({ show: false, student: null })}>Cancel</button>
                <button type="submit" className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/30 transition transform hover:-translate-y-0.5">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-3xl max-w-sm w-full mx-4 shadow-2xl border dark:border-slate-700 text-center" style={{ animation: 'scaleIn 0.2s ease-out' }}>
            <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-900/30 flex items-center justify-center mx-auto mb-5">
              <svg className="w-8 h-8 text-rose-600 dark:text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <h3 className="font-bold text-xl text-slate-900 dark:text-white mb-2">Delete Permanently?</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">This operation is irreversible. All data linked to this student profile will be dropped.</p>
            <div className="flex justify-center space-x-3">
              <button type="button" className="px-5 py-2.5 border border-slate-200 dark:border-slate-600 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-700 transition" onClick={() => setDeleteModal({ show: false, studentId: null })}>Cancel</button>
              <button type="button" className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-rose-500/30 transition transform hover:-translate-y-0.5" onClick={confirmDeleteStudent}>Remove Profile</button>
            </div>
          </div>
        </div>
      )}

      {/* Filter Header Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold dark:text-white">Student Ledger Registry</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <input type="text" placeholder="Search by name or CNIC..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="px-3 py-2 border dark:border-slate-700 bg-transparent dark:text-white rounded-xl text-sm w-48" />
          <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)} className="px-3 py-2 border dark:border-slate-700 bg-white dark:bg-slate-800 dark:text-white rounded-xl text-sm">
            {classesList.map(c => <option key={c} value={c}>{c === 'All' ? 'All Classes' : c}</option>)}
          </select>
          <button type="button" onClick={generatePDFReport} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition shadow-sm">
            Bulk Ledger Report
          </button>
        </div>
      </div>

      {/* Main Table */}
      {loading ? (
        <div className="text-center py-12 text-slate-500">Processing live system streams...</div>
      ) : filteredStudents.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No student matching requirements found.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800 dark:text-slate-300">
                <th className="p-4">Student</th>
                <th className="p-4">Guardian</th>
                <th className="p-4">Name</th>
                <th className="p-4">Class</th>
                <th className="p-4">CNIC</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-800 dark:text-slate-300">
              {filteredStudents.map(student => (
                <tr key={student._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                  <td className="p-4">
                    <img src={getImageUrl(student.studentImage)} className="w-10 h-10 rounded-full object-cover border border-slate-300" alt="Student" />
                  </td>
                  <td className="p-4">
                    <img src={getImageUrl(student.guardianImage)} className="w-10 h-10 rounded-full object-cover border border-slate-300" alt="Guardian" />
                  </td>
                  <td className="p-4 font-semibold text-slate-900 dark:text-slate-100">{student.firstName} {student.lastName}</td>
                  <td className="p-4">{student.className}</td>
                  <td className="p-4 font-mono text-xs">{student.cnicBForm}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${student.status === 'Active' ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'}`}>
                      {student.status}
                    </span>
                  </td>
                  <td className="p-4 text-center space-x-2 whitespace-nowrap">
                    <button type="button" onClick={() => generateSingleReport(student)} className="text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 font-bold px-3 py-1.5 rounded-lg transition" title="View Profile">
                      <svg className="w-4 h-4 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    </button>
                    <button type="button" onClick={() => setConfirmModal({ show: true, studentId: student._id, currentStatus: student.status })} className="text-xs bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 font-bold px-3 py-1.5 rounded-lg border dark:border-slate-700 transition" title="Toggle Status">
                      <svg className="w-4 h-4 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>
                    </button>
                    <button type="button" onClick={() => handleOpenEditModal(student)} className="text-xs bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-500 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-bold px-3 py-1.5 rounded-lg transition" title="Edit Profile">
                      <svg className="w-4 h-4 inline-block" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button type="button" onClick={() => setDeleteModal({ show: true, studentId: student._id })} className="text-xs bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 font-bold px-3 py-1.5 rounded-lg transition" title="Delete Profile">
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