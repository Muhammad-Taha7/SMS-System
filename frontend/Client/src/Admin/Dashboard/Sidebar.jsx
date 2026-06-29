import React from 'react';

export default function Sidebar({ activeTab, setActiveTab, user, onClose }) {
  return (
    <aside className="w-64 flex flex-col border-r border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
      
      {/* Header Section */}
      <div className="flex items-center justify-between space-x-2 w-full">
        <div className="flex flex-col items-center gap-3 space-x-3 px-2 bg-blue-600 rounded-xl flex-1 text-center py-2 text-white">
          <span><img className='h-15' src="https://static.vecteezy.com/system/resources/thumbnails/004/297/596/small/education-logo-open-book-dictionary-textbook-or-notebook-with-sunrice-icon-modern-emblem-idea-concept-design-for-business-libraries-schools-universities-educational-courses-vector.jpg" alt="" /></span>
          <span className="text-md font-bold tracking-tight w-full truncate">The Global School</span>
        </div>
        
        {/* Close Button Mobile */}
        {onClose && (
          <button onClick={onClose} type="button" className="md:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition">
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="mt-8 flex-1 space-y-1">
        <button
          onClick={() => { setActiveTab('overview'); if (onClose) onClose(); }}
          className={`w-full flex items-center space-x-3 rounded-xl px-4 py-3 font-medium transition ${activeTab === 'overview' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'}`}
        >
          <span>Overview</span>
        </button>

        <button
          onClick={() => { setActiveTab('teachers'); if (onClose) onClose(); }}
          className={`w-full flex items-center space-x-3 rounded-xl px-4 py-3 font-medium transition ${activeTab === 'teachers' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'}`}
        >
          <span>Teachers</span>
        </button>

        {/* NAYA OPTION 1: Student Admission */}
        <button
          onClick={() => { setActiveTab('admission'); if (onClose) onClose(); }}
          className={`w-full flex items-center space-x-3 rounded-xl px-4 py-3 font-medium transition ${activeTab === 'admission' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'}`}
        >
          <span>Student Admission</span>
        </button>

        {/* NAYA OPTION 2: Show Students */}
        <button
          onClick={() => { setActiveTab('show-students'); if (onClose) onClose(); }}
          className={`w-full flex items-center space-x-3 rounded-xl px-4 py-3 font-medium transition ${activeTab === 'show-students' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'}`}
        >
          <span>Show Students</span>
        </button>

        <button
          onClick={() => { setActiveTab('staff'); if (onClose) onClose(); }}
          className={`w-full flex items-center space-x-3 rounded-xl px-4 py-3 font-medium transition ${activeTab === 'staff' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'}`}
        >
          <span>Manage Staff</span>
        </button>

        <button
          onClick={() => { setActiveTab('salary'); if (onClose) onClose(); }}
          className={`w-full flex items-center space-x-3 rounded-xl px-4 py-3 font-medium transition ${activeTab === 'salary' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'}`}
        >
          <span>Salary Management</span>
        </button>

        <button
          onClick={() => { setActiveTab('fees'); if (onClose) onClose(); }}
          className={`w-full flex items-center space-x-3 rounded-xl px-4 py-3 font-medium transition ${activeTab === 'fees' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'}`}
        >
          <span>Fee Structure</span>
        </button>
        
        <button
          onClick={() => { setActiveTab('security'); if (onClose) onClose(); }}
          className={`w-full flex items-center space-x-3 rounded-xl px-4 py-3 font-medium transition ${activeTab === 'security' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800/50'}`}
        >
          <span>Password</span>
        </button>
      </nav>

      {/* User Footer */}
      <div className="mt-auto border-t border-slate-100 pt-4 dark:border-slate-800">
        <div className="flex items-center space-x-3 px-2">
          <div className="h-9 w-9 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-sm uppercase">A</div>
          <div className="flex-1 overflow-hidden">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-white">Administrator</p>
            <p className="text-xs text-slate-400 truncate">The Global School</p>
          </div>
        </div>
      </div>
    </aside>
  );
}