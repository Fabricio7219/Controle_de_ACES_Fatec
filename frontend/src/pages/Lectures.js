import React, { useEffect, useState } from 'react';
import api from '../services/api';

const Lectures = () => {
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/lectures');
        setLectures(data);
      } catch { /* ignore */ }
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="container">
      <h1 className="page-title">Palestras FatecWeek</h1>

      {lectures.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: 'var(--text-light)' }}>Nenhuma palestra disponível no momento.</p>
        </div>
      ) : (
        <div className="grid-2">
          {lectures.map(lecture => (
            <div key={lecture._id} className="card">
              <h3 style={{ marginBottom: 8, color: 'var(--primary)' }}>{lecture.title}</h3>
              <p style={{ color: 'var(--text-light)', fontSize: 14, marginBottom: 12 }}>{lecture.description}</p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
                <div>👤 <strong>{lecture.speaker}</strong></div>
                <div>📍 {lecture.location}</div>
                <div>📅 {new Date(lecture.date).toLocaleDateString('pt-BR')} | ⏰ {lecture.startTime} - {lecture.endTime}</div>
                <div>👥 Capacidade: {lecture.capacity}</div>
                <div>⭐ <strong>{Number(lecture.pointsValue || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} pontos</strong></div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Lectures;
