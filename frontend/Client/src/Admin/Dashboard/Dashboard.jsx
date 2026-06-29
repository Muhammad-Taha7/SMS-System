import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import Sidebar from './Sidebar';
import Header from './Header';
import OverviewView from './Overview';
import SecurityView from './securityview';
import TeachersView from './TeachersView';
import StudentAdmissionForm from './Student/StudentAdmissionForm.jsx';
import ShowStudentsView from './Student/ShowStudentView.jsx';
import StaffView from './Staff/StaffView.jsx';
import FeeStructureView from './Fee/FeeStructureView.jsx';
import SalaryManagementView from './Salary/SalaryManagementView.jsx';

export default function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview'); 

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Toaster position="top-right" />
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} user={user} />

      <div className="flex flex-1 flex-col overflow-hidden">
        
        <Header activeTab={activeTab} onLogout={onLogout} />

        <main className="flex-1 overflow-y-auto p-6 md:p-8 relative">
          <div className="h-full w-full">
            {activeTab === 'overview' && <OverviewView user={user} />}
            {activeTab === 'security' && <SecurityView />}
            {activeTab === 'teachers' && <TeachersView />}
            
            {/* Naye options bina purane setup ko chere render honge */}
            {activeTab === 'admission' && <StudentAdmissionForm />}
            {activeTab === 'show-students' && <ShowStudentsView />}
            {activeTab === 'staff' && <StaffView />}
            {activeTab === 'salary' && <SalaryManagementView />}
            {activeTab === 'fees' && <FeeStructureView />}
          </div>
        </main>
        
      </div>
    </div>
  );
}