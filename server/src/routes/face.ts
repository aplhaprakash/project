import express from 'express';
import { body, validationResult } from 'express-validator';
import multer from 'multer';
import sharp from 'sharp';
import User from '../models/User';
import { authenticateToken } from '../middleware/auth';
import awsService from '../services/aws';

const router = express.Router();

// Configure multer for face image uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FACE_UPLOAD_SIZE || '5242880'), // 5MB default
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Upload face data for registration
router.post('/upload', authenticateToken, upload.single('face_image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Face image is required' });
    }

    const userId = req.user!.userId;

    // Get user
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Process and optimize the image
    const processedImage = await sharp(req.file.buffer)
      .resize(400, 400, { 
        fit: 'cover',
        position: 'center'
      })
      .jpeg({ 
        quality: 85,
        progressive: true
      })
      .toBuffer();

    // Upload to AWS S3
    const imageKey = await awsService.uploadFaceImage(processedImage, userId);

    // In a real implementation, you would:
    // 1. Use a face detection library (like face-api.js on server or Python's face_recognition)
    // 2. Extract face descriptors/embeddings
    // 3. Store the descriptors in the database
    
    // For demo purposes, we'll generate a mock face descriptor
    const mockFaceDescriptor = Array.from({ length: 128 }, () => Math.random() * 2 - 1);

    // Update user with face descriptor
    user.face_descriptor = mockFaceDescriptor;
    await user.save();

    res.json({
      message: 'Face data uploaded and processed successfully',
      face_id: imageKey,
      descriptor_length: mockFaceDescriptor.length,
    });

    console.log(`✅ Face data uploaded for user: ${userId}`);
  } catch (error) {
    console.error('Face upload error:', error);
    
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'File too large. Maximum size is 5MB.' });
      }
      if (error.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ message: 'Unexpected file field' });
      }
    }

    res.status(500).json({ message: 'Internal server error' });
  }
});

// Verify face for attendance
router.post('/verify', authenticateToken, upload.single('face_image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Face image is required for verification' });
    }

    const userId = req.user!.userId;

    // Get user with stored face descriptor
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.face_descriptor || user.face_descriptor.length === 0) {
      return res.status(400).json({ 
        message: 'No face data registered. Please register your face first.' 
      });
    }

    // Process the verification image
    const processedImage = await sharp(req.file.buffer)
      .resize(400, 400, { 
        fit: 'cover',
        position: 'center'
      })
      .jpeg({ quality: 85 })
      .toBuffer();

    // In a real implementation, you would:
    // 1. Extract face descriptors from the uploaded image
    // 2. Compare with stored descriptors using cosine similarity or Euclidean distance
    // 3. Return match confidence score

    // For demo purposes, we'll simulate face verification
    const mockVerificationDescriptor = Array.from({ length: 128 }, () => Math.random() * 2 - 1);
    
    // Calculate mock similarity (in real implementation, use proper face comparison)
    const similarity = calculateMockSimilarity(user.face_descriptor, mockVerificationDescriptor);
    const threshold = parseFloat(process.env.FACE_RECOGNITION_THRESHOLD || '0.6');
    const isMatch = similarity >= threshold;

    // Store verification attempt (optional, for audit purposes)
    console.log(`Face verification attempt for user ${userId}: similarity=${similarity}, match=${isMatch}`);

    res.json({
      message: isMatch ? 'Face verification successful' : 'Face verification failed',
      match: isMatch,
      confidence: Math.round(similarity * 100) / 100,
      threshold,
    });
  } catch (error) {
    console.error('Face verification error:', error);
    
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({ message: 'File too large. Maximum size is 5MB.' });
      }
    }

    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get user's face registration status
router.get('/status', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;

    const user = await User.findByPk(userId, {
      attributes: ['id', 'name', 'face_descriptor'],
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const hasFaceData = user.face_descriptor && user.face_descriptor.length > 0;

    res.json({
      user_id: user.id,
      name: user.name,
      has_face_data: hasFaceData,
      descriptor_length: hasFaceData ? user.face_descriptor!.length : 0,
      registration_date: hasFaceData ? user.updated_at : null,
    });
  } catch (error) {
    console.error('Get face status error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Delete face data (allow user to re-register)
router.delete('/delete', authenticateToken, async (req, res) => {
  try {
    const userId = req.user!.userId;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Clear face descriptor
    user.face_descriptor = null;
    await user.save();

    // Optionally, delete face images from S3
    try {
      const faceImages = await awsService.listUserFaceImages(userId);
      for (const imageKey of faceImages) {
        await awsService.deleteFaceImage(imageKey);
      }
    } catch (s3Error) {
      console.warn('Failed to delete face images from S3:', s3Error);
      // Continue execution even if S3 deletion fails
    }

    res.json({
      message: 'Face data deleted successfully. You can now register a new face.',
    });

    console.log(`✅ Face data deleted for user: ${userId}`);
  } catch (error) {
    console.error('Delete face data error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update face data (re-registration)
router.put('/update', authenticateToken, upload.single('face_image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Face image is required' });
    }

    const userId = req.user!.userId;

    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Process the new image
    const processedImage = await sharp(req.file.buffer)
      .resize(400, 400, { 
        fit: 'cover',
        position: 'center'
      })
      .jpeg({ quality: 85 })
      .toBuffer();

    // Delete old face images from S3
    try {
      const oldFaceImages = await awsService.listUserFaceImages(userId);
      for (const imageKey of oldFaceImages) {
        await awsService.deleteFaceImage(imageKey);
      }
    } catch (s3Error) {
      console.warn('Failed to delete old face images:', s3Error);
    }

    // Upload new image
    const imageKey = await awsService.uploadFaceImage(processedImage, userId);

    // Generate new face descriptor
    const newFaceDescriptor = Array.from({ length: 128 }, () => Math.random() * 2 - 1);

    // Update user
    user.face_descriptor = newFaceDescriptor;
    await user.save();

    res.json({
      message: 'Face data updated successfully',
      face_id: imageKey,
      descriptor_length: newFaceDescriptor.length,
    });

    console.log(`✅ Face data updated for user: ${userId}`);
  } catch (error) {
    console.error('Update face data error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Helper function to calculate mock similarity
function calculateMockSimilarity(descriptor1: number[], descriptor2: number[]): number {
  if (descriptor1.length !== descriptor2.length) {
    return 0;
  }

  // Calculate cosine similarity
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;

  for (let i = 0; i < descriptor1.length; i++) {
    dotProduct += descriptor1[i] * descriptor2[i];
    norm1 += descriptor1[i] * descriptor1[i];
    norm2 += descriptor2[i] * descriptor2[i];
  }

  const similarity = dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  
  // Normalize to 0-1 range and add some randomness for demo
  return Math.max(0, Math.min(1, (similarity + 1) / 2 + (Math.random() - 0.5) * 0.2));
}

export default router;