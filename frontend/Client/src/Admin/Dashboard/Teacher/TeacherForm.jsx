import React, { useState, useEffect } from 'react';

export default function TeacherForm({ isOpen, onClose, onRefresh, editingTeacher }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    qualification: '',
    experience: '',
    subjects: '',
    salary: '',
    status: 'Active' // ✅ Default State: Active
  });
  const [profilePicture, setProfilePicture] = useState(null);
  const [cv, setCv] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Toast Popup State for Custom Notifications
  const [notification, setNotification] = useState({
    show: false,
    type: 'success', // 'success' | 'error'
    message: ''
  });

  // Jab bhi Form khule ya editingTeacher badle, inputs fill ya reset karein
  useEffect(() => {
    if (editingTeacher) {
      setFormData({
        name: editingTeacher.name || '',
        email: editingTeacher.email || '',
        phone: editingTeacher.phone || '',
        address: editingTeacher.address || '',
        qualification: editingTeacher.qualification || '',
        experience: editingTeacher.experience || '',
        subjects: editingTeacher.subjects || '',
        salary: editingTeacher.salary || '',
        status: editingTeacher.status || 'Active' // ✅ Load existing status
      });
    } else {
      setFormData({ 
        name: '', 
        email: '', 
        phone: '', 
        address: '', 
        qualification: '', 
        experience: '', 
        subjects: '', 
        salary: '', 
        status: 'Active' 
      });
    }
    setProfilePicture(null);
    setCv(null);
  }, [editingTeacher, isOpen]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Helper to show custom popup notification
  const showToast = (type, message) => {
    setNotification({ show: true, type, message });
  };

  const handleCloseNotification = () => {
    setNotification({ ...notification, show: false });
    if (notification.type === 'success') {
      onRefresh(); 
      onClose();   
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const data = new FormData();
      Object.keys(formData).forEach((key) => data.append(key, formData[key]));
      
      if (profilePicture) data.append('profilePicture', profilePicture);
      if (cv) data.append('cv', cv);

      const url = editingTeacher ? `/api/teachers/${editingTeacher._id}` : '/api/teachers';
      const method = editingTeacher ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method: method,
        body: data,
        credentials: 'include'
      });

      const result = await response.json();

      if (response.ok && result.success) {
        showToast('success', editingTeacher ? 'Teacher record updated successfully!' : 'New faculty member added successfully!');
      } else {
        showToast('error', result.message || 'Something went wrong while saving the record.');
      }
    } catch (err) {
      console.error('Error saving teacher:', err);
      showToast('error', 'Server connection error. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end">
      {/* Backdrop shadow overlay */}
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      
      {/* Slide-over panel container */}
      <div className="relative w-full max-w-md h-full bg-white dark:bg-slate-900 shadow-2xl p-6 overflow-y-auto flex flex-col transition-transform duration-300 transform translate-x-0">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-6 border-b pb-4 border-slate-100 dark:border-slate-800">
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            {editingTeacher ? ' Edit Teacher Data' : ' Add Faculty Member'}
          </h3>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-4 text-sm text-slate-800 dark:text-slate-200">
          <div>
            <label className="block font-medium mb-1">Full Name</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} pattern="[A-Za-z\s]+" title="Only letters and spaces allowed" className="w-full border p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" required />
          </div>

          <div>
            <label className="block font-medium mb-1">Email Address</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full border p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Phone Number</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} pattern="[\+0-9\-\s]+" title="Valid phone number characters only" className="w-full border p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" required />
            </div>
            <div>
              <label className="block font-medium mb-1">Monthly Salary ($)</label>
              <input type="number" min="1" step="any" name="salary" value={formData.salary} onChange={handleChange} className="w-full border p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" required />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Qualification</label>
              <input type="text" name="qualification" value={formData.qualification} onChange={handleChange} className="w-full border p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" required />
            </div>
            <div>
              <label className="block font-medium mb-1">Experience</label>
              <input type="text" name="experience" value={formData.experience} onChange={handleChange} className="w-full border p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. 3 Years" required />
            </div>
          </div>

          {/* ✅ FIXED: Custom Interactive Status Buttons Selection instead of Dropdown */}
          <div>
            <label className="block font-medium mb-1.5 text-slate-700 dark:text-slate-300">
              Faculty Status
            </label>
            <div className="flex gap-3">
              {/* Active Button */}
              <button
                type="button"
                onClick={() => setFormData({ ...formData, status: 'Active' })}
                className={`flex-1 py-2.5 px-4 rounded-xl font-semibold flex items-center justify-center gap-2 border transition ${
                  formData.status === 'Active'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-600 dark:text-emerald-400 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${formData.status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                Active
              </button>

              {/* On Leave Button */}
              <button
                type="button"
                onClick={() => setFormData({ ...formData, status: 'On Leave' })}
                className={`flex-1 py-2.5 px-4 rounded-xl font-semibold flex items-center justify-center gap-2 border transition ${
                  formData.status === 'On Leave'
                    ? 'bg-amber-50 border-amber-500 text-amber-700 dark:bg-amber-950/40 dark:border-amber-600 dark:text-amber-400 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${formData.status === 'On Leave' ? 'bg-amber-500' : 'bg-slate-400'}`}></span>
                On Leave
              </button>
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Subjects Taught</label>
            <input type="text" name="subjects" value={formData.subjects} onChange={handleChange} className="w-full border p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="Math, Physics, English" required />
          </div>

          <div>
            <label className="block font-medium mb-1">Home Address</label>
            <textarea name="address" value={formData.address} onChange={handleChange} className="w-full border p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 dark:border-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none h-16 resize-none" required />
          </div>

          {/* File Uploads */}
          <div className="border-t pt-4 border-slate-100 dark:border-slate-800 grid grid-cols-1 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase">Profile Picture</label>
              <input type="file" accept="image/*" onChange={(e) => setProfilePicture(e.target.files[0])} className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 dark:file:bg-indigo-900/30 dark:file:text-indigo-400" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase">CV Document</label>
              <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setCv(e.target.files[0])} className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 dark:file:bg-indigo-900/30 dark:file:text-indigo-400" />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-auto pt-6 flex gap-3">
            <button type="button" onClick={onClose} className="flex-1 py-3 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-semibold text-center hover:bg-slate-50 dark:hover:bg-slate-800 transition">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="flex-1 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold rounded-xl text-center shadow-lg shadow-indigo-600/20 transition flex items-center justify-center gap-2">
              {submitting ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                editingTeacher ? 'Update Now' : 'Save Faculty'
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Custom Elegant English Popup Modal */}
      {notification.show && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full mb-4">
              {notification.type === 'success' ? (
                <div className="bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 p-3 rounded-full">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                </div>
              ) : (
                <div className="bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 p-3 rounded-full">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </div>
              )}
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {notification.type === 'success' ? 'Success!' : 'Execution Error'}
            </h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              {notification.message}
            </p>
            <button
              onClick={handleCloseNotification}
              className={`w-full py-2.5 px-4 rounded-xl font-semibold text-white transition shadow-sm ${
                notification.type === 'success' 
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/10' 
                  : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/10'
              }`}
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}
    </div>
  );
}