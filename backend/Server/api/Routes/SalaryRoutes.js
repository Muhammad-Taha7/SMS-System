import express from 'express';
import { uploadCloudinary } from '../config/cloudinary.js';
import { 
  RecordPayment, 
  GetEmployeePayments, 
  GetMonthlyReport, 
  DeletePayment 
} from '../Controllers/SalaryController.js';

const router = express.Router();

const slipUpload = uploadCloudinary.fields([{ name: 'slipImage', maxCount: 1 }]);

router.post('/payment', slipUpload, RecordPayment);
router.get('/payment/:employeeId', GetEmployeePayments);
router.get('/report', GetMonthlyReport);
router.delete('/payment/:id', DeletePayment);

export default router;
