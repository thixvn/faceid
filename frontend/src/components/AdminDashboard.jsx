import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as faceapi from 'face-api.js';
import CameraView from './CameraView';
import { supabase } from '../supabaseClient';

function AdminDashboard() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [attendances, setAttendances] = useState([]);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isCameraPaused, setIsCameraPaused] = useState(false);
  
  // Date filter for attendance
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Form states for adding/editing
  const [editModeId, setEditModeId] = useState(null); // null means adding new, otherwise editing student ID
  const [name, setName] = useState('');
  const [className, setClassName] = useState('');
  const [hobby, setHobby] = useState('');
  const [currentDescriptor, setCurrentDescriptor] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/admin/login');
      return;
    }
    fetchStudents();
  }, [navigate]);

  useEffect(() => {
    fetchAttendances(selectedDate);
  }, [selectedDate]);

  const fetchStudents = async () => {
    try {
      const { data, error } = await supabase.from('students').select('*').order('id', { ascending: false });
      if (error) throw error;
      setStudents(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAttendances = async (dateString) => {
    try {
      const startOfDay = new Date(dateString);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(dateString);
      endOfDay.setHours(23, 59, 59, 999);
      
      const { data, error } = await supabase
        .from('attendance')
        .select(`
          *,
          students ( name, class )
        `)
        .gte('created_at', startOfDay.toISOString())
        .lte('created_at', endOfDay.toISOString())
        .order('created_at', { ascending: false });
        
      if (error) throw error;
      setAttendances(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFaceDetected = (descriptor) => {
    if (!isCameraPaused) {
      setCurrentDescriptor(descriptor);
      setIsCameraPaused(true); // Đóng băng camera khi nhận diện được khuôn mặt
    }
  };

  const resetCamera = () => {
    setCurrentDescriptor(null);
    setIsCameraPaused(false);
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!currentDescriptor) {
      setMessage('⚠️ Chưa nhận diện được khuôn mặt. Vui lòng nhìn thẳng vào camera!');
      return;
    }

    // Check duplicate face
    let isDuplicate = false;
    let matchedName = '';
    for (const student of students) {
      try {
        const existingDescriptor = new Float32Array(JSON.parse(student.descriptor));
        const distance = faceapi.euclideanDistance(currentDescriptor, existingDescriptor);
        if (distance < 0.5) { // 0.5 là ngưỡng an toàn
          isDuplicate = true;
          matchedName = student.name;
          break;
        }
      } catch (e) {
        console.error("Error parsing existing descriptor", e);
      }
    }

    if (isDuplicate) {
      setMessage(`⚠️ Khuôn mặt này đã được đăng ký cho bé "${matchedName}" rồi!`);
      return;
    }

    try {
      const descriptorArr = Array.from(currentDescriptor);
      const { error } = await supabase
        .from('students')
        .insert([
          { 
            name, 
            class: className, 
            hobby, 
            descriptor: JSON.stringify(descriptorArr) 
          }
        ]);
      
      if (error) throw error;

      setMessage('✅ Đăng ký thành công!');
      closeRegisterForm();
      fetchStudents();
    } catch (err) {
      console.error(err);
      setMessage(`❌ Lỗi Supabase: ${err.message || 'Không rõ lỗi'}`);
    }
  };

  const closeRegisterForm = () => {
    setName(''); setClassName(''); setHobby('');
    setCurrentDescriptor(null);
    setIsCameraPaused(false);
    setIsRegistering(false);
  };

  // Nhom diem danh theo tung hoc sinh
  const attendanceMap = {};
  attendances.forEach(a => {
    if (!attendanceMap[a.student_id]) {
      attendanceMap[a.student_id] = { name: a.students?.name, class: a.students?.class, in: '-', out: '-' };
    }
    const timeStr = new Date(a.created_at).toLocaleTimeString('vi-VN');
    if (a.type === 'in') {
      attendanceMap[a.student_id].in = timeStr;
    } else {
      attendanceMap[a.student_id].out = timeStr;
    }
  });

  const exportToCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,Tên bé,Lớp,Giờ Đến,Giờ Về\n";
    Object.values(attendanceMap).forEach(record => {
      const row = `${record.name},${record.class},${record.in},${record.out}`;
      csvContent += row + "\n";
    });
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `DiemDanh_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Hàm Sửa thông tin học sinh
  const handleEditStudent = async (id, currentName, currentClass, currentHobby) => {
    const newName = prompt("Nhập tên mới:", currentName);
    if (newName === null) return;
    const newClass = prompt("Nhập lớp mới:", currentClass);
    if (newClass === null) return;
    const newHobby = prompt("Nhập sở thích mới:", currentHobby);
    if (newHobby === null) return;

    try {
      const { error } = await supabase
        .from('students')
        .update({ name: newName, class: newClass, hobby: newHobby })
        .eq('id', id);
      if (error) throw error;
      fetchStudents();
    } catch (err) {
      alert(`Lỗi khi sửa: ${err.message}`);
    }
  };

  // Hàm Xóa học sinh
  const handleDeleteStudent = async (id, studentName) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa bé ${studentName} không? (Dữ liệu điểm danh của bé cũng sẽ bị xóa)`)) {
      try {
        const { error } = await supabase.from('students').delete().eq('id', id);
        if (error) throw error;
        fetchStudents();
        fetchAttendances(selectedDate);
      } catch (err) {
        alert(`Lỗi khi xóa: ${err.message}`);
      }
    }
  };

  return (
    <div className="cartoon-card">
      <div className="flex-center" style={{justifyContent: 'space-between', marginBottom: '20px'}}>
        <h2>👩‍🏫 Bảng Điều Khiển Admin</h2>
        <button 
          className="cartoon-btn secondary"
          onClick={() => {
            localStorage.removeItem('adminToken');
            navigate('/');
          }}
        >
          Đăng xuất
        </button>
      </div>

      {isRegistering ? (
        <div style={{ padding: '20px', border: '4px solid var(--text)', borderRadius: '16px', marginBottom: '20px' }}>
          <h3>Đăng ký học sinh mới</h3>
          <CameraView onFaceDetected={handleFaceDetected} intervalMs={1000} isPaused={isCameraPaused} />
          
          <div className="text-center mt-4">
            <p>Trạng thái khuôn mặt: {currentDescriptor ? '✅ Đã lấy dữ liệu' : '⏳ Đang chờ...'}</p>
            {isCameraPaused && (
              <button type="button" className="cartoon-btn secondary mt-4" style={{ fontSize: '0.9rem', padding: '5px 10px' }} onClick={resetCamera}>
                🔄 Chụp lại khuôn mặt
              </button>
            )}
          </div>

          <form onSubmit={handleRegister} style={{ marginTop: '20px' }}>
            <input className="cartoon-input" placeholder="Tên bé..." value={name} onChange={e => setName(e.target.value)} required />
            <input className="cartoon-input" placeholder="Lớp..." value={className} onChange={e => setClassName(e.target.value)} required />
            <input className="cartoon-input" placeholder="Sở thích..." value={hobby} onChange={e => setHobby(e.target.value)} required />
            
            {message && <p className="mb-4 text-center">{message}</p>}
            
            <div className="flex-center gap-4">
              <button type="button" className="cartoon-btn danger" onClick={closeRegisterForm}>Hủy</button>
              <button type="submit" className="cartoon-btn">💾 Lưu vào Database</button>
            </div>
          </form>
        </div>
      ) : (
        <>
          <div className="text-center mb-4">
            <button className="cartoon-btn" onClick={() => setIsRegistering(true)}>
              + Thêm học sinh mới
            </button>
          </div>

          <hr style={{ margin: '20px 0', border: '2px solid var(--text)' }} />

          <h3>📝 Bảng Điểm Danh</h3>
          
          <div className="flex-center gap-4 mb-4" style={{ flexWrap: 'wrap' }}>
            <div>
              <label style={{ marginRight: '10px', fontWeight: 'bold' }}>Chọn ngày:</label>
              <input 
                type="date" 
                className="cartoon-input" 
                style={{ width: 'auto', marginBottom: 0 }} 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <button className="cartoon-btn secondary" onClick={() => fetchAttendances(selectedDate)}>🔄 Làm mới</button>
            <button className="cartoon-btn" style={{ background: 'var(--success)' }} onClick={exportToCSV}>⬇️ Tải Excel (CSV)</button>
          </div>

          {Object.keys(attendanceMap).length === 0 ? (
            <p className="text-center">Chưa có ai điểm danh vào ngày này.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', marginBottom: '20px' }}>
                <thead>
                  <tr style={{ background: 'var(--primary)', color: '#fff' }}>
                    <th style={{ padding: '10px', border: '2px solid var(--text)' }}>Tên bé</th>
                    <th style={{ padding: '10px', border: '2px solid var(--text)' }}>Lớp</th>
                    <th style={{ padding: '10px', border: '2px solid var(--text)' }}>Giờ Đến (🌞)</th>
                    <th style={{ padding: '10px', border: '2px solid var(--text)' }}>Giờ Về (🌙)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(attendanceMap).map((record, idx) => (
                    <tr key={idx}>
                      <td style={{ padding: '10px', border: '2px solid var(--text)' }}><strong>{record.name}</strong></td>
                      <td style={{ padding: '10px', border: '2px solid var(--text)' }}>{record.class}</td>
                      <td style={{ padding: '10px', border: '2px solid var(--text)' }}>{record.in}</td>
                      <td style={{ padding: '10px', border: '2px solid var(--text)' }}>{record.out}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <hr style={{ margin: '20px 0', border: '2px solid var(--text)' }} />

          <h3>Danh sách các bé đã lưu ({students.length})</h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {students.map(s => (
              <li key={s.id} style={{ padding: '15px', borderBottom: '2px solid #ccc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong>{s.name}</strong> - Lớp {s.class} <br/>
                  <span style={{ fontSize: '0.9rem', color: '#555' }}>Sở thích: {s.hobby}</span>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={() => handleEditStudent(s.id, s.name, s.class, s.hobby)} className="cartoon-btn secondary" style={{ padding: '5px 10px', fontSize: '0.9rem' }}>✏️ Sửa</button>
                  <button onClick={() => handleDeleteStudent(s.id, s.name)} className="cartoon-btn danger" style={{ padding: '5px 10px', fontSize: '0.9rem' }}>🗑️ Xóa</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default AdminDashboard;
