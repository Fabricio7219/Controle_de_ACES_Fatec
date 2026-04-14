const express = require('express');
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const { auth } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard - Dashboard do aluno
router.get('/', auth, async (req, res) => {
  try {
    const student = await Student.findById(req.user._id)
      .select('name ra course totalPoints hasVoted votedProject faceRegistered deviceFingerprint emailVerified')
      .populate('votedProject', 'title');

    const attendances = await Attendance.find({ student: req.user._id })
      .populate('lecture', 'title date startTime location pointsValue')
      .sort({ checkedInAt: -1 });

    const lectureCount = attendances.filter(a => a.type === 'lecture').length;
    const fairCount = attendances.filter(a => a.type === 'fair').length;

    res.json({
      student: student.toObject(),
      stats: {
        totalPoints: student.totalPoints,
        lectureCount,
        fairCount,
        totalAttendances: attendances.length,
        hasVoted: student.hasVoted,
        faceRegistered: student.faceRegistered,
        deviceBound: !!student.deviceFingerprint
      },
      attendances
    });
  } catch (err) {
    console.error('Erro no dashboard:', err);
    res.status(500).json({ error: 'Erro ao carregar dashboard' });
  }
});

module.exports = router;
