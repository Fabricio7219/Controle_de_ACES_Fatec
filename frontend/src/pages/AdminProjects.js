import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../services/api';

const AdminProjects = () => {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', course: '', category: '', boothNumber: '', team: '' });
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleChange = (e) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const resetForm = () => {
    setForm({ title: '', description: '', course: '', category: '', boothNumber: '', team: '' });
    setEditing(null);
    setShowForm(false);
    setImageFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (key === 'team' && val) {
          const teamArr = val
            .split(',')
            .map(entry => {
              const [namePart, raPart] = entry.split('-');
              return {
                name: namePart?.trim(),
                ra: raPart?.trim() || ''
              };
            })
            .filter(t => t.name);
          formData.append('team', JSON.stringify(teamArr));
        } else {
          formData.append(key, val);
        }
      });
      if (imageFile) formData.append('image', imageFile);

      if (editing) {
        await api.put(`/projects/${editing}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Projeto atualizado!');
      } else {
        await api.post('/projects', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
        toast.success('Projeto criado!');
      }
      resetForm();
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro');
    }
  };

  const handleEdit = (project) => {
    setForm({
      title: project.title,
      description: project.description,
      course: project.course,
      category: project.category || '',
      boothNumber: project.boothNumber || '',
      team: project.team?.map(t => t.ra ? `${t.name} - ${t.ra}` : t.name).join(', ') || ''
    });
    setEditing(project._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Desativar este projeto?')) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Projeto desativado');
      load();
    } catch (err) {
      toast.error('Erro ao desativar');
    }
  };

  if (loading) return <div className="loading"><div className="spinner" /></div>;

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>🏗️ Gerenciar Projetos</h1>
        <button className="btn-primary" onClick={() => { resetForm(); setShowForm(!showForm); }}>
          {showForm ? 'Cancelar' : '+ Novo Projeto'}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ marginBottom: 16 }}>{editing ? 'Editar Projeto' : 'Novo Projeto'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Título</label>
              <input name="title" value={form.title} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Descrição</label>
              <textarea name="description" value={form.description} onChange={handleChange} rows={4} required />
            </div>
            <div className="grid-3">
              <div className="form-group">
                <label>Curso</label>
                <input name="course" value={form.course} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Categoria</label>
                <input name="category" value={form.category} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label>Nº do Stand</label>
                <input name="boothNumber" value={form.boothNumber} onChange={handleChange} />
              </div>
            </div>
            <div className="form-group">
              <label>Equipe (Nome - RA, separados por vírgula)</label>
              <input name="team" value={form.team} onChange={handleChange} placeholder="João Silva - 123456, Maria Santos - 654321" />
            </div>
            <div className="form-group">
              <label>Imagem do projeto</label>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setImageFile(e.target.files[0])} />
            </div>
            <button type="submit" className="btn-primary">{editing ? 'Salvar Alterações' : 'Criar Projeto'}</button>
          </form>
        </div>
      )}

      <div className="grid-2">
        {projects.map(p => (
          <div key={p._id} className="card">
            {p.imageUrl && <img src={p.imageUrl} alt={p.title} style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 8, marginBottom: 12 }} />}
            <h3>{p.title}</h3>
            <p style={{ color: 'var(--text-light)', fontSize: 14, margin: '8px 0' }}>{p.description?.slice(0, 120)}...</p>
            <div style={{ fontSize: 13, marginBottom: 8 }}>
              <span className="badge badge-info">{p.course}</span>
              {p.category && <span className="badge badge-warning" style={{ marginLeft: 6 }}>{p.category}</span>}
              {p.boothNumber && <span style={{ marginLeft: 6 }}>Stand: {p.boothNumber}</span>}
            </div>
            <div style={{ fontSize: 14, fontWeight: 600 }}>🗳️ {p.voteCount} votos</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="btn-sm btn-outline" onClick={() => handleEdit(p)}>Editar</button>
              <button className="btn-sm btn-danger" onClick={() => handleDelete(p._id)}>Remover</button>
            </div>
          </div>
        ))}
        {projects.length === 0 && (
          <div className="card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 40 }}>
            <p style={{ color: 'var(--text-light)' }}>Nenhum projeto cadastrado</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProjects;
