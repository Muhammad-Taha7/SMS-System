import Staff from '../Models/Staff.js';
import { deleteCloudinaryFile } from '../config/cloudinary.js';

// 1. Create Staff Member
export const CreateStaff = async (req, res) => {
  try {
    const { name, cnic, phone, address, role, salary, joiningDate, status } = req.body;

    if (!name || !cnic || !phone || !address || !role || !salary || !joiningDate) {
      return res.status(400).json({ success: false, message: 'All required fields must be filled.' });
    }

    const validRoles = ['Sweeper', 'Security', 'Peon', 'Gardener', 'Cook', 'Driver', 'Other'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid staff role.' });
    }

    let imagePath = '';
    if (req.files && req.files['staffImage']) {
      imagePath = req.files['staffImage'][0].path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');
    }

    const newStaff = new Staff({
      name, cnic, phone, address, role,
      salary: Number(salary),
      joiningDate,
      status: status || 'Active',
      image: imagePath
    });

    const saved = await newStaff.save();
    res.status(201).json({ success: true, message: 'Staff member added successfully!', data: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to add staff member.', error: error.message });
  }
};

// 2. Get All Staff
export const GetAllStaff = async (req, res) => {
  try {
    const { role } = req.query;
    let query = {};
    if (role && role !== 'All') {
      query.role = role;
    }

    const staff = await Staff.find(query).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: staff.length, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to retrieve staff.', error: error.message });
  }
};

// 3. Update Staff
export const UpdateStaff = async (req, res) => {
  try {
    const { id } = req.params;
    let updateData = { ...req.body };
    const staff = await Staff.findById(id);
    if (!staff) return res.status(404).json({ success: false, message: 'Staff member not found.' });

    if (updateData.salary) updateData.salary = Number(updateData.salary);

    if (req.files && req.files['staffImage']) {
      await deleteCloudinaryFile(staff.image);
      updateData.image = req.files['staffImage'][0].path.replace(/\\\\/g, '/').replace(/^uploads[\\\\\/]?/, '/uploads/');
    }

    const updated = await Staff.findByIdAndUpdate(id, { $set: updateData }, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Staff member not found.' });
    }
    res.status(200).json({ success: true, message: 'Staff updated successfully!', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Update failed.', error: error.message });
  }
};

// 4. Update Staff Status
export const UpdateStaffStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['Active', 'On Leave', 'Terminated'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' });
    }

    const updated = await Staff.findByIdAndUpdate(id, { status }, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Staff member not found.' });
    }
    res.status(200).json({ success: true, message: 'Status updated!', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Status update failed.', error: error.message });
  }
};

// 5. Delete Staff
export const DeleteStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const staff = await Staff.findById(id);
    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found.' });
    }
    await deleteCloudinaryFile(staff.image);
    await Staff.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: 'Staff member deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Delete failed.', error: error.message });
  }
};
