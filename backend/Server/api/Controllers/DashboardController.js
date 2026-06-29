import Student from '../Models/Student.js';
import Teacher from '../Models/Teacher.js';
import Staff from '../Models/Staff.js';
import FeePayment from '../Models/FeePayment.js';
import SalaryPayment from '../Models/SalaryPayment.js';

export const getDashboardStats = async (req, res) => {
  try {
    // 1. Get Total Counts
    const totalStudents = await Student.countDocuments();
    const totalTeachers = await Teacher.countDocuments();
    const totalStaff = await Staff.countDocuments();

    // 2. Get Total Income (Sum of all paid fees)
    const fees = await FeePayment.find({ status: 'Paid' });
    const totalIncome = fees.reduce((sum, fee) => sum + (fee.amount || 0), 0);

    // 3. Get Total Expenses (Sum of all paid salaries)
    const salaries = await SalaryPayment.find({ status: 'Paid' });
    const totalExpenses = salaries.reduce((sum, salary) => sum + (salary.amount || 0), 0);

    const netProfit = totalIncome - totalExpenses;

    // 4. Calculate monthly data for the chart (Current Year)
    const currentYear = new Date().getFullYear();
    const monthlyData = [];
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    for (let i = 1; i <= 12; i++) {
      const monthFees = fees.filter(f => f.month === i && f.year === currentYear);
      const monthSalaries = salaries.filter(s => s.month === i && s.year === currentYear);
      
      const income = monthFees.reduce((sum, f) => sum + (f.amount || 0), 0);
      const expense = monthSalaries.reduce((sum, s) => sum + (s.amount || 0), 0);
      
      monthlyData.push({
        name: monthNames[i-1],
        income: income,
        expense: expense
      });
    }

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalTeachers,
        totalStaff,
        totalIncome,
        totalExpenses,
        netProfit,
      },
      chartData: monthlyData
    });

  } catch (error) {
    console.error("Dashboard Stats Error:", error);
    res.status(500).json({ success: false, message: "Server error fetching dashboard stats" });
  }
};
