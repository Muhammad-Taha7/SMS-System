import express from 'express';
import { uploadCloudinary } from '../config/cloudinary.js';
import { 
  CreateAdmission, 
  GetStudents, 
  UpdateStudentStatus, 
  UpdateStudent, 
  DeleteStudent 
} from '../Controllers/StudentControllers.js'; 

const router = express.Router();

const middleFiles = uploadCloudinary.fields([
  { name: 'studentImage', maxCount: 1 }, 
  { name: 'guardianImage', maxCount: 1 }
]);

router.post('/admission', middleFiles, CreateAdmission);
router.get('/', GetStudents);
router.patch('/:id/status', UpdateStudentStatus); 
router.put('/:id', middleFiles, UpdateStudent);     
router.delete('/:id', DeleteStudent);  

export default router;