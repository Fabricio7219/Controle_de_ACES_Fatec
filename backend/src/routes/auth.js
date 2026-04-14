const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const validator = require('validator');
const Student = require('../models/Student');
const { sendVerificationEmail } = require('../utils/email');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimiter');
const { auth } = require('../middleware/auth');

const router = express.Router();
const emailVerificationRequired = process.env.EMAIL_VERIFICATION_REQUIRED !== 'false';

// POST /api/auth/register
router.post('/register', registerLimiter, async (req, res) => {
  try {
    const { ra, name, email, password, course } = req.body;

    // Validações
    if (!ra || !name || !email || !password || !course) {
      return res.status(400).json({ error: 'Todos os campos são obrigatórios' });
    }

    if (!/^\d{6,13}$/.test(ra)) {
      return res.status(400).json({ error: 'RA deve conter entre 6 e 13 dígitos numéricos' });
    }

    if (!email.endsWith('@fatec.sp.gov.br')) {
      return res.status(400).json({ error: 'Use seu e-mail institucional (@fatec.sp.gov.br)' });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({ error: 'E-mail inválido' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Senha deve ter no mínimo 8 caracteres' });
    }

    // Verifica duplicados
    const existingStudent = await Student.findOne({ $or: [{ ra }, { email: email.toLowerCase() }] });
    if (existingStudent) {
      return res.status(409).json({ error: 'RA ou e-mail já cadastrado' });
    }

    const studentData = {
      ra,
      name: validator.escape(name.trim()),
      email: email.toLowerCase().trim(),
      password,
      course: validator.escape(course.trim()),
      emailVerified: !emailVerificationRequired
    };

    if (emailVerificationRequired) {
      studentData.emailVerificationToken = crypto.randomBytes(32).toString('hex');
      studentData.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    }

    const student = new Student(studentData);

    await student.save();

    if (emailVerificationRequired) {
      try {
        await sendVerificationEmail(student.email, student.name, student.emailVerificationToken);
      } catch (emailErr) {
        console.error('Erro ao enviar e-mail de verificação:', emailErr.message);
      }
    }

    res.status(201).json({
      message: emailVerificationRequired
        ? 'Cadastro realizado! Verifique seu e-mail institucional para ativar sua conta.'
        : 'Cadastro realizado com sucesso! Sua conta já está liberada para testes.',
      studentId: student._id
    });
  } catch (err) {
    console.error('Erro no registro:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// GET /api/auth/verify-email/:token
router.get('/verify-email/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const student = await Student.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: new Date() }
    });

    if (!student) {
      return res.status(400).json({ error: 'Token inválido ou expirado' });
    }

    student.emailVerified = true;
    student.emailVerificationToken = undefined;
    student.emailVerificationExpires = undefined;
    await student.save();

    res.json({ message: 'E-mail verificado com sucesso! Você já pode fazer login.' });
  } catch (err) {
    console.error('Erro na verificação:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { ra, password, deviceFingerprint } = req.body;

    if (!ra || !password) {
      return res.status(400).json({ error: 'RA e senha são obrigatórios' });
    }

    const student = await Student.findOne({ ra });
    if (!student || !student.active) {
      return res.status(401).json({ error: 'RA ou senha incorretos' });
    }

    const isMatch = await student.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'RA ou senha incorretos' });
    }

    if (emailVerificationRequired && !student.emailVerified) {
      return res.status(403).json({ error: 'E-mail não verificado. Confira sua caixa de entrada.' });
    }

    // Vincular dispositivo na primeira vez
    if (deviceFingerprint) {
      if (!student.deviceFingerprint) {
        student.deviceFingerprint = deviceFingerprint;
        student.deviceBoundAt = new Date();
        await student.save();
      } else if (student.deviceFingerprint !== deviceFingerprint) {
        return res.status(403).json({
          error: 'Conta vinculada a outro dispositivo. Entre em contato com a administração.'
        });
      }
    }

    const token = jwt.sign(
      { id: student._id, ra: student.ra, role: student.role },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.json({
      token,
      user: student.toSafeObject()
    });
  } catch (err) {
    console.error('Erro no login:', err);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.user._id)
      .select('-password -faceDescriptor -emailVerificationToken -passwordResetToken');
    res.json(student);
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

// POST /api/auth/resend-verification
router.post('/resend-verification', registerLimiter, async (req, res) => {
  try {
    if (!emailVerificationRequired) {
      return res.json({ message: 'Verificação de e-mail desabilitada para testes neste ambiente.' });
    }

    const { email } = req.body;
    const student = await Student.findOne({ email: email?.toLowerCase() });

    if (!student) {
      return res.json({ message: 'Se o e-mail existir, um novo link será enviado.' });
    }

    if (student.emailVerified) {
      return res.json({ message: 'E-mail já verificado. Faça login.' });
    }

    const emailVerificationToken = crypto.randomBytes(32).toString('hex');
    student.emailVerificationToken = emailVerificationToken;
    student.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await student.save();

    try {
      await sendVerificationEmail(student.email, student.name, emailVerificationToken);
    } catch (emailErr) {
      console.error('Erro ao reenviar e-mail:', emailErr.message);
    }

    res.json({ message: 'Se o e-mail existir, um novo link será enviado.' });
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});

module.exports = router;
