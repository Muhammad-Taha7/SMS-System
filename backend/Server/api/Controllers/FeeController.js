import FeeStructure from '../Models/FeeStructure.js';
import FeePayment from '../Models/FeePayment.js';
import Student from '../Models/Student.js';
import { deleteCloudinaryFile } from '../config/cloudinary.js';

// 1. Set/Update Fee Structure for a class
export const SetFeeStructure = async (req, res) => {
  try {
    const { className, baseFee, annualIncrement, effectiveYear } = req.body;

    if (!className || !baseFee || !effectiveYear) {
      return res.status(400).json({ success: false, message: 'Class name, base fee, and effective year are required.' });
    }

    const existing = await FeeStructure.findOne({ className });
    if (existing) {
      existing.baseFee = Number(baseFee);
      existing.annualIncrement = annualIncrement ? Number(annualIncrement) : 500;
      existing.effectiveYear = Number(effectiveYear);
      const updated = await existing.save();
      return res.status(200).json({ success: true, message: 'Fee structure updated!', data: updated });
    }

    const newFee = new FeeStructure({
      className,
      baseFee: Number(baseFee),
      annualIncrement: annualIncrement ? Number(annualIncrement) : 500,
      effectiveYear: Number(effectiveYear)
    });

    const saved = await newFee.save();
    res.status(201).json({ success: true, message: 'Fee structure created!', data: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to save fee structure.', error: error.message });
  }
};

// 2. Get All Fee Structures
export const GetAllFeeStructures = async (req, res) => {
  try {
    const structures = await FeeStructure.find().sort({ className: 1 });
    const currentYear = new Date().getFullYear();

    const data = structures.map(s => {
      const yearsDiff = Math.max(0, currentYear - s.effectiveYear);
      const currentFee = s.baseFee + (yearsDiff * s.annualIncrement);
      return {
        _id: s._id,
        className: s.className,
        baseFee: s.baseFee,
        annualIncrement: s.annualIncrement,
        effectiveYear: s.effectiveYear,
        currentFee,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt
      };
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve fee structures.', error: error.message });
  }
};

// 3. Get Fee for a Specific Class
export const GetFeeForClass = async (req, res) => {
  try {
    const { className } = req.params;
    const structure = await FeeStructure.findOne({ className });

    if (!structure) {
      return res.status(404).json({ success: false, message: 'No fee structure found for this class.' });
    }

    const currentYear = new Date().getFullYear();
    const yearsDiff = Math.max(0, currentYear - structure.effectiveYear);
    const currentFee = structure.baseFee + (yearsDiff * structure.annualIncrement);

    res.status(200).json({ success: true, data: { ...structure.toObject(), currentFee } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get fee.', error: error.message });
  }
};

// 4. Record a Fee Payment
export const RecordPayment = async (req, res) => {
  try {
    const { studentId, month, year, amount } = req.body;

    if (!studentId || !month || !year || !amount) {
      return res.status(400).json({ success: false, message: 'Student ID, month, year, and amount are required.' });
    }

    if (!req.files || !req.files['slipImage']) {
      return res.status(400).json({ success: false, message: 'Payment slip (saboot) is required to clear this payment.' });
    }

    const slipImagePath = req.files['slipImage'][0].path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');

    // Check if already paid
    const existing = await FeePayment.findOne({ studentId, month: Number(month), year: Number(year) });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Fee for this month is already recorded.' });
    }

    const payment = new FeePayment({
      studentId,
      month: Number(month),
      year: Number(year),
      amount: Number(amount),
      status: 'Paid',
      paidDate: new Date(),
      slipImage: slipImagePath
    });

    const saved = await payment.save();
    res.status(201).json({ success: true, message: 'Payment recorded!', data: saved });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Duplicate payment entry for this month.' });
    }
    res.status(500).json({ success: false, message: 'Failed to record payment.', error: error.message });
  }
};

// 5. Get Student Payments
export const GetStudentPayments = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { year } = req.query;

    let query = { studentId };
    if (year) query.year = Number(year);

    const payments = await FeePayment.find(query).sort({ year: 1, month: 1 });
    res.status(200).json({ success: true, data: payments });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to get payments.', error: error.message });
  }
};

// 6. Monthly Report — which students paid and which didn't
export const GetMonthlyReport = async (req, res) => {
  try {
    const { month, year, classFilter } = req.query;

    if (!month || !year) {
      return res.status(400).json({ success: false, message: 'Month and year are required.' });
    }

    let studentQuery = {}; // Removed status: 'Active' to include all students in the report
    if (classFilter && classFilter !== 'All') {
      studentQuery.className = classFilter;
    }

    const students = await Student.find(studentQuery).sort({ firstName: 1 });
    const paymentsForMonth = await FeePayment.find({ month: Number(month), year: Number(year) });
    const paymentsForYear = await FeePayment.find({ year: Number(year) });

    const paymentMap = {};
    paymentsForMonth.forEach(p => { paymentMap[p.studentId.toString()] = p; });

    const yearlyPaymentMap = {};
    paymentsForYear.forEach(p => {
       if (!yearlyPaymentMap[p.studentId.toString()]) yearlyPaymentMap[p.studentId.toString()] = [];
       yearlyPaymentMap[p.studentId.toString()].push(p.month);
    });

    // Get fee structures for computing amounts
    const feeStructures = await FeeStructure.find();
    const feeMap = {};
    const currentYear = new Date().getFullYear();
    feeStructures.forEach(fs => {
      const yearsDiff = Math.max(0, currentYear - fs.effectiveYear);
      feeMap[fs.className] = fs.baseFee + (yearsDiff * fs.annualIncrement);
    });

    const report = students.map(student => {
      const payment = paymentMap[student._id.toString()];
      const feeAmount = feeMap[student.className] || 0;
      
      const paidMonthsCount = (yearlyPaymentMap[student._id.toString()] || []).length;
      
      let activeMonthsCount = 12;
      const admissionDate = student.admissionDate || student.createdAt;
      if (admissionDate) {
        if (Number(year) < admissionDate.getFullYear()) {
          activeMonthsCount = 0;
        } else if (Number(year) === admissionDate.getFullYear()) {
          activeMonthsCount = 12 - admissionDate.getMonth();
        }
      }
      const pendingMonthsCount = Math.max(0, activeMonthsCount - paidMonthsCount);

      return {
        studentId: student._id,
        firstName: student.firstName,
        lastName: student.lastName,
        className: student.className,
        feeAmount,
        status: payment ? 'Paid' : 'Unpaid',
        paidDate: payment ? payment.paidDate : null,
        paidAmount: payment ? payment.amount : 0,
        slipImage: payment ? payment.slipImage : null,
        joiningDate: admissionDate,
        systemStatus: student.status || 'Active',
        totalMonthsPaid: paidMonthsCount,
        totalMonthsPending: pendingMonthsCount
      };
    });

    const totalStudents = report.length;
    const paidCount = report.filter(r => r.status === 'Paid').length;
    const unpaidCount = totalStudents - paidCount;
    const totalCollected = report.reduce((sum, r) => sum + r.paidAmount, 0);
    const totalPending = report.filter(r => r.status === 'Unpaid').reduce((sum, r) => sum + r.feeAmount, 0);

    res.status(200).json({
      success: true,
      data: report,
      summary: { totalStudents, paidCount, unpaidCount, totalCollected, totalPending }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to generate report.', error: error.message });
  }
};

// 7. Delete Payment
export const DeletePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const payment = await FeePayment.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found.' });
    }
    await deleteCloudinaryFile(payment.slipImage);
    await FeePayment.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Payment record deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Delete failed.', error: error.message });
  }
};
