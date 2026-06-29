import express from 'express';
import { uploadCloudinary } from '../config/cloudinary.js';
import { 
  SetFeeStructure, 
  GetAllFeeStructures, 
  GetFeeForClass, 
  RecordPayment, 
  GetStudentPayments, 
  GetMonthlyReport,
  DeletePayment 
} from '../Controllers/FeeController.js';

const router = express.Router();

const middleFile = uploadCloudinary.fields([{ name: 'slipImage', maxCount: 1 }]);

router.post('/structure', SetFeeStructure);
router.get('/structure', GetAllFeeStructures);
router.get('/structure/:className', GetFeeForClass);

router.post('/payment', middleFile, RecordPayment);
router.get('/payment/:studentId', GetStudentPayments);
router.get('/report', GetMonthlyReport);
router.delete('/payment/:id', DeletePayment);

export default router;
