// Staging-only contract. Callers must authenticate both services and load context
// from trusted, current server records. Never accept context from a request body.
import { createHash } from 'node:crypto';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const slug = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const exact = (value, keys) => value !== null && typeof value === 'object' &&
  !Array.isArray(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value, key));
const matches = (value, pattern) => typeof value === 'string' && pattern.test(value);
const count = (value, max) => Number.isSafeInteger(value) && value >= 0 && value <= max;
function timestamp(value) {
  if (!matches(value, iso)) return NaN;
  const n = Date.parse(value);
  return Number.isFinite(n) && new Date(n).toISOString() === value ? n : NaN;
}
const require = (condition, message) => { if (!condition) throw new Error(message); };

export function validateProgressEvent(event, context, now) {
  require(Number.isSafeInteger(now), 'invalid clock');
  require(exact(event, ['schema', 'eventId', 'bindingId', 'learnerLinkId', 'curriculum', 'subject', 'generatedAt', 'summary']), 'invalid event fields');
  require(event.schema === 'stemcoach.progress.v1' &&
    [event.eventId, event.bindingId, event.learnerLinkId].every(value => matches(value, uuid)) &&
    [event.curriculum, event.subject].every(value => matches(value, slug)), 'invalid event identity');
  const generated = timestamp(event.generatedAt);
  require(Number.isFinite(generated) && generated <= now && generated >= now - 86400000, 'invalid event age');
  require(context?.verifiedIdentity === true && context?.purpose === 'learning-progress' &&
    context.bindingId === event.bindingId && context.learnerLinkId === event.learnerLinkId &&
    context.curriculum === event.curriculum && context.subject === event.subject &&
    context.revokedAt === null, 'unverified scope or consent');
  const consent = timestamp(context.consentGrantedAt);
  require(Number.isFinite(consent) && consent <= generated &&
    [context.bindingExpiresAt, context.enrolmentExpiresAt, context.consentExpiresAt]
      .every(value => timestamp(value) > now), 'expired or missing authorisation');
  const s = event.summary;
  require(exact(s, ['topics', 'averageMastery', 'dueTopics', 'attempts']) &&
    count(s.topics, 500) && s.topics > 0 && count(s.averageMastery, 100) &&
    count(s.dueTopics, s.topics) && count(s.attempts, 1000000), 'invalid summary');
  // Rebuild the exact projection in a fixed order: no raw answers, names, or chat.
  return { schema: event.schema, eventId: event.eventId, bindingId: event.bindingId,
    learnerLinkId: event.learnerLinkId, curriculum: event.curriculum, subject: event.subject,
    generatedAt: event.generatedAt, summary: { topics: s.topics, averageMastery: s.averageMastery,
      dueTopics: s.dueTopics, attempts: s.attempts } };
}

// Pass only the result of validateProgressEvent. Digest is not authentication.
export function progressDigest(validatedEvent) {
  return createHash('sha256').update(JSON.stringify(validatedEvent), 'utf8').digest('hex');
}

// Call only after authenticating the destination service. This validates receipt
// correlation, not durable delivery; a receiver still needs atomic persistence.
export function validateProgressReceipt(receipt, validatedEvent, now) {
  require(Number.isSafeInteger(now) && exact(receipt, ['schema', 'eventId', 'bindingId', 'digest', 'status', 'receivedAt']), 'invalid receipt fields');
  const received = timestamp(receipt.receivedAt);
  require(receipt.schema === 'stemcoach.progress-receipt.v1' &&
    receipt.eventId === validatedEvent.eventId && receipt.bindingId === validatedEvent.bindingId &&
    receipt.digest === progressDigest(validatedEvent) && ['accepted', 'duplicate'].includes(receipt.status) &&
    received >= timestamp(validatedEvent.generatedAt) && received <= now, 'unmatched receipt');
  return receipt.status;
}
