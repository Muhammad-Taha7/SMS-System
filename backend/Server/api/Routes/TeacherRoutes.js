import express from 'express';
import { uploadCloudinary } from '../config/cloudinary.js';
import { addTeacher, getTeachers, updateTeacher, deleteTeacher } from '../Controllers/TeacherController.js';
import { protectRoute } from '../middleware/authMiddleware.js';

const router = express.Router();

const middleFiles = uploadCloudinary.fields([{ name: 'cv', maxCount: 1 }, { name: 'profilePicture', maxCount: 1 }]);

// Base Routes
router.post('/', protectRoute, middleFiles, addTeacher);
router.get('/', protectRoute, getTeachers);

// ✅ NEW: Individual Action Routes
router.put('/:id', protectRoute, middleFiles, updateTeacher);
router.delete('/:id', protectRoute, deleteTeacher);

export default router;