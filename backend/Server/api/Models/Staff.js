import mongoose from 'mongoose';

const staffSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true },
  cnic: { type: String, required: [true, 'CNIC is required'], trim: true },
  phone: { type: String, required: [true, 'Phone is required'], trim: true },
  address: { type: String, required: [true, 'Address is required'], trim: true },
  role: { 
    type: String, 
    required: [true, 'Role is required'], 
    enum: ['Sweeper', 'Security', 'Peon', 'Gardener', 'Cook', 'Driver', 'Other'] 
  },
  salary: { type: Number, required: [true, 'Salary is required'] },
  joiningDate: { type: Date, required: [true, 'Joining date is required'] },
  status: { 
    type: String, 
    enum: ['Active', 'On Leave', 'Terminated'], 
    default: 'Active' 
  },
  image: { type: String, default: '' }
}, { timestamps: true });

const Staff = mongoose.model('Staff', staffSchema);
export default Staff;
