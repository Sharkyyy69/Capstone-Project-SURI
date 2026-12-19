import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import prisma from '../config/prisma.js';
import crypto from 'crypto';
import { protect } from '../middleware/auth.js';
import {
  CONFIDENCE_THRESHOLD,
  QUESTIONS,
  SUPPORTED_PRODUCTS,
  combine,
  findProduct,
  imageScoreFrom,
  rankOfLabel,
  rankOfScore,
  validateAnswers,
} from '../lib/freshnessRules.js';

const router = express.Router();
// Always write next to the repo's uploads/ folder, matching how the API
// serves /uploads, regardless of the directory the server is started from.
const uploadDir = fileURLToPath(new URL('../../uploads', import.meta.url));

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

/* ── Two-step assessment ─────────────────────────────────────────────
   1. POST /analyze           photo only. The AI identifies the product and
                              rates its visible freshness. Unsupported or
                              unclear photos are rejected with a retake message.
   2. POST /analyze/:id/answers  the shopper's answers to the sensory questions.
                              Combined with the image result, then saved.
   Accepted photos wait in memory for 30 minutes between the two steps. */

const pendingAnalyses = new Map();
const PENDING_TTL_MS = 30 * 60 * 1000;

function prunePending() {
  const now = Date.now();
  for (const [id, entry] of pendingAnalyses) {
    if (entry.expiresAt < now) pendingAnalyses.delete(id);
  }
}

const CATEGORIES = ['fruit', 'meat'];
const RETAKE_MESSAGE = 'SURI could not recognise a supported product in this photo. Retake it with the whole fruit or meat cut in clear, even light.';

// Reads the AI provider's answer, grounded in the real Roboflow Workflow
// response shape captured from a live smoke test:
//   { "outputs": [{ "freshness": "Fresh", "food_type": "apple", "output_image": {...} }] }
function readIdentification(payload) {
  // ── Roboflow Workflow response (primary format) ───────────────────
  const outputs = payload?.outputs;
  if (Array.isArray(outputs) && outputs[0]) {
    const out = outputs[0];
    const freshness = out.freshness ?? out.Freshness;
    if (freshness) {
      // food_type is returned by the workflow (e.g. "apple", "mango", "beef")
      const product = findProduct(out.food_type ?? out.foodType ?? out.product ?? out.class_name);
      const imageScore = imageScoreFrom({ score: out.score ?? out.confidence ?? null });
      return {
        roboflow: true,
        label: String(freshness).trim(),
        product: product || null,
        imageScore: imageScore || 70, // sensible default if not provided
      };
    }
  }

  // ── Flat array response (some workflow versions) ──────────────────
  if (Array.isArray(payload) && payload[0]) {
    const out = payload[0];
    const freshness = out.freshness ?? out.Freshness ?? out.label ?? out.result;
    if (freshness) {
      const product = findProduct(out.food_type ?? out.product ?? out.class_name);
      return {
        roboflow: true,
        label: String(freshness).trim(),
        product: product || null,
        imageScore: imageScoreFrom({ score: out.score ?? out.confidence ?? null }) || 70,
      };
    }
  }

  // ── Generic / custom AI response (fallback) ───────────────────────
  const raw = payload?.assessment || payload?.result || payload;
  if (!raw) return null;

  const product = findProduct(raw.product ?? raw.itemName ?? raw.item ?? raw.class_name ?? raw.identifiedProduct);
  const label = raw.label ?? raw.classification ?? raw.freshness ?? raw.status;
  const probabilities = raw.probabilities ?? raw.freshness_probabilities ?? null;
  const confidence = Number(raw.confidence ?? raw.productConfidence ?? 1);
  if (!product || !label) return { rejected: true };
  if (Number.isFinite(confidence) && confidence <= 1 && confidence < CONFIDENCE_THRESHOLD) return { rejected: true };
  const imageScore = imageScoreFrom({ probabilities, score: raw.score ?? raw.freshnessScore ?? raw.freshness_score });
  return { product, imageRank: rankOfLabel(label), imageScore };
}

