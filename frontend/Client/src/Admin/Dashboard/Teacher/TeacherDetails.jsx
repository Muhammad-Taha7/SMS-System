import React, { useState, useEffect } from 'react';

export default function TeacherDetailsModal({ teacher, onClose }) {
  const [modalImgError, setModalImgError] = useState(false);

  useEffect(() => {
    setModalImgError(false);
  }, [teacher]);

  if (!teacher) return null;

  const imagePath = teacher.profilePictureUrl || teacher.profilePicture;
  
  const getImageUrl = (path) => {
    if (!path) return null;
    if (path.startsWith('http')) return path;
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    // ✅ FIXED: Port 3000 ke sath relative path rendering
    return `${cleanPath}`;
  };

  const imageUrl = getImageUrl(imagePath);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl transform overflow-hidden rounded-3xl bg-white shadow-2xl transition-all dark:bg-slate-900 flex flex-col md:flex-row">
        
        {/* Left Avatar Panel */}
        <div className="bg-indigo-50 p-8 dark:bg-indigo-950/20 md:w-1/3 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-indigo-100 dark:border-indigo-900/30">
          <div className="h-32 w-32 overflow-hidden rounded-full border-4 border-white shadow-lg dark:border-slate-800 mb-4 bg-white flex items-center justify-center">
            {imageUrl && !modalImgError ? (
              <img 
                src={imageUrl} 
                alt={teacher.name} 
                className="h-full w-full object-cover" 
                onError={() => setModalImgError(true)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-indigo-100 text-indigo-600 font-bold text-5xl uppercase dark:bg-indigo-900/50 dark:text-indigo-400">
                {teacher.name ? teacher.name.charAt(0) : 'T'}
              </div>
            )}
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white text-center leading-tight">{teacher.name}</h3>
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 text-center mt-1">{teacher.qualification}</p>
        </div>

        {/* Right Info Grid */}
        <div className="p-8 md:w-2/3 flex flex-col">
          <div className="flex justify-between items-start mb-6">
            <h4 className="text-lg font-bold text-slate-800 dark:text-slate-200">Teacher Details</h4>
            <button onClick={onClose} className="rounded-full p-2 -mr-2 -mt-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300 transition">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-sm flex-1">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Email</p>
              <p className="font-medium text-slate-800 dark:text-slate-200 break-all">{teacher.email}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Phone</p>
              <p className="font-medium text-slate-800 dark:text-slate-200">{teacher.phone}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Address</p>
              <p className="font-medium text-slate-800 dark:text-slate-200">{teacher.address}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Subjects</p>
              <p className="font-medium text-slate-800 dark:text-slate-200">{teacher.subjects}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Experience</p>
              <p className="font-medium text-slate-800 dark:text-slate-200">{teacher.experience}</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Salary</p>
              <p className="font-medium text-slate-800 dark:text-slate-200">${teacher.salary?.toLocaleString()} / mo</p>
            </div>
          </div>

          {teacher.cvUrl && (
            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
              {/* ✅ FIXED: Idhar bhi download link port 3000 ke sath synced hai */}
              <a href={`${teacher.cvUrl}`} target="_blank" rel="noopener noreferrer" className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-50 py-3 text-sm font-semibold text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400 dark:hover:bg-indigo-900/50 transition">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                Download / View CV Document
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}