const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true,
    unique: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    required: true
  },
  deviceFingerprint: {
    type: String,
    required: true
  },
  ipAddress: {
    type: String
  }
}, {
  timestamps: true
});

voteSchema.index({ student: 1 }, { unique: true });
voteSchema.index({ project: 1 });
voteSchema.index({ deviceFingerprint: 1 });

module.exports = mongoose.model('Vote', voteSchema);
