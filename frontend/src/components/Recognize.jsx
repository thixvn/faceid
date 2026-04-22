import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import * as faceapi from 'face-api.js';
import CameraView from './CameraView';
import { supabase } from '../supabaseClient';

function Recognize() {
  const [students, setStudents] = useState([]);
  const [greeting, setGreeting] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  
  // 'in' = Đón bé (Sáng), 'out' = Trả bé (Chiều)
  const [attendanceMode, setAttendanceMode] = useState('in'); 
  
  // Lưu thời gian điểm danh cuối cùng của từng bé (cooldown 1 phút)
  // Tách biệt giữa 'in' và 'out' để không bị lỗi khi chuyển chế độ ngay lập tức
  const lastAttendanceTime = useRef({});

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const { data, error } = await supabase
          .from('students')
          .select('*');
        
        if (error) throw error;
        
        const formattedStudents = (data || []).map(s => ({
          ...s,
          descriptor: new Float32Array(JSON.parse(s.descriptor))
        }));
        
        setStudents(formattedStudents);
        setIsLoaded(true);
      } catch (err) {
        console.error("Failed to load students from Supabase", err);
      }
    };
    fetchStudents();
  }, []);

  const handleFaceDetected = async (detectedDescriptor) => {
    if (students.length === 0) return;

    let bestMatch = null;
    let minDistance = 0.5; // Ngưỡng nhận diện

    students.forEach(student => {
      const distance = faceapi.euclideanDistance(detectedDescriptor, student.descriptor);
      if (distance < minDistance) {
        minDistance = distance;
        bestMatch = student;
      }
    });

    if (bestMatch) {
      const studentId = bestMatch.id;
      const now = new Date().getTime();
      
      // Tạo key duy nhất cho mỗi bé và mỗi chế độ điểm danh
      const cacheKey = `${studentId}_${attendanceMode}`;
      const lastTime = lastAttendanceTime.current[cacheKey] || 0;
      
      // Cooldown 1 phút (60000 ms)
      if (now - lastTime > 60000) {
        // Cập nhật thời gian
        lastAttendanceTime.current[cacheKey] = now;
        
        // Gọi API lưu điểm danh
        try {
          await supabase.from('attendance').insert([
            { student_id: studentId, type: attendanceMode }
          ]);
          console.log(`Đã điểm danh ${attendanceMode} cho ${bestMatch.name}`);
        } catch (error) {
          console.error("Lỗi khi lưu điểm danh", error);
        }
      }

      // Hiển thị câu chào phù hợp
      if (attendanceMode === 'in') {
        setGreeting(`Chào bé ${bestMatch.name}, chúc một ngày vui vẻ với môn ${bestMatch.hobby} nhé! 🎈`);
      } else {
        setGreeting(`Tạm biệt ${bestMatch.name}! Nhớ kể cho ba mẹ nghe chuyện vui ở lớp nhé! 👋`);
      }
    } else {
      setGreeting('');
    }
  };

  if (!isLoaded) {
    return <div className="text-center mt-4"><h3>Đang tải dữ liệu từ server...</h3></div>;
  }

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '800px', margin: '0 auto' }}>
      
      {/* Nút trang chủ */}
      <div style={{ position: 'absolute', top: '-10px', left: '0', zIndex: 100 }}>
        <Link to="/" className="cartoon-btn secondary" style={{ fontSize: '1rem', padding: '8px 16px' }}>
          🏠 Trang chủ
        </Link>
      </div>

      <h2 className="text-center mb-4" style={{ marginTop: '50px' }}>🕵️‍♂️ Ai đang ở trước Camera thế nhỉ?</h2>
      
      {/* Công tắc chuyển chế độ */}
      <div className="flex-center gap-4 mb-4" style={{ background: 'var(--card-bg)', padding: '10px', borderRadius: '20px', border: '4px solid var(--text)' }}>
        <button 
          className={`cartoon-btn ${attendanceMode === 'in' ? '' : 'secondary'}`}
          onClick={() => setAttendanceMode('in')}
          style={{ opacity: attendanceMode === 'in' ? 1 : 0.6 }}
        >
          🌞 Đón bé
        </button>
        <button 
          className={`cartoon-btn ${attendanceMode === 'out' ? '' : 'secondary'}`}
          onClick={() => setAttendanceMode('out')}
          style={{ opacity: attendanceMode === 'out' ? 1 : 0.6 }}
        >
          🌙 Trả bé
        </button>
      </div>
      
      <CameraView onFaceDetected={handleFaceDetected} intervalMs={500} />
      
      {greeting && (
        <div className="greeting-bubble">
          {greeting}
        </div>
      )}
    </div>
  );
}

export default Recognize;
