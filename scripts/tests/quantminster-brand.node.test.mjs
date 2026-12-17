import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
test('Quantminster is discovery-only and preserves signed v1 identity',()=>{const page=read('src/pages/EducationPartners.tsx');assert.ok(page.includes('Quantminster Academy'));assert.ok(page.includes('https://quantminster.com/'));assert.ok(page.includes('no STEMCoach data or access is transferred'));assert.ok(read('supabase/functions/_shared/learning-formative-receipt.mjs').includes("'zakstrader-academy'"));assert.ok(!read('src/lib/partnerLearning.ts').includes('quantminster'));});
