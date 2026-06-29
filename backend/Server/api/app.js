import server from "./server.js"; 
import { configDotenv } from "dotenv";
import express from 'express';
import zod from 'zod';
import path from 'path';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { fileURLToPath } from "url";
import { ConnectionDB } from './config/db.js';
import authRoutes from './Routes/AuthRoutes.js'; 
import teacherRoutes from './Routes/TeacherRoutes.js';
import studentRoutes from './Routes/StudentRoutes.js'; 
import staffRoutes from './Routes/StaffRoutes.js';
import feeRoutes from './Routes/FeeRoutes.js';
import salaryRoutes from './Routes/SalaryRoutes.js';
import dashboardRoutes from './Routes/DashboardRoutes.js';
import { seedDefaultAdmin } from './Controllers/AuthController.js';

configDotenv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middlewares
server.use(cors({
  origin: (origin, callback) => callback(null, true), 
  credentials: true                
}));
server.use(express.json());        
server.use(cookieParser());        

// Static file serving (Fallback if Cloudinary is not used)
server.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Port validation with Zod
const portSchema = zod.object({
    PORT: zod.coerce.number().optional().default(3000)
});
const env = portSchema.parse(process.env);
const port = env.PORT;

// DB connection & Auto Seeding
ConnectionDB().then(() => {
  seedDefaultAdmin();
});

// Base Route
server.get('/', (req, res) => {
    res.send('Homepage');
});

// API Routes
server.use('/api/auth', authRoutes);
server.use('/api/teachers', teacherRoutes);
server.use('/api/students', studentRoutes); 
server.use('/api/staff', staffRoutes);
server.use('/api/fees', feeRoutes);
server.use('/api/salary', salaryRoutes);
server.use('/api/dashboard', dashboardRoutes);

// Catch-all 404
server.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, 'Public', '404.html'));
});

if (process.env.VERCEL !== '1') {
    server.listen(port, () => {
        console.log(`🚀 Server is running perfectly on port ${port}`);
    });
}

export default server;