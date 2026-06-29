import React, { useState } from 'react';

export default function Header({ activeTab, onLogout }) {
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  return (
    <>
      <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-8 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          {activeTab === 'overview' ? 'Workspace Overview' : 'System Security Settings'}
        </h1>
        
        {/* Sign Out Trigger Button */}
        <button
          onClick={() => setShowConfirmModal(true)}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Sign out
        </button>
      </header>

      {/* ================= SIGN OUT CONFIRMATION MODAL ================= */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl border border-slate-100 dark:border-slate-800 transform transition-all scale-100 animate-in zoom-in-95 duration-150">
            
            {/* Warning Icon Container */}
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 mb-4">
              <svg 
                className="h-7 w-7" 
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor" 
                strokeWidth="2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>

            {/* Modal Heading & Text */}
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
              Are you sure?
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              You will be signed out of your admin session. You'll need to enter credentials again to enter.
            </p>

            {/* Action Buttons */}
            <div className="flex space-x-3">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 rounded-xl border border-blue-200 dark:border-slate-700 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 transition hover:bg-slate-50 dark:hover:bg-blue-200"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowConfirmModal(false); // Close modal
                  onLogout(); // Trigger real logout
                }}
                className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-200/50 dark:shadow-none transition hover:bg-blue-500"
              >
                Yes, Sign out
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}