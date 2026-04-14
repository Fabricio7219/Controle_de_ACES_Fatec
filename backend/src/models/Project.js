const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  team: [{
    name: { type: String, required: true },
    ra: { type: String }
  }],
  course: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    trim: true
  },
  boothNumber: {
    type: String,
    trim: true
  },
  imageUrl: {
    type: String,
    default: null
  },
  voteCount: {
    type: Number,
    default: 0
  },
  active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

projectSchema.index({ voteCount: -1 });

module.exports = mongoose.model('Project', projectSchema);
