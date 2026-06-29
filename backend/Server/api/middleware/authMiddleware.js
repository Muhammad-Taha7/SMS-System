import jwt from 'jsonwebtoken';
import User from '../Models/User.js';

export const protectRoute = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      return res.status(401).json({ success: false, message: 'Not authorized, no token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    next();
  } catch (error) {
    console.error('Not authorized, token failed');
    return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
  }
};
