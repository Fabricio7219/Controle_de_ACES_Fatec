const jwt = require('jsonwebtoken');
const Student = require('../models/Student');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token de autenticação não fornecido' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const student = await Student.findById(decoded.id).select('-password -faceDescriptor');
    if (!student || !student.active) {
      return res.status(401).json({ error: 'Usuário não encontrado ou inativo' });
    }

    if (!student.emailVerified) {
      return res.status(403).json({ error: 'E-mail não verificado. Confirme seu e-mail antes de continuar.' });
    }

    req.user = student;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expirado. Faça login novamente.' });
    }
    return res.status(401).json({ error: 'Token inválido' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acesso restrito a administradores' });
  }
  next();
};

const deviceCheck = (req, res, next) => {
  const fingerprint = req.headers['x-device-fingerprint'];
  if (!fingerprint) {
    return res.status(400).json({ error: 'Identificação do dispositivo é obrigatória' });
  }

  if (req.user.deviceFingerprint && req.user.deviceFingerprint !== fingerprint) {
    return res.status(403).json({
      error: 'Este dispositivo não está vinculado à sua conta. Use o dispositivo original ou contate um administrador.'
    });
  }

  req.deviceFingerprint = fingerprint;
  next();
};

module.exports = { auth, adminOnly, deviceCheck };
