const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const studentSchema = new mongoose.Schema({
  ra: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    match: [/^\d{6,13}$/, 'RA deve conter entre 6 e 13 dígitos numéricos']
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 3,
    maxlength: 120
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-zA-Z0-9._%+-]+@fatec\.sp\.gov\.br$/, 'Use seu e-mail institucional (@fatec.sp.gov.br)']
  },
  password: {
    type: String,
    required: true,
    minlength: 8
  },
  course: {
    type: String,
    required: true,
    trim: true
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  emailVerificationToken: String,
  emailVerificationExpires: Date,
  passwordResetToken: String,
  passwordResetExpires: Date,
  deviceFingerprint: {
    type: String,
    default: null
  },
  deviceBoundAt: {
    type: Date,
    default: null
  },
  faceDescriptor: {
    type: [Number],
    default: null
  },
  faceRegistered: {
    type: Boolean,
    default: false
  },
  totalPoints: {
    type: Number,
    default: 0
  },
  hasVoted: {
    type: Boolean,
    default: false
  },
  votedProject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    default: null
  },
  role: {
    type: String,
    enum: ['student', 'admin'],
    default: 'student'
  },
  active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

studentSchema.index({ ra: 1 });
studentSchema.index({ email: 1 });
studentSchema.index({ deviceFingerprint: 1 });

studentSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

studentSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

studentSchema.methods.toSafeObject = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.emailVerificationToken;
  delete obj.emailVerificationExpires;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.faceDescriptor;
  return obj;
};

module.exports = mongoose.model('Student', studentSchema);
