import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  dob: { type: Date, required: true },
  gender: { type: String, required: true, enum: ['male', 'female', 'other'] },
  cnicBForm: { type: String, required: true, trim: true }, 
  className: { type: String, required: true, trim: true }, 
  address: { type: String, required: true, trim: true }, 
  guardianName: { type: String, required: true, trim: true },
  relation: { type: String, required: true, trim: true },
  guardianPhone: { type: String, required: true, trim: true },
  admissionDate: { type: Date, required: true },
  previousSchool: { type: String, default: '', trim: true },
  status: { type: String, required: true, enum: ['Active', 'Leave'], default: 'Active' },
  // Apne Schema ke andar yeh dono lines add karein:
studentImage: { type: String },
guardianImage: { type: String },
}, { 
  timestamps: true 
});

const Student = mongoose.model('Student', studentSchema);
export default Student;