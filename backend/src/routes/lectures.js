const express = require('express');
const Lecture = require('../models/Lecture');
const { DEFAULT_LECTURE_POINTS } = require('../utils/points');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/lectures - Listar palestras
router.get('/', auth, async (req, res) => {
  try {
    const lectures = await Lecture.find({ active: true })
      .select('-attendees')
      .sort({ date: 1, startTime: 1 });
    res.json(lectures);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar palestras' });
  }
});

// GET /api/lectures/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const lecture = await Lecture.findById(req.params.id)
      .populate('attendees.student', 'name ra course');

    if (!lecture) {
      return res.status(404).json({ error: 'Palestra não encontrada' });
    }

    // Aluno comum só vê se está inscrito
    if (req.user.role !== 'admin') {
      const isAttending = lecture.attendees.some(
        a => a.student._id.toString() === req.user._id.toString()
      );
      return res.json({
        ...lecture.toObject(),
        attendees: undefined,
        isAttending,
        attendeeCount: lecture.attendees.length
      });
    }

    res.json(lecture);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar palestra' });
  }
});

// POST /api/lectures - Criar palestra (admin)
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { title, description, speaker, location, date, startTime, endTime, capacity, pointsValue } = req.body;

    if (!title || !speaker || !location || !date || !startTime || !endTime || !capacity) {
      return res.status(400).json({ error: 'Campos obrigatórios: título, palestrante, local, data, horários e capacidade' });
    }

    const lecture = new Lecture({
      title, description, speaker, location, date, startTime, endTime,
      capacity: parseInt(capacity, 10),
      pointsValue: pointsValue !== undefined && pointsValue !== '' ? parseFloat(pointsValue) : DEFAULT_LECTURE_POINTS
    });

    await lecture.save();
    res.status(201).json(lecture);
  } catch (err) {
    console.error('Erro ao criar palestra:', err);
    res.status(500).json({ error: 'Erro ao criar palestra' });
  }
});

// PUT /api/lectures/:id - Atualizar palestra (admin)
router.put('/:id', auth, adminOnly, async (req, res) => {
  try {
    const allowed = ['title', 'description', 'speaker', 'location', 'date', 'startTime', 'endTime', 'capacity', 'pointsValue', 'active'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (updates.capacity !== undefined) updates.capacity = parseInt(updates.capacity, 10);
    if (updates.pointsValue !== undefined && updates.pointsValue !== '') {
      updates.pointsValue = parseFloat(updates.pointsValue);
    }

    const lecture = await Lecture.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!lecture) return res.status(404).json({ error: 'Palestra não encontrada' });

    res.json(lecture);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao atualizar palestra' });
  }
});

// DELETE /api/lectures/:id (soft delete - admin)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const lecture = await Lecture.findByIdAndUpdate(req.params.id, { active: false }, { new: true });
    if (!lecture) return res.status(404).json({ error: 'Palestra não encontrada' });
    res.json({ message: 'Palestra desativada' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao remover palestra' });
  }
});

module.exports = router;
