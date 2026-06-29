import React, { useState } from 'react';

export default function SecurityView() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // --- OTP Integration States ---
  const [useOtpMode, setUseOtpMode] = useState(false);
  const [otpDispatched, setOtpDispatched] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // Modal alert state
  const [modal, setModal] = useState({ isOpen: false, type: '', message: '' });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, text: '', color: 'bg-slate-200 dark:bg-slate-700' };
    if (pass.length < 6) return { score: 1, text: 'Weak', color: 'bg-red-500' };
    if (pass.length < 10) return { score: 2, text: 'Medium', color: 'bg-amber-500' };
    return { score: 3, text: 'Strong', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(newPassword);

  // 1️⃣ Dispatches OTP via the backend endpoint
  const handleRequestOTP = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await response.json();

      if (response.ok && data.success) {
        setOtpDispatched(true);
        setModal({
          isOpen: true,
          type: 'success',
          message: data.message || 'Secure access key sent to admin inbox!',
        });
      } else {
        setModal({
          isOpen: true,
          type: 'error',
          message: data.message || 'Failed to dispatch security token.',
        });
      }
    } catch (err) {
      setModal({ isOpen: true, type: 'error', message: 'Network connection failure.' });
    } finally {
      setLoading(false);
    }
  };

  // 2️⃣ Handles Form submission for standard pass update OR OTP reset execution
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setModal({
        isOpen: true,
        type: 'error',
        message: 'New password must be at least 6 characters long.',
      });
      return;
    }

    setLoading(true);

    try {
      let endpoint = '/api/auth/change-password';
      let method = 'PUT';
      let payload = { currentPassword, newPassword };

      // Overwrite configurations if using OTP bypass route
      if (useOtpMode) {
        endpoint = '/api/auth/verify-otp';
        method = 'POST';
        payload = { otp: otpCode, newPassword };
      }

      const response = await fetch(endpoint, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setModal({
          isOpen: true,
          type: 'success',
          message: data.message || 'Password updated successfully!',
        });
        setCurrentPassword('');
        setNewPassword('');
        setOtpCode('');
        setOtpDispatched(false);
        setUseOtpMode(false);
      } else {
        setModal({
          isOpen: true,
          type: 'error',
          message: data.message || 'Action rejected. Verify your parameters.',
        });
      }
    } catch (err) {
      setModal({
        isOpen: true,
        type: 'error',
        message: 'Connection to server failed. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-[calc(100vh-4rem)] flex flex-col space-y-6 p-6 relative transition-all duration-300 bg-slate-50/50 dark:bg-slate-950">
      
      {/* ================= MODERN POPUP MODAL ================= */}
      {modal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 border border-slate-100 dark:border-slate-800 transform transition-all scale-100 flex flex-col items-center text-center">
            <div className={`flex h-14 w-14 items-center justify-center rounded-full mb-4 ${
              modal.type === 'success' ? 'bg-emerald-50 text-emerald-500 dark:bg-emerald-950/50' : 'bg-red-50 text-red-500 dark:bg-red-950/50'
            }`}>
              {modal.type === 'success' ? (
                <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              )}
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {modal.type === 'success' ? 'Success!' : 'Action Required'}
            </h3>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              {modal.message}
            </p>
            <button
              onClick={() => setModal({ ...modal, isOpen: false })}
              className={`mt-6 w-full rounded-xl py-3 text-sm font-semibold text-white shadow-md transition duration-200 ${
                modal.type === 'success' 
                  ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/10' 
                  : 'bg-red-600 hover:bg-red-500 shadow-red-600/10'
              }`}
            >
              Okay, Got it
            </button>
          </div>
        </div>
      )}

      {/* Top Banner section */}
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>🛡️</span> Security & Configuration
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your account's master credentials and encryption profiles.
          </p>
        </div>
        <div className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400 self-start md:self-center">
          Role: System Manager
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 items-start">
        
        {/* Left column: Security Advice Container */}
        <div className="lg:col-span-1 flex flex-col gap-6 h-full justify-between">
          <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-start shadow-sm">
            <h4 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-6">
              Password Requirements
            </h4>
            <ul className="space-y-5 text-xs md:text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-start gap-3">
                <span className="text-emerald-500 font-bold text-base mt-0.5">✔</span>
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">Minimum 6 characters long</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">Longer passphrases provide exponential protection against computational brute-force metrics.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-emerald-500 font-bold text-base mt-0.5">✔</span>
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">Complexity requirements</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">Must include a mixture of numerals, uppercase characters, and non-alphanumeric symbols.</span>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-emerald-500 font-bold text-base mt-0.5">✔</span>
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">Verification Options</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">You can use your current master password or request an instant 1-Minute OTP dispatch key.</span>
                </div>
              </li>
            </ul>
          </div>
          <div className="rounded-2xl border border-dashed border-slate-200 p-5 dark:border-slate-800 text-center bg-white dark:bg-slate-900 shadow-sm mt-6">
            <p className="text-xs text-slate-400 leading-relaxed">
              Need advanced system permissions? Contact the master network administrator.
            </p>
          </div>
        </div>

        {/* Right column: Form Body */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Main Password Update Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 shadow-sm">
            
            {/* Mode Toggle Switch Header */}
            <div className="flex border-b border-slate-100 dark:border-slate-800 pb-4 mb-6 items-center justify-between">
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">Verification Method</span>
              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => { setUseOtpMode(false); setOtpDispatched(false); }}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${!useOtpMode ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}
                >
                  Password Verify
                </button>
                <button 
                  type="button"
                  onClick={() => setUseOtpMode(true)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${useOtpMode ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}
                >
                  Email OTP Code
                </button>
              </div>
            </div>

            <form id="passwordForm" onSubmit={handlePasswordSubmit} className="space-y-6">
              
              {/* Conditional Input Block based on Option selection */}
              {!useOtpMode ? (
                /* Standard Current Password Input Field */
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Current Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                    </span>
                    <input
                      type={showCurrent ? 'text' : 'password'}
                      required={!useOtpMode}
                      disabled={loading}
                      className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-11 py-3 text-sm text-slate-900 outline-none transition duration-200 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/5 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500 dark:focus:bg-slate-900"
                      placeholder="Enter current password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrent(!showCurrent)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                    >
                      {showCurrent ? (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                      ) : (
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                /* OTP Verification Action Row Block */
                <div className="space-y-3 p-4 rounded-xl border border-dashed border-indigo-100 bg-indigo-50/20 dark:border-indigo-950 dark:bg-indigo-950/10">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="block text-xs font-bold text-indigo-900 dark:text-indigo-400 uppercase tracking-wide">Secure Token Verification</span>
                      <p className="text-xs text-slate-400 mt-0.5">Dispatches verification key to configured developer email address.</p>
                    </div>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleRequestOTP}
                      className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 shadow-md shadow-indigo-600/10 transition disabled:opacity-50 self-start sm:self-center"
                    >
                      {otpDispatched ? '🔄 Resend OTP Code' : '📨 Send Verification Key'}
                    </button>
                  </div>

                  {otpDispatched && (
                    <div className="space-y-1.5 pt-3 border-t border-indigo-100 dark:border-indigo-900/40 animate-fade-in">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Enter 6-Digit Code</label>
                      <input
                        type="text"
                        maxLength={6}
                        required={useOtpMode}
                        placeholder="e.g. 540921"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        className="block w-48 tracking-[0.25em] text-center font-mono text-lg rounded-xl border border-slate-200 bg-white py-2 text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* New Password Input Field */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  New Secure Password
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </span>
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    disabled={loading}
                    className="block w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-10 pr-11 py-3 text-sm text-slate-900 outline-none transition duration-200 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-500/5 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:border-indigo-500 dark:focus:bg-slate-900"
                    placeholder="Create new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition"
                  >
                    {showNew ? (
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" /></svg>
                    ) : (
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    )}
                  </button>
                </div>

                {/* Strength meter */}
                {newPassword && (
                  <div className="mt-3 space-y-1.5 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800/80">
                    <div className="flex h-1 w-full gap-1.5">
                      <div className={`h-full flex-1 rounded-full transition-colors duration-300 ${strength.score >= 1 ? strength.color : 'bg-slate-200 dark:bg-slate-700'}`} />
                      <div className={`h-full flex-1 rounded-full transition-colors duration-300 ${strength.score >= 2 ? strength.color : 'bg-slate-200 dark:bg-slate-700'}`} />
                      <div className={`h-full flex-1 rounded-full transition-colors duration-300 ${strength.score >= 3 ? strength.color : 'bg-slate-200 dark:bg-slate-700'}`} />
                    </div>
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Security Level:{' '}
                      <span className={`font-bold ${
                        strength.score === 1 ? 'text-red-500' : strength.score === 2 ? 'text-amber-500' : 'text-emerald-500'
                      }`}>
                        {strength.text}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {/* Action Submit Button */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60 flex justify-end">
                <button
                  type="submit"
                  disabled={loading || (useOtpMode && !otpDispatched)}
                  className="flex w-full sm:w-auto items-center justify-center rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/10 transition duration-200 hover:bg-indigo-500 disabled:opacity-40"
                >
                  {loading ? (
                    <div className="flex items-center space-x-2">
                      <svg className="animate-spin h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      <span>Committing changes...</span>
                    </div>
                  ) : (
                    useOtpMode ? 'Verify Key & Reset Password' : 'Save New Password'
                  )}
                </button>
              </div>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
}