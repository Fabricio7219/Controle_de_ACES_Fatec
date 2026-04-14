import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const formatPoints = (value) => Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: dashData } = await api.get('/dashboard');
        setData(dashData);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="container">
      <h1 className="page-title">Olá, {user?.name?.split(' ')[0]}! 👋</h1>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-value">{formatPoints(data?.stats?.totalPoints)}</div>
          <div className="stat-label">Pontos</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data?.stats?.lectureCount || 0}</div>
          <div className="stat-label">Palestras</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data?.stats?.fairCount || 0}</div>
          <div className="stat-label">Feira</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{data?.stats?.hasVoted ? '✓' : '—'}</div>
          <div className="stat-label">Votou</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Status da Conta</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>RA:</span><strong>{user?.ra}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Curso:</span><strong>{user?.course}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Dispositivo:</span>
              <span className={`badge ${data?.stats?.deviceBound ? 'badge-success' : 'badge-warning'}`}>
                {data?.stats?.deviceBound ? 'Vinculado' : 'Pendente'}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Rosto:</span>
              <span className={`badge ${data?.stats?.faceRegistered ? 'badge-success' : 'badge-warning'}`}>
                {data?.stats?.faceRegistered ? 'Registrado' : 'Pendente'}
              </span>
            </div>
          </div>

          {!data?.stats?.faceRegistered && (
            <Link to="/registrar-rosto">
              <button className="btn-accent" style={{ width: '100%', marginTop: 16 }}>
                📷 Registrar Rosto
              </button>
            </Link>
          )}
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Ações Rápidas</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link to="/presenca">
              <button className="btn-primary" style={{ width: '100%' }}>📋 Registrar Presença</button>
            </Link>
            <Link to="/palestras">
              <button className="btn-outline" style={{ width: '100%' }}>📖 Ver Palestras</button>
            </Link>
            <Link to="/votacao">
              <button className="btn-accent" style={{ width: '100%' }}>🗳️ Votar no Melhor Projeto</button>
            </Link>
          </div>
        </div>
      </div>

      {data?.attendances?.length > 0 && (
        <div className="card" style={{ marginTop: 24 }}>
          <h3 style={{ marginBottom: 16 }}>Presenças Recentes</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Evento</th>
                  <th>Data</th>
                  <th>Pontos</th>
                  <th>Facial</th>
                </tr>
              </thead>
              <tbody>
                {data.attendances.slice(0, 10).map(a => (
                  <tr key={a._id}>
                    <td><span className={`badge ${a.type === 'lecture' ? 'badge-info' : 'badge-success'}`}>{a.type === 'lecture' ? 'Palestra' : 'Feira'}</span></td>
                    <td>{a.lecture?.title || 'Feira de Exposição'}</td>
                    <td>{new Date(a.checkedInAt).toLocaleString('pt-BR')}</td>
                    <td><strong>+{formatPoints(a.pointsAwarded)}</strong></td>
                    <td>{a.faceVerified ? '✅' : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
