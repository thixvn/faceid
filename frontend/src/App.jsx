import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import * as faceapi from 'face-api.js';
import AdminLogin from './components/AdminLogin';
import AdminDashboard from './components/AdminDashboard';
import Recognize from './components/Recognize';
import './App.css';

function AppContent() {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = '/models';
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
        ]);
        setModelsLoaded(true);
      } catch (err) {
        console.error("Error loading models", err);
      }
    };
    loadModels();
  }, []);

  if (!modelsLoaded) {
    return (
      <div className="app-container flex-center">
        <div className="cartoon-card text-center">
          <h2>Đang nạp phép thuật... 🧙‍♂️✨</h2>
          <p>Vui lòng chờ một xíu nhé!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {location.pathname !== '/recognize' && (
        <header className="mb-4">
          <Link to="/" className="cartoon-btn secondary">Trang chủ</Link>
        </header>
      )}
      
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/recognize" element={<Recognize />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
      </Routes>
    </div>
  );
}

function Home() {
  return (
    <div className="cartoon-card text-center">
      <h1>Face ID Siêu Cấp 🚀</h1>
      <p className="mb-4">Chào mừng đến với thế giới phép thuật!</p>
      
      <div className="flex-center gap-4 mt-4">
        <Link to="/recognize" className="cartoon-btn">
          ✨ Bắt đầu nhận diện
        </Link>
        <Link to="/admin/login" className="cartoon-btn secondary">
          🔑 Dành cho Thầy Cô
        </Link>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
