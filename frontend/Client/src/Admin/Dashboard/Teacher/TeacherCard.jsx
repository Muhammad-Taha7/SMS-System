import React, { useState, useEffect } from 'react';

export default function TeacherCard({ teacher, onViewDetails, onEdit, onDelete }) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [teacher]);

  const imagePath = teacher.profilePictureUrl || teacher.profilePicture;
  const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return `${path.startsWith('/') ? path : `/${path}`}`;
  };

  const imageUrl = getImageUrl(imagePath);
  const isActive = teacher.status !== 'On Leave';

  // ✅ FIXED: Export Single Profile to PDF with guaranteed Image rendering
  const downloadSingleTeacherPDF = (e) => {
    e.stopPropagation();

    const printWindow = window.open('', '_blank');
    
    const imgHtml = imageUrl && !imageError
      ? `<img src="${imageUrl}" style="width: 110px; height: 110px; border-radius: 12px; border: 3px solid #4f46e5; object-fit: cover; margin-bottom:15px;"/>`
      : `<div style="width: 100px; height: 100px; border-radius: 12px; background: #e0e7ff; color: #4f46e5; display: flex; align-items: center; justify-content: center; font-size: 36px; font-weight: bold; margin-bottom:15px;">${teacher.name.charAt(0).toUpperCase()}</div>`;

    printWindow.document.write(`
      <html>
      <head>
        <title>Faculty Member Profile - ${teacher.name}</title>
        <style>
          body { font-family: 'Segoe UI', system-ui, sans-serif; margin: 40px; color: #334155; }
          .profile-header { display: flex; flex-direction: column; align-items: flex-start; border-bottom: 3px solid #4f46e5; padding-bottom: 20px; margin-bottom: 25px; }
          .title { color: #1e3a8a; font-size: 24px; font-weight: bold; margin-top: 5px; }
          .status-badge { font-weight: bold; color: ${isActive ? '#047857' : '#b45309'}; font-size: 14px; margin-top: 5px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          td { padding: 14px; border: 1px solid #e2e8f0; font-size: 14px; }
          .label { font-weight: bold; background-color: #f8fafc; width: 30%; color: #1e293b; }
        </style>
      </head>
      <body>
        <div class="profile-header">
          ${imgHtml}
          <div class="title">FACULTY INDIVIDUAL PROFILE REPORT</div>
          <div class="status-badge">Status: ${teacher.status || 'Active'}</div>
        </div>
        
        <table>
          <tr><td class="label">Full Name</td><td style="font-weight:600; color:#1e1b4b;">${teacher.name}</td></tr>
          <tr><td class="label">Email Address</td><td>${teacher.email}</td></tr>
          <tr><td class="label">Phone Number</td><td>${teacher.phone}</td></tr>
          <tr><td class="label">Monthly Salary</td><td style="font-weight:500;">$${teacher.salary}</td></tr>
          <tr><td class="label">Academic Qualification</td><td>${teacher.qualification}</td></tr>
          <tr><td class="label">Professional Experience</td><td>${teacher.experience}</td></tr>
          <tr><td class="label">Subjects Assigned</td><td>${teacher.subjects}</td></tr>
          <tr><td class="label">Home Address</td><td>${teacher.address}</td></tr>
        </table>
        
        <p style="margin-top: 60px; font-size: 11px; text-align: center; color: #94a3b8; border-top: 1px dashed #cbd5e1; padding-top: 15px;">
          Confidential School Management Document System. Generated on: ${new Date().toLocaleDateString()}
        </p>

        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); window.close(); }, 400);
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 hover:shadow-md transition text-center group">
      
      <div className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${
        isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
      }`}>
        {isActive ? '● Active' : '○ On Leave'}
      </div>

      <div className="absolute top-3 right-3 flex gap-1.5 opacity-80 sm:opacity-0 group-hover:opacity-100 transition-opacity">
        {/* PDF Single Export Button */}
        <button 
          onClick={downloadSingleTeacherPDF}
          className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg dark:bg-slate-800 transition"
          title="Download PDF Profile"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </button>
        
        <button onClick={(e) => { e.stopPropagation(); onEdit(teacher); }} className="p-1.5 bg-amber-50 text-amber-600 rounded-lg dark:bg-slate-800 transition" title="Edit"><svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg></button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(teacher._id); }} className="p-1.5 bg-rose-50 text-rose-600 rounded-lg dark:bg-slate-800 transition" title="Delete"><svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-16v4M4 7h16" /></svg></button>
      </div>

      <div className="mb-4 h-20 w-20 overflow-hidden rounded-full border-4 border-indigo-50 shadow-sm dark:border-indigo-900/30 bg-slate-100 flex items-center justify-center mt-2">
        {imageUrl && !imageError ? (
          <img src={imageUrl} alt={teacher.name} className="h-full w-full object-cover" onError={() => setImageError(true)} />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-indigo-100 text-indigo-600 font-bold text-3xl uppercase dark:bg-indigo-900/50 dark:text-indigo-400">
            {teacher.name ? teacher.name.charAt(0) : 'T'}
          </div>
        )}
      </div>
      
      <h3 className="mb-1 text-lg font-bold text-slate-900 dark:text-white truncate w-full">{teacher.name}</h3>
      <p className="mb-1 text-sm font-medium text-indigo-600 dark:text-indigo-400 truncate w-full">{teacher.qualification}</p>
      <p className="mb-5 text-xs text-slate-500 dark:text-slate-400 truncate w-full">{teacher.subjects}</p>

      <button onClick={() => onViewDetails(teacher)} className="mt-auto w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
        View Details
      </button>
    </div>
  );
}