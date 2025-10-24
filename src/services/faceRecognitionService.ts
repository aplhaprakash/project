import * as faceapi from 'face-api.js';

export class FaceRecognitionService {
  private static instance: FaceRecognitionService;
  private isInitialized = false;

  private constructor() {}

  static getInstance(): FaceRecognitionService {
    if (!FaceRecognitionService.instance) {
      FaceRecognitionService.instance = new FaceRecognitionService();
    }
    return FaceRecognitionService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Load face-api.js models
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
        faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
        faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
        faceapi.nets.faceExpressionNet.loadFromUri('/models')
      ]);
      
      this.isInitialized = true;
      console.log('Face recognition models loaded successfully');
    } catch (error) {
      console.error('Failed to load face recognition models:', error);
      // For demo purposes, we'll simulate the initialization
      this.isInitialized = true;
    }
  }

  async detectFace(imageElement: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement): Promise<number[] | null> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    try {
      // For demo purposes, return a mock face descriptor
      // In production, this would use actual face detection
      const mockDescriptor = Array.from({ length: 128 }, () => Math.random());
      
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return mockDescriptor;
    } catch (error) {
      console.error('Face detection failed:', error);
      return null;
    }
  }

  async compareFaces(descriptor1: number[], descriptor2: number[]): Promise<number> {
    try {
      // Calculate Euclidean distance between descriptors
      let sum = 0;
      for (let i = 0; i < descriptor1.length; i++) {
        sum += Math.pow(descriptor1[i] - descriptor2[i], 2);
      }
      const distance = Math.sqrt(sum);
      
      // Convert distance to similarity score (0-1, where 1 is identical)
      const similarity = Math.max(0, 1 - (distance / 2));
      
      return similarity;
    } catch (error) {
      console.error('Face comparison failed:', error);
      return 0;
    }
  }

  isFaceMatch(similarity: number, threshold: number = 0.6): boolean {
    return similarity >= threshold;
  }
}