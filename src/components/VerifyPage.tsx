import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { authService } from '../api/services/authService';
import { Reveal } from '../animation/Reveal';
import { SlideReveal } from '../animation/SlideReveal';
import styles from './VerifyPage.module.css';
import { FaCheckCircle, FaExclamationTriangle, FaSpinner, FaSignInAlt, FaUserPlus } from 'react-icons/fa';
import { toast } from 'react-toastify';

const VerifyPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('');
  const calledRef = useRef(false);

  useEffect(() => {
    if (calledRef.current) return;
    calledRef.current = true;

    const verify = async () => {
      try {
        const code = searchParams.get('code');
        if (!code) {
          setStatus('error');
          setMessage('Không tìm thấy mã xác thực.');
          return;
        }

        const responseMessage = await authService.verifyAccount(code);
        setStatus('success');
        setMessage(responseMessage || 'Tài khoản của bạn đã được xác thực thành công!');
      } catch (error: any) {
        console.error('Lỗi xác thực:', error);
        setStatus('error');
        
        // Xử lý thông báo lỗi từ API
        let errorMessage = 'Xác thực thất bại. Mã không hợp lệ hoặc đã hết hạn.';
        
        if (error.response?.data) {
          if (typeof error.response.data === 'string') {
            errorMessage = error.response.data;
          } else if (error.response.data.message) {
            errorMessage = error.response.data.message;
          } else if (error.response.data.error) {
            errorMessage = error.response.data.error;
          }
        } else if (error.message) {
          errorMessage = error.message;
        }
        
        setMessage(errorMessage);
        toast.error(errorMessage, { 
          position: 'top-center',
          autoClose: 5000
        });
      }
    };

    verify();
  }, [searchParams]);

  const renderContent = () => {
    switch (status) {
      case 'verifying':
        return (
          <SlideReveal>
            <div className={styles.centerContent}>
              <div className={styles.iconContainer}>
                <FaSpinner className={styles.spinnerIcon} />
              </div>
              <h1 className={styles.title}>Đang xác thực tài khoản</h1>
              <p className={styles.desc}>Vui lòng chờ trong giây lát...</p>
              <div className={styles.progressBar}>
                <div className={styles.progressFill}></div>
              </div>
            </div>
          </SlideReveal>
        );
      case 'success':
        return (
          <Reveal>
            <div className={styles.centerContent}>
              <div className={`${styles.iconContainer} ${styles.successIcon}`}>
                <FaCheckCircle />
              </div>
              <h1 className={styles.title}>Xác thực thành công!</h1>
              <p className={styles.desc}>{message}</p>
              <div className={styles.confetti}></div>
              <Link
                to="/login"
                className={`${styles.button} ${styles.successButton}`}
              >
                <FaSignInAlt className={styles.buttonIcon} />
                <span>Đăng nhập ngay</span>
              </Link>
              <div className={styles.successNote}>
                Tài khoản của bạn đã sẵn sàng để sử dụng
              </div>
            </div>
          </Reveal>
        );
      case 'error':
        return (
          <Reveal>
            <div className={styles.centerContent}>
              <div className={`${styles.iconContainer} ${styles.errorIcon}`}>
                <FaExclamationTriangle />
              </div>
              <h1 className={styles.title}>Xác thực thất bại</h1>
              <p className={styles.desc}>{message}</p>
              <Link
                to="/register"
                className={`${styles.button} ${styles.errorButton}`}
              >
                <FaUserPlus className={styles.buttonIcon} />
                <span>Thử đăng ký lại</span>
              </Link>
              <div className={styles.errorNote}>
                Bạn có thể liên hệ hỗ trợ nếu vẫn gặp vấn đề
              </div>
            </div>
          </Reveal>
        );
      default:
        return null;
    }
  };

  return (
    <div className={styles.pageContainer}>
      <div className={styles.bgShape1}></div>
      <div className={styles.bgShape2}></div>
      <div className={styles.bgShape3}></div>
      <div className={styles.cardContainer}>
        <div className={styles.card}>
          <div className={styles.logoArea}>
            <img src="images/logo.png" alt="Logo" className={styles.logo} />
            <h2 className={styles.appName}>Cai thuốc lá thông minh</h2>
          </div>
          <div className={styles.contentArea}>
            {renderContent()}
          </div>
          <div className={styles.footer}>
            <p>&copy; {new Date().getFullYear()} Smoking Cessation</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyPage; 