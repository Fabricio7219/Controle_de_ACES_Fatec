import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';

const AdminLectures = () => {
  const [lectures, setLectures] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', speaker: '', location: '', date: '', startTime: '', endTime: '', capacity: '', pointsValue: '0.25' });
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get('/lectures');
      setLectures(data);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const resetForm = () => {
    setForm({ title: '', description: '', speaker: '', location: '', date: '', startTime: '', endTime: '', capacity: '', pointsValue: '0.25' });
    setEditing(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/lectures/${editing}`, form);
        toast.success('Palestra atualizada!');
      } else {
        await api.post('/lectures', form);
        toast.success('Palestra criada!');
      }
      resetForm();
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro');
    }
  };

  const handleEdit = (lecture) => {
    setForm({
      title: lecture.title,
      description: lecture.description || '',
      speaker: lecture.speaker,
      location: lecture.location,
      date: lecture.date?.split('T')[0] || '',
      startTime: lecture.startTime,
      endTime: lecture.endTime,
      capacity: String(lecture.capacity),
      pointsValue: String(lecture.pointsValue)
    });
    setEditing(lecture._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Desativar esta palestra?')) return;
    try {
      await api.delete(`/lectures/${id}`);
      toast.success('Palestra desativada');
      load();
    } catch (err) {
      toast.error('Erro ao desativar');
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>📖 Gerenciar Palestras</h1>
        <button className="btn-primary" onClick={() => { resetForm(); setShowForm(!showForm); }}>
          {showForm ? 'Cancelar' : '+ Nova Palestra'}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 16 }}>{editing ? 'Editar Palestra' : 'Nova Palestra'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              <div className="form-group">
                <label>Título</label>
                <input name="title" value={form.title} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Palestrante</label>
                <input name="speaker" value={form.speaker} onChange={handleChange} required />
              </div>
            </div>
            <div className="form-group">
              <label>Descrição</label>
              <textarea name="description" value={form.description} onChange={handleChange} rows={3} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Local</label>
                <input name="location" value={form.location} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Data</label>
                <input name="date" type="date" value={form.date} onChange={handleChange} required />
              </div>
            </div>
            <div className="grid-4">
              <div className="form-group">
                <label>Início</label>
                <input name="startTime" type="time" value={form.startTime} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Término</label>
                <input name="endTime" type="time" value={form.endTime} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Capacidade</label>
                <input name="capacity" type="number" value={form.capacity} onChange={handleChange} min="1" required />
              </div>
              <div className="form-group">
                <label>Pontos</label>
                <input name="pointsValue" type="number" value={form.pointsValue} onChange={handleChange} min="0" step="0.25" />
              </div>
            </div>
            <button type="submit" className="btn-primary">{editing ? 'Salvar Alterações' : 'Criar Palestra'}</button>
          </form>
        </div>
      )}

      <div className="table-container card">
        <table>
          <thead>
            <tr>
              <th>Título</th>
              <th>Palestrante</th>
              <th>Data</th>
              <th>Horário</th>
              <th>Local</th>
              <th>Capacidade</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {lectures.map(l => (
              <tr key={l._id}>
                <td><strong>{l.title}</strong></td>
                <td>{l.speaker}</td>
                <td>{new Date(l.date).toLocaleDateString('pt-BR')}</td>
                <td>{l.startTime} - {l.endTime}</td>
                <td>{l.location}</td>
                <td>{l.capacity}</td>
                <td>
                  <button className="btn-sm btn-outline" style={{ marginRight: 6 }} onClick={() => handleEdit(l)}>Editar</button>
                  <button className="btn-sm btn-danger" onClick={() => handleDelete(l._id)}>Remover</button>
                </td>
              </tr>
            ))}
            {lectures.length === 0 && (
              <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-light)' }}>Nenhuma palestra cadastrada</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminLectures;
