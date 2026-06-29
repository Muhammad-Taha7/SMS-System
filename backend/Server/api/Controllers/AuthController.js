import User from '../Models/User.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

// Ensure environment variables are active in this file context
dotenv.config();

// ✅ FIXED Robust Transporter Setup using standard Host/Port mechanism
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true, // Use SSL for port 465
  auth: {
    user: process.env.SYSTEM_EMAIL || 'tahadev37@gmail.com',
    pass: process.env.SYSTEM_APP_PASSWORD || 'rgmmnczmuuuebqcr'
  }
});

// @desc    Automatically seed default admin account
export const seedDefaultAdmin = async () => {
  try {
    await User.deleteOne({ username: 'taha' });
    const defaultAdmin = new User({
      username: 'taha',
      password: 'password.11'
    });
    await defaultAdmin.save();
    console.log('⚙️ Default Admin ("taha") seeded into MongoDB.');
  } catch (error) {
    console.error('Error seeding default admin:', error);
  }
};

// @desc    Auth admin & get token
// @route   POST /api/auth/login
export const loginUser = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ success: false, message: 'Please provide username and password' });
    }
    const user = await User.findOne({ username: username.toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || 'supersecretkey123', { expiresIn: '1d' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000
    });
    return res.status(200).json({ success: true, user: { id: user._id, username: user.username } });
  } catch (error) {
    console.error('Login error log:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// @desc    1 MINUTE OTP DISPATCH SYSTEM
// @route   POST /api/auth/forgot-password
export const forgotPasswordRequest = async (req, res) => {
  try {
    const user = await User.findOne({ username: 'taha' });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Admin profile data not found.' });
    }

    const generatedOTP = Math.floor(100000 + Math.random() * 900000).toString();

    // Set 1 minute expiration window
    user.otpCode = generatedOTP;
    user.otpExpiresAt = new Date(Date.now() + 60 * 1000); 
    await user.save();

   const senderEmail = process.env.SYSTEM_EMAIL || 'tahadev37@gmail.com';

const mailOptions = {
  from: `"EduSystem Security" <${senderEmail}>`,
  to: 'tahadev37@gmail.com', // Locked address
  subject: '🔒 Security Access Key (Valid for 1 Min)',
  html: `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 40px 10px;">
      <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 10px 15px -3px rgba(0, 0, 0, 0.1); border: 1px solid #e2e8f0;">
        
        <!-- Header Banner with Logo -->
        <div style="background: linear-gradient(135deg, #4f46e5 0%, #3730a3 100%); padding: 35px 20px; text-align: center;">
          <!-- Security Shield SVG Logo -->
          <div style="margin-bottom: 12px;">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style="display: inline-block;">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="#ffffff" opacity="0.2"/>
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M12 11V15" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="12" cy="8" r="1" fill="#ffffff"/>
            </svg>
          </div>
          <h2 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">EduSystem Security Core</h2>
          <p style="color: #c7d2fe; margin: 5px 0 0 0; font-size: 13px; font-weight: 500;">Developer Account Verification</p>
        </div>

        <!-- Body Content -->
        <div style="padding: 35px 30px; background: #ffffff;">
          <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.5; color: #475569; text-align: center;">
            A request was made to access your admin developer account. Please use the secure authorization key below to complete the verification.
          </p>
          
          <!-- OTP Box -->
          <div style="background: #f8fafc; border: 2px dashed #cbd5e1; padding: 20px; font-size: 32px; font-weight: 800; letter-spacing: 8px; text-align: center; border-radius: 12px; color: #1e1b4b; margin: 25px 0; font-family: 'Courier New', Courier, monospace;">
            ${generatedOTP}
          </div>
          
          <!-- Security Warning -->
          <div style="background: #fef2f2; border-radius: 8px; padding: 12px 16px; border-left: 4px solid #ef4444; margin-top: 30px;">
            <p style="margin: 0; color: #991b1b; font-size: 12px; font-weight: 600; line-height: 1.4; display: flex; align-items: center;">
              ⚠️ This security token is highly confidential and will automatically expire in exactly 1 minute. If you did not request this, please secure your credentials immediately.
            </p>
          </div>
        </div>

        <!-- Footer -->
        <div style="background: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #f1f5f9;">
          <p style="margin: 0; font-size: 11px; color: #94a3b8;">
            &copy; ${new Date().getFullYear()} EduSystem Corp. All rights reserved. <br>
            Automated system message. Please do not reply to this email.
          </p>
        </div>

      </div>
    </div>
  `
};

    await transporter.sendMail(mailOptions);
    return res.status(200).json({ success: true, message: 'Secure OTP dispatched successfully!' });

  } catch (error) {
    console.error('CRITICAL Nodemailer Engine Error:', error); // Prints exact error in console
    return res.status(500).json({ success: false, message: 'Mail delivery failure. Check server console configurations.' });
  }
};

// @desc    MATCH OTP AND OVERWRITE NEW PASSWORD
// @route   POST /api/auth/verify-otp
export const verifyOTPAndReset = async (req, res) => {
  try {
    const { otp, newPassword } = req.body;

    const user = await User.findOne({ username: 'taha' });
    if (!user || !user.otpCode) {
      return res.status(400).json({ success: false, message: 'No active OTP verification process found.' });
    }

    if (new Date() > user.otpExpiresAt) {
      user.otpCode = null;
      user.otpExpiresAt = null;
      await user.save();
      return res.status(400).json({ success: false, message: 'OTP token key has expired! (1 Min limit exceeded).' });
    }

    if (otp !== user.otpCode) {
      return res.status(400).json({ success: false, message: 'Invalid safety verification key.' });
    }

    user.password = newPassword;
    user.otpCode = null;
    user.otpExpiresAt = null;
    await user.save();

    return res.status(200).json({ success: true, message: 'Password updated successfully!' });

  } catch (error) {
    console.error('Verification error log:', error);
    return res.status(500).json({ success: false, message: 'Internal Server execution error.' });
  }
};

// manually change password context 
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Incorrect current password' });
    }
    user.password = newPassword;
    await user.save();
    return res.status(200).json({ success: true, message: 'Password updated successfully!' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

export const checkAuth = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }
    return res.status(200).json({ success: true, user: { id: req.user._id, username: req.user.username } });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

export const logoutUser = async (req, res) => {
  res.cookie('token', '', { httpOnly: true, expires: new Date(0) });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
};