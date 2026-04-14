import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../services/api';

const COLORS = ['#1a237e', '#3949ab', '#5c6bc0', '#7986cb', '#9fa8da', '#c5cae9', '#ff6f00', '#ff8f00', '#ffa000', '#ffb300'];
const formatPoints = (value) => Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const AdminReports = () => {
  const [tab, setTab] = useState('attendance');
  const [attendanceData, setAttendanceData] = useState(null);
  const [votingData, setVotingData] = useState(null);
  const [ranking, setRanking] = useState([]);
  const [students, setStudents] = useState({ students: [], total: 0 });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [attRes, voteRes, rankRes, studRes] = await Promise.all([
          api.get('/admin/attendance-report'),
          api.get('/admin/voting-report'),
          api.get('/admin/points-ranking'),
          api.get('/admin/students')
        ]);
        setAttendanceData(attRes.data);
        setVotingData(voteRes.data);
        setRanking(rankRes.data);
        setStudents(studRes.data);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
  }, []);

  const searchStudents = async () => {
    try {
      const { data } = await api.get(`/admin/students?search=${encodeURIComponent(searchTerm)}`);
      setStudents(data);
    } catch { /* ignore */ }
  };

  const resetDevice = async (id) => {
    if (!window.confirm('Desvincular dispositivo deste aluno?')) return;
    try {
      await api.put(`/admin/students/${id}/reset-device`);
      searchStudents();
    } catch { /* ignore */ }
  };

  const resetFace = async (id) => {
    if (!window.confirm('Remover registro facial deste aluno?')) return;
    try {
      await api.put(`/admin/students/${id}/reset-face`);
      searchStudents();
    } catch { /* ignore */ }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="container">
      <h1 className="page-title">📊 Relatórios</h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {['attendance', 'voting', 'ranking', 'students'].map(t => (
          <button
            key={t}
            className={tab === t ? 'btn-primary' : 'btn-outline'}
            onClick={() => setTab(t)}
          >
            {{ attendance: '📋 Presenças', voting: '🗳️ Votação', ranking: '🏆 Ranking', students: '👥 Alunos' }[t]}
          </button>
        ))}
      </div>

      {tab === 'attendance' && attendanceData && (
        <>
          <div className="card" style={{ marginBottom: 24 }}>
            <h3 style={{ marginBottom: 16 }}>Presenças por Palestra</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={attendanceData.byLecture}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="title" tick={{ fontSize: 12 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#1a237e" name="Total" />
                <Bar dataKey="faceVerified" fill="#ff6f00" name="Facial OK" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 16 }}>Últimas Presenças</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr><th>Aluno</th><th>RA</th><th>Tipo</th><th>Evento</th><th>Data</th><th>Facial</th></tr>
                </thead>
                <tbody>
                  {attendanceData.attendances?.slice(0, 50).map(a => (
                    <tr key={a._id}>
                      <td>{a.student?.name}</td>
                      <td>{a.student?.ra}</td>
                      <td><span className={`badge ${a.type === 'lecture' ? 'badge-info' : 'badge-success'}`}>{a.type === 'lecture' ? 'Palestra' : 'Feira'}</span></td>
                      <td>{a.lecture?.title || 'Feira'}</td>
                      <td>{new Date(a.checkedInAt).toLocaleString('pt-BR')}</td>
                      <td>{a.faceVerified ? '✅' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'voting' && votingData && (
        <>
          <div className="grid-2" style={{ marginBottom: 24 }}>
            <div className="card">
              <h3 style={{ marginBottom: 16 }}>Votos por Projeto</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={votingData.results?.slice(0, 10)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="title" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="voteCount" fill="#1a237e" name="Votos" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h3 style={{ marginBottom: 16 }}>Votos por Curso</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={votingData.byCourse} dataKey="count" nameKey="_id" cx="50%" cy="50%" outerRadius={100} label>
                    {votingData.byCourse?.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 4 }}>Total de votos: <strong>{votingData.totalVotes}</strong></h3>
            <div className="table-container" style={{ marginTop: 16 }}>
              <table>
                <thead>
                  <tr><th>#</th><th>Projeto</th><th>Curso</th><th>Votos</th></tr>
                </thead>
                <tbody>
                  {votingData.results?.map((p, i) => (
                    <tr key={p._id}>
                      <td>{i + 1}</td>
                      <td><strong>{p.title}</strong></td>
                      <td>{p.course}</td>
                      <td><strong>{p.voteCount}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'ranking' && (
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>🏆 Ranking de Pontos</h3>
          <div className="table-container">
            <table>
              <thead>
                <tr><th>#</th><th>Aluno</th><th>RA</th><th>Curso</th><th>Pontos</th></tr>
              </thead>
              <tbody>
                {ranking.map((s, i) => (
                  <tr key={s._id}>
                    <td style={{ fontWeight: i < 3 ? 700 : 400, fontSize: i < 3 ? 18 : 14 }}>
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                    </td>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.ra}</td>
                    <td>{s.course}</td>
                    <td><strong>{formatPoints(s.totalPoints)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="card">
          <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              placeholder="Buscar por nome, RA ou e-mail..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchStudents()}
              style={{ flex: 1 }}
            />
            <button className="btn-primary" onClick={searchStudents}>Buscar</button>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr><th>Nome</th><th>RA</th><th>E-mail</th><th>Curso</th><th>Pontos</th><th>Dispositivo</th><th>Facial</th><th>Ações</th></tr>
              </thead>
              <tbody>
                {students.students?.map(s => (
                  <tr key={s._id}>
                    <td>{s.name}</td>
                    <td>{s.ra}</td>
                    <td style={{ fontSize: 12 }}>{s.email}</td>
                    <td>{s.course}</td>
                    <td><strong>{formatPoints(s.totalPoints)}</strong></td>
                    <td>
                      <span className={`badge ${s.deviceFingerprint ? 'badge-success' : 'badge-warning'}`}>
                        {s.deviceFingerprint ? 'Vinc.' : 'Não'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${s.faceRegistered ? 'badge-success' : 'badge-warning'}`}>
                        {s.faceRegistered ? 'Sim' : 'Não'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {s.deviceFingerprint && <button className="btn-sm btn-outline" onClick={() => resetDevice(s._id)} title="Desvincular dispositivo">📱</button>}
                        {s.faceRegistered && <button className="btn-sm btn-outline" onClick={() => resetFace(s._id)} title="Remover facial">📷</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p style={{ textAlign: 'center', marginTop: 12, color: 'var(--text-light)', fontSize: 13 }}>
            Exibindo {students.students?.length} de {students.total} alunos
          </p>
        </div>
      )}
    </div>
  );
};

export default AdminReports;
