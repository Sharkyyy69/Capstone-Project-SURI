import { config } from 'dotenv';
config();
import fs from 'fs';
import path from 'path';

const endpoint = process.env.AI_IMAGE_API_URL;
const token    = process.env.AI_IMAGE_API_TOKEN;

if (!endpoint || !token) {
  console.error('AI_IMAGE_API_URL or AI_IMAGE_API_TOKEN missing in .env');
  process.exit(1);
}

// Use a public fruit image that allows external fetches
const testImageUrl = 'https://images.unsplash.com/photo-1570913149827-d2ac84ab3f9a?w=400';

console.log('Endpoint:', endpoint);
console.log('Sending test image:', testImageUrl);
console.log('');

const res = await fetch(endpoint, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify({
    inputs: {
      image: { type: 'url', value: testImageUrl },
    },
  }),
});

console.log('HTTP status:', res.status);
const text = await res.text();

if (!res.ok) {
  console.error('Error response:', text);
  process.exit(1);
}

const json = JSON.parse(text);
console.log('Raw response:');
// Print without large base64 blobs
const sanitized = JSON.stringify(json, (key, val) => {
  if (typeof val === 'string' && val.length > 200) return `[${val.length} chars truncated]`;
  return val;
}, 2);
console.log(sanitized);

// Check expected output keys exist
const output = Array.isArray(json) ? json[0] : json?.outputs?.[0] ?? json;
const freshness = output?.freshness ?? output?.Freshness ?? output?.result ?? output?.label;
console.log('');
console.log('Parsed freshness:', freshness ?? '(not found — check output keys above)');
console.log(freshness ? '✅ Smoke test PASSED' : '❌ Smoke test FAILED — freshness key not found');
