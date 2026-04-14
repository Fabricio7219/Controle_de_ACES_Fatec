const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  lecture: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Lecture',
    default: null
  },
  type: {
    type: String,
    enum: ['lecture', 'fair'],
    required: true
  },
  faceVerified: {
    type: Boolean,
    default: false
  },
  deviceFingerprint: {
    type: String,
    required: true
  },
  pointsAwarded: {
    type: Number,
    default: 0
  },
  ipAddress: {
    type: String
  },
  checkedInAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

attendanceSchema.index({ student: 1, lecture: 1 }, { unique: true, sparse: true });
attendanceSchema.index({ student: 1, type: 1 });

module.exports = mongoose.model('Attendance', attendanceSchema);
