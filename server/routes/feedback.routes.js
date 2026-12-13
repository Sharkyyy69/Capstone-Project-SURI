import express from 'express';
import prisma from '../config/prisma.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const VALID_RESULTS = ['Fresh', 'Overripe', 'Spoiled', 'Questionable'];

// POST /api/feedback  — submit a correction for an assessment
router.post('/', protect, async (req, res) => {
  const { assessmentId, correctedResult, comment } = req.body;

  if (!assessmentId || !correctedResult) {
    return res.status(400).json({ message: 'assessmentId and correctedResult are required.' });
  }

  if (!VALID_RESULTS.includes(correctedResult)) {
    return res.status(400).json({ message: `correctedResult must be one of: ${VALID_RESULTS.join(', ')}.` });
  }

  const assessment = await prisma.assessment.findFirst({
    where: { id: assessmentId, userId: req.user.id },
  });

  if (!assessment) {
    return res.status(404).json({ message: 'Assessment not found.' });
  }

  // One feedback per user per assessment
  const existing = await prisma.feedback.findFirst({
    where: { assessmentId, userId: req.user.id },
  });

  if (existing) {
    const updated = await prisma.feedback.update({
      where: { id: existing.id },
      data: { correctedResult, comment: comment?.trim() || null },
    });
    return res.json({ message: 'Feedback updated.', feedback: updated });
  }

  const feedback = await prisma.feedback.create({
    data: {
      assessmentId,
      userId: req.user.id,
      correctedResult,
      comment: comment?.trim() || null,
    },
  });

  return res.status(201).json({ message: 'Feedback submitted. Thank you!', feedback });
});

// GET /api/feedback/:assessmentId — get feedback for one assessment
router.get('/:assessmentId', protect, async (req, res) => {
  const feedback = await prisma.feedback.findFirst({
    where: { assessmentId: req.params.assessmentId, userId: req.user.id },
  });
  return res.json(feedback || null);
});

export default router;
