import SalaryPayment from '../Models/SalaryPayment.js';
import Teacher from '../Models/Teacher.js';
import Staff from '../Models/Staff.js';
import { deleteCloudinaryFile } from '../config/cloudinary.js';

// 1. Record a Salary Payment
export const RecordPayment = async (req, res) => {
  try {
    const { employeeId, employeeModel, month, year, amount } = req.body;

    if (!employeeId || !employeeModel || !month || !year || !amount) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    if (!req.files || !req.files['slipImage']) {
      return res.status(400).json({ success: false, message: 'Payment slip (saboot) is required to clear this payment.' });
    }

    const slipImagePath = req.files['slipImage'][0].path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');

    // Check if already paid
    const existing = await SalaryPayment.findOne({ employeeId, month: Number(month), year: Number(year) });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Salary for this month is already recorded.' });
    }

    const payment = new SalaryPayment({
      employeeId,
      employeeModel,
      month: Number(month),
      year: Number(year),
      amount: Number(amount),
      status: 'Paid',
      paidDate: new Date(),
      slipImage: slipImagePath
    });

    const saved = await payment.save();
    res.status(201).json({ success: true, message: 'Salary payment recorded!', data: saved });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Duplicate payment entry for this month.' });
    }
    res.status(500).json({ success: false, message: 'Failed to record payment.', error: error.message });
  }
};

// 2. Get Employee Payments
export const GetEmployeePayments = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { year } = req.query;

    let query = { employeeId };
    if (year) query.year = Number(year);

    const payments = await SalaryPayment.find(query).sort({ year: 1, month: 1 });
    res.status(200).json({ success: true, data: payments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get payments.', error: error.message });
  }
};

// 3. Monthly Report — which employees paid and which didn't
export const GetMonthlyReport = async (req, res) => {
  try {
    const { month, year, type } = req.query;

    if (!month || !year || !type) {
      return res.status(400).json({ success: false, message: 'Month, year, and type (Teacher/Staff) are required.' });
    }

    let employees = [];
    if (type === 'Teacher') {
      employees = await Teacher.find().sort({ name: 1 });
    } else if (type === 'Staff') {
      employees = await Staff.find().sort({ name: 1 });
    } else {
      return res.status(400).json({ success: false, message: 'Invalid employee type.' });
    }

    const paymentsForMonth = await SalaryPayment.find({ 
      employeeModel: type,
      month: Number(month), 
      year: Number(year) 
    });
    
    const paymentsForYear = await SalaryPayment.find({
      employeeModel: type,
      year: Number(year)
    });

    const paymentMap = {};
    paymentsForMonth.forEach(p => { paymentMap[p.employeeId.toString()] = p; });

    const yearlyPaymentMap = {};
    paymentsForYear.forEach(p => {
       if (!yearlyPaymentMap[p.employeeId.toString()]) yearlyPaymentMap[p.employeeId.toString()] = [];
       yearlyPaymentMap[p.employeeId.toString()].push(p.month);
    });

    const report = employees.map(emp => {
      const payment = paymentMap[emp._id.toString()];
      
      const paidMonthsCount = (yearlyPaymentMap[emp._id.toString()] || []).length;
      
      let activeMonthsCount = 12;
      const joiningDate = emp.joiningDate || emp.createdAt;
      if (joiningDate) {
        if (Number(year) < joiningDate.getFullYear()) {
          activeMonthsCount = 0;
        } else if (Number(year) === joiningDate.getFullYear()) {
          activeMonthsCount = 12 - joiningDate.getMonth();
        }
      }
      const pendingMonthsCount = Math.max(0, activeMonthsCount - paidMonthsCount);

      return {
        employeeId: emp._id,
        name: emp.name,
        role: type === 'Teacher' ? 'Teacher' : emp.role,
        salaryAmount: emp.salary,
        status: payment ? 'Paid' : 'Unpaid',
        paidDate: payment ? payment.paidDate : null,
        paidAmount: payment ? payment.amount : 0,
        slipImage: payment ? payment.slipImage : null,
        joiningDate: joiningDate,
        systemStatus: emp.status || 'Active',
        totalMonthsPaid: paidMonthsCount,
        totalMonthsPending: pendingMonthsCount
      };
    });

    const totalEmployees = report.length;
    const paidCount = report.filter(r => r.status === 'Paid').length;
    const unpaidCount = totalEmployees - paidCount;
    const totalPaid = report.reduce((sum, r) => sum + r.paidAmount, 0);
    const totalPending = report.filter(r => r.status === 'Unpaid').reduce((sum, r) => sum + r.salaryAmount, 0);

    res.status(200).json({
      success: true,
      data: report,
      summary: { totalEmployees, paidCount, unpaidCount, totalPaid, totalPending }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to generate report.', error: error.message });
  }
};

// 4. Delete Payment
export const DeletePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const payment = await SalaryPayment.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }
    await deleteCloudinaryFile(payment.slipImage);
    await SalaryPayment.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Payment record deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Delete failed.', error: error.message });
  }
};
