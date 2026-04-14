const express = require('express');
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const Vote = require('../models/Vote');
const Project = require('../models/Project');
const Lecture = require('../models/Lecture');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/admin/overview - Visão geral
router.get('/overview', auth, adminOnly, async (req, res) => {
  try {
    const [totalStudents, verifiedStudents, totalLectures, totalProjects, totalVotes, totalAttendances] = await Promise.all([
      Student.countDocuments({ role: 'student' }),
      Student.countDocuments({ role: 'student', emailVerified: true }),
      Lecture.countDocuments({ active: true }),
      Project.countDocuments({ active: true }),
      Vote.countDocuments(),
      Attendance.countDocuments()
    ]);

    res.json({
      totalStudents,
      verifiedStudents,
      totalLectures,
      totalProjects,
      totalVotes,
      totalAttendances,
      registrationRate: totalStudents > 0 ? ((verifiedStudents / totalStudents) * 100).toFixed(1) : 0
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar visão geral' });
  }
});

// GET /api/admin/students - Listar alunos
router.get('/students', auth, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 50, search, course } = req.query;
    const query = { role: 'student' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { ra: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    if (course) {
      query.course = course;
    }

    const students = await Student.find(query)
      .select('-password -faceDescriptor -emailVerificationToken -passwordResetToken')
      .sort({ name: 1 })
      .skip((parseInt(page, 10) - 1) * parseInt(limit, 10))
      .limit(parseInt(limit, 10));

    const total = await Student.countDocuments(query);

    res.json({
      students,
      total,
      page: parseInt(page, 10),
      pages: Math.ceil(total / parseInt(limit, 10))
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar alunos' });
  }
});

// GET /api/admin/attendance-report - Relatório de presenças
router.get('/attendance-report', auth, adminOnly, async (req, res) => {
  try {
    const { lectureId, type, date } = req.query;
    const query = {};

    if (lectureId) query.lecture = lectureId;
    if (type) query.type = type;
    if (date) {
      const d = new Date(date);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      query.checkedInAt = { $gte: d, $lt: next };
    }

    const attendances = await Attendance.find(query)
      .populate('student', 'name ra course email')
      .populate('lecture', 'title date startTime')
      .sort({ checkedInAt: -1 })
      .limit(500);

    // Agregação por palestra
    const byLecture = await Attendance.aggregate([
      { $match: { type: 'lecture' } },
      { $group: { _id: '$lecture', count: { $sum: 1 }, faceVerified: { $sum: { $cond: ['$faceVerified', 1, 0] } } } },
      { $lookup: { from: 'lectures', localField: '_id', foreignField: '_id', as: 'lecture' } },
      { $unwind: '$lecture' },
      { $project: { title: '$lecture.title', date: '$lecture.date', count: 1, faceVerified: 1 } },
      { $sort: { date: -1 } }
    ]);

    res.json({ attendances, byLecture });
  } catch (err) {
    console.error('Erro no relatório de presenças:', err);
    res.status(500).json({ error: 'Erro ao gerar relatório' });
  }
});

// GET /api/admin/voting-report - Relatório de votação
router.get('/voting-report', auth, adminOnly, async (req, res) => {
  try {
    const results = await Project.find({ active: true })
      .sort({ voteCount: -1 })
      .select('title course category voteCount boothNumber');

    const totalVotes = await Vote.countDocuments();

    const votes = await Vote.find()
      .populate('student', 'name ra course')
      .populate('project', 'title')
      .sort({ createdAt: -1 })
      .limit(200);

    // Votos por curso
    const byCourse = await Vote.aggregate([
      { $lookup: { from: 'students', localField: 'student', foreignField: '_id', as: 'studentData' } },
      { $unwind: '$studentData' },
      { $group: { _id: '$studentData.course', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({ results, totalVotes, recentVotes: votes, byCourse });
  } catch (err) {
    console.error('Erro no relatório de votação:', err);
    res.status(500).json({ error: 'Erro ao gerar relatório de votação' });
  }
});

// GET /api/admin/points-ranking - Ranking de pontos
router.get('/points-ranking', auth, adminOnly, async (req, res) => {
  try {
    const ranking = await Student.find({ role: 'student', emailVerified: true })
      .select('name ra course totalPoints')
      .sort({ totalPoints: -1 })
      .limit(100);

    res.json(ranking);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar ranking' });
  }
});

// PUT /api/admin/students/:id/reset-device - Reset de dispositivo (admin)
router.put('/students/:id/reset-device', auth, adminOnly, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, {
      deviceFingerprint: null,
      deviceBoundAt: null
    }, { new: true }).select('-password -faceDescriptor');

    if (!student) return res.status(404).json({ error: 'Aluno não encontrado' });

    res.json({ message: 'Dispositivo desvinculado', student });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao desvincular dispositivo' });
  }
});

// PUT /api/admin/students/:id/reset-face - Reset de rosto (admin)
router.put('/students/:id/reset-face', auth, adminOnly, async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, {
      faceDescriptor: null,
      faceRegistered: false
    }, { new: true }).select('-password -faceDescriptor');

    if (!student) return res.status(404).json({ error: 'Aluno não encontrado' });

    res.json({ message: 'Rosto desvinculado', student });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao desvincular rosto' });
  }
});

// PUT /api/admin/students/:id/toggle-active - Ativar/desativar aluno
router.put('/students/:id/toggle-active', auth, adminOnly, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ error: 'Aluno não encontrado' });

    student.active = !student.active;
    await student.save();

    res.json({ message: student.active ? 'Aluno ativado' : 'Aluno desativado', active: student.active });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao alterar status do aluno' });
  }
});

module.exports = router;
