import express from 'express';
import { uploadCloudinary } from '../config/cloudinary.js';
import { CreateStaff, GetAllStaff, UpdateStaff, UpdateStaffStatus, DeleteStaff } from '../Controllers/StaffController.js';

const router = express.Router();

const middleFile = uploadCloudinary.fields([{ name: 'staffImage', maxCount: 1 }]);

router.post('/', middleFile, CreateStaff);
router.get('/', GetAllStaff);
router.put('/:id', middleFile, UpdateStaff);
router.patch('/:id/status', UpdateStaffStatus);
router.delete('/:id', DeleteStaff);

export default router;
