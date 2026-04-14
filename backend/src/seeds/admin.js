require('dotenv').config();
const mongoose = require('mongoose');
const Student = require('../models/Student');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/fatecweek';

async function seedAdmin() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Conectado ao MongoDB');

    const existingAdmin = await Student.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log('Admin já existe:', existingAdmin.email);
      process.exit(0);
    }

    const admin = new Student({
      ra: '000000',
      name: 'Administrador FatecWeek',
      email: 'admin@fatec.sp.gov.br',
      password: 'admin12345',
      course: 'Administração',
      emailVerified: true,
      role: 'admin'
    });

    await admin.save();
    console.log('✅ Admin criado com sucesso!');
    console.log('   RA: 000000');
    console.log('   Senha: admin12345');
    console.log('   ⚠️  TROQUE A SENHA APÓS O PRIMEIRO LOGIN');

    process.exit(0);
  } catch (err) {
    console.error('Erro ao criar admin:', err);
    process.exit(1);
  }
}

seedAdmin();
