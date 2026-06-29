import mongoose from 'mongoose';

const TeacherSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true
  },
  phone: {
    type: String,
    required: [true, 'Phone number is required']
  },
  address: {
    type: String,
    required: [true, 'Address is required']
  },
  qualification: {
    type: String,
    required: [true, 'Qualification is required']
  },
  experience: {
    type: String,
    required: [true, 'Experience is required']
  },
  subjects: {
    type: String,
    required: [true, 'Subjects are required']
  },
  salary: {
    type: Number,
    required: [true, 'Salary is required']
  },
  cvUrl: {
    type: String,
    required: false
  },
  profilePictureUrl: {
    type: String,
    required: false
  },
status: {
  type: String,
  enum: ['Active', 'On Leave'],
  default: 'Active'
}
}, { timestamps: true });

export default mongoose.model('Teacher', TeacherSchema);
