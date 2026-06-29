import React from 'react';
import { useNavigate } from 'react-router-dom';

const NotFound = ({ user }) => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center dark:bg-slate-950">
      <h1 className="text-9xl font-black text-indigo-600 dark:text-indigo-400">
        404
      </h1>
      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-4xl">
        Page not found
      </p>
      <p className="mt-4 text-slate-600 dark:text-slate-400 max-w-md">
        Sorry, we couldn’t find the page you’re looking for. It might have been moved or deleted.
      </p>
      
      <button
        onClick={() => navigate(user ? "/dashboard" : "/login")}
        className="mt-6 inline-block rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all duration-200 shadow-md"
      >
        {user ? "Back to Dashboard" : "Back to Login"}
      </button>
    </div>
  );
};

export default NotFound;