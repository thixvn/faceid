import React, { useRef, useEffect, useState } from 'react';
import * as faceapi from 'face-api.js';

function CameraView({ onFaceDetected, isRegistering = false, intervalMs = 1000, isPaused = false }) {
  const videoRef = useRef();
  const canvasRef = useRef();
  const [cameraActive, setCameraActive] = useState(false);
  const streamRef = useRef(null);

  useEffect(() => {
    startVideo();
    return () => {
      stopVideo();
    };
  }, []);

  const startVideo = () => {
    navigator.mediaDevices.getUserMedia({ video: {} })
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
        }
      })
      .catch(err => console.error(err));
  };

  const stopVideo = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
  };

  const handleVideoPlay = () => {
    setCameraActive(true);
    const interval = setInterval(async () => {
      if (isPaused) return; // Bỏ qua quét khi bị đóng băng

      if (videoRef.current && canvasRef.current) {
        const detection = await faceapi.detectSingleFace(
          videoRef.current, 
          new faceapi.TinyFaceDetectorOptions()
        ).withFaceLandmarks().withFaceDescriptor();

        const canvas = canvasRef.current;
        const displaySize = { width: videoRef.current.videoWidth, height: videoRef.current.videoHeight };
        
        if (displaySize.width === 0) return; // Video not fully loaded yet

        faceapi.matchDimensions(canvas, displaySize);

        if (detection) {
          const resizedDetections = faceapi.resizeResults(detection, displaySize);
          
          canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
          
          // Draw bounding box and landmarks
          faceapi.draw.drawDetections(canvas, resizedDetections);
          faceapi.draw.drawFaceLandmarks(canvas, resizedDetections);

          if (onFaceDetected) {
            onFaceDetected(detection.descriptor);
          }
        } else {
          canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    }, intervalMs);

    return () => clearInterval(interval);
  };

  // Giữ lại hình vẽ cuối cùng nếu bị đóng băng
  useEffect(() => {
    if (isPaused && videoRef.current) {
      videoRef.current.pause();
    } else if (!isPaused && videoRef.current && streamRef.current) {
      videoRef.current.play().catch(e => console.log(e));
    }
  }, [isPaused]);

  return (
    <div className="camera-wrapper">
      {!cameraActive && <div className="camera-loading">Đang bật Camera... 📸</div>}
      <video 
        ref={videoRef} 
        onPlay={handleVideoPlay}
        autoPlay 
        muted 
        playsInline
      />
      <canvas ref={canvasRef} />
    </div>
  );
}

export default CameraView;
