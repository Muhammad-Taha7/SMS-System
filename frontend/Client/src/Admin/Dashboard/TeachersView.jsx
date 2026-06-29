import React, { useState, useEffect, useCallback } from 'react';
import TeacherCard from './Teacher/TeacherCard.jsx';
import TeacherForm from './Teacher/TeacherForm.jsx';
import TeacherDetailsModal from './Teacher/TeacherDetails.jsx';
import EmptyState from './Teacher/EmptyState.jsx';

export default function TeachersView() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [editingTeacher, setEditingTeacher] = useState(null);
  
  // 🔍 Search State
  const [searchQuery, setSearchQuery] = useState('');

  // ✅ Delete State Configuration
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, teacherId: null, isProcessing: false });
  const [notification, setNotification] = useState({ show: false, type: 'success', message: '' });

  const fetchTeachers = useCallback(async () => {
    try {
      const response = await fetch('/api/teachers', { credentials: 'include' });
      const data = await response.json();
      if (response.ok && data.success) {
        setTeachers(data.teachers);
      }
    } catch (err) {
      console.error('Failed to fetch teachers:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  // 🔍 Client-side Filtering Logic
  const filteredTeachers = teachers.filter((teacher) => {
    const query = searchQuery.toLowerCase();
    return (
      teacher.name?.toLowerCase().includes(query) ||
      teacher.email?.toLowerCase().includes(query) ||
      teacher.subjects?.toLowerCase().includes(query)
    );
  });

  // ✅ Click on delete icon inside card
  const handleDeleteClick = (id) => {
    setDeleteDialog({ isOpen: true, teacherId: id, isProcessing: false });
  };

  // ✅ CONFIRMED ACTIONS: Final Database Delete Trigger
  const handleConfirmDelete = async () => {
    if (!deleteDialog.teacherId) return;
    
    setDeleteDialog(prev => ({ ...prev, isProcessing: true }));
    try {
      const response = await fetch(`/api/teachers/${deleteDialog.teacherId}`, { 
        method: 'DELETE', 
        credentials: 'include' 
      });
      const data = await response.json();
      
      // Close popup immediately after response
      setDeleteDialog({ isOpen: false, teacherId: null, isProcessing: false });
      
      if (response.ok && data.success) {
        setNotification({ show: true, type: 'success', message: 'Teacher record has been permanently deleted.' });
        fetchTeachers(); // Dynamic table update
      } else {
        setNotification({ show: true, type: 'error', message: data.message || 'Failed to delete record.' });
      }
    } catch (err) {
      console.error('Error during deletion:', err);
      setDeleteDialog({ isOpen: false, teacherId: null, isProcessing: false });
      setNotification({ show: true, type: 'error', message: 'Server error during deletion process.' });
    }
  };

  // ✅ Export All Records to PDF with Images, Rows, and Columns
  const downloadAllTeachersPDF = () => {
    if (teachers.length === 0) {
      setNotification({ show: true, type: 'error', message: 'No teacher records available to download.' });
      return;
    }

    const printWindow = window.open('', '_blank');
    
    const tableRows = teachers.map((t, index) => {
      const imagePath = t.profilePictureUrl || t.profilePicture;
      const imageUrl = imagePath 
        ? (imagePath.startsWith('http') ? imagePath : `${imagePath.startsWith('/') ? imagePath : `/${imagePath}`}`)
        : null;

      const imgHtml = imageUrl 
        ? `<img src="${imageUrl}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;" onerror="this.style.display='none'"/>`
        : `<div style="width: 40px; height: 40px; border-radius: 50%; background: #e0e7ff; color: #4f46e5; display: flex; align-items: center; justify-content: center; font-weight: bold; margin: auto;">${t.name.charAt(0)}</div>`;

      return `
        <tr style="page-break-inside: avoid;">
          <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center;">${index + 1}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center;">${imgHtml}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1; font-weight: bold;">${t.name}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1;">${t.email}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1;">${t.phone}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1;">${t.qualification}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center;">${t.experience}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1;">${t.subjects}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: right; font-weight: 500;">$${t.salary}</td>
          <td style="padding: 10px; border: 1px solid #cbd5e1; text-align: center; font-weight: bold; color: ${t.status === 'On Leave' ? '#b45309' : '#047857'}">${t.status || 'Active'}</td>
        </tr>
      `;
    }).join('');

    printWindow.document.write(`
      <html>
      <head>
        <title>Faculty Roster Report</title>
        <style>
          body { font-family: 'Segoe UI', system-ui, sans-serif; margin: 30px; color: #1e293b; }
          h2 { color: #1e3a8a; text-align: center; font-size: 26px; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 1px; }
          .meta-date { text-align: center; color: #64748b; font-size: 14px; margin-bottom: 30px; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
          th { background-color: #4f46e5; color: white; padding: 12px; border: 1px solid #cbd5e1; text-transform: uppercase; font-size: 11px; }
        </style>
      </head>
      <body>
        <h2>School Teaching Faculty Roster</h2>
        <div class="meta-date">Generated on: ${new Date().toLocaleDateString()}</div>
        <table>
          <thead>
            <tr>
              <th>S.No</th>
              <th>Photo</th>
              <th>Full Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Qualification</th>
              <th>Experience</th>
              <th>Subjects</th>
              <th>Salary</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); window.close(); }, 500);
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="relative w-full min-h-[calc(100vh-8rem)]">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Teaching Faculty</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Manage school teachers, their CVs, and salaries.</p>
        </div>
        
        <button
          onClick={downloadAllTeachersPDF}
          className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-xl shadow-md transition active:scale-98"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export Full Roster (PDF)
        </button>
      </div>

      {/* 🔍 Search Bar Section */}
      <div className="mb-8 max-w-md relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="h-5 w-5 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          placeholder="Search teachers by name, email or subject..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="block w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:focus:ring-indigo-400 text-sm shadow-xs transition"
        />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Grid Content rendering */}
      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      ) : filteredTeachers.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredTeachers.map(teacher => (
            <TeacherCard 
              key={teacher._id} 
              teacher={teacher} 
              onViewDetails={setSelectedTeacher} 
              onEdit={(t) => { setEditingTeacher(t); setIsFormOpen(true); }}
              onDelete={handleDeleteClick}  // ✅ Mapping target deletion
            />
          ))}
        </div>
      )}

      {/* FAB Add Button */}
      <button
        onClick={() => { setEditingTeacher(null); setIsFormOpen(true); }}
        className="fixed bottom-10 right-10 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 hover:scale-105 z-40"
      >
        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </button>

      <TeacherForm isOpen={isFormOpen} onClose={() => { setIsFormOpen(false); setEditingTeacher(null); }} onRefresh={fetchTeachers} editingTeacher={editingTeacher} />
      <TeacherDetailsModal teacher={selectedTeacher} onClose={() => setSelectedTeacher(null)} />

      {/* ✅ FIXED: Interactive Confirmation Dialog Pop-up code */}
      {deleteDialog.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full mb-4 bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400 p-3">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-16v4M4 7h16" />
              </svg>
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Delete Record?</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Are you sure you want to delete this teacher? This action cannot be undone.</p>
            <div className="flex gap-3 text-sm font-semibold">
              <button 
                type="button" 
                onClick={() => setDeleteDialog({ isOpen: false, teacherId: null, isProcessing: false })} 
                className="flex-1 py-2.5 border rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
              >
                Cancel
              </button>
              <button 
                type="button" 
                onClick={handleConfirmDelete} 
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition shadow-sm flex items-center justify-center"
              >
                {deleteDialog.isProcessing ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ FIXED: Toast Notifications popup code */}
      {notification.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl dark:bg-slate-800 border border-slate-100 dark:border-slate-700">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full mb-4">
              <div className={`p-3 rounded-full ${notification.type === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'}`}>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3">
                  <path strokeLinecap="round" strokeLinejoin="round" d={notification.type === 'success' ? "M5 13l4 4L19 7" : "M6 18L18 6M6 6l12 12"} />
                </svg>
              </div>
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{notification.type === 'success' ? 'Success!' : 'Error'}</h4>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{notification.message}</p>
            <button 
              onClick={() => setNotification({ ...notification, show: false })} 
              className={`w-full py-2.5 px-4 rounded-xl font-semibold text-white transition ${notification.type === 'success' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'}`}
            >
              Acknowledge
            </button>
          </div>
        </div>
      )}
    </div>
  );
}