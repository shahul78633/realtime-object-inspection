
import React, { useEffect } from 'react';

interface CameraViewProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  onError: (msg: string) => void;
  onReady: () => void;
}

export const CameraView: React.FC<CameraViewProps> = ({ videoRef, onError, onReady }) => {
  useEffect(() => {
    let stream: MediaStream | null = null;

    const startCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            onReady();
          };
        }
      } catch (err) {
        console.error("Camera access error:", err);
        onError("Unable to access camera. Please ensure permissions are granted.");
      }
    };

    startCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [videoRef, onError, onReady]);

  return (
    <video
      ref={videoRef}
      className="w-full h-full object-cover"
      style={{ transform: 'scaleX(-1)' }}
      muted
      playsInline
    />
  );
};
