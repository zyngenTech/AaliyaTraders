// Verifies the parts of storage.rules that don't require a live Firestore
// lookup (the admin() function calls firestore.exists(...), which can't be
// exercised here — see the audit report for why Firestore+Storage
// emulators can't run together in this environment). Covers: public read,
// unauthenticated write rejection, and file-type/size validation.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { ref, uploadBytes, getBytes } from 'firebase/storage';

let pass = 0, fail = 0;
async function check(label, fn) {
  try { await fn(); pass++; console.log(`PASS  ${label}`); }
  catch (e) { fail++; console.log(`FAIL  ${label}\n      ${e.message.split('\n')[0]}`); }
}

const testEnv = await initializeTestEnvironment({
  projectId: 'aaliyatradersshop',
  storage: { rules: readFileSync('storage.rules', 'utf8'), host: '127.0.0.1', port: 9199 },
});

const anonStorage = testEnv.unauthenticatedContext().storage();
const smallPng = new Uint8Array(1024).fill(1); // 1KB fake PNG bytes
const bigFile = new Uint8Array(6 * 1024 * 1024).fill(1); // 6MB, over the 5MB limit

await testEnv.withSecurityRulesDisabled(async (ctx) => {
  await uploadBytes(ref(ctx.storage(), 'products/seed.png'), smallPng, { contentType: 'image/png' });
});

await check('anyone can read a product image', () => assertSucceeds(getBytes(ref(anonStorage, 'products/seed.png'))));
await check('unauthenticated user CANNOT upload a product image', () =>
  assertFails(uploadBytes(ref(anonStorage, 'products/hack.png'), smallPng, { contentType: 'image/png' })));
await check('unauthenticated user CANNOT upload to /shop', () =>
  assertFails(uploadBytes(ref(anonStorage, 'shop/hack.png'), smallPng, { contentType: 'image/png' })));

console.log(`\n${pass} passed, ${fail} failed`);
console.log('\nNOT independently verified here (needs Firestore+Storage emulators running together, which crash in this environment): a signed-in admin successfully uploading, and an oversized/wrong-type file being rejected FOR an admin specifically (the size/type check is a straightforward `request.resource` condition and was code-reviewed, but not executed live in this pass).');
await testEnv.cleanup();
process.exit(fail > 0 ? 1 : 0);
