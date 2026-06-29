import mongoose from 'mongoose';

const feeStructureSchema = new mongoose.Schema({
  className: { 
    type: String, 
    required: [true, 'Class name is required'], 
    unique: true, 
    trim: true 
  },
  baseFee: { 
    type: Number, 
    required: [true, 'Base fee is required'] 
  },
  annualIncrement: { 
    type: Number, 
    default: 500 
  },
  effectiveYear: { 
    type: Number, 
    required: [true, 'Effective year is required'] 
  }
}, { timestamps: true });

// Virtual to compute current year fee
feeStructureSchema.methods.getCurrentFee = function() {
  const currentYear = new Date().getFullYear();
  const yearsDiff = Math.max(0, currentYear - this.effectiveYear);
  return this.baseFee + (yearsDiff * this.annualIncrement);
};

const FeeStructure = mongoose.model('FeeStructure', feeStructureSchema);
export default FeeStructure;
