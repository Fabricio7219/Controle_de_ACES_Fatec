import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';

const Register = () => {
  const { register } = useAuth();
  const [form, setForm] = useState({ ra: '', name: '', email: '', password: '', confirmPassword: '', course: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const courses = [
    'Análise e Desenvolvimento de Sistemas',
    'Gestão Empresarial',
    'Logística',
    'Comércio Exterior',
    'Gestão da Tecnologia da Informação',
    'Sistemas para Internet',
    'Banco de Dados',
    'Desenvolvimento de Software Multiplataforma',
    'Outro'
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'ra') {
      setForm(prev => ({ ...prev, [name]: value.replace(/\D/g, '') }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      return toast.error('Senhas não coincidem');
    }

    if (form.password.length < 8) {
      return toast.error('Senha deve ter no mínimo 8 caracteres');
    }

    if (!form.email.endsWith('@fatec.sp.gov.br')) {
      return toast.error('Use seu e-mail institucional (@fatec.sp.gov.br)');
    }

    setLoading(true);
    try {
      await register({
        ra: form.ra,
        name: form.name,
        email: form.email,
        password: form.password,
        course: form.course
      });
      setSuccess(true);
      toast.success('Cadastro realizado! Verifique seu e-mail.');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erro no cadastro');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="container" style={{ maxWidth: 420, marginTop: 60 }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📧</div>
          <h2>Verifique seu e-mail!</h2>
          <p style={{ color: 'var(--text-light)', margin: '12px 0 20px' }}>
            Enviamos um link de confirmação para <strong>{form.email}</strong>.
            Clique no link para ativar sua conta.
          </p>
          <Link to="/login">
            <button className="btn-primary">Ir para Login</button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: 480, marginTop: 40 }}>
      <div className="card">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: 24, color: 'var(--primary-dark)' }}>Cadastro FatecWeek</h1>
          <p style={{ color: 'var(--text-light)', marginTop: 8 }}>Preencha seus dados para participar</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>RA (Registro Acadêmico)</label>
            <input name="ra" placeholder="Seu RA" value={form.ra} onChange={handleChange} maxLength={13} required />
          </div>

          <div className="form-group">
            <label>Nome completo</label>
            <input name="name" placeholder="Nome completo" value={form.name} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>E-mail institucional</label>
            <input name="email" type="email" placeholder="seunome@fatec.sp.gov.br" value={form.email} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Curso</label>
            <select name="course" value={form.course} onChange={handleChange} required>
              <option value="">Selecione seu curso</option>
              {courses.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label>Senha (mínimo 8 caracteres)</label>
            <input name="password" type="password" placeholder="Crie uma senha" value={form.password} onChange={handleChange} minLength={8} required />
          </div>

          <div className="form-group">
            <label>Confirmar senha</label>
            <input name="confirmPassword" type="password" placeholder="Repita a senha" value={form.confirmPassword} onChange={handleChange} required />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', padding: 12, fontSize: 16, marginTop: 8 }} disabled={loading}>
            {loading ? 'Cadastrando...' : 'Cadastrar'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-light)' }}>
          Já tem conta? <Link to="/login">Faça login</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
