const express = require('express');
const mongoose = require('mongoose');
const Vote = require('../models/Vote');
const Project = require('../models/Project');
const Student = require('../models/Student');
const VotingConfig = require('../models/VotingConfig');
const { auth, adminOnly, deviceCheck } = require('../middleware/auth');
const { voteLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// GET /api/voting/status - Status da votação
router.get('/status', auth, async (req, res) => {
  try {
    let config = await VotingConfig.findOne().sort({ updatedAt: -1 });
    if (!config) {
      config = { isOpen: false };
    }

    const student = await Student.findById(req.user._id).select('hasVoted votedProject');

    res.json({
      isOpen: config.isOpen,
      hasVoted: student.hasVoted,
      votedProject: student.votedProject
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar status da votação' });
  }
});

// POST /api/voting/vote - Votar em um projeto
router.post('/vote', auth, deviceCheck, voteLimiter, async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { projectId } = req.body;

    if (!projectId) {
      await session.abortTransaction();
      return res.status(400).json({ error: 'ID do projeto é obrigatório' });
    }

    // Verificar se votação está aberta
    const config = await VotingConfig.findOne().sort({ updatedAt: -1 }).session(session);
    if (!config || !config.isOpen) {
      await session.abortTransaction();
      return res.status(403).json({ error: 'A votação não está aberta no momento' });
    }

    // Verificar se aluno já votou (no banco, antifraude)
    const student = await Student.findById(req.user._id).session(session);
    if (student.hasVoted) {
      await session.abortTransaction();
      return res.status(409).json({ error: 'Você já votou. Cada aluno pode votar apenas uma vez.' });
    }

    // Verificar se já existe voto com este device fingerprint
    const existingDeviceVote = await Vote.findOne({
      deviceFingerprint: req.deviceFingerprint
    }).session(session);

    if (existingDeviceVote) {
      await session.abortTransaction();
      return res.status(403).json({
        error: 'Já existe um voto registrado neste dispositivo. Votação limitada a um voto por dispositivo.'
      });
    }

    // Verificar se projeto existe
    const project = await Project.findById(projectId).session(session);
    if (!project || !project.active) {
      await session.abortTransaction();
      return res.status(404).json({ error: 'Projeto não encontrado' });
    }

    // Registrar voto
    const vote = new Vote({
      student: req.user._id,
      project: projectId,
      deviceFingerprint: req.deviceFingerprint,
      ipAddress: req.ip
    });
    await vote.save({ session });

    // Atualizar contagem de votos do projeto
    await Project.findByIdAndUpdate(projectId, { $inc: { voteCount: 1 } }, { session });

    // Marcar aluno como votou
    await Student.findByIdAndUpdate(req.user._id, {
      hasVoted: true,
      votedProject: projectId
    }, { session });

    await session.commitTransaction();

    res.status(201).json({ message: 'Voto registrado com sucesso!' });
  } catch (err) {
    await session.abortTransaction();
    console.error('Erro na votação:', err);

    if (err.code === 11000) {
      return res.status(409).json({ error: 'Voto duplicado detectado' });
    }

    res.status(500).json({ error: 'Erro ao registrar voto' });
  } finally {
    session.endSession();
  }
});

// POST /api/voting/toggle - Abrir/fechar votação (admin)
router.post('/toggle', auth, adminOnly, async (req, res) => {
  try {
    let config = await VotingConfig.findOne().sort({ updatedAt: -1 });

    if (!config) {
      config = new VotingConfig({
        isOpen: true,
        openedAt: new Date(),
        openedBy: req.user._id
      });
    } else {
      config.isOpen = !config.isOpen;
      if (config.isOpen) {
        config.openedAt = new Date();
        config.openedBy = req.user._id;
      } else {
        config.closedAt = new Date();
      }
    }

    await config.save();

    res.json({
      message: config.isOpen ? 'Votação aberta!' : 'Votação encerrada!',
      isOpen: config.isOpen
    });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao alterar status da votação' });
  }
});

// GET /api/voting/results - Resultados (admin)
router.get('/results', auth, adminOnly, async (req, res) => {
  try {
    const results = await Project.find({ active: true })
      .sort({ voteCount: -1 })
      .select('title course category voteCount boothNumber');

    const totalVotes = results.reduce((sum, p) => sum + p.voteCount, 0);

    res.json({ results, totalVotes });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar resultados' });
  }
});

module.exports = router;
