require('dotenv').config();
const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Lecture = require('../models/Lecture');
const Student = require('../models/Student');
const { DEFAULT_LECTURE_POINTS, FAIR_CHECKIN_POINTS, recalculateStudentPoints } = require('../utils/points');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/fatecweek';

async function normalizePoints() {
  try {
    await mongoose.connect(MONGODB_URI);

    await Lecture.updateMany({}, { $set: { pointsValue: DEFAULT_LECTURE_POINTS } });
    await Attendance.updateMany({ type: 'fair' }, { $set: { pointsAwarded: FAIR_CHECKIN_POINTS } });
    await Attendance.updateMany({ type: 'lecture' }, { $set: { pointsAwarded: DEFAULT_LECTURE_POINTS } });

    const students = await Student.find({ role: 'student' }).select('_id');
    for (const student of students) {
      await recalculateStudentPoints(student._id);
    }

    console.log(`Pontuação normalizada para ${students.length} alunos.`);
    process.exit(0);
  } catch (err) {
    console.error('Erro ao normalizar pontuação:', err);
    process.exit(1);
  }
}

normalizePoints();
