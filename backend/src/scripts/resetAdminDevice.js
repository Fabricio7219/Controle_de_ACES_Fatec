require('dotenv').config();
const mongoose = require('mongoose');
const Student = require('../models/Student');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/fatecweek';

async function resetAdminDevice() {
  try {
    await mongoose.connect(MONGODB_URI);

    const admin = await Student.findOneAndUpdate(
      { role: 'admin' },
      { $set: { deviceFingerprint: null, deviceBoundAt: null } },
      { new: true }
    ).select('name ra deviceFingerprint');

    if (!admin) {
      console.log('Nenhum admin encontrado');
      process.exit(1);
    }

    console.log('Admin liberado para login no dispositivo atual:');
    console.log(JSON.stringify(admin, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Erro ao resetar dispositivo do admin:', err);
    process.exit(1);
  }
}

resetAdminDevice();
