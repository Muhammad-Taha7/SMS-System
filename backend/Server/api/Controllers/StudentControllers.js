import Student from '../Models/Student.js'; 
import { deleteCloudinaryFile } from '../config/cloudinary.js';

// 1. Admission Save Execution
export const CreateAdmission = async (req, res) => {
  try {
    const { 
      firstName, lastName, dob, gender, cnicBForm, className,
      address, guardianName, relation, guardianPhone, admissionDate, previousSchool 
    } = req.body;

    if (!firstName || !lastName || !dob || !gender || !cnicBForm || !className || !address || !guardianName || !relation || !guardianPhone || !admissionDate) {
      return res.status(400).json({ success: false, message: 'Please fill all required fields.' });
    }

    let studentImagePath = "";
    let guardianImagePath = "";

    if (req.files) {
      if (req.files['studentImage']) {
        studentImagePath = req.files['studentImage'][0].path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');
      }
      if (req.files['guardianImage']) {
        guardianImagePath = req.files['guardianImage'][0].path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');
      }
    }

    const newStudent = new Student({
      firstName, lastName, dob, gender, cnicBForm, className,
      address, guardianName, relation, guardianPhone, admissionDate, previousSchool,
      studentImage: studentImagePath,
      guardianImage: guardianImagePath,
      status: 'Active'
    });

    const savedStudent = await newStudent.save();
    res.status(201).json({ success: true, message: 'Student registered successfully!', data: savedStudent });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to register student.', error: error.message });
  }
};

// 2. Fetch Students
export const GetStudents = async (req, res) => {
  try {
    const { classFilter } = req.query;
    let query = {};
    
    if (classFilter && classFilter !== 'All') {
      query.className = classFilter;
    }

    const students = await Student.find(query).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: students.length, data: students });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve students.', error: error.message });
  }
};

// 3. Status Switcher
export const UpdateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Active', 'Leave'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const updatedStudent = await Student.findByIdAndUpdate(id, { status }, { new: true });
    res.status(200).json({ success: true, message: 'Student status updated successfully!', data: updatedStudent });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update status.', error: error.message });
  }
};

// 4. Update Student Details
export const UpdateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);
    if (!student) return res.status(404).json({ success: false, message: 'Student record not found.' });
    
    let updateData = { ...req.body };

    if (req.files) {
      if (req.files['studentImage']) {
        await deleteCloudinaryFile(student.studentImage);
        updateData.studentImage = req.files['studentImage'][0].path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');
      }
      if (req.files['guardianImage']) {
        await deleteCloudinaryFile(student.guardianImage);
        updateData.guardianImage = req.files['guardianImage'][0].path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');
      }
    }

    const updatedStudent = await Student.findByIdAndUpdate(id, { $set: updateData }, { new: true });
    if (!updatedStudent) {
      return res.status(404).json({ success: false, message: 'Student record not found.' });
    }
    res.status(200).json({ success: true, message: 'Student records updated!', data: updatedStudent });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Update failed.', error: error.message });
  }
};

// 5. Delete Student
export const DeleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ success: false, message: 'Student not found.' });
    }
    await deleteCloudinaryFile(student.studentImage);
    await deleteCloudinaryFile(student.guardianImage);
    
    await Student.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Delete failed.', error: error.message });
  }
};