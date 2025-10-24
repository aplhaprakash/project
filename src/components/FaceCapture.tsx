import React, { useRef, useCallback, useState } from 'react';
import Webcam from 'react-webcam';
import { Camera, Check, X, RotateCcw } from 'lucide-react';
import { FaceRecognitionService } from '../services/faceRecognitionService';

interface FaceCaptureProps {
  onFaceCapture: (faceDescriptor: number[]) => void;
  onCancel: () => void;
  mode: 'register' | 'verify';
  existingDescriptor?: number[];
}

export const FaceCapture: React.FC<FaceCaptureProps> = ({
  onFaceCapture,
  onCancel,
  mode,
  existingDescriptor
}) => {
  const webcamRef = useRef<Webcam>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const faceService = FaceRecognitionService.getInstance();

  const capturePhoto = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setCapturedImage(imageSrc);
      setIsCapturing(true);
    }
  }, []);

  const retakePhoto = () => {
    setCapturedImage(null);
    setIsCapturing(false);
  };

  const processFace = async () => {
    if (!capturedImage) return;

    setIsProcessing(true);

    try {
      // Create image element for face detection
      const img = new Image();
      img.onload = async () => {
        const faceDescriptor = await faceService.detectFace(img);
        
        if (!faceDescriptor) {
          alert('No face detected. Please try again.');
          setIsProcessing(false);
          return;
        }

        if (mode === 'verify' && existingDescriptor) {
          const similarity = await faceService.compareFaces(existingDescriptor, faceDescriptor);
          
          if (faceService.isFaceMatch(similarity)) {
            onFaceCapture(faceDescriptor);
          } else {
            alert('Face verification failed. Please try again or contact administrator.');
            setIsProcessing(false);
          }
        } else {
          onFaceCapture(faceDescriptor);
        }
      };
      img.src = capturedImage;
    } catch (error) {
      console.error('Face processing error:', error);
      alert('Face processing failed. Please try again.');
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4">
        <div className="text-center mb-4">
          <Camera className="w-12 h-12 text-blue-600 mx-auto mb-2" />
          <h3 className="text-lg font-semibold text-gray-900">
            {mode === 'register' ? 'Register Your Face' : 'Verify Your Identity'}
          </h3>
          <p className="text-sm text-gray-600">
            {mode === 'register' 
              ? 'Position your face in the center and capture' 
              : 'Look at the camera for verification'
            }
          </p>
        </div>

        <div className="relative mb-4">
          {!isCapturing ? (
            <Webcam
              ref={webcamRef}
              audio={false}
              screenshotFormat="image/jpeg"
              className="w-full rounded-lg"
              videoConstraints={{
                width: 400,
                height: 300,
                facingMode: "user"
              }}
            />
          ) : (
            <img 
              src={capturedImage || ''} 
              alt="Captured" 
              className="w-full rounded-lg"
            />
          )}
        </div>

        <div className="flex space-x-3">
          {!isCapturing ? (
            <>
              <button
                onClick={onCancel}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={capturePhoto}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2"
              >
                <Camera className="w-4 h-4" />
                <span>Capture</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={retakePhoto}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center space-x-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retake</span>
              </button>
              <button
                onClick={processFace}
                disabled={isProcessing}
                className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isProcessing ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};