import mongoose from 'mongoose';

const feePaymentSchema = new mongoose.Schema({
  studentId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Student', 
    required: [true, 'Student ID is required'] 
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

// Prevent duplicate payment for the same student/month/year
feePaymentSchema.index({ studentId: 1, month: 1, year: 1 }, { unique: true });

const FeePayment = mongoose.model('FeePayment', feePaymentSchema);
export default FeePayment;
