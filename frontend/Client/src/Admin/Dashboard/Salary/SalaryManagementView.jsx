import React, { useState, useEffect } from 'react';
import ConfirmModal from '../Components/ConfirmModal.jsx';


const BACKEND_BASE = "";
const SALARY_URL = `${BACKEND_BASE}/api/salary`;
const TEACHERS_URL = `${BACKEND_BASE}/api/teachers`;
const STAFF_URL = `${BACKEND_BASE}/api/staff`;

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthFullNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function SalaryManagementView() {
  const [activeTab, setActiveTab] = useState('teacher');
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });
  const [confirmModal, setConfirmModal] = useState({ show: false, action: null, message: '', title: '' });
  const [loading, setLoading] = useState(false);

  // State
  const [teachers, setTeachers] = useState([]);
  const [staff, setStaff] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeeType, setEmployeeType] = useState('Teacher');
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [payments, setPayments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [payModal, setPayModal] = useState({ show: false, month: null, year: null });
  const [payAmount, setPayAmount] = useState('');
  const [slipFile, setSlipFile] = useState(null);
  const [slipPreviewModal, setSlipPreviewModal] = useState({ show: false, url: '' });

  // Report State
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [reportType, setReportType] = useState('Teacher');
  const [reportData, setReportData] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 4000);
  };

  // Correctly resolve image URLs for both teacher (public/uploads/) and staff (uploads/) images
  const getImageUrl = (imagePath) => {
    if (!imagePath || typeof imagePath !== 'string' || imagePath.trim() === '') return null;
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) return imagePath;
    let cleanPath = imagePath.replace(/\\/g, '/');
    // Remove leading slashes
    cleanPath = cleanPath.replace(/^\/+/, '');
    return `${BACKEND_BASE}/${cleanPath}`;
  };

  const openSlipImage = (slipPath) => {
    const url = getImageUrl(slipPath);
    if (url) setSlipPreviewModal({ show: true, url });
  };

  // ===== FETCH EMPLOYEES =====
  const fetchEmployees = async () => {
    setLoading(true);
    try {
      if (activeTab === 'teacher') {
        // Teacher routes require auth — must include credentials
        const res = await fetch(TEACHERS_URL, { credentials: 'include' });
        const result = await res.json();
        // Teacher controller returns { success, teachers } not { success, data }
        if (result.success) {
          const teacherList = result.teachers || result.data || [];
          setTeachers(teacherList.filter(t => t.status === 'Active'));
        } else {
          setTeachers([]);
          triggerNotification(result.message || 'Failed to load teachers.', 'error');
        }
        setEmployeeType('Teacher');
      } else if (activeTab === 'staff') {
        const res = await fetch(STAFF_URL);
        const result = await res.json();
        if (result.success) {
          const staffList = result.data || [];
          setStaff(staffList.filter(s => s.status === 'Active'));
        } else {
          setStaff([]);
          triggerNotification(result.message || 'Failed to load staff.', 'error');
        }
        setEmployeeType('Staff');
      }
      setSelectedEmployee(null);
      setSearchQuery('');
    } catch (err) {
      triggerNotification('Network error loading employees.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'teacher' || activeTab === 'staff') {
      fetchEmployees();
    }
  }, [activeTab]);

  // ===== FETCH PAYMENTS =====
  const fetchPayments = async (empId, year) => {
    try {
      const res = await fetch(`${SALARY_URL}/payment/${empId}?year=${year}`);
      const result = await res.json();
      if (result.success) setPayments(result.data);
      else setPayments([]);
    } catch { setPayments([]); }
  };

  useEffect(() => {
    if (selectedEmployee) fetchPayments(selectedEmployee._id, calendarYear);
  }, [selectedEmployee, calendarYear]);

  const getPaymentForMonth = (month) => {
    return payments.find(p => p.month === month && p.year === calendarYear);
  };

  // ===== PAY CLICK =====
  const handlePayClick = (month) => {
    const existing = getPaymentForMonth(month);
    if (existing) return;
    setPayAmount(selectedEmployee.salary?.toString() || '0');
    setSlipFile(null);
    setPayModal({ show: true, month, year: calendarYear });
  };

  const handleRecordPayment = async () => {
    if (!payAmount || Number(payAmount) <= 0) {
      triggerNotification('Please enter a valid amount.', 'error');
      return;
    }
    if (!slipFile) {
      triggerNotification('Payment slip (saboot) with both signatures is required!', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('employeeId', selectedEmployee._id);
    formData.append('employeeModel', employeeType);
    formData.append('month', payModal.month);
    formData.append('year', payModal.year);
    formData.append('amount', payAmount);
    formData.append('slipImage', slipFile);

    try {
      const res = await fetch(`${SALARY_URL}/payment`, {
        method: 'POST',
        body: formData
      });
      const result = await res.json();
      if (result.success) {
        setPayModal({ show: false, month: null, year: null });
        setSlipFile(null);
        triggerNotification(`✅ Salary recorded for ${monthNames[(payModal.month || 1) - 1]}!`);
        fetchPayments(selectedEmployee._id, calendarYear);
      } else triggerNotification(result.message || 'Failed.', 'error');
    } catch { triggerNotification('Network error recording payment.', 'error'); }
  };

  const handleUndoPayment = async (paymentId) => {
    setConfirmModal({
      show: true,
      title: 'Undo Payment',
      message: 'Are you sure you want to undo this payment? The slip record will be deleted.',
      action: async () => {
        setConfirmModal({ show: false, action: null, message: '', title: '' });
        try {
          const res = await fetch(`${SALARY_URL}/payment/${paymentId}`, { method: 'DELETE' });
          const result = await res.json();
          if (result.success) {
            triggerNotification('Payment record removed.');
            fetchPayments(selectedEmployee._id, calendarYear);
          } else triggerNotification(result.message || 'Failed.', 'error');
        } catch { triggerNotification('Network error.', 'error'); }
      }
    });
  };

  // ===== EMPLOYEE LIST =====
  const currentList = activeTab === 'teacher' ? teachers : staff;
  const filteredList = currentList.filter(e => {
    const q = searchQuery.toLowerCase();
    const name = (e.name || '').toLowerCase();
    return name.includes(q);
  });

  // Get the correct profile image field for each employee type
  const getEmployeeImage = (emp) => {
    // Teachers use profilePictureUrl, Staff use image
    return getImageUrl(emp.profilePictureUrl || emp.image);
  };

  // ===== REPORT LOGIC =====
  const fetchReport = async () => {
    setReportLoading(true);
    try {
      const res = await fetch(`${SALARY_URL}/report?month=${reportMonth}&year=${reportYear}&type=${reportType}`);
      const result = await res.json();
      if (result.success) {
        setReportData(result.data);
        setReportSummary(result.summary);
      } else triggerNotification(result.message || 'Failed.', 'error');
    } catch { triggerNotification('Network error.', 'error'); }
    finally { setReportLoading(false); }
  };

  const printReport = () => {
    if (!reportData.length) return;
    const pw = window.open('', '_blank');
    if (!pw) return;
    const rows = reportData.map((r, i) => `
      <tr>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${i + 1}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; font-weight:bold;">${r.name}</td>
        <td style="padding:10px; border:1px solid #cbd5e1;">${r.role}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.joiningDate ? new Date(r.joiningDate).toLocaleDateString() : '—'}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.systemStatus}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.totalMonthsPaid}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.totalMonthsPending}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center; font-weight:bold; color:${r.status === 'Paid' ? '#047857' : '#dc2626'}">${r.status}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:right;">${r.status === 'Paid' ? `Rs. ${r.paidAmount?.toLocaleString()}` : '—'}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.paidDate ? new Date(r.paidDate).toLocaleDateString() : '—'}</td>
      </tr>
    `).join('');

    pw.document.write(`<html><head><title>Salary Report - ${reportType}</title>
      <style>
        body { font-family: 'Segoe UI', system-ui, sans-serif; margin: 30px; color: #1e293b; }
        h2 { color: #1e3a8a; text-align: center; font-size: 24px; text-transform: uppercase; margin-bottom: 5px; }
        .meta { text-align: center; color: #64748b; font-size: 14px; margin-bottom: 20px; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th { background-color: #4f46e5; color: white; padding: 12px; border: 1px solid #cbd5e1; text-transform: uppercase; font-size: 11px; }
        .summary { display: flex; justify-content: space-around; margin-top: 20px; padding: 15px; background: #f8fafc; border-radius: 8px; border: 1px solid #e2e8f0; }
        .summary div { text-align: center; }
        .summary .label { font-size: 11px; color: #64748b; text-transform: uppercase; font-weight:bold; }
        .summary .value { font-size: 18px; font-weight: bold; color: #1e293b; margin-top:4px; }
      </style></head><body>
      <h2>Monthly Salary Report (${reportType})</h2>
      <div class="meta">${monthFullNames[reportMonth - 1]} ${reportYear} | Generated: ${new Date().toLocaleDateString()}</div>
      ${reportSummary ? `<div class="summary">
        <div><div class="label">Total ${reportType}s</div><div class="value">${reportSummary.totalEmployees}</div></div>
        <div><div class="label">Paid</div><div class="value" style="color:#047857">${reportSummary.paidCount}</div></div>
        <div><div class="label">Unpaid</div><div class="value" style="color:#dc2626">${reportSummary.unpaidCount}</div></div>
        <div><div class="label">Total Paid</div><div class="value" style="color:#047857">Rs. ${reportSummary.totalPaid?.toLocaleString()}</div></div>
        <div><div class="label">Total Pending</div><div class="value" style="color:#dc2626">Rs. ${reportSummary.totalPending?.toLocaleString()}</div></div>
      </div>` : ''}
      <table style="margin-top:20px;"><thead><tr><th>S.No</th><th>Name</th><th>Role</th><th>Join Date</th><th>Sys Status</th><th>Paid(Yr)</th><th>Pend(Yr)</th><th>Mnth Status</th><th>Amount</th><th>Date</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.onload=function(){setTimeout(function(){window.print();},500);};</script>
    </body></html>`);
    pw.document.close();
  };

  // Count paid months for the selected employee
  const paidCount = payments.filter(p => p.year === calendarYear).length;
  
  const empJoiningDate = selectedEmployee?.joiningDate ? new Date(selectedEmployee.joiningDate) : 
                         selectedEmployee?.createdAt ? new Date(selectedEmployee.createdAt) : null;
                         
  let activeMonthsCount = 12;
  if (empJoiningDate) {
    if (calendarYear < empJoiningDate.getFullYear()) {
      activeMonthsCount = 0;
    } else if (calendarYear === empJoiningDate.getFullYear()) {
      activeMonthsCount = 12 - empJoiningDate.getMonth();
    }
  }

  const totalSalaryDue = selectedEmployee ? selectedEmployee.salary * activeMonthsCount : 0;
  const totalSalaryPaid = payments.filter(p => p.year === calendarYear).reduce((s, p) => s + p.amount, 0);

  return (
    <div className="w-full p-4 md:p-6 lg:p-8 bg-slate-50 dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 relative min-h-screen">
      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes popIn { 0% { transform: scale(0.95); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .6; } }
        .glass-card { background: rgba(255, 255, 255, 0.85); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.3); }
        .dark .glass-card { background: rgba(30, 41, 59, 0.85); border: 1px solid rgba(255, 255, 255, 0.05); }
        .skeleton { animation: pulse 1.5s ease-in-out infinite; background: #e2e8f0; border-radius: 12px; }
      `}</style>

      <ConfirmModal 
        isOpen={confirmModal.show}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.action}
        onCancel={() => setConfirmModal({ show: false, action: null, message: '', title: '' })}
      />

      {/* ===== Toast ===== */}
      {notification.show && (
        <div className={`fixed top-5 right-5 z-[70] flex items-center gap-3 p-4 rounded-2xl shadow-2xl text-sm font-bold border text-white max-w-sm ${notification.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 border-emerald-400' : 'bg-gradient-to-r from-rose-500 to-rose-600 border-rose-400'}`} style={{ animation: 'slideUp 0.3s ease-out' }}>
          <span className="text-xl">{notification.type === 'success' ? '✅' : '❌'}</span>
          <span className="flex-1">{notification.message}</span>
        </div>
      )}

      {/* ===== Slip Preview Modal ===== */}
      {slipPreviewModal.show && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setSlipPreviewModal({ show: false, url: '' })} style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="relative max-w-3xl max-h-[90vh] m-4" onClick={e => e.stopPropagation()} style={{ animation: 'popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <button onClick={() => setSlipPreviewModal({ show: false, url: '' })} className="absolute -top-3 -right-3 w-10 h-10 bg-white dark:bg-slate-800 rounded-full shadow-lg flex items-center justify-center text-slate-600 dark:text-white hover:bg-slate-100 transition z-10 text-xl font-bold">✕</button>
            <img src={slipPreviewModal.url} alt="Payment Slip" className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl border-4 border-white object-contain bg-white" />
          </div>
        </div>
      )}

      {/* ===== Pay Modal ===== */}
      {payModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-[2rem] max-w-md w-full mx-4 shadow-2xl border border-slate-100 dark:border-slate-700 relative overflow-hidden" style={{ animation: 'popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-indigo-500 to-purple-600 opacity-10 dark:opacity-20"></div>
            <div className="relative z-10">
              <div className="text-center mb-6">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/40 dark:to-purple-900/40 flex items-center justify-center mx-auto mb-4 shadow-inner">
                  <span className="text-3xl">💸</span>
                </div>
                <h3 className="font-extrabold text-2xl text-slate-900 dark:text-white">Disburse Salary</h3>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
                  {selectedEmployee?.name} — <span className="text-indigo-600 dark:text-indigo-400 font-bold">{monthFullNames[(payModal.month || 1) - 1]} {payModal.year}</span>
                </p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Amount to Pay (Rs)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-lg">₨</span>
                    <input type="number" required min="0" value={payAmount} onChange={e => setPayAmount(e.target.value)} className="w-full pl-12 pr-4 py-3.5 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 dark:text-white rounded-xl text-lg font-bold focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none transition-all" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">
                    Upload Signed Slip (Saboot) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={e => setSlipFile(e.target.files[0] || null)} 
                      className="w-full text-sm text-slate-600 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-indigo-900/30 dark:file:text-indigo-400 cursor-pointer border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl py-3 px-4 bg-slate-50/50 dark:bg-slate-900/30" 
                    />
                  </div>
                  {slipFile && (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-2 flex items-center gap-1">
                      <span>✔</span> {slipFile.name}
                    </p>
                  )}
                  <p className="text-[11px] text-slate-400 mt-1">Photo of signed payment slip with both signatures required</p>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button type="button" onClick={() => { setPayModal({ show: false, month: null, year: null }); setSlipFile(null); }} className="flex-1 px-6 py-3.5 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition border border-slate-200 dark:border-slate-600">Cancel</button>
                <button type="button" onClick={handleRecordPayment} className="flex-1 px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-500/30 transition transform hover:-translate-y-0.5">
                  Confirm Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== Header ===== */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">Salary Management</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Track and manage monthly salary disbursements for teachers and staff</p>
          </div>
        </div>
        
        {/* Tabs */}
        <div className="flex p-1.5 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-max backdrop-blur-sm border border-white/20 dark:border-slate-700/50 shadow-sm">
          {[
            { id: 'teacher', label: 'Teachers', icon: '👨‍🏫' },
            { id: 'staff', label: 'Support Staff', icon: '👷' },
            { id: 'reports', label: 'Salary Reports', icon: '📊' }
          ].map(tab => (
            <button key={tab.id} onClick={() => { setActiveTab(tab.id); setSelectedEmployee(null); setPayments([]); }} 
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${activeTab === tab.id ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-md transform scale-[1.03]' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-800'}`}>
              <span className="text-lg">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ===== SECTION: Teachers & Staff Calendar ===== */}
      {(activeTab === 'teacher' || activeTab === 'staff') && (
        <div style={{ animation: 'fadeIn 0.4s ease-out' }}>
          {!selectedEmployee ? (
            <div className="glass-card rounded-3xl p-6 md:p-8">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                    {activeTab === 'teacher' ? '👨‍🏫 Select Teacher' : '👷 Select Staff'}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Choose an employee to view and manage their monthly salary calendar.</p>
                </div>
                <div className="relative w-full md:w-auto">
                  <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input type="text" placeholder={`Search ${activeTab === 'teacher' ? 'teachers' : 'staff'}...`} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full md:w-72 pl-12 pr-4 py-3 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none backdrop-blur-sm transition-all" />
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[1,2,3,4,5,6].map(i => (
                    <div key={i} className="skeleton h-24 rounded-2xl"></div>
                  ))}
                </div>
              ) : filteredList.length === 0 ? (
                <div className="text-center py-20">
                  <span className="text-6xl mb-4 block">🕵️</span>
                  <p className="text-slate-400 font-bold text-lg">No {activeTab === 'teacher' ? 'teachers' : 'staff'} found.</p>
                  <p className="text-sm text-slate-400 mt-1">Make sure you have active employees registered in the system.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[60vh] overflow-y-auto pr-2 pb-4">
                  {filteredList.map((emp, idx) => (
                    <button key={emp._id} onClick={() => setSelectedEmployee(emp)} className="group flex items-center p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left" style={{ animation: `slideUp 0.3s ease-out ${idx * 0.03}s both` }}>
                      <div className="relative w-14 h-14 rounded-2xl mr-4 flex-shrink-0 overflow-hidden">
                        {getEmployeeImage(emp) ? (
                          <img src={getEmployeeImage(emp)} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" alt={emp.name} onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }} />
                        ) : null}
                        <div className={`w-full h-full bg-gradient-to-br from-indigo-200 to-purple-200 dark:from-indigo-900/60 dark:to-purple-900/60 text-indigo-700 dark:text-indigo-300 items-center justify-center font-bold text-xl absolute inset-0 ${getEmployeeImage(emp) ? 'hidden' : 'flex'}`}>
                          {emp.name?.charAt(0)?.toUpperCase()}
                        </div>
                        <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-emerald-500 border-2 border-white dark:border-slate-800 rounded-full"></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{emp.name}</p>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">{activeTab === 'teacher' ? emp.subjects : emp.role}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-0.5 rounded-md">Rs. {emp.salary?.toLocaleString()}/mo</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ animation: 'slideUp 0.3s ease-out' }}>
              {/* Selected Employee Profile Card */}
              <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 rounded-3xl p-1 mb-6 shadow-xl shadow-indigo-500/20">
                <div className="bg-white dark:bg-slate-900 rounded-[22px] p-5 md:p-6 flex flex-col md:flex-row items-center justify-between gap-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-indigo-500/5 to-transparent rounded-bl-full pointer-events-none"></div>
                  
                  <div className="flex items-center space-x-5 z-10">
                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl overflow-hidden shadow-lg flex-shrink-0 border-2 border-indigo-100 dark:border-indigo-900/50">
                      {getEmployeeImage(selectedEmployee) ? (
                        <img src={getEmployeeImage(selectedEmployee)} className="w-full h-full object-cover" alt="" onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }} />
                      ) : null}
                      <div className={`w-full h-full bg-gradient-to-br from-indigo-200 to-purple-200 dark:from-indigo-900/60 dark:to-purple-900/60 text-indigo-700 dark:text-indigo-300 items-center justify-center font-bold text-3xl ${getEmployeeImage(selectedEmployee) ? 'hidden' : 'flex'}`}>
                        {selectedEmployee.name?.charAt(0)?.toUpperCase()}
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1 flex-wrap">
                        <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">{selectedEmployee.name}</h2>
                        <span className="px-3 py-0.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-[11px] font-bold rounded-full uppercase tracking-wider">{employeeType}</span>
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">{activeTab === 'teacher' ? selectedEmployee.subjects : selectedEmployee.role} • {selectedEmployee.phone}</p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Rs. {selectedEmployee.salary?.toLocaleString()}/month</span>
                        <span className="text-sm text-slate-400">•</span>
                        <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">{paidCount}/12 months paid</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 z-10">
                    <div className="flex items-center bg-slate-50 dark:bg-slate-800 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                      <button onClick={() => setCalendarYear(calendarYear - 1)} className="p-2.5 bg-white dark:bg-slate-700 rounded-lg shadow-sm hover:text-indigo-600 transition text-lg font-bold">◀</button>
                      <span className="font-black text-xl px-4 dark:text-white tabular-nums">{calendarYear}</span>
                      <button onClick={() => setCalendarYear(calendarYear + 1)} className="p-2.5 bg-white dark:bg-slate-700 rounded-lg shadow-sm hover:text-indigo-600 transition text-lg font-bold">▶</button>
                    </div>
                    <button onClick={() => { setSelectedEmployee(null); setPayments([]); }} className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-600 transition text-slate-500">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                </div>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700 text-center shadow-sm">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Due ({calendarYear})</p>
                  <p className="text-xl font-black text-slate-900 dark:text-white">Rs. {totalSalaryDue.toLocaleString()}</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-4 border border-emerald-100 dark:border-emerald-800/30 text-center shadow-sm">
                  <p className="text-[11px] font-bold text-emerald-500 uppercase tracking-wider mb-1">Total Paid</p>
                  <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">Rs. {totalSalaryPaid.toLocaleString()}</p>
                </div>
                <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-4 border border-rose-100 dark:border-rose-800/30 text-center shadow-sm">
                  <p className="text-[11px] font-bold text-rose-500 uppercase tracking-wider mb-1">Remaining</p>
                  <p className="text-xl font-black text-rose-600 dark:text-rose-400">Rs. {(totalSalaryDue - totalSalaryPaid).toLocaleString()}</p>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {monthNames.map((name, idx) => {
                  const monthNum = idx + 1;
                  const payment = getPaymentForMonth(monthNum);
                  const isPaid = !!payment;
                  const isFuture = calendarYear > new Date().getFullYear() || (calendarYear === new Date().getFullYear() && monthNum > new Date().getMonth() + 1);
                  
                  const isBeforeJoining = empJoiningDate && 
                    (calendarYear < empJoiningDate.getFullYear() || 
                    (calendarYear === empJoiningDate.getFullYear() && monthNum < empJoiningDate.getMonth() + 1));

                  return (
                    <div key={monthNum} onClick={() => !isPaid && !isFuture && !isBeforeJoining ? handlePayClick(monthNum) : null} 
                      className={`relative group p-4 md:p-5 rounded-2xl transition-all duration-300 overflow-hidden
                        ${isPaid 
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20 text-white cursor-default transform hover:-translate-y-1' 
                          : isFuture || isBeforeJoining 
                            ? 'bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 opacity-50 cursor-not-allowed'
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-xl hover:shadow-indigo-500/10 cursor-pointer transform hover:-translate-y-1'}`}>
                      
                      {!isPaid && !isFuture && !isBeforeJoining && <div className="absolute -top-8 -right-8 w-20 h-20 bg-indigo-50 dark:bg-indigo-900/10 rounded-full opacity-0 group-hover:opacity-100 group-hover:scale-150 transition-all duration-500"></div>}

                      <div className="relative z-10 flex flex-col items-center text-center">
                        <span className={`text-xs font-black uppercase tracking-[0.15em] ${isPaid ? 'text-emerald-100' : 'text-slate-400 dark:text-slate-500'}`}>{name}</span>
                        <span className={`text-lg font-bold mt-0.5 ${isPaid ? 'text-white' : 'text-slate-800 dark:text-white'}`}>{calendarYear}</span>
                        
                        {isPaid ? (
                          <div className="mt-3 flex flex-col items-center">
                            <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm mb-2">
                              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                            </div>
                            <p className="text-xs font-bold bg-black/20 px-2.5 py-0.5 rounded-full backdrop-blur-sm">Rs. {payment.amount?.toLocaleString()}</p>
                            <div className="flex gap-2 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              {payment.slipImage && (
                                <button onClick={e => { e.stopPropagation(); openSlipImage(payment.slipImage); }} className="text-[10px] font-bold text-white/90 hover:text-white bg-white/20 px-2 py-0.5 rounded backdrop-blur-sm">📄 Slip</button>
                              )}
                              <button onClick={e => { e.stopPropagation(); handleUndoPayment(payment._id); }} className="text-[10px] font-bold text-rose-200 hover:text-rose-100 bg-rose-500/30 px-2 py-0.5 rounded backdrop-blur-sm">↩ Undo</button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 flex flex-col items-center">
                            <div className={`w-9 h-9 ${isFuture || isBeforeJoining ? 'bg-slate-200 dark:bg-slate-700' : 'bg-amber-50 dark:bg-amber-900/30 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/30'} rounded-full flex items-center justify-center mb-2 transition-colors`}>
                              {isFuture ? (
                                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              ) : (
                                <svg className="w-4 h-4 text-amber-500 group-hover:text-indigo-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              )}
                            </div>
                            <p className={`text-xs font-bold px-2.5 py-0.5 rounded-full transition-colors ${isFuture || isBeforeJoining ? 'text-slate-400 bg-slate-100 dark:bg-slate-700' : 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 group-hover:text-indigo-600 group-hover:bg-indigo-50 dark:group-hover:text-indigo-400 dark:group-hover:bg-indigo-900/20'}`}>
                              {isFuture ? 'Upcoming' : isBeforeJoining ? 'Inactive' : 'Pay Now'}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== SECTION: Salary Reports ===== */}
      {activeTab === 'reports' && (
        <div className="glass-card rounded-3xl p-6 md:p-8" style={{ animation: 'fadeIn 0.4s ease-out' }}>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">📊 Generate Salary Report</h3>
          
          <div className="flex flex-col md:flex-row gap-4 mb-8 bg-white/50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 backdrop-blur-sm items-end">
            <div className="flex-1">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Employee Type</label>
              <select value={reportType} onChange={e => setReportType(e.target.value)} className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white">
                <option value="Teacher">Teachers</option>
                <option value="Staff">Support Staff</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Month</label>
              <select value={reportMonth} onChange={e => setReportMonth(Number(e.target.value))} className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white">
                {monthFullNames.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Year</label>
              <input type="number" value={reportYear} onChange={e => setReportYear(Number(e.target.value))} className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white" />
            </div>
            <div className="flex gap-3">
              <button onClick={fetchReport} disabled={reportLoading} className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 transition transform hover:-translate-y-0.5 disabled:opacity-50 whitespace-nowrap">
                {reportLoading ? '⏳ Loading...' : '🔍 Generate'}
              </button>
              {reportData.length > 0 && (
                <button onClick={printReport} className="px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-white font-bold rounded-xl shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition flex items-center gap-2 whitespace-nowrap">
                  🖨️ Print
                </button>
              )}
            </div>
          </div>

          {reportSummary && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8" style={{ animation: 'slideUp 0.3s ease-out' }}>
              <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm text-center">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total {reportType}s</p>
                <p className="text-3xl font-black text-slate-900 dark:text-white">{reportSummary.totalEmployees}</p>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-900/10 p-5 rounded-2xl border border-emerald-100 dark:border-emerald-800/30 shadow-sm text-center">
                <p className="text-[11px] font-bold text-emerald-500 uppercase tracking-wider mb-1">Paid</p>
                <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{reportSummary.paidCount}</p>
              </div>
              <div className="bg-rose-50 dark:bg-rose-900/10 p-5 rounded-2xl border border-rose-100 dark:border-rose-800/30 shadow-sm text-center">
                <p className="text-[11px] font-bold text-rose-500 uppercase tracking-wider mb-1">Unpaid</p>
                <p className="text-3xl font-black text-rose-600 dark:text-rose-400">{reportSummary.unpaidCount}</p>
              </div>
              <div className="bg-gradient-to-br from-emerald-500 to-teal-600 p-5 rounded-2xl shadow-lg shadow-emerald-500/20 text-center text-white">
                <p className="text-[11px] font-bold text-emerald-100 uppercase tracking-wider mb-1">Total Disbursed</p>
                <p className="text-2xl font-black">Rs. {reportSummary.totalPaid?.toLocaleString()}</p>
              </div>
              <div className="bg-gradient-to-br from-rose-500 to-pink-600 p-5 rounded-2xl shadow-lg shadow-rose-500/20 text-center text-white">
                <p className="text-[11px] font-bold text-rose-100 uppercase tracking-wider mb-1">Total Pending</p>
                <p className="text-2xl font-black">Rs. {reportSummary.totalPending?.toLocaleString()}</p>
              </div>
            </div>
          )}

          {reportData.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm" style={{ animation: 'slideUp 0.3s ease-out 0.1s both' }}>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Name</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Designation</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-center">Join Date</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-center">System Status</th>
                      <th className="p-4 font-bold text-emerald-500 dark:text-emerald-400 text-xs uppercase tracking-wider text-center">Mos Paid</th>
                      <th className="p-4 font-bold text-rose-500 dark:text-rose-400 text-xs uppercase tracking-wider text-center">Mos Pend</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-center">Status</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-right">Paid Amt</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider text-center">Saboot</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reportData.map(r => (
                      <tr key={r.employeeId} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                        <td className="p-4 font-bold text-slate-900 dark:text-white">{r.name}</td>
                        <td className="p-4"><span className="text-xs font-semibold text-slate-500 bg-slate-100 dark:bg-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg">{r.role}</span></td>
                        <td className="p-4 text-center text-xs font-medium text-slate-600 dark:text-slate-400">{r.joiningDate ? new Date(r.joiningDate).toLocaleDateString() : '—'}</td>
                        <td className="p-4 text-center">
                          <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${['Active'].includes(r.systemStatus) ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400'}`}>
                            {r.systemStatus}
                          </span>
                        </td>
                        <td className="p-4 text-center font-black text-emerald-600 dark:text-emerald-400">{r.totalMonthsPaid}</td>
                        <td className="p-4 text-center font-black text-rose-500 dark:text-rose-400">{r.totalMonthsPending}</td>
                        <td className="p-4 text-center">
                          <span className={`px-3 py-1 rounded-full text-[11px] font-black tracking-wider uppercase ${r.status === 'Paid' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400'}`}>{r.status}</span>
                        </td>
                        <td className="p-4 text-right font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{r.status === 'Paid' ? `Rs. ${r.paidAmount?.toLocaleString()}` : '—'}</td>
                        <td className="p-4 text-center">
                          {r.slipImage ? (
                            <button onClick={() => openSlipImage(r.slipImage)} className="text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-3 py-1.5 rounded-lg font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition shadow-sm">
                              📄 View
                            </button>
                          ) : <span className="text-slate-300">—</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
