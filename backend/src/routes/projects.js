const express = require('express');
const multer = require('multer');
const path = require('path');
const Project = require('../models/Project');
const { extractTeamRAs, recalculateStudentsByRAs } = require('../utils/points');
const { auth, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Configuração do upload de imagens
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'project-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Apenas imagens JPG, PNG e WebP são permitidas'));
    }
  }
});

function normalizeTeam(team = []) {
  return (team || [])
    .map(member => ({
      name: String(member?.name || '').trim(),
      ra: String(member?.ra || '').trim()
    }))
    .filter(member => member.name);
}

// GET /api/projects - Listar projetos
router.get('/', auth, async (req, res) => {
  try {
    const projects = await Project.find({ active: true })
      .select('-__v')
      .sort({ title: 1 });
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar projetos' });
  }
});

// GET /api/projects/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) return res.status(404).json({ error: 'Projeto não encontrado' });
    res.json(project);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar projeto' });
  }
});

// POST /api/projects - Criar projeto (admin)
router.post('/', auth, adminOnly, upload.single('image'), async (req, res) => {
  try {
    const { title, description, course, category, boothNumber } = req.body;
    let team = req.body.team;

    if (!title || !description || !course) {
      return res.status(400).json({ error: 'Título, descrição e curso são obrigatórios' });
    }

    if (typeof team === 'string') {
      try { team = JSON.parse(team); } catch { team = []; }
    }

    const normalizedTeam = normalizeTeam(team);

    const project = new Project({
      title,
      description,
      course,
      category,
      boothNumber,
      team: normalizedTeam,
      imageUrl: req.file ? `/uploads/${req.file.filename}` : null
    });

    await project.save();
    await recalculateStudentsByRAs(extractTeamRAs(normalizedTeam));
    res.status(201).json(project);
  } catch (err) {
    console.error('Erro ao criar projeto:', err);
    res.status(500).json({ error: 'Erro ao criar projeto' });
  }
});

// PUT /api/projects/:id (admin)
router.put('/:id', auth, adminOnly, upload.single('image'), async (req, res) => {
  try {
    const existingProject = await Project.findById(req.params.id);
    if (!existingProject) return res.status(404).json({ error: 'Projeto não encontrado' });

    const previousTeamRAs = extractTeamRAs(existingProject.team);
    const allowed = ['title', 'description', 'course', 'category', 'boothNumber', 'active'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }

    if (req.body.team !== undefined) {
      const parsedTeam = typeof req.body.team === 'string' ? JSON.parse(req.body.team) : req.body.team;
      updates.team = normalizeTeam(parsedTeam);
    }

    if (req.file) {
      updates.imageUrl = `/uploads/${req.file.filename}`;
    }

    const project = await Project.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    await recalculateStudentsByRAs([...previousTeamRAs, ...extractTeamRAs(project.team)]);

    res.json(project);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao atualizar projeto' });
  }
});

// DELETE /api/projects/:id (soft delete - admin)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, { active: false }, { new: true });
    if (!project) return res.status(404).json({ error: 'Projeto não encontrado' });

    await recalculateStudentsByRAs(extractTeamRAs(project.team));
    res.json({ message: 'Projeto desativado' });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao remover projeto' });
  }
});

// GET /api/projects/ranking/top - Ranking de votos
router.get('/ranking/top', auth, async (req, res) => {
  try {
    const projects = await Project.find({ active: true })
      .sort({ voteCount: -1 })
      .limit(20)
      .select('title course category voteCount boothNumber');
    res.json(projects);
  } catch (err) {
    res.status(500).json({ error: 'Erro ao buscar ranking' });
  }
});

module.exports = router;