async function identifyWithAi(filePath, category) {
  const endpoint = process.env.AI_IMAGE_API_URL;
  const token = process.env.AI_IMAGE_API_TOKEN;
  if (!endpoint || !token) return null;

  const imageBuffer = await fs.promises.readFile(filePath);

  // ── Roboflow Serverless Workflow API ─────────────────────────────
  // Workflow endpoint expects JSON: { inputs: { image: { type: "base64", value: "..." } } }
  // Authorization via Bearer token header.
  if (endpoint.includes('roboflow.com')) {
    const base64Image = imageBuffer.toString('base64');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          inputs: {
            image: { type: 'base64', value: base64Image },
          },
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const text = await response.text();
        throw new Error(`Roboflow returned ${response.status}: ${text.slice(0, 200)}`);
      }
      const json = await response.json();
      console.log('Roboflow raw response:', JSON.stringify(json).slice(0, 300));
      const identification = readIdentification(json);
      if (!identification || identification.rejected) return identification;

      if (identification.roboflow) {
        const products = Object.values(SUPPORTED_PRODUCTS).filter((p) => !category || p.type === category);
        const product = products[0] || SUPPORTED_PRODUCTS.apple;
        const imageScore = imageScoreFrom({ probabilities: identification.probabilities });
        return { product, imageRank: rankOfLabel(identification.label), imageScore };
      }
      return identification;
    } finally {
      clearTimeout(timeout);
    }
  }

  // ── Generic multipart API (custom or other providers) ────────────
  const form = new FormData();
  form.append('image', new Blob([imageBuffer]), path.basename(filePath));
  if (category) form.append('category', category);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body: form,
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`AI provider returned ${response.status}`);
    return readIdentification(await response.json());
  } finally {
    clearTimeout(timeout);
  }
}

// Stand-in used only while no AI endpoint is configured. It picks a product
// and score from the photo's bytes, so the same photo always gives the same
// answer, but it does not actually look at the image.
async function identifyWithPlaceholder(filePath, category) {
  const digest = crypto.createHash('sha256').update(await fs.promises.readFile(filePath)).digest();
  const products = Object.values(SUPPORTED_PRODUCTS).filter((p) => !category || p.type === category);
  const product = products[digest[0] % products.length];
  const imageScore = 35 + (digest[1] % 64);
  return { product, imageRank: rankOfScore(imageScore), imageScore };
}

router.post('/analyze', protect, (req, res, next) => {
  upload.single('image')(req, res, (error) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'The photo must be 10 MB or smaller.' });
    }
    if (error) return next(error);
    if (!req.file) return res.status(400).json({ message: 'Choose a JPEG, PNG, or WebP photo.' });
    return next();
  });
}, async (req, res) => {
  prunePending();

  // The shopper picks fruit or meat before taking the photo. Optional, so older clients still work.
  const category = CATEGORIES.includes(req.body?.category) ? req.body.category : null;

  let identification = null;
  let usedAi = false;
  try {
    identification = await identifyWithAi(req.file.path, category);
    usedAi = identification !== null;
  } catch (error) {
    console.error('AI image analysis failed:', error.message);
    fs.promises.unlink(req.file.path).catch(() => {});
    return res.status(502).json({ message: 'The photo could not be checked right now. Try again in a moment.' });
  }
  if (!usedAi) identification = await identifyWithPlaceholder(req.file.path, category);

  if (identification.rejected) {
    fs.promises.unlink(req.file.path).catch(() => {});
    return res.status(422).json({ message: RETAKE_MESSAGE, code: 'RETAKE' });
  }

  if (category && identification.product.type !== category) {
    fs.promises.unlink(req.file.path).catch(() => {});
    const found = identification.product.type === 'meat' ? 'meat' : 'fruit';
    return res.status(422).json({
      message: `This photo looks like ${found}, not ${category}. Change the category to ${found === 'meat' ? 'Meat' : 'Fruits'}, or retake the photo.`,
      code: 'WRONG_CATEGORY',
      foundCategory: found,
    });
  }

  const id = crypto.randomUUID();
  pendingAnalyses.set(id, {
    userId: req.user.id,
    fileUrl: `/uploads/${req.file.filename}`,
    product: identification.product,
    imageRank: identification.imageRank,
    imageScore: identification.imageScore,
    expiresAt: Date.now() + PENDING_TTL_MS,
  });

  const { name, type } = identification.product;
  return res.status(201).json({
    analysisId: id,
    product: { name, type },
    questions: QUESTIONS[type],
    placeholder: !usedAi,
  });
});

router.post('/analyze/:id/answers', protect, async (req, res) => {
  prunePending();
  const pending = pendingAnalyses.get(req.params.id);
  if (!pending || pending.userId !== req.user.id) {
    return res.status(404).json({ message: 'This check has expired. Take the photo again.' });
  }

  const { name, type } = pending.product;
  const checked = validateAnswers(type, req.body?.answers);
  if (checked.error) return res.status(400).json({ message: checked.error });

  const final = combine({
    productType: type,
    imageRank: pending.imageRank,
    imageScore: pending.imageScore,
    answers: checked.answers,
  });

  const assessment = await prisma.assessment.create({
    data: {
      userId: req.user.id,
      productType: type,
      itemName: name,
      result: final.result,
      score: final.score,
      recommendation: final.recommendation,
      imageUrl: pending.fileUrl,
    },
  });
  pendingAnalyses.delete(req.params.id);

  return res.status(201).json({ assessment });
});

router.get('/history', protect, async (req, res) => {
  const items = await prisma.assessment.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
  });

  return res.json(items);
});

export default router;
