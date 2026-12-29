import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  analyzeAntiCheat,
  computeTypingStats,
  generateCertificateCode,
  generateCertificationPassage,
  generateRandomWordsPassage,
} from '../utils/typingStats';
import { generateCertificatePdfBuffer } from '../utils/certGenerator';
import { DEFAULT_CERT_TIERS } from '../config';

test('computeTypingStats calculates standard 5-char WPM, CPM, and accuracy accurately', () => {
  // 50 characters typed cleanly in 60 seconds = 10 words / 1 min = 10 WPM, 50 CPM, 100% acc
  const target = 'the quick brown fox jumps over the lazy dog today.';
  const stats = computeTypingStats({
    targetText: target,
    typedText: target,
    durationSeconds: 60,
    timeline: [
      { second: 1, wpm: 10, raw: 10, errors: 0 },
      { second: 2, wpm: 10, raw: 10, errors: 0 },
    ],
  });

  assert.equal(stats.totalChars, 50);
  assert.equal(stats.correctChars, 50);
  assert.equal(stats.incorrectChars, 0);
  assert.equal(stats.grossWpm, 10);
  assert.equal(stats.netWpm, 10);
  assert.equal(stats.cpm, 50);
  assert.equal(stats.accuracy, 100);
  assert.equal(stats.consistency, 100);
});

test('computeTypingStats tracks errors and mistyped keys accurately', () => {
  const stats = computeTypingStats({
    targetText: 'hello world',
    typedText: 'hxllo wXrld',
    durationSeconds: 30,
  });

  assert.equal(stats.correctChars, 9);
  assert.equal(stats.incorrectChars, 2);
  assert.equal(stats.mistypedChars['e'], 1);
  assert.equal(stats.mistypedChars['o'], 1);
  assert.ok(stats.grossWpm > stats.netWpm);
  assert.ok(stats.accuracy < 90);
});

test('analyzeAntiCheat flags mechanical bot timing and superhuman speed', () => {
  const fakeStats = computeTypingStats({
    targetText: 'a'.repeat(300),
    typedText: 'a'.repeat(300),
    durationSeconds: 10,
  });

  const flags = analyzeAntiCheat({
    expectedDurationSeconds: 60,
    actualElapsedMs: 5000,
    stats: fakeStats,
    keystrokeIntervals: Array(40).fill(50),
  });

  const types = flags.map((f) => f.eventType);
  assert.ok(types.includes('SUPERHUMAN_SPEED'));
  assert.ok(types.includes('BOT_TIMING'));
  assert.ok(types.includes('SHORT_DURATION'));
});

test('password hashing and JWT sign/verify work properly', async () => {
  const hash = await bcrypt.hash('StrongPass123!', 10);
  assert.ok(await bcrypt.compare('StrongPass123!', hash));
  assert.equal(await bcrypt.compare('WrongPass', hash), false);

  const token = jwt.sign({ sub: 'user-1', role: 'USER' }, 'unit-test-secret', { expiresIn: '1h' });
  const decoded = jwt.verify(token, 'unit-test-secret') as { sub: string; role: string };
  assert.equal(decoded.sub, 'user-1');
  assert.equal(decoded.role, 'USER');
});

test('generators produce valid certificate code, passages, and PDF buffer', async () => {
  const code = generateCertificateCode();
  assert.match(code, /^TP-\d{4}-[A-Z2-9]{6}$/);

  const words = generateRandomWordsPassage(30);
  assert.equal(words.split(' ').length, 30);

  const passage = generateCertificationPassage(60);
  assert.ok(passage.length >= 450);

  assert.equal(DEFAULT_CERT_TIERS.length, 5);

  const pdfBuffer = await generateCertificatePdfBuffer({
    certificateId: code,
    fullName: 'Test Candidate',
    tier: 'GOLD',
    title: 'Gold Typist',
    wpm: 72.5,
    accuracy: 96.4,
    durationSeconds: 120,
    issuedAt: new Date(),
  });
  assert.ok(pdfBuffer.length > 1500);
  assert.equal(pdfBuffer.subarray(0, 4).toString(), '%PDF');
});
