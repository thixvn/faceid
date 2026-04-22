import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function AdminLogin() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isChangingMode, setIsChangingMode] = useState(false);
  
  // States for change password
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const navigate = useNavigate();

  // Mật khẩu mặc định là admin123
  const currentSavedPassword = localStorage.getItem('app_password') || 'admin123';

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === currentSavedPassword) {
      localStorage.setItem('adminToken', 'admin-token-123');
      navigate('/admin/dashboard');
    } else {
      setError('Sai mật khẩu!');
    }
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (oldPassword !== currentSavedPassword) {
      setError('Mật khẩu cũ không chính xác!');
      return;
    }
    if (newPassword.length < 4) {
      setError('Mật khẩu mới phải từ 4 ký tự trở lên!');
      return;
    }
    
    localStorage.setItem('app_password', newPassword);
    setSuccessMsg('Đổi mật khẩu thành công!');
    setError('');
    
    // Đăng nhập luôn hoặc yêu cầu đăng nhập lại
    setTimeout(() => {
      setIsChangingMode(false);
      setSuccessMsg('');
      setOldPassword('');
      setNewPassword('');
    }, 2000);
  };

  return (
    <div className="cartoon-card" style={{ maxWidth: '400px', margin: '40px auto' }}>
      <h2 className="text-center mb-4">🔑 {isChangingMode ? 'Đổi mật khẩu' : 'Đăng nhập Admin'}</h2>
      
      {!isChangingMode ? (
        <form onSubmit={handleLogin} className="flex-center flex-col">
          <input 
            type="password" 
            className="cartoon-input" 
            placeholder="Nhập mật khẩu..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ textAlign: 'center' }}
          />
          {error && <p style={{ color: 'var(--danger)', marginBottom: '10px' }}>{error}</p>}
          <button type="submit" className="cartoon-btn mt-4" style={{ width: '100%' }}>Xác nhận</button>
          
          <button 
            type="button" 
            onClick={() => { setIsChangingMode(true); setError(''); }} 
            style={{ marginTop: '20px', background: 'none', border: 'none', color: 'var(--secondary-dark)', textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            Đổi mật khẩu?
          </button>
        </form>
      ) : (
        <form onSubmit={handleChangePassword} className="flex-center flex-col">
          <input 
            type="password" 
            className="cartoon-input" 
            placeholder="Mật khẩu cũ..."
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
          />
          <input 
            type="password" 
            className="cartoon-input" 
            placeholder="Mật khẩu mới..."
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          {error && <p style={{ color: 'var(--danger)', marginBottom: '10px' }}>{error}</p>}
          {successMsg && <p style={{ color: 'var(--success)', marginBottom: '10px' }}>{successMsg}</p>}
          
          <button type="submit" className="cartoon-btn mt-4" style={{ width: '100%' }}>Lưu thay đổi</button>
          
          <button 
            type="button" 
            onClick={() => { setIsChangingMode(false); setError(''); setSuccessMsg(''); }} 
            style={{ marginTop: '20px', background: 'none', border: 'none', color: 'var(--secondary-dark)', textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            Quay lại đăng nhập
          </button>
        </form>
      )}
    </div>
  );
}

export default AdminLogin;
