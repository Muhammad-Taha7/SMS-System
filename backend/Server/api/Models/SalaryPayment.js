import mongoose from 'mongoose';

const salaryPaymentSchema = new mongoose.Schema({
  employeeId: { 
    type: mongoose.Schema.Types.ObjectId, 
    required: [true, 'Employee ID is required'],
    refPath: 'employeeModel'
  },
  employeeModel: {
    type: String,
    required: true,
    enum: ['Teacher', 'Staff']
  },
  month: { 
    type: Number, 
    required: [true, 'Month is required'], 
    min: 1, 
    max: 12 
  },
  year: { 
    type: Number, 
    required: [true, 'Year is required'] 
  },
  amount: { 
    type: Number, 
    required: [true, 'Amount is required'] 
  },
  slipImage: {
    type: String,
    required: [true, 'Payment slip is required']
  },
  paidDate: { 
    type: Date, 
    default: Date.now 
  },
  status: { 
    type: String, 
    enum: ['Paid', 'Unpaid'], 
    default: 'Paid' 
  }
}, { timestamps: true });

// Prevent duplicate salary payment for the same employee/month/year
salaryPaymentSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });

const SalaryPayment = mongoose.model('SalaryPayment', salaryPaymentSchema);
export default SalaryPayment;
