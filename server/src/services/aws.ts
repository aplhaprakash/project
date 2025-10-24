import AWS from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import sharp from 'sharp';
import dotenv from 'dotenv';

dotenv.config();

class AWSService {
  private s3: AWS.S3;
  private bucketName: string;

  constructor() {
    AWS.config.update({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'us-east-1',
    });

    this.s3 = new AWS.S3();
    this.bucketName = process.env.AWS_S3_BUCKET || 'attendance-face-data';
  }

  async uploadFaceImage(imageBuffer: Buffer, userId: string): Promise<string> {
    try {
      // Optimize image using Sharp
      const optimizedImage = await sharp(imageBuffer)
        .resize(400, 400, { fit: 'cover' })
        .jpeg({ quality: 85 })
        .toBuffer();

      const key = `faces/${userId}/${uuidv4()}.jpg`;
      
      const uploadParams: AWS.S3.PutObjectRequest = {
        Bucket: this.bucketName,
        Key: key,
        Body: optimizedImage,
        ContentType: 'image/jpeg',
        ACL: 'private',
        Metadata: {
          userId: userId,
          uploadedAt: new Date().toISOString(),
        },
      };

      const result = await this.s3.upload(uploadParams).promise();
      console.log(`✅ Face image uploaded successfully: ${result.Location}`);
      
      return result.Key;
    } catch (error) {
      console.error('❌ Failed to upload face image:', error);
      throw new Error('Failed to upload face image to S3');
    }
  }

  async getFaceImage(key: string): Promise<Buffer> {
    try {
      const params: AWS.S3.GetObjectRequest = {
        Bucket: this.bucketName,
        Key: key,
      };

      const result = await this.s3.getObject(params).promise();
      return result.Body as Buffer;
    } catch (error) {
      console.error('❌ Failed to get face image:', error);
      throw new Error('Failed to retrieve face image from S3');
    }
  }

  async deleteFaceImage(key: string): Promise<void> {
    try {
      const params: AWS.S3.DeleteObjectRequest = {
        Bucket: this.bucketName,
        Key: key,
      };

      await this.s3.deleteObject(params).promise();
      console.log(`✅ Face image deleted successfully: ${key}`);
    } catch (error) {
      console.error('❌ Failed to delete face image:', error);
      throw new Error('Failed to delete face image from S3');
    }
  }

  async listUserFaceImages(userId: string): Promise<string[]> {
    try {
      const params: AWS.S3.ListObjectsV2Request = {
        Bucket: this.bucketName,
        Prefix: `faces/${userId}/`,
      };

      const result = await this.s3.listObjectsV2(params).promise();
      return result.Contents?.map(obj => obj.Key!) || [];
    } catch (error) {
      console.error('❌ Failed to list face images:', error);
      throw new Error('Failed to list face images from S3');
    }
  }

  async generatePresignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      const params = {
        Bucket: this.bucketName,
        Key: key,
        Expires: expiresIn,
      };

      return this.s3.getSignedUrl('getObject', params);
    } catch (error) {
      console.error('❌ Failed to generate presigned URL:', error);
      throw new Error('Failed to generate presigned URL');
    }
  }

  async createBucketIfNotExists(): Promise<void> {
    try {
      await this.s3.headBucket({ Bucket: this.bucketName }).promise();
      console.log(`✅ S3 bucket ${this.bucketName} exists`);
    } catch (error) {
      if ((error as AWS.AWSError).statusCode === 404) {
        try {
          await this.s3.createBucket({ Bucket: this.bucketName }).promise();
          console.log(`✅ S3 bucket ${this.bucketName} created successfully`);
          
          // Set bucket policy for private access
          const bucketPolicy = {
            Version: '2012-10-17',
            Statement: [
              {
                Sid: 'DenyPublicAccess',
                Effect: 'Deny',
                Principal: '*',
                Action: 's3:GetObject',
                Resource: `arn:aws:s3:::${this.bucketName}/*`,
                Condition: {
                  Bool: {
                    'aws:SecureTransport': 'false'
                  }
                }
              }
            ]
          };

          await this.s3.putBucketPolicy({
            Bucket: this.bucketName,
            Policy: JSON.stringify(bucketPolicy)
          }).promise();

        } catch (createError) {
          console.error('❌ Failed to create S3 bucket:', createError);
          throw createError;
        }
      } else {
        console.error('❌ Failed to check S3 bucket:', error);
        throw error;
      }
    }
  }
}

export default new AWSService();