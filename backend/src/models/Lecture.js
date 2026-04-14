const mongoose = require('mongoose');

const lectureSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  speaker: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: Date,
    required: true
  },
  startTime: {
    type: String,
    required: true
  },
  endTime: {
    type: String,
    required: true
  },
  capacity: {
    type: Number,
    required: true,
    min: 1
  },
  pointsValue: {
    type: Number,
    default: 0.25,
    min: 0
  },
  attendees: [{
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
    checkedInAt: { type: Date },
    faceVerified: { type: Boolean, default: false }
  }],
  active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

lectureSchema.index({ date: 1 });
lectureSchema.index({ 'attendees.student': 1 });

module.exports = mongoose.model('Lecture', lectureSchema);
