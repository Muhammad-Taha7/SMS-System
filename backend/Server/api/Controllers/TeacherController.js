import Teacher from '../Models/Teacher.js';
import { deleteCloudinaryFile } from '../config/cloudinary.js';

// @desc    Add a new teacher
export const addTeacher = async (req, res) => {
  try {
    // ✅ ADDED: status field extracted from request body
    const { name, email, phone, address, qualification, experience, subjects, salary, status } = req.body;
    const cvFile = req.files && req.files['cv'] ? req.files['cv'][0] : null;
    const profilePicFile = req.files && req.files['profilePicture'] ? req.files['profilePicture'][0] : null;

    if (!name || !email || !phone || !address || !qualification || !experience || !subjects || !salary) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const existingTeacher = await Teacher.findOne({ email });
    if (existingTeacher) {
      return res.status(400).json({ success: false, message: 'Teacher already exists' });
    }

    const cvUrl = cvFile ? cvFile.path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/') : '';
    const profilePictureUrl = profilePicFile ? profilePicFile.path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/') : '';

    const newTeacher = new Teacher({
      name, email, phone, address, qualification, experience, subjects,
      salary: Number(salary), cvUrl, profilePictureUrl,
      status: status || 'Active' // ✅ ADDED: status saved to database
    });

    await newTeacher.save();
    return res.status(201).json({ success: true, message: 'Teacher added successfully', teacher: newTeacher });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Get all teachers
export const getTeachers = async (req, res) => {
  try {
    const teachers = await Teacher.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, teachers });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

// @desc    Update Teacher
export const updateTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    // ✅ ADDED: status field extracted for update
    const { name, email, phone, address, qualification, experience, subjects, salary, status } = req.body;

    let teacher = await Teacher.findById(id);
    if (!teacher) {
      return res.status(404).json({ success: false, message: 'Teacher not found' });
    }

    const cvFile = req.files && req.files['cv'] ? req.files['cv'][0] : null;
    const profilePicFile = req.files && req.files['profilePicture'] ? req.files['profilePicture'][0] : null;

    const updateData = {
      name, email, phone, address, qualification, experience, subjects,
      salary: salary ? Number(salary) : teacher.salary,
      status: status || teacher.status // ✅ ADDED: status added to update layer
    };

    if (profilePicFile) {
      await deleteCloudinaryFile(teacher.profilePictureUrl);
      updateData.profilePictureUrl = profilePicFile.path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');
    }

    if (cvFile) {
      await deleteCloudinaryFile(teacher.cvUrl);
      updateData.cvUrl = cvFile.path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');
    }

    const updatedTeacher = await Teacher.findByIdAndUpdate(id, updateData, { new: true });

    return res.status(200).json({ success: true, message: 'Teacher updated successfully', teacher: updatedTeacher });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error during update' });
  }
};

// @desc    Delete Teacher
export const deleteTeacher = async (req, res) => {
  try {
    const { id } = req.params;
    const teacher = await Teacher.findById(id);
    if (!teacher) return res.status(404).json({ success: false, message: 'Teacher not found' });

    await deleteCloudinaryFile(teacher.profilePictureUrl);
    await deleteCloudinaryFile(teacher.cvUrl);
    await Teacher.findByIdAndDelete(id);

    return res.status(200).json({ success: true, message: 'Teacher deleted successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Server error during delete' });
  }
};