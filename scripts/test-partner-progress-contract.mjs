import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateProgressEvent, progressDigest, validateProgressReceipt } from '../docs/staging/partner-progress-contract.mjs';

const now = Date.parse('2026-12-12T12:00:00.000Z');
const later = '2026-12-13T12:00:00.000Z';
const event = { schema: 'stemcoach.progress.v1', eventId: '00000000-0000-4000-8000-000000000001',
  bindingId: '00000000-0000-4000-8000-000000000002', learnerLinkId: '00000000-0000-4000-8000-000000000003',
  curriculum: 'uk-gcse', subject: 'mathematics', generatedAt: '2026-12-12T11:55:00.000Z',
  summary: { topics: 8, averageMastery: 71, dueTopics: 3, attempts: 42 } };
const context = { verifiedIdentity: true, purpose: 'learning-progress', bindingId: event.bindingId,
  learnerLinkId: event.learnerLinkId, curriculum: event.curriculum, subject: event.subject,
  revokedAt: null, consentGrantedAt: '2026-12-01T00:00:00.000Z', bindingExpiresAt: later,
  enrolmentExpiresAt: later, consentExpiresAt: later };
const valid = () => validateProgressEvent(event, context, now);
const receipt = () => ({ schema: 'stemcoach.progress-receipt.v1', eventId: event.eventId,
  bindingId: event.bindingId, digest: progressDigest(valid()), status: 'accepted',
  receivedAt: '2026-12-12T11:59:00.000Z' });

test('projects exactly the allowed event and canonicalizes input key order', () => {
  assert.deepEqual(valid(), event);
  const reordered = Object.fromEntries(Object.entries(event).reverse());
  assert.equal(progressDigest(validateProgressEvent(reordered, context, now)), progressDigest(valid()));
});
for (const [name, patch] of Object.entries({
  'raw identity': { email: 'synthetic@example.invalid' }, 'raw answer': { answer: 'synthetic' },
  'invalid identifier': { eventId: 'arbitrary' }, 'invalid curriculum': { curriculum: '../../admin' },
  'future timestamp': { generatedAt: later }, 'old timestamp': { generatedAt: '2026-12-10T00:00:00.000Z' },
  'invalid calendar date': { generatedAt: '2026-11-31T12:00:00.000Z' },
  'empty summary': { summary: { ...event.summary, topics: 0 } },
  'excess due topics': { summary: { ...event.summary, dueTopics: 9 } },
  'invalid mastery': { summary: { ...event.summary, averageMastery: 101 } },
  'private nested field': { summary: { ...event.summary, rawAnswers: [] } },
  'oversized attempts': { summary: { ...event.summary, attempts: 1000001 } },
})) test(`rejects ${name}`, () => assert.throws(() => validateProgressEvent({ ...event, ...patch }, context, now)));
for (const [name, patch] of Object.entries({
  'unverified identity': { verifiedIdentity: false }, 'wrong purpose': { purpose: 'marketing' },
  'other binding': { bindingId: event.learnerLinkId }, 'other learner': { learnerLinkId: event.bindingId },
  'other course': { subject: 'physics' }, 'revoked consent': { revokedAt: event.generatedAt },
  'expired binding': { bindingExpiresAt: event.generatedAt }, 'expired enrolment': { enrolmentExpiresAt: event.generatedAt },
  'expired consent': { consentExpiresAt: event.generatedAt }, 'consent after event': { consentGrantedAt: later },
})) test(`denies ${name}`, () => assert.throws(() => validateProgressEvent(event, { ...context, ...patch }, now)));

test('accepts correlated authenticated receipt shapes for accepted and duplicate', () => {
  assert.equal(validateProgressReceipt(receipt(), valid(), now), 'accepted');
  assert.equal(validateProgressReceipt({ ...receipt(), status: 'duplicate' }, valid(), now), 'duplicate');
});
for (const [name, patch] of Object.entries({
  'different event': { eventId: event.bindingId }, 'different binding': { bindingId: event.learnerLinkId },
  'different digest': { digest: '0'.repeat(64) }, 'unconfirmed status': { status: 'pending' },
  'extra field': { studentName: 'synthetic' }, 'future receipt': { receivedAt: later },
})) test(`rejects receipt with ${name}`, () => assert.throws(() => validateProgressReceipt({ ...receipt(), ...patch }, valid(), now)));
test('changed event cannot reuse original receipt', () => {
  const changed = validateProgressEvent({ ...event, summary: { ...event.summary, attempts: 43 } }, context, now);
  assert.throws(() => validateProgressReceipt(receipt(), changed, now));
});
