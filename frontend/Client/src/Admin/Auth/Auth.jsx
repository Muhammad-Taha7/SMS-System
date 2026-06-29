import React, { useState, useEffect } from 'react';

export default function Login({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // ✅ FORGOT PASSWORD WORKFLOW STATES (NO EMAIL INPUT NEEDED)
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState(1); // 1: Send Request, 2: OTP Entry
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [timeLeft, setTimeLeft] = useState(60);

  // Timer Countdown loop execution context
  useEffect(() => {
    if (showForgotModal && forgotStep === 2 && timeLeft > 0) {
      const interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [showForgotModal, forgotStep, timeLeft]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();

      if (response.ok && data.success) {
        setShowSuccessModal(true);
        setTimeout(() => { onLoginSuccess(data.user); }, 2200);
      } else {
        setError(data.message || 'Invalid username or password');
      }
    } catch (err) {
      setError('Error');
    } finally {
      setLoading(false);
    }
  };

  // 🔥 Trigger Backend Mailer dispatch
  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setLoading(true);
    setForgotError('');
    setForgotSuccess('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForgotStep(2);
        setTimeLeft(60); 
        setForgotSuccess(data.message);
      } else {
        setForgotError(data.message);
      }
    } catch {
      setForgotError('Communication connection failed.');
    } finally {
      setLoading(false);
    }
  };

  // 🔥 Match Code validation query
  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    if (timeLeft === 0) {
      setForgotError('Action timeout. Code verification timeframe expired.');
      return;
    }
    setLoading(true);
    setForgotError('');

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ otp: otpCode, newPassword })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setForgotSuccess('Credentials authorized! Password reset successfully.');
        setTimeout(() => {
          setShowForgotModal(false);
          setForgotStep(1);
          setOtpCode('');
          setNewPassword('');
        }, 2000);
      } else {
        setForgotError(data.message);
      }
    } catch {
      setForgotError('Verification cycle execution error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-slate-50 p-4 dark:bg-slate-950 relative">
      
      {/* ================= SUCCESS LOGIN POPUP MODAL ================= */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl border border-slate-100 dark:border-slate-800">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-green-600 mb-6"><svg className="h-12 w-12 stroke-current" fill="none" viewBox="0 0 24 24" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M20 6L9 17l-5-5" /></svg></div>
            <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Success!</h3>
            <p className="text-slate-500 dark:text-slate-400 font-medium">You are successfully logged in.</p>
            <div className="mt-6 w-full bg-slate-100 dark:bg-slate-800 h-1 rounded-full overflow-hidden"><div className="bg-green-500 h-full w-full origin-left animate-pulse"></div></div>
          </div>
        </div>
      )}

      {/* ================= ✅ FORGOT PASSWORD MODAL (NO GMAIL DISPLAYED) ================= */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl border dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">🔒 Reset Credentials</h3>
              <button onClick={() => { setShowForgotModal(false); setForgotStep(1); }} className="text-slate-400 hover:text-slate-600 font-bold">✕</button>
            </div>

            {forgotError && <div className="p-3 bg-rose-50 text-rose-600 rounded-xl text-xs font-semibold mb-3">⚠️ {forgotError}</div>}
            {forgotSuccess && <div className="p-3 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-semibold mb-3">✓ {forgotSuccess}</div>}

            {forgotStep === 1 ? (
              <form onSubmit={handleRequestOTP} className="space-y-4 text-center py-2">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Click below to dispatch an encrypted 6-digit master access key to the developer root account inbox.
                </p>
                <button type="submit" disabled={loading} className="w-full mt-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition shadow-md shadow-indigo-600/10">
                  {loading ? 'Dispatched Request...' : 'Send Verification Key'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyAndReset} className="space-y-4">
                <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border border-slate-100 dark:border-slate-700">
                  <span className="text-xs font-medium">Validation Clock:</span>
                  <span className={`text-xs font-bold ${timeLeft < 15 ? 'text-rose-500 animate-pulse' : 'text-indigo-600 dark:text-indigo-400'}`}>
                    {timeLeft > 0 ? `${timeLeft}s remaining` : '🔄 Key Expired'}
                  </span>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">Enter Security OTP Code</label>
                  <input type="text" maxLength="6" placeholder="000000" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} className="w-full border p-2.5 text-center tracking-widest font-black text-xl rounded-xl dark:bg-slate-800 focus:border-indigo-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1 text-slate-700 dark:text-slate-300">Create New Password</label>
                  <input type="password" placeholder="Define new access key" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full border p-3 rounded-xl dark:bg-slate-800 text-sm focus:border-indigo-500 outline-none" required />
                </div>
                <div className="flex gap-2.5">
                  <button type="button" onClick={() => setForgotStep(1)} className="flex-1 py-3 border rounded-xl text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800">Back</button>
                  <button type="submit" disabled={loading || timeLeft === 0} className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm transition disabled:bg-slate-300">
                    {loading ? 'Overwriting...' : 'Commit Reset'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Main UI Body Grid layout */}
      <div className="flex w-full flex-col overflow-hidden rounded-2xl bg-white shadow-xl shadow-slate-200/50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 md:flex-row">
        
        {/* ================= LEFT SECTION: School Info ================= */}
        <div className="relative flex flex-col justify-between bg-indigo-600 p-8 text-white md:w-1/2 md:p-16 lg:p-20">
          <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />
          <div className="space-y-10 relative z-10 my-auto">
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shadow-inner">
              <svg className="h-12 w-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 14l9-5-9-5-9 5 9 5z" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
              </svg>
            </div>
            <div className="space-y-6">
              <h1 className="text-4xl font-black tracking-tight md:text-7xl lg:text-6xl leading-none">The Global <br /> High School</h1>
              <p className="max-w-2xl text-base text-indigo-100/90 leading-relaxed md:text-[1.4rem] font-light">Welcome to the Admin Portal. Empowering educators and administrators with advanced tools.</p>
            </div>
          </div>
          <div className="pt-8 border-t border-indigo-500/30 text-xs md:text-sm text-indigo-200 mt-12 md:mt-0 relative z-10 font-medium">© 2026 All Rights Reserved. Powered by EduSystem.</div>
        </div>

        {/* ================= RIGHT SECTION: Login Form ================= */}
        <div className="flex flex-col justify-center p-8 md:w-1/2 md:p-12 lg:p-16">
          <div className="w-full max-w-md mx-auto space-y-8">
            <div className="text-center md:text-left">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Admin Portal</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Please sign in to your account</p>
            </div>

            {error && (
              <div className="flex items-center space-x-2 rounded-xl bg-red-50 p-4 text-sm text-red-600 border border-red-100 dark:bg-red-950/30 dark:text-red-400">
                <span>⚠️</span><p className="font-medium">{error}</p>
              </div>
            )}

            <form className="space-y-6" onSubmit={handleSubmit}>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Username</label>
                <input type="text" required disabled={loading || showSuccessModal} className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-slate-900 placeholder-slate-400 outline-none transition duration-200 focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
              </div>

              <div>
                <div className="flex justify-between items-center">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Password</label>
                  <button 
                    type="button" 
                    onClick={() => { setShowForgotModal(true); setForgotStep(1); setForgotError(''); setForgotSuccess(''); }}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input type="password" required disabled={loading || showSuccessModal} className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-slate-900 placeholder-slate-400 outline-none transition duration-200 focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>

              <button type="submit" disabled={loading || showSuccessModal} className="flex w-full justify-center rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-md transition duration-200 hover:bg-indigo-500 disabled:opacity-60">
                {loading ? 'Verifying Account...' : showSuccessModal ? 'Redirecting...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>

      </div>
    </div>
  );
}