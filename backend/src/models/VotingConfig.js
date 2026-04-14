const mongoose = require('mongoose');

const votingConfigSchema = new mongoose.Schema({
  isOpen: {
    type: Boolean,
    default: false
  },
  openedAt: Date,
  closedAt: Date,
  openedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('VotingConfig', votingConfigSchema);
