import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const Voting = () => {
  const { refreshUser } = useAuth();
  const [projects, setProjects] = useState([]);
  const [votingStatus, setVotingStatus] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmMode, setConfirmMode] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [projectsRes, statusRes] = await Promise.all([
          api.get('/projects'),
          api.get('/voting/status')
        ]);
        setProjects(projectsRes.data);
        setVotingStatus(statusRes.data);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
  }, []);

  const handleVote = async () => {
    if (!selectedProject) return;
    setSubmitting(true);

    try {
      const { data } = await api.post('/voting/vote', { projectId: selectedProject });
      toast.success(data.message);
      setVotingStatus(prev => ({ ...prev, hasVoted: true, votedProject: selectedProject }));
      setConfirmMode(false);
      await refreshUser();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro ao votar');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="container">
      <h1 className="page-title">🗳️ Votação - Melhor Projeto</h1>

      {!votingStatus?.isOpen && !votingStatus?.hasVoted && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>⏳</div>
          <h2>Votação não está aberta</h2>
          <p style={{ color: 'var(--text-light)' }}>Aguarde o administrador abrir o período de votação.</p>
        </div>
      )}

      {votingStatus?.hasVoted && (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>✅</div>
          <h2>Voto registrado!</h2>
          <p style={{ color: 'var(--text-light)', marginTop: 8 }}>
            Você já votou. Cada aluno pode votar apenas uma vez.
          </p>
        </div>
      )}

      {votingStatus?.isOpen && !votingStatus?.hasVoted && (
        <>
          <div className="card" style={{ marginBottom: 20, background: '#e8f5e9', border: '1px solid #a5d6a7' }}>
            <p style={{ color: 'var(--success)', fontWeight: 600 }}>
              ✅ Votação aberta! Selecione o projeto que você considera o melhor.
              <br />
              <small style={{ fontWeight: 400 }}>⚠️ Atenção: seu voto é único e não pode ser alterado.</small>
            </p>
          </div>

          {confirmMode ? (
            <div className="card" style={{ textAlign: 'center' }}>
              <h3 style={{ marginBottom: 12 }}>Confirmar voto</h3>
              <p style={{ marginBottom: 20 }}>
                Você irá votar em: <strong>{projects.find(p => p._id === selectedProject)?.title}</strong>
              </p>
              <p style={{ color: 'var(--danger)', marginBottom: 20, fontSize: 14 }}>
                Esta ação não pode ser desfeita!
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
                <button className="btn-outline" onClick={() => setConfirmMode(false)} disabled={submitting}>Cancelar</button>
                <button className="btn-accent" onClick={handleVote} disabled={submitting}>
                  {submitting ? 'Votando...' : '✅ Confirmar Voto'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid-2">
                {projects.map(project => (
                  <div
                    key={project._id}
                    className="card"
                    style={{
                      cursor: 'pointer',
                      border: selectedProject === project._id ? '3px solid var(--accent)' : '3px solid transparent',
                      transition: 'border-color 0.2s'
                    }}
                    onClick={() => setSelectedProject(project._id)}
                  >
                    {project.imageUrl && (
                      <img
                        src={project.imageUrl}
                        alt={project.title}
                        style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 8, marginBottom: 12 }}
                      />
                    )}
                    <h3 style={{ color: 'var(--primary)' }}>{project.title}</h3>
                    <p style={{ color: 'var(--text-light)', fontSize: 14, margin: '8px 0' }}>{project.description?.slice(0, 150)}...</p>
                    <div style={{ fontSize: 13 }}>
                      <span className="badge badge-info">{project.course}</span>
                      {project.boothNumber && <span style={{ marginLeft: 8 }}>Stand: {project.boothNumber}</span>}
                    </div>
                    {project.team?.length > 0 && (
                      <div style={{ fontSize: 12, color: 'var(--text-light)', marginTop: 8 }}>
                        Equipe: {project.team.map(t => t.name).join(', ')}
                      </div>
                    )}

                    {selectedProject === project._id && (
                      <div style={{ marginTop: 12, padding: 8, background: '#fff3e0', borderRadius: 6, textAlign: 'center' }}>
                        <strong style={{ color: 'var(--accent)' }}>✓ Selecionado</strong>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {selectedProject && (
                <div style={{ position: 'sticky', bottom: 20, marginTop: 20 }}>
                  <button
                    className="btn-accent"
                    style={{ width: '100%', padding: 16, fontSize: 18 }}
                    onClick={() => setConfirmMode(true)}
                  >
                    Votar neste projeto →
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default Voting;
