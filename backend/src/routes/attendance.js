const express = require('express');
const Attendance = require('../models/Attendance');
const Lecture = require('../models/Lecture');
const Student = require('../models/Student');
const { FAIR_CHECKIN_POINTS, recalculateStudentPoints } = require('../utils/points');
const { auth, deviceCheck } = require('../middleware/auth');

const router = express.Router();
const faceRecognitionRequired = process.env.FACE_RECOGNITION_REQUIRED !== 'false';

// POST /api/attendance/lecture/:lectureId - Check-in em palestra
router.post('/lecture/:lectureId', auth, deviceCheck, async (req, res) => {
  try {
    const { faceDescriptor } = req.body;
    const studentId = req.user._id;
    const lectureId = req.params.lectureId;

    // Verificar se a palestra existe e está ativa
    const lecture = await Lecture.findById(lectureId);
    if (!lecture || !lecture.active) {
      return res.status(404).json({ error: 'Palestra não encontrada ou inativa' });
    }

    // Verificar lotação
    if (lecture.attendees.length >= lecture.capacity) {
      return res.status(400).json({ error: 'Palestra lotada' });
    }

    // Verificar presença duplicada
    const existingAttendance = await Attendance.findOne({ student: studentId, lecture: lectureId });
    if (existingAttendance) {
      return res.status(409).json({ error: 'Presença já registrada nesta palestra' });
    }

    // Verificar reconhecimento facial
    let faceVerified = !faceRecognitionRequired;
    if (faceRecognitionRequired && faceDescriptor && req.user.faceRegistered) {
      const fullStudent = await Student.findById(studentId).select('faceDescriptor');
      if (fullStudent.faceDescriptor && fullStudent.faceDescriptor.length > 0) {
        const distance = euclideanDistance(faceDescriptor, fullStudent.faceDescriptor);
        faceVerified = distance < 0.6; // threshold de similaridade
      }
    }

    if (faceRecognitionRequired && req.user.faceRegistered && !faceVerified) {
      return res.status(403).json({
        error: 'Reconhecimento facial falhou. Tente novamente ou procure um organizador.'
      });
    }

    // Registrar presença
    const attendance = new Attendance({
      student: studentId,
      lecture: lectureId,
      type: 'lecture',
      faceVerified,
      deviceFingerprint: req.deviceFingerprint,
      pointsAwarded: lecture.pointsValue,
      ipAddress: req.ip
    });

    await attendance.save();

    // Atualizar palestra
    lecture.attendees.push({
      student: studentId,
      checkedInAt: new Date(),
      faceVerified
    });
    await lecture.save();

    // Recalcular pontuação do aluno
    await recalculateStudentPoints(studentId);

    res.status(201).json({
      message: 'Presença registrada com sucesso!',
      pointsAwarded: lecture.pointsValue,
      faceVerified
    });
  } catch (err) {
    console.error('Erro no check-in de palestra:', err);
    res.status(500).json({ error: 'Erro ao registrar presença' });
  }
});

// POST /api/attendance/fair - Check-in na feira de exposição
router.post('/fair', auth, deviceCheck, async (req, res) => {
  try {
    const { faceDescriptor } = req.body;
    const studentId = req.user._id;

    // Verificar presença duplicada na feira (uma por dia)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingAttendance = await Attendance.findOne({
      student: studentId,
      type: 'fair',
      checkedInAt: { $gte: today, $lt: tomorrow }
    });

    if (existingAttendance) {
      return res.status(409).json({ error: 'Presença na feira já registrada hoje' });
    }

    // Verificar reconhecimento facial
    let faceVerified = !faceRecognitionRequired;
    if (faceRecognitionRequired && faceDescriptor && req.user.faceRegistered) {
      const fullStudent = await Student.findById(studentId).select('faceDescriptor');
      if (fullStudent.faceDescriptor && fullStudent.faceDescriptor.length > 0) {
        const distance = euclideanDistance(faceDescriptor, fullStudent.faceDescriptor);
        faceVerified = distance < 0.6;
      }
    }

    if (faceRecognitionRequired && req.user.faceRegistered && !faceVerified) {
      return res.status(403).json({
        error: 'Reconhecimento facial falhou. Tente novamente ou procure um organizador.'
      });
    }

    const fairPoints = FAIR_CHECKIN_POINTS;

    const attendance = new Attendance({
      student: studentId,
      type: 'fair',
      faceVerified,
      deviceFingerprint: req.deviceFingerprint,
      pointsAwarded: fairPoints,
      ipAddress: req.ip
    });

    await attendance.save();

    await recalculateStudentPoints(studentId);

    res.status(201).json({
      message: 'Presença na feira registrada!',
      pointsAwarded: fairPoints,
      faceVerified
    });
  } catch (err) {
    console.error('Erro no check-in da feira:', err);
    res.status(500).json({ error: 'Erro ao registrar presença' });
  }
});

// POST /api/attendance/register-face - Registrar rosto do aluno
router.post('/register-face', auth, async (req, res) => {
  try {
    let { faceDescriptor } = req.body;

    if (!faceRecognitionRequired && (!Array.isArray(faceDescriptor) || faceDescriptor.length !== 128)) {
      faceDescriptor = Array.from({ length: 128 }, (_, i) => Number((i * 0.001).toFixed(6)));
    }

    if (!faceDescriptor || !Array.isArray(faceDescriptor) || faceDescriptor.length !== 128) {
      return res.status(400).json({ error: 'Descritor facial inválido. Deve conter 128 pontos.' });
    }

    // Validar que são números válidos
    const isValid = faceDescriptor.every(n => typeof n === 'number' && isFinite(n));
    if (!isValid) {
      return res.status(400).json({ error: 'Descritor facial contém valores inválidos' });
    }

    await Student.findByIdAndUpdate(req.user._id, {
      faceDescriptor,
      faceRegistered: true
    });

    res.json({
      message: faceRecognitionRequired
        ? 'Rosto registrado com sucesso!'
        : 'Rosto liberado com sucesso em modo de testes!'
    });
  } catch (err) {
    console.error('Erro ao registrar rosto:', err);
    res.status(500).json({ error: 'Erro ao registrar rosto' });
  }
});

// GET /api/attendance/my - Minhas presenças
router.get('/my', auth, async (req, res) => {
  try {
    const attendances = await Attendance.find({ student: req.user._id })
      .populate('lecture', 'title date startTime location')
      .sort({ checkedInAt: -1 });

    res.json(attendances);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar presenças' });
  }
});

// Função utilitária: distância euclidiana entre dois descritores faciais
function euclideanDistance(desc1, desc2) {
  if (!desc1 || !desc2 || desc1.length !== desc2.length) return Infinity;
  let sum = 0;
  for (let i = 0; i < desc1.length; i++) {
    const diff = desc1[i] - desc2[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

module.exports = router;
