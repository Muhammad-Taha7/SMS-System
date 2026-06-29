import React, { useState, useEffect } from 'react';
import ConfirmModal from '../Components/ConfirmModal.jsx';

const BACKEND_BASE = "";
const FEE_URL = `${BACKEND_BASE}/api/fees`;
const STUDENTS_URL = `${BACKEND_BASE}/api/students`;

const classesList = ['All', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Metric', 'Inter'];
const formClassesList = ['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Metric', 'Inter'];
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monthFullNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function FeeStructureView() {
  const [activeSection, setActiveSection] = useState('config');
  const [notification, setNotification] = useState({ show: false, message: '', type: 'success' });
  const [confirmModal, setConfirmModal] = useState({ show: false, action: null, message: '', title: '' });

  // Section A: Fee Config
  const [feeStructures, setFeeStructures] = useState([]);
  const [feeModal, setFeeModal] = useState({ show: false, editing: null });
  const [feeForm, setFeeForm] = useState({ className: '', baseFee: '', annualIncrement: '500', effectiveYear: new Date().getFullYear().toString() });

  // Section B: Student Fee Calendar
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [studentPayments, setStudentPayments] = useState([]);
  const [studentClassFilter, setStudentClassFilter] = useState('All');
  const [studentSearch, setStudentSearch] = useState('');
  const [payModal, setPayModal] = useState({ show: false, month: null, year: null });
  const [payAmount, setPayAmount] = useState('');
  const [slipFile, setSlipFile] = useState(null);
  const [slipPreviewModal, setSlipPreviewModal] = useState({ show: false, url: '' });
  const [loading, setLoading] = useState(false);

  // Section C: Reports
  const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
  const [reportYear, setReportYear] = useState(new Date().getFullYear());
  const [reportClass, setReportClass] = useState('All');
  const [reportData, setReportData] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  const triggerNotification = (message, type = 'success') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification({ show: false, message: '', type: 'success' }), 4000);
  };

  const getImageUrl = (imagePath) => {
    if (!imagePath || typeof imagePath !== 'string' || imagePath.trim() === '') return null;
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) return imagePath;
    let cleanPath = imagePath.replace(/\\/g, '/');
    cleanPath = cleanPath.replace(/^\/+/, '');
    return `${BACKEND_BASE}/${cleanPath}`;
  };

  const openSlipImage = (slipPath) => {
    const url = getImageUrl(slipPath);
    if (url) setSlipPreviewModal({ show: true, url });
  };

  // ===== Section A: Fee Structure =====
  const fetchFeeStructures = async () => {
    try {
      const res = await fetch(`${FEE_URL}/structure`);
      const result = await res.json();
      if (result.success) setFeeStructures(result.data);
    } catch { triggerNotification('Failed to load fee structures.', 'error'); }
  };

  useEffect(() => { fetchFeeStructures(); }, []);

  const openAddFee = () => {
    setFeeModal({ show: true, editing: null });
    setFeeForm({ className: '', baseFee: '', annualIncrement: '500', effectiveYear: new Date().getFullYear().toString() });
  };

  const openEditFee = (fee) => {
    setFeeModal({ show: true, editing: fee });
    setFeeForm({ className: fee.className, baseFee: fee.baseFee.toString(), annualIncrement: fee.annualIncrement.toString(), effectiveYear: fee.effectiveYear.toString() });
  };

  const handleSaveFee = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${FEE_URL}/structure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feeForm)
      });
      const result = await res.json();
      if (result.success) {
        setFeeModal({ show: false, editing: null });
        triggerNotification(feeModal.editing ? 'Fee structure updated!' : 'Fee structure created!');
        fetchFeeStructures();
      } else triggerNotification(result.message || 'Failed.', 'error');
    } catch { triggerNotification('Network error.', 'error'); }
  };

  // ===== Section B: Student Fee Calendar =====
  const fetchStudents = async () => {
    setLoading(true);
    try {
      const url = studentClassFilter === 'All' ? STUDENTS_URL : `${STUDENTS_URL}?classFilter=${studentClassFilter}`;
      const res = await fetch(url);
      const result = await res.json();
      if (result.success) setStudents(result.data || []);
      else setStudents([]);
    } catch { triggerNotification('Failed to load students.', 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (activeSection === 'calendar') fetchStudents(); }, [activeSection, studentClassFilter]);

  const fetchStudentPayments = async (studentId, year) => {
    try {
      const res = await fetch(`${FEE_URL}/payment/${studentId}?year=${year}`);
      const result = await res.json();
      if (result.success) setStudentPayments(result.data);
      else setStudentPayments([]);
    } catch { setStudentPayments([]); }
  };

  useEffect(() => {
    if (selectedStudent) fetchStudentPayments(selectedStudent._id, calendarYear);
  }, [selectedStudent, calendarYear]);

  const getPaymentForMonth = (month) => {
    return studentPayments.find(p => p.month === month && p.year === calendarYear);
  };

  const handlePayClick = (month) => {
    const existing = getPaymentForMonth(month);
    if (existing) return;
    const feeStruct = feeStructures.find(f => f.className === selectedStudent.className);
    const amount = feeStruct ? feeStruct.currentFee : 0;
    setPayAmount(amount.toString());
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
    formData.append('studentId', selectedStudent._id);
    formData.append('month', payModal.month);
    formData.append('year', payModal.year);
    formData.append('amount', payAmount);
    formData.append('slipImage', slipFile);

    try {
      const res = await fetch(`${FEE_URL}/payment`, {
        method: 'POST',
        body: formData
      });
      const result = await res.json();
      if (result.success) {
        setPayModal({ show: false, month: null, year: null });
        setSlipFile(null);
        triggerNotification(`✅ Fee recorded for ${monthNames[payModal.month - 1]}!`);
        fetchStudentPayments(selectedStudent._id, calendarYear);
      } else triggerNotification(result.message || 'Failed.', 'error');
    } catch { triggerNotification('Network error.', 'error'); }
  };

  const handleUndoPayment = async (paymentId) => {
    setConfirmModal({
      show: true,
      title: 'Undo Payment',
      message: 'Are you sure you want to undo this payment? The slip record will be deleted.',
      action: async () => {
        setConfirmModal({ show: false, action: null, message: '', title: '' });
        try {
          const res = await fetch(`${FEE_URL}/payment/${paymentId}`, { method: 'DELETE' });
          const result = await res.json();
          if (result.success) {
            triggerNotification('Payment record removed.');
            fetchStudentPayments(selectedStudent._id, calendarYear);
          } else triggerNotification(result.message || 'Failed.', 'error');
        } catch { triggerNotification('Network error.', 'error'); }
      }
    });
  };

  const filteredStudentsList = students.filter(s => {
    const q = studentSearch.toLowerCase();
    const name = `${s.firstName || ''} ${s.lastName || ''}`.toLowerCase();
    return name.includes(q) || (s.cnicBForm || '').includes(q);
  });

  // Student image
  const getStudentImage = (student) => {
    return getImageUrl(student.studentImage || student.image);
  };

  // Calendar stats
  const paidCount = studentPayments.filter(p => p.year === calendarYear).length;
  const totalFeePaid = studentPayments.filter(p => p.year === calendarYear).reduce((s, p) => s + p.amount, 0);
  const feeStruct = selectedStudent ? feeStructures.find(f => f.className === selectedStudent.className) : null;
  const monthlyFee = feeStruct ? feeStruct.currentFee : 0;
  
  let activeMonthsCount = 12;
  if (selectedStudent?.admissionDate) {
    const admissionDateObj = new Date(selectedStudent.admissionDate);
    if (calendarYear < admissionDateObj.getFullYear()) {
      activeMonthsCount = 0;
    } else if (calendarYear === admissionDateObj.getFullYear()) {
      activeMonthsCount = 12 - admissionDateObj.getMonth();
    }
  }
  const totalFeeDue = monthlyFee * activeMonthsCount;

  // ===== Section C: Reports =====
  const fetchReport = async () => {
    setReportLoading(true);
    try {
      const res = await fetch(`${FEE_URL}/report?month=${reportMonth}&year=${reportYear}&classFilter=${reportClass}`);
      const result = await res.json();
      if (result.success) {
        setReportData(result.data);
        setReportSummary(result.summary);
      } else triggerNotification(result.message || 'Failed.', 'error');
    } catch { triggerNotification('Network error.', 'error'); }
    finally { setReportLoading(false); }
  };

  const printFeeReport = () => {
    if (!reportData.length) return;
    const pw = window.open('', '_blank');
    if (!pw) return;
    const rows = reportData.map((r, i) => `
      <tr>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${i + 1}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; font-weight:bold;">${r.firstName} ${r.lastName}</td>
        <td style="padding:10px; border:1px solid #cbd5e1;">${r.className}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.joiningDate ? new Date(r.joiningDate).toLocaleDateString() : '—'}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.systemStatus}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.totalMonthsPaid}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.totalMonthsPending}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center; font-weight:bold; color:${r.status === 'Paid' ? '#047857' : '#dc2626'}">${r.status}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:right;">${r.status === 'Paid' ? `Rs. ${r.paidAmount?.toLocaleString()}` : '—'}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:center;">${r.paidDate ? new Date(r.paidDate).toLocaleDateString() : '—'}</td>
      </tr>
    `).join('');

    pw.document.write(`<html><head><title>Fee Collection Report</title>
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
      <h2>Monthly Fee Collection Report</h2>
      <div class="meta">${monthFullNames[reportMonth - 1]} ${reportYear} | Class: ${reportClass} | Generated: ${new Date().toLocaleDateString()}</div>
      ${reportSummary ? `<div class="summary">
        <div><div class="label">Total Students</div><div class="value">${reportSummary.totalStudents}</div></div>
        <div><div class="label">Paid</div><div class="value" style="color:#047857">${reportSummary.paidCount}</div></div>
        <div><div class="label">Unpaid</div><div class="value" style="color:#dc2626">${reportSummary.unpaidCount}</div></div>
        <div><div class="label">Collected</div><div class="value" style="color:#047857">Rs. ${reportSummary.totalCollected?.toLocaleString()}</div></div>
        <div><div class="label">Pending</div><div class="value" style="color:#dc2626">Rs. ${reportSummary.totalPending?.toLocaleString()}</div></div>
      </div>` : ''}
      <table style="margin-top:20px;"><thead><tr><th>S.No</th><th>Student Name</th><th>Class</th><th>Join Date</th><th>Sys Status</th><th>Paid(Yr)</th><th>Pend(Yr)</th><th>Mnth Status</th><th>Amount</th><th>Date</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.onload=function(){setTimeout(function(){window.print();},500);};</script>
    </body></html>`);
    pw.document.close();
  };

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

      {/* Toast */}
      {notification.show && (
        <div className={`fixed top-5 right-5 z-[70] flex items-center gap-3 p-4 rounded-2xl shadow-2xl text-sm font-bold border text-white max-w-sm ${notification.type === 'success' ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 border-emerald-400' : 'bg-gradient-to-r from-rose-500 to-rose-600 border-rose-400'}`} style={{ animation: 'slideUp 0.3s ease-out' }}>
          <span className="text-xl">{notification.type === 'success' ? '✅' : '❌'}</span>
          <span className="flex-1">{notification.message}</span>
        </div>
      )}

      {/* Slip Preview Modal */}
      {slipPreviewModal.show && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={() => setSlipPreviewModal({ show: false, url: '' })} style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="relative max-w-3xl max-h-[90vh] m-4" onClick={e => e.stopPropagation()} style={{ animation: 'popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <button onClick={() => setSlipPreviewModal({ show: false, url: '' })} className="absolute -top-3 -right-3 w-10 h-10 bg-white dark:bg-slate-800 rounded-full shadow-lg flex items-center justify-center text-slate-600 dark:text-white hover:bg-slate-100 transition z-10 text-xl font-bold">✕</button>
            <img src={slipPreviewModal.url} alt="Payment Slip" className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl border-4 border-white object-contain bg-white" />
          </div>
        </div>
      )}

      {/* Pay Modal */}
      {payModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md" style={{ animation: 'fadeIn 0.2s ease-out' }}>
          <div className="bg-white dark:bg-slate-800 p-8 rounded-[2rem] max-w-md w-full mx-4 shadow-2xl border border-slate-100 dark:border-slate-700 relative overflow-hidden" style={{ animation: 'popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-indigo-500 to-purple-600 opacity-10 dark:opacity-20"></div>
            <div className="relative z-10">
              <div className="text-center mb-6">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/40 dark:to-purple-900/40 flex items-center justify-center mx-auto mb-4 shadow-inner">
                  <span className="text-3xl">💰</span>
                </div>
                <h3 className="font-extrabold text-2xl text-slate-900 dark:text-white">Record Fee Payment</h3>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
                  {selectedStudent?.firstName} {selectedStudent?.lastName} — <span className="text-indigo-600 dark:text-indigo-400 font-bold">{monthFullNames[(payModal.month || 1) - 1]} {payModal.year}</span>
                </p>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Amount to Receive (Rs)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400 text-lg">₨</span>
                    <input type="number" required min="0" value={payAmount} onChange={e => setPayAmount(e.target.value)} className="w-full pl-12 pr-4 py-3.5 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 dark:text-white rounded-xl text-lg font-bold focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none transition-all" />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">
                    Upload Signed Slip (Saboot) <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={e => setSlipFile(e.target.files[0] || null)} 
                    className="w-full text-sm text-slate-600 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-indigo-900/30 dark:file:text-indigo-400 cursor-pointer border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl py-3 px-4 bg-slate-50/50 dark:bg-slate-900/30" 
                  />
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

      {/* Header + Tabs */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">Student Fee Management</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Configure fee rules, track monthly payments, and generate reports</p>
          </div>
        </div>
        
        <div className="flex p-1.5 bg-slate-200/50 dark:bg-slate-800/50 rounded-2xl w-max backdrop-blur-sm border border-white/20 dark:border-slate-700/50 shadow-sm">
          {[
            { id: 'config', label: 'Fee Rules', icon: '⚙️' },
            { id: 'calendar', label: 'Fee Calendar', icon: '📅' },
            { id: 'reports', label: 'Collection Reports', icon: '📊' }
          ].map(tab => (
            <button key={tab.id} onClick={() => { setActiveSection(tab.id); setSelectedStudent(null); setStudentPayments([]); }} 
              className={`flex items-center space-x-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 ${activeSection === tab.id ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-md transform scale-[1.03]' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-800'}`}>
              <span className="text-lg">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ===== SECTION A: Fee Configuration ===== */}
      {activeSection === 'config' && (
        <div style={{ animation: 'fadeIn 0.4s ease-out' }}>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <div className="bg-indigo-50 dark:bg-indigo-900/20 px-4 py-2.5 rounded-xl border border-indigo-100 dark:border-indigo-800/30">
              <p className="text-sm font-medium text-indigo-700 dark:text-indigo-300">💡 Set monthly fees per class. Each class gets an automatic annual increment of Rs. 500.</p>
            </div>
            <button onClick={openAddFee} className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-indigo-500/30 transition transform hover:-translate-y-0.5 whitespace-nowrap">
              + Add Fee Rule
            </button>
          </div>

          {feeStructures.length === 0 ? (
            <div className="text-center py-20 glass-card rounded-3xl">
              <span className="text-6xl mb-4 block">🛠️</span>
              <p className="text-slate-500 font-bold text-lg">No fee structures configured yet.</p>
              <p className="text-slate-400 text-sm mt-1">Click "Add Fee Rule" to set up your class fees.</p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700">
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Class</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Base Fee</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Annual Inc.</th>
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Start Year</th>
                      <th className="p-4 font-bold text-indigo-600 dark:text-indigo-400 text-xs uppercase tracking-wider">Current Fee ({new Date().getFullYear()})</th>
                      <th className="p-4 text-center font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {feeStructures.map(fee => (
                      <tr key={fee._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                        <td className="p-4 font-black text-slate-900 dark:text-white">{fee.className}</td>
                        <td className="p-4 font-semibold text-slate-600 dark:text-slate-300 tabular-nums">Rs. {fee.baseFee?.toLocaleString()}</td>
                        <td className="p-4 text-slate-500 font-medium">+ Rs. {fee.annualIncrement}/yr</td>
                        <td className="p-4 font-medium text-slate-600 dark:text-slate-300">{fee.effectiveYear}</td>
                        <td className="p-4">
                          <span className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 px-3 py-1.5 rounded-lg font-black text-sm">Rs. {fee.currentFee?.toLocaleString()}</span>
                        </td>
                        <td className="p-4 text-center">
                          <button onClick={() => openEditFee(fee)} className="px-4 py-2 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition font-bold text-xs uppercase tracking-wider">
                            ✏️ Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Fee Config Modal */}
          {feeModal.show && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md" style={{ animation: 'fadeIn 0.2s ease-out' }}>
              <div className="bg-white dark:bg-slate-800 p-8 rounded-[2rem] max-w-md w-full mx-4 shadow-2xl border border-slate-100 dark:border-slate-700 relative overflow-hidden" style={{ animation: 'popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-extrabold text-2xl text-slate-900 dark:text-white">{feeModal.editing ? '✏️ Edit Fee Rule' : '➕ New Fee Rule'}</h3>
                  <button onClick={() => setFeeModal({ show: false, editing: null })} className="p-2 bg-slate-100 dark:bg-slate-700 text-slate-500 rounded-full hover:bg-slate-200 transition">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
                <form onSubmit={handleSaveFee} className="space-y-5">
                  <div>
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Class</label>
                    <select required value={feeForm.className} onChange={e => setFeeForm({...feeForm, className: e.target.value})} disabled={!!feeModal.editing} className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 dark:text-white rounded-xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none disabled:opacity-50">
                      <option value="">Select Class</option>
                      {formClassesList.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Base Fee (Rs)</label>
                      <input type="number" required min="0" value={feeForm.baseFee} onChange={e => setFeeForm({...feeForm, baseFee: e.target.value})} className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 dark:text-white rounded-xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Annual Inc. (Rs)</label>
                      <input type="number" min="0" value={feeForm.annualIncrement} onChange={e => setFeeForm({...feeForm, annualIncrement: e.target.value})} className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 dark:text-white rounded-xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Effective Start Year</label>
                    <input type="number" required min="2020" max="2040" value={feeForm.effectiveYear} onChange={e => setFeeForm({...feeForm, effectiveYear: e.target.value})} className="w-full px-4 py-3 border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 dark:text-white rounded-xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
                  </div>
                  
                  {feeForm.baseFee && feeForm.effectiveYear && (
                    <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-5 rounded-xl shadow-inner text-white">
                      <p className="text-xs font-bold uppercase tracking-wider mb-1 text-indigo-200">Live Preview: {new Date().getFullYear()} Fee</p>
                      <p className="text-3xl font-black">
                        Rs. {(Number(feeForm.baseFee) + Math.max(0, new Date().getFullYear() - Number(feeForm.effectiveYear)) * Number(feeForm.annualIncrement || 500)).toLocaleString()} <span className="text-sm font-normal text-indigo-200">/month</span>
                      </p>
                    </div>
                  )}

                  <button type="submit" className="w-full py-3.5 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-xl font-extrabold shadow-lg hover:shadow-xl transition transform hover:-translate-y-0.5 mt-2">
                    {feeModal.editing ? 'Save Changes' : 'Create Rule'}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== SECTION B: Student Fee Calendar ===== */}
      {activeSection === 'calendar' && (
        <div style={{ animation: 'fadeIn 0.4s ease-out' }}>
          {!selectedStudent ? (
            <div className="glass-card rounded-3xl p-6 md:p-8">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">🎓 Select a Student</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">Search and click a student to view their interactive fee calendar.</p>
                </div>
                <div className="flex flex-wrap gap-3 w-full md:w-auto">
                  <div className="relative flex-1 md:flex-none">
                    <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    <input type="text" placeholder="Search name or B-Form..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} className="w-full md:w-64 pl-12 pr-4 py-3 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none backdrop-blur-sm transition-all" />
                  </div>
                  <select value={studentClassFilter} onChange={e => setStudentClassFilter(e.target.value)} className="px-4 py-3 bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-sm font-semibold outline-none focus:ring-2 focus:ring-indigo-500 backdrop-blur-sm dark:text-white">
                    {classesList.map(c => <option key={c} value={c}>{c === 'All' ? 'All Classes' : c}</option>)}
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[1,2,3,4,5,6].map(i => <div key={i} className="skeleton h-24 rounded-2xl"></div>)}
                </div>
              ) : filteredStudentsList.length === 0 ? (
                <div className="text-center py-20">
                  <span className="text-6xl mb-4 block">🎓</span>
                  <p className="text-slate-400 font-bold text-lg">No students found.</p>
                  <p className="text-sm text-slate-400 mt-1">Try adjusting the class filter or search query.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 max-h-[60vh] overflow-y-auto pr-2 pb-4">
                  {filteredStudentsList.map((s, idx) => (
                    <button key={s._id} onClick={() => setSelectedStudent(s)} className="group flex items-center p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 text-left" style={{ animation: `slideUp 0.3s ease-out ${idx * 0.03}s both` }}>
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-200 to-purple-200 dark:from-indigo-900/60 dark:to-purple-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-bold text-xl mr-4 flex-shrink-0 group-hover:scale-110 transition-transform overflow-hidden">
                        {getStudentImage(s) ? (
                          <img src={getStudentImage(s)} className="w-full h-full object-cover" alt="" onError={e => { e.target.style.display = 'none'; }} />
                        ) : (
                          s.firstName?.charAt(0)?.toUpperCase()
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">{s.firstName} {s.lastName}</p>
                        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">{s.className}</p>
                        <p className="text-[10px] font-mono text-slate-400 dark:text-slate-500 mt-1">{s.cnicBForm}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ animation: 'slideUp 0.3s ease-out' }}>
              {/* Selected Student Profile Card */}
              <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 rounded-3xl p-1 mb-6 shadow-xl shadow-indigo-500/20">
                <div className="bg-white dark:bg-slate-900 rounded-[22px] p-5 md:p-6 flex flex-col md:flex-row items-center justify-between gap-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-indigo-500/5 to-transparent rounded-bl-full pointer-events-none"></div>
                  
                  <div className="flex items-center space-x-5 z-10">
                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-br from-indigo-200 to-purple-200 dark:from-indigo-900/60 dark:to-purple-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-black text-3xl shadow-lg flex-shrink-0 overflow-hidden border-2 border-indigo-100 dark:border-indigo-900/50">
                      {getStudentImage(selectedStudent) ? (
                        <img src={getStudentImage(selectedStudent)} className="w-full h-full object-cover" alt="" />
                      ) : (
                        selectedStudent.firstName?.charAt(0)?.toUpperCase()
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-3 mb-1 flex-wrap">
                        <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white">{selectedStudent.firstName} {selectedStudent.lastName}</h2>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="px-3 py-0.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-[11px] font-bold rounded-full uppercase tracking-wider">{selectedStudent.className}</span>
                        <span className="text-slate-500 dark:text-slate-400 text-xs font-mono">{selectedStudent.cnicBForm}</span>
                      </div>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Rs. {monthlyFee.toLocaleString()}/month</span>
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
                    <button onClick={() => { setSelectedStudent(null); setStudentPayments([]); }} className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-900/20 hover:text-rose-600 transition text-slate-500">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                </div>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700 text-center shadow-sm">
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Due ({calendarYear})</p>
                  <p className="text-xl font-black text-slate-900 dark:text-white">Rs. {totalFeeDue.toLocaleString()}</p>
                </div>
                <div className="bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl p-4 border border-emerald-100 dark:border-emerald-800/30 text-center shadow-sm">
                  <p className="text-[11px] font-bold text-emerald-500 uppercase tracking-wider mb-1">Total Paid</p>
                  <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">Rs. {totalFeePaid.toLocaleString()}</p>
                </div>
                <div className="bg-rose-50 dark:bg-rose-900/10 rounded-2xl p-4 border border-rose-100 dark:border-rose-800/30 text-center shadow-sm">
                  <p className="text-[11px] font-bold text-rose-500 uppercase tracking-wider mb-1">Remaining</p>
                  <p className="text-xl font-black text-rose-600 dark:text-rose-400">Rs. {(totalFeeDue - totalFeePaid).toLocaleString()}</p>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {monthNames.map((name, idx) => {
                  const monthNum = idx + 1;
                  const payment = getPaymentForMonth(monthNum);
                  const isPaid = !!payment;
                  const isFuture = calendarYear > new Date().getFullYear() || (calendarYear === new Date().getFullYear() && monthNum > new Date().getMonth() + 1);
                  
                  // Check if month is before admission date
                  const admissionDate = selectedStudent?.admissionDate ? new Date(selectedStudent.admissionDate) : null;
                  const isBeforeAdmission = admissionDate && 
                    (calendarYear < admissionDate.getFullYear() || 
                    (calendarYear === admissionDate.getFullYear() && monthNum < admissionDate.getMonth() + 1));

                  return (
                    <div key={monthNum} onClick={() => !isPaid && !isFuture && !isBeforeAdmission ? handlePayClick(monthNum) : null} 
                      className={`relative group p-4 md:p-5 rounded-2xl transition-all duration-300 overflow-hidden
                        ${isPaid 
                          ? 'bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg shadow-emerald-500/20 text-white cursor-default transform hover:-translate-y-1' 
                          : isFuture || isBeforeAdmission
                            ? 'bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 opacity-50 cursor-not-allowed'
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-xl hover:shadow-indigo-500/10 cursor-pointer transform hover:-translate-y-1'}`}>
                      
                      {!isPaid && !isFuture && !isBeforeAdmission && <div className="absolute -top-8 -right-8 w-20 h-20 bg-indigo-50 dark:bg-indigo-900/10 rounded-full opacity-0 group-hover:opacity-100 group-hover:scale-150 transition-all duration-500"></div>}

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
                            <div className={`w-9 h-9 ${isFuture || isBeforeAdmission ? 'bg-slate-200 dark:bg-slate-700' : 'bg-amber-50 dark:bg-amber-900/30 group-hover:bg-indigo-50 dark:group-hover:bg-indigo-900/30'} rounded-full flex items-center justify-center mb-2 transition-colors`}>
                              {isFuture ? (
                                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              ) : isBeforeAdmission ? (
                                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" /></svg>
                              ) : (
                                <svg className="w-4 h-4 text-amber-500 group-hover:text-indigo-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              )}
                            </div>
                            <p className={`text-xs font-bold px-2.5 py-0.5 rounded-full transition-colors ${isFuture || isBeforeAdmission ? 'text-slate-400 bg-slate-100 dark:bg-slate-700' : 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 group-hover:text-indigo-600 group-hover:bg-indigo-50 dark:group-hover:text-indigo-400 dark:group-hover:bg-indigo-900/20'}`}>
                              {isFuture ? 'Upcoming' : isBeforeAdmission ? 'Inactive' : 'Pay Now'}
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

      {/* ===== SECTION C: Fee Reports ===== */}
      {activeSection === 'reports' && (
        <div className="glass-card rounded-3xl p-6 md:p-8" style={{ animation: 'fadeIn 0.4s ease-out' }}>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">📊 Generate Fee Collection Report</h3>

          <div className="flex flex-col md:flex-row gap-4 mb-8 bg-white/50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700 backdrop-blur-sm items-end">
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
            <div className="flex-1">
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2 block">Class</label>
              <select value={reportClass} onChange={e => setReportClass(e.target.value)} className="w-full px-4 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none dark:text-white">
                {classesList.map(c => <option key={c} value={c}>{c === 'All' ? 'All Classes' : c}</option>)}
              </select>
            </div>
            <div className="flex gap-3">
              <button onClick={fetchReport} disabled={reportLoading} className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/30 transition transform hover:-translate-y-0.5 disabled:opacity-50 whitespace-nowrap">
                {reportLoading ? '⏳ Loading...' : '🔍 Generate'}
              </button>
              {reportData.length > 0 && (
                <button onClick={printFeeReport} className="px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 text-slate-700 dark:text-white font-bold rounded-xl shadow-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition flex items-center gap-2 whitespace-nowrap">
                  🖨️ Print
                </button>
              )}
            </div>
          </div>

          {reportSummary && (
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8" style={{ animation: 'slideUp 0.3s ease-out' }}>
              <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm text-center">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Students</p>
                <p className="text-3xl font-black text-slate-900 dark:text-white">{reportSummary.totalStudents}</p>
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
                <p className="text-[11px] font-bold text-emerald-100 uppercase tracking-wider mb-1">Total Collected</p>
                <p className="text-2xl font-black">Rs. {reportSummary.totalCollected?.toLocaleString()}</p>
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
                      <th className="p-4 font-bold text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">Class</th>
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
                      <tr key={r.studentId} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                        <td className="p-4 font-bold text-slate-900 dark:text-white">{r.firstName} {r.lastName}</td>
                        <td className="p-4"><span className="text-xs font-semibold text-slate-500 bg-slate-100 dark:bg-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-lg">{r.className}</span></td>
                        <td className="p-4 text-center text-xs font-medium text-slate-600 dark:text-slate-400">{r.joiningDate ? new Date(r.joiningDate).toLocaleDateString() : '—'}</td>
                        <td className="p-4 text-center">
                          <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider ${r.systemStatus === 'Active' ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-400'}`}>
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
