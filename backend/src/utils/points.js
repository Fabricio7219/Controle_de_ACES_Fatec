const Attendance = require('../models/Attendance');
const Project = require('../models/Project');
const Student = require('../models/Student');

const DEFAULT_LECTURE_POINTS = 0.25;
const FAIR_CHECKIN_POINTS = 0.5;
const PROJECT_EXPOSER_POINTS = 1.0;

async function recalculateStudentPoints(studentId) {
  const student = await Student.findById(studentId).select('ra');
  if (!student) return 0;

  const attendanceTotals = await Attendance.aggregate([
    { $match: { student: student._id } },
    { $group: { _id: null, total: { $sum: '$pointsAwarded' } } }
  ]);

  const attendancePoints = attendanceTotals[0]?.total || 0;
  const isProjectPresenter = await Project.exists({
    active: true,
    'team.ra': student.ra
  });

  const totalPoints = Number((attendancePoints + (isProjectPresenter ? PROJECT_EXPOSER_POINTS : 0)).toFixed(2));

  await Student.findByIdAndUpdate(student._id, { totalPoints });

  return totalPoints;
}

async function recalculateStudentsByRAs(ras = []) {
  const cleanRas = [...new Set((ras || []).map(ra => String(ra || '').trim()).filter(Boolean))];
  if (cleanRas.length === 0) return;

  const students = await Student.find({ ra: { $in: cleanRas } }).select('_id');
  await Promise.all(students.map(student => recalculateStudentPoints(student._id)));
}

function extractTeamRAs(team = []) {
  return (team || [])
    .map(member => String(member?.ra || '').trim())
    .filter(Boolean);
}

module.exports = {
  DEFAULT_LECTURE_POINTS,
  FAIR_CHECKIN_POINTS,
  PROJECT_EXPOSER_POINTS,
  recalculateStudentPoints,
  recalculateStudentsByRAs,
  extractTeamRAs
};
