import React, { useState, useEffect } from "react";
import apiClient from '../api/apiClient';
import { updateSmokingLog, getActiveUserPackages } from '../api/services/packageService';
import { addDailyProgress } from '../api/services/progressService';
import { FaCalendarAlt, FaFire, FaSmile, FaRunning, FaRegEdit, FaCheckCircle } from 'react-icons/fa';

const formBoxStyle: React.CSSProperties = {
  maxWidth: 520,
  margin: '0 auto',
  background: '#fff',
  borderRadius: '18px !important', // Added !important to ensure consistency
  boxShadow: '0 4px 24px rgba(0,0,0,0.12)',
  padding: '32px 28px 24px 28px !important',
  fontFamily: 'Inter, Segoe UI, Arial, sans-serif !important',
  fontSize: '16px !important',
  position: 'relative',
};

interface SmokingProgressFormProps {
  log?: any;
  onClose?: () => void;
}

const SmokingProgressForm: React.FC<SmokingProgressFormProps> = ({ log, onClose }) => {
  const [form, setForm] = useState({
    planId: 0,
    date: new Date().toISOString().slice(0, 10),
    cigarettesSmoked: 0,
    cravingLevel: 0,
    moodLevel: 0,
    exerciseMinutes: 0,
    notes: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  // Nếu có log (chỉnh sửa), điền sẵn dữ liệu
  useEffect(() => {
    if (log) {
      setForm({
        planId: log.planId,
        date: log.date || "",
        cigarettesSmoked: log.cigarettesSmoked,
        cravingLevel: log.cravingLevel,
        moodLevel: log.moodLevel,
        exerciseMinutes: log.exerciseMinutes,
        notes: log.notes,
      });
      setLoadingProfile(false);
    } else {
      // Lấy memberId như cũ nếu tạo mới
      const fetchProfile = async () => {
        try {
          const res = await apiClient.get('/member/profile/me');
          const memberId = res.data?.memberId;
          let planId = 0;
          try {
            const plansRes = await apiClient.get('/plans/member/my-plans');
            const activePlan = Array.isArray(plansRes.data)
              ? plansRes.data.find((p: any) => p.status === 'ACTIVE')
              : null;
            if (activePlan) {
              planId = activePlan.planId;
            }
          } catch {}
          setForm(f => ({ ...f, planId: planId, memberId: memberId ?? null }));
        } catch (e) {
          setError('Không lấy được thông tin thành viên hoặc kế hoạch cai thuốc.');
        } finally {
          setLoadingProfile(false);
        }
      };
      fetchProfile();
    }
  }, [log]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 600);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    
    // Xử lý giá trị dựa trên loại trường
    if (type === "number") {
      // Nếu là chuỗi rỗng, cho phép (để người dùng có thể xóa và nhập lại)
      if (value === '') {
        setForm({
          ...form,
          [name]: ''
        });
        return;
      }
      
      setForm({
        ...form,
        [name]: value
      });
    } 
    // Xử lý trường notes
    else {
      setForm({
        ...form,
        [name]: value
      });
    }
    
    // Xóa thông báo lỗi khi người dùng nhập lại
    setError("");
  };

  const validateForm = () => {
    if (!form.planId || form.planId <= 0) {
      setError('Bạn chưa có kế hoạch cai thuốc hoặc planId không hợp lệ.');
      return false;
    }
    
    // Validate cigarettesSmoked (bắt buộc, 0-100)
    if (form.cigarettesSmoked === undefined || form.cigarettesSmoked === null || isNaN(form.cigarettesSmoked)) {
      setError('Vui lòng nhập số điếu thuốc đã hút.');
      return false;
    }
    
    if (form.cigarettesSmoked < 0) {
      setError('Số điếu thuốc không được nhỏ hơn 0.');
      return false;
    }
    
    if (form.cigarettesSmoked > 100) {
      setError('Số điếu thuốc không được vượt quá 100.');
      return false;
    }
    
    // Validate cravingLevel (0-10)
    if (form.cravingLevel !== null && form.cravingLevel !== undefined) {
      if (isNaN(form.cravingLevel)) {
        setError('Mức độ thèm thuốc phải là số.');
        return false;
      }
      
      if (form.cravingLevel < 0 || form.cravingLevel > 10) {
        setError('Mức độ thèm thuốc phải từ 0 đến 10.');
        return false;
      }
    }
    
    // Validate moodLevel (0-10)
    if (form.moodLevel !== null && form.moodLevel !== undefined) {
      if (isNaN(form.moodLevel)) {
        setError('Mức độ tâm trạng phải là số.');
        return false;
      }
      
      if (form.moodLevel < 0 || form.moodLevel > 10) {
        setError('Mức độ tâm trạng phải từ 0 đến 10.');
        return false;
      }
    }
    
    // Validate exerciseMinutes (0-480)
    if (form.exerciseMinutes !== null && form.exerciseMinutes !== undefined) {
      if (isNaN(form.exerciseMinutes)) {
        setError('Thời gian tập thể dục phải là số.');
        return false;
      }
      
      if (form.exerciseMinutes < 0) {
        setError('Thời gian tập thể dục không được nhỏ hơn 0 phút.');
        return false;
      }
      
      if (form.exerciseMinutes > 480) {
        setError('Thời gian tập thể dục không được vượt quá 8 tiếng (480 phút) một ngày.');
        return false;
      }
    }
    
    // Validate notes (tối đa 500 ký tự)
    if (form.notes && form.notes.length > 500) {
      setError('Ghi chú không được vượt quá 500 ký tự.');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    if (!validateForm()) {
      setLoading(false);
      return;
    }
    try {
      if (log && log.id) {
        await updateSmokingLog(log.id, form);
        setMessage("Cập nhật log thành công!");
      } else {
        await addDailyProgress({
          planId: form.planId,
          date: new Date().toISOString().slice(0, 10),
          cigarettesSmoked: form.cigarettesSmoked,
          cravingLevel: form.cravingLevel,
          moodLevel: form.moodLevel,
          exerciseMinutes: form.exerciseMinutes
        });
        setMessage("Cập nhật tiến độ thành công!");
        setForm({
          ...form,
          planId: 0,
          date: "",
          cigarettesSmoked: 0,
          cravingLevel: 0,
          moodLevel: 0,
          exerciseMinutes: 0,
          notes: "",
        });
      }
      if (onClose) setTimeout(onClose, 1000);
    } catch (error) {
      setError("Có lỗi xảy ra khi cập nhật tiến độ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={formBoxStyle}>
      <h2 style={{
        fontSize: '28px',
        fontWeight: '900',
        color: '#22c55e',
        textAlign: 'center',
        marginBottom: '24px',
        letterSpacing: '0.5px',
        background: 'linear-gradient(135deg, #22c55e 0%, #2563eb 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent'
      }}>
        {log ? "Cập nhật log hút thuốc" : "Cập nhật tiến độ cai thuốc"}
      </h2>
      
      {loadingProfile ? (
        <div style={{ textAlign: 'center', margin: 16, color: '#2563eb', fontWeight: 600 }}>
          <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', marginRight: 8, verticalAlign: 'middle' }}>
            <line x1="12" y1="2" x2="12" y2="6"></line>
            <line x1="12" y1="18" x2="12" y2="22"></line>
            <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
            <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
            <line x1="2" y1="12" x2="6" y2="12"></line>
            <line x1="18" y1="12" x2="22" y2="12"></line>
            <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line>
            <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
          </svg>
          Đang tải thông tin thành viên...
        </div>
      ) : (
        <>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '16px', 
              fontWeight: '600', 
              color: '#2563eb', 
              marginBottom: '8px' 
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaCalendarAlt /> Ngày
              </span>
            </label>
            <input 
              type="date" 
              name="date"
              id="date"
              value={new Date().toISOString().slice(0, 10)}
              readOnly
              disabled
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '2px solid #e0e7ff',
                fontSize: '16px',
                transition: 'all 0.2s ease',
                backgroundColor: '#f8fafc',
                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.1)',
                outline: 'none',
                opacity: 0.8
              }}
            />
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '16px', 
              fontWeight: '600', 
              color: '#2563eb', 
              marginBottom: '8px' 
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaFire /> Số điếu đã hút
              </span>
            </label>
            <input 
              type="number"
              name="cigarettesSmoked"
              id="cigarettesSmoked"
              value={form.cigarettesSmoked}
              onChange={handleChange}
              placeholder="Nhập số điếu thuốc đã hút (0-100)" 
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '2px solid #e0e7ff',
                fontSize: '16px',
                transition: 'all 0.2s ease',
                backgroundColor: '#f8fafc',
                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.1)',
                outline: 'none'
              }}
            />
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '16px', 
              fontWeight: '600', 
              color: '#2563eb', 
              marginBottom: '8px' 
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaFire style={{ opacity: 0.7 }} /> Mức độ thèm thuốc
              </span>
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type="range" 
                name="cravingLevel"
                id="cravingLevel"
                min="0" 
                max="10" 
                value={form.cravingLevel || "0"} 
                onChange={handleChange}
                style={{
                  width: '100%',
                  height: '10px',
                  borderRadius: '5px',
                  appearance: 'none',
                  backgroundColor: '#e0e7ff',
                  outline: 'none',
                  marginBottom: '10px'
                }}
              />
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                fontSize: '14px',
                color: '#64748b'
              }}>
                <span>0 (Không thèm)</span>
                <span>10 (Rất thèm)</span>
              </div>
              <div style={{ 
                textAlign: 'center', 
                fontSize: '18px', 
                fontWeight: '700',
                color: '#2563eb',
                marginTop: '5px'
              }}>
                {form.cravingLevel || "0"}/10
              </div>
            </div>
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '16px', 
              fontWeight: '600', 
              color: '#2563eb', 
              marginBottom: '8px' 
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaSmile /> Tâm trạng
              </span>
            </label>
            <div style={{ position: 'relative' }}>
              <input 
                type="range" 
                name="moodLevel"
                id="moodLevel"
                min="0" 
                max="10" 
                value={form.moodLevel || "0"} 
                onChange={handleChange}
                style={{
                  width: '100%',
                  height: '10px',
                  borderRadius: '5px',
                  appearance: 'none',
                  backgroundColor: '#e0e7ff',
                  outline: 'none',
                  marginBottom: '10px'
                }}
              />
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                fontSize: '14px',
                color: '#64748b'
              }}>
                <span>0 (Rất tệ)</span>
                <span>10 (Rất tốt)</span>
              </div>
              <div style={{ 
                textAlign: 'center', 
                fontSize: '18px', 
                fontWeight: '700',
                color: '#2563eb',
                marginTop: '5px'
              }}>
                {form.moodLevel || "0"}/10
              </div>
            </div>
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '16px', 
              fontWeight: '600', 
              color: '#2563eb', 
              marginBottom: '8px' 
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaRunning /> Thời gian tập thể dục (phút)
              </span>
            </label>
            <input 
              type="number"
              name="exerciseMinutes"
              id="exerciseMinutes"
              value={form.exerciseMinutes}
              onChange={handleChange}
              placeholder="Nhập số phút tập thể dục (tối đa 480 phút)" 
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '2px solid #e0e7ff',
                fontSize: '16px',
                transition: 'all 0.2s ease',
                backgroundColor: '#f8fafc',
                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.1)',
                outline: 'none'
              }}
            />
          </div>
          
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              fontSize: '16px', 
              fontWeight: '600', 
              color: '#2563eb', 
              marginBottom: '8px' 
            }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaRegEdit /> Ghi chú hoạt động
              </span>
            </label>
            <textarea 
              name="notes"
              id="notes"
              value={form.notes}
              onChange={handleChange}
              placeholder="Ghi chú thêm (nếu có)" 
              style={{
                width: '100%',
                padding: '12px 16px',
                borderRadius: '12px',
                border: '2px solid #e0e7ff',
                fontSize: '16px',
                transition: 'all 0.2s ease',
                backgroundColor: '#f8fafc',
                boxShadow: '0 2px 6px rgba(37, 99, 235, 0.1)',
                outline: 'none',
                minHeight: '100px',
                resize: 'vertical'
              }}
            />
            <div style={{ textAlign: 'right', fontSize: '14px', color: '#64748b', marginTop: '5px' }}>
              {form.notes?.length || 0}/500 ký tự
            </div>
          </div>
          
          {error && (
            <div style={{
              backgroundColor: '#fee2e2',
              color: '#be123c',
              padding: '12px 16px',
              borderRadius: '12px',
              marginBottom: '20px',
              fontSize: '15px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
              {error}
            </div>
          )}
          
          {message && (
            <div style={{
              backgroundColor: '#dcfce7',
              color: '#16a34a',
              padding: '12px 16px',
              borderRadius: '12px',
              marginBottom: '20px',
              fontSize: '15px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <FaCheckCircle />
              {message}
            </div>
          )}
          
          <button 
            type="submit" 
            disabled={loading || loadingProfile}
            style={{
              width: '100%',
              padding: '14px',
              borderRadius: '14px',
              border: 'none',
              background: 'linear-gradient(135deg, #22c55e 0%, #2563eb 100%)',
              color: 'white',
              fontSize: '18px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              boxShadow: '0 4px 12px rgba(37, 99, 235, 0.2)',
              transition: 'all 0.2s ease',
              opacity: loading || loadingProfile ? 0.7 : 1,
              pointerEvents: loading || loadingProfile ? 'none' : 'auto',
            }}
          >
            {loading ? (
              <>
                <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="2" x2="12" y2="6"></line>
                  <line x1="12" y1="18" x2="12" y2="22"></line>
                  <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line>
                  <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line>
                  <line x1="2" y1="12" x2="6" y2="12"></line>
                  <line x1="18" y1="12" x2="22" y2="12"></line>
                  <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line>
                  <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
                </svg>
                {log ? "Đang cập nhật..." : "Đang tạo..."}
              </>
            ) : (
              <>
                <FaCheckCircle size={20} />
                {log ? "Cập nhật log" : "Cập nhật tiến độ"}
              </>
            )}
          </button>
        </>
      )}
    </form>
  );
};

export default SmokingProgressForm; 