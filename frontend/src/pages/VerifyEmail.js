import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';

const VerifyEmail = () => {
  const { token } = useParams();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verify = async () => {
      try {
        const { data } = await api.get(`/auth/verify-email/${token}`);
        setStatus('success');
        setMessage(data.message);
      } catch (err) {
        setStatus('error');
        setMessage(err.response?.data?.error || 'Erro ao verificar e-mail');
      }
    };
    verify();
  }, [token]);

  return (
    <div className="container" style={{ maxWidth: 420, marginTop: 80 }}>
      <div className="card" style={{ textAlign: 'center' }}>
        {status === 'loading' && (
          <>
            <div className="spinner" style={{ margin: '20px auto' }} />
            <p>Verificando seu e-mail...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
            <h2>E-mail verificado!</h2>
            <p style={{ color: 'var(--text-light)', margin: '12px 0 20px' }}>{message}</p>
            <Link to="/login"><button className="btn-primary">Fazer Login</button></Link>
          </>
        )}
        {status === 'error' && (
          <>
            <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
            <h2>Erro na verificação</h2>
            <p style={{ color: 'var(--danger)', margin: '12px 0 20px' }}>{message}</p>
            <Link to="/login"><button className="btn-outline">Voltar ao Login</button></Link>
          </>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
