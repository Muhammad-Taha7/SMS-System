import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
dotenv.config();

const useCloudinary = process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;

let storage;

if (useCloudinary) {
  // Cloudinary config
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });

  // Create storage engine for generic uploads
  storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: async (req, file) => {
      let folderName = 'student-management';
      if (file.fieldname === 'profilePicture' || file.fieldname === 'studentImage' || file.fieldname === 'guardianImage' || file.fieldname === 'staffImage') {
        folderName += '/profiles';
      } else if (file.fieldname === 'cv') {
        folderName += '/cv';
      } else if (file.fieldname === 'slipImage') {
        folderName += '/slips';
      } else {
        folderName += '/others';
      }
      
      return {
        folder: folderName,
        public_id: `${Date.now()}-${file.originalname.split('.')[0]}`,
        resource_type: 'auto', 
      };
    },
  });
} else {
  // Local storage fallback
  storage = multer.diskStorage({
    destination: (req, file, cb) => {
      let folderName = 'uploads/';
      if (file.fieldname === 'profilePicture' || file.fieldname === 'studentImage' || file.fieldname === 'guardianImage' || file.fieldname === 'staffImage') {
        folderName += 'profiles/';
      } else if (file.fieldname === 'cv') {
        folderName += 'cv/';
      } else if (file.fieldname === 'slipImage') {
        folderName += 'slips/';
      } else {
        folderName += 'others/';
      }
      fs.mkdirSync(folderName, { recursive: true });
      cb(null, folderName);
    },
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    }
  });
}

export const uploadCloudinary = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }
});

export const deleteCloudinaryFile = async (fileUrl) => {
  if (!fileUrl) return;
  if (useCloudinary) {
    try {
      const parts = fileUrl.split('/');
      const folderPath = parts.slice(parts.indexOf('student-management')).join('/');
      const publicId = folderPath.split('.')[0]; 
      if (publicId) {
        await cloudinary.uploader.destroy(publicId);
      }
    } catch (error) {
      console.error("Cloudinary delete error:", error);
    }
  } else {
    // Local fallback delete
    try {
      const localPath = path.resolve(fileUrl);
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
    } catch (error) {
      console.error("Local delete error:", error);
    }
  }
};
