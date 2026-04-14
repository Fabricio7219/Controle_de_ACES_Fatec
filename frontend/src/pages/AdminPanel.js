import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../services/api';

const AdminPanel = () => {
  const [overview, setOverview] = useState(null);
  const [votingOpen, setVotingOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [overviewRes, votingRes] = await Promise.all([
          api.get('/admin/overview'),
          api.get('/voting/status')
        ]);
        setOverview(overviewRes.data);
        setVotingOpen(votingRes.data.isOpen);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
  }, []);

  const toggleVoting = async () => {
    try {
      const { data } = await api.post('/voting/toggle');
      setVotingOpen(data.isOpen);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro');
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="container">
      <h1 className="page-title">⚙️ Painel Administrativo</h1>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-value">{overview?.totalStudents || 0}</div>
          <div className="stat-label">Alunos Cadastrados</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{overview?.verifiedStudents || 0}</div>
          <div className="stat-label">E-mails Verificados</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{overview?.totalAttendances || 0}</div>
          <div className="stat-label">Presenças</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{overview?.totalVotes || 0}</div>
          <div className="stat-label">Votos</div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-value">{overview?.totalLectures || 0}</div>
          <div className="stat-label">Palestras Ativas</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{overview?.totalProjects || 0}</div>
          <div className="stat-label">Projetos Ativos</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16 }}>🗳️ Controle de Votação</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span>Status: </span>
          <span className={`badge ${votingOpen ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: 14, padding: '6px 16px' }}>
            {votingOpen ? 'ABERTA' : 'FECHADA'}
          </span>
          <button className={votingOpen ? 'btn-danger' : 'btn-primary'} onClick={toggleVoting}>
            {votingOpen ? '🔒 Fechar Votação' : '🔓 Abrir Votação'}
          </button>
        </div>
      </div>

      <div className="grid-3">
        <Link to="/admin/palestras" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>📖</div>
            <h3>Gerenciar Palestras</h3>
          </div>
        </Link>
        <Link to="/admin/projetos" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>🏗️</div>
            <h3>Gerenciar Projetos</h3>
          </div>
        </Link>
        <Link to="/admin/relatorios" style={{ textDecoration: 'none' }}>
          <div className="card" style={{ textAlign: 'center', cursor: 'pointer' }}>
            <div style={{ fontSize: 36, marginBottom: 8 }}>📊</div>
            <h3>Relatórios</h3>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default AdminPanel;
