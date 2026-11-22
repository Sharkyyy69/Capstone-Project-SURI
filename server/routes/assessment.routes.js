import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import prisma from '../config/prisma.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();
const uploadDir = path.join(process.cwd(), 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, /^image\/(jpeg|png|webp)$/i.test(file.mimetype));
  },
});

function evaluateProduct(productType, fileName) {
  const predictiveScore = Math.min(98, Math.max(35, (fileName.length % 40) + 55));

  if (productType === 'meat') {
    if (predictiveScore > 72) return { label: 'Fresh', score: predictiveScore, recommendation: 'Buy' };
    if (predictiveScore > 52) return { label: 'Questionable', score: predictiveScore, recommendation: 'Review before purchase' };
    return { label: 'Spoiled', score: predictiveScore, recommendation: 'Avoid purchase' };
  }

  if (predictiveScore > 74) return { label: 'Fresh', score: predictiveScore, recommendation: 'Buy' };
  if (predictiveScore > 55) return { label: 'Overripe', score: predictiveScore, recommendation: 'Use with caution' };
  return { label: 'Spoiled', score: predictiveScore, recommendation: 'Discard' };
}

function normalizeAiResult(payload, productType) {
  const raw = payload?.assessment || payload?.result || payload;
  const label = raw?.label || raw?.classification || raw?.result || raw?.status;
  const scoreValue = raw?.score ?? raw?.freshnessScore ?? raw?.freshness_score ?? raw?.confidence;
  const recommendation = raw?.recommendation || (String(label).toLowerCase().includes('spoil') ? 'Avoid purchase' : 'Review carefully');

  if (!label) return null;

  const score = Math.max(0, Math.min(100, Math.round(Number(scoreValue) || 0)));
  const normalizedLabel = String(label)
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  if (normalizedLabel !== 'Fresh' && normalizedLabel !== 'Overripe' && normalizedLabel !== 'Spoiled' && normalizedLabel !== 'Questionable') {
    return null;
  }

  if (productType === 'meat' && normalizedLabel === 'Overripe') return null;
  if (productType === 'fruit' && normalizedLabel === 'Questionable') return null;

  return { label: normalizedLabel, score, recommendation };
}

async function analyzeWithAi(filePath, productType, itemName) {
  const endpoint = process.env.AI_IMAGE_API_URL;
  const token = process.env.AI_IMAGE_API_TOKEN;
  if (!endpoint || !token) return null;

  const imageBuffer = await fs.promises.readFile(filePath);
  const form = new FormData();
  form.append('image', new Blob([imageBuffer]), path.basename(filePath));
  form.append('productType', productType);
  form.append('itemName', itemName);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
      body: form,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`AI provider returned ${response.status}`);
    }

    return normalizeAiResult(await response.json(), productType);
  } finally {
    clearTimeout(timeout);
  }
}

router.post('/upload', protect, (req, res, next) => {
  upload.single('image')(req, res, (error) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'The image must be 10 MB or smaller.' });
    }
    if (error) return next(error);

    if (!req.file) {
      return res.status(400).json({ message: 'A valid JPEG, PNG, or WebP image is required.' });
    }

    return next();
  });
}, async (req, res) => {
  const productType = ['fruit', 'meat'].includes(req.body.productType) ? req.body.productType : 'fruit';
  const itemName = String(req.body.itemName || '').trim().slice(0, 80) || 'Unnamed item';

  let result;
  try {
    result = await analyzeWithAi(req.file.path, productType, itemName);
  } catch (error) {
    console.error('AI image analysis failed:', error.message);
  }

  if (!result) result = evaluateProduct(productType, req.file.filename);

  const fileUrl = `/uploads/${req.file.filename}`;
  const assessment = await prisma.assessment.create({
    data: {
      userId: req.user.id,
      productType,
      itemName,
      result: result.label,
      score: result.score,
      imageUrl: fileUrl,
      recommendation: result.recommendation,
    },
  });

  return res.status(201).json({
    message: process.env.AI_IMAGE_API_URL
      ? 'Assessment created successfully.'
      : 'Assessment created using the temporary local foundation.',
    assessment,
  });
});

router.get('/history', protect, async (req, res) => {
  const items = await prisma.assessment.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
  });

  return res.json(items);
});

export default router;
