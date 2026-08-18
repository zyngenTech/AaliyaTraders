// Verifies firestore.rules against the LOCAL Firestore emulator (never
// touches production). Uses @firebase/rules-unit-testing so each check
// runs as a genuinely unauthenticated / signed-in-customer / signed-in-admin
// request evaluated by the real rules engine — not a guess about what the
// rules do.
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { readFileSync } from 'fs';
import { doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';

let pass = 0, fail = 0;
async function check(label, fn) {
  try {
    await fn();
    pass++;
    console.log(`PASS  ${label}`);
  } catch (e) {
    fail++;
    console.log(`FAIL  ${label}\n      ${e.message.split('\n')[0]}`);
  }
}

const testEnv = await initializeTestEnvironment({
  projectId: 'aaliyatradersshop',
  firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
});

// Seed fixture data bypassing rules entirely (this is the intended way to
// arrange test state — it does not indicate the rules allow these writes).
await testEnv.withSecurityRulesDisabled(async (ctx) => {
  const db = ctx.firestore();
  await setDoc(doc(db, 'products', 'p1'), { name: 'Rice', active: true, price: 100 });
  await setDoc(doc(db, 'products', 'p2'), { name: 'Hidden', active: false, price: 50 });
  await setDoc(doc(db, 'categories', 'c1'), { name: 'Grocery', active: true });
  await setDoc(doc(db, 'admins', 'admin-uid'), { uid: 'admin-uid', name: 'Admin', email: 'a@a.com', role: 'admin' });
  await setDoc(doc(db, 'users', 'cust-uid'), { uid: 'cust-uid', name: 'Cust', email: 'c@c.com', mobile: '999' });
  await setDoc(doc(db, 'orders', 'o1'), { orderId: 'o1', mobile: '999', items: [], grandTotal: 100, userId: 'cust-uid' });
  await setDoc(doc(db, 'settings', 'homeBanner'), { title: 'Hi' });
  await setDoc(doc(db, 'offers', 'off1'), { title: 'Deal', active: true });
  await setDoc(doc(db, 'reviews', 'r1'), { productId: 'p1', userId: 'other-uid', rating: 5, comment: 'ok' });
});

const anon = testEnv.unauthenticatedContext().firestore();
const customer = testEnv.authenticatedContext('cust-uid').firestore();
const otherCustomer = testEnv.authenticatedContext('other-uid').firestore();
const admin = testEnv.authenticatedContext('admin-uid').firestore();

// ---- products ----
await check('anon can read an active product', () => assertSucceeds(getDoc(doc(anon, 'products', 'p1'))));
await check('anon CANNOT read an inactive product', () => assertFails(getDoc(doc(anon, 'products', 'p2'))));
await check('admin CAN read an inactive product', () => assertSucceeds(getDoc(doc(admin, 'products', 'p2'))));
await check('customer CANNOT create a product', () => assertFails(addDoc(collection(customer, 'products'), { name: 'x', active: true })));
await check('customer CANNOT update a product price', () => assertFails(updateDoc(doc(customer, 'products', 'p1'), { price: 1 })));
await check('customer CANNOT delete a product', () => assertFails(deleteDoc(doc(customer, 'products', 'p1'))));
await check('admin CAN create a product', () => assertSucceeds(addDoc(collection(admin, 'products'), { name: 'New', active: true, price: 10 })));
await check('admin CAN update a product', () => assertSucceeds(updateDoc(doc(admin, 'products', 'p1'), { price: 200 })));

// ---- categories ----
await check('customer CANNOT create a category', () => assertFails(addDoc(collection(customer, 'categories'), { name: 'x', active: true })));
await check('admin CAN create a category', () => assertSucceeds(addDoc(collection(admin, 'categories'), { name: 'New', active: true })));

// ---- offers ----
await check('anon can read an active offer', () => assertSucceeds(getDoc(doc(anon, 'offers', 'off1'))));
await check('customer CANNOT create an offer', () => assertFails(addDoc(collection(customer, 'offers'), { title: 'x', active: true })));
await check('admin CAN create an offer', () => assertSucceeds(addDoc(collection(admin, 'offers'), { title: 'x', active: true })));

// ---- orders ----
await check('anon CAN create a valid guest order', () =>
  assertSucceeds(addDoc(collection(anon, 'orders'), { mobile: '9999999999', items: [], grandTotal: 50 })));
await check('anon CANNOT create an order missing required fields', () =>
  assertFails(addDoc(collection(anon, 'orders'), { mobile: '9999999999' })));
await check('anon CANNOT create an order with a negative total', () =>
  assertFails(addDoc(collection(anon, 'orders'), { mobile: '9999999999', items: [], grandTotal: -5 })));
await check('anon can READ any order by id (guest order tracking)', () => assertSucceeds(getDoc(doc(anon, 'orders', 'o1'))));
await check('customer CANNOT update an order status', () => assertFails(updateDoc(doc(customer, 'orders', 'o1'), { status: 'delivered' })));
await check('customer CANNOT delete an order', () => assertFails(deleteDoc(doc(customer, 'orders', 'o1'))));
await check('admin CAN update an order status', () => assertSucceeds(updateDoc(doc(admin, 'orders', 'o1'), { status: 'confirmed' })));

// ---- admins collection ----
await check('anon CANNOT read the admins list', () => assertFails(getDocs(collection(anon, 'admins'))));
await check('a non-admin signed-in customer CANNOT list all admins', () => assertFails(getDocs(collection(customer, 'admins'))));
await check('admin CAN list all admins', () => assertSucceeds(getDocs(collection(admin, 'admins'))));
await check('customer CANNOT write to the admins collection', () => assertFails(setDoc(doc(customer, 'admins', 'cust-uid'), { role: 'admin' })));

// ---- users (customer profiles) ----
await check('owner CAN read their own profile', () => assertSucceeds(getDoc(doc(customer, 'users', 'cust-uid'))));
await check('owner CAN write their own profile', () => assertSucceeds(setDoc(doc(customer, 'users', 'cust-uid'), { name: 'Updated' }, { merge: true })));
await check('another customer CANNOT read someone else\'s profile', () => assertFails(getDoc(doc(otherCustomer, 'users', 'cust-uid'))));
await check('another customer CANNOT write someone else\'s profile', () => assertFails(setDoc(doc(otherCustomer, 'users', 'cust-uid'), { name: 'Hacked' }, { merge: true })));
await check('admin CAN read a customer profile (Customers list)', () => assertSucceeds(getDoc(doc(admin, 'users', 'cust-uid'))));
await check('admin CANNOT write a customer profile', () => assertFails(setDoc(doc(admin, 'users', 'cust-uid'), { name: 'Admin edited' }, { merge: true })));

// ---- settings ----
await check('anon can read settings', () => assertSucceeds(getDoc(doc(anon, 'settings', 'homeBanner'))));
await check('customer CANNOT write settings', () => assertFails(setDoc(doc(customer, 'settings', 'homeBanner'), { title: 'x' }, { merge: true })));
await check('admin CAN write settings', () => assertSucceeds(setDoc(doc(admin, 'settings', 'homeBanner'), { title: 'x' }, { merge: true })));

// ---- reviews ----
await check('anon can read reviews', () => assertSucceeds(getDoc(doc(anon, 'reviews', 'r1'))));
await check('signed-in customer CAN create a review for themselves', () =>
  assertSucceeds(addDoc(collection(customer, 'reviews'), { productId: 'p1', userId: 'cust-uid', rating: 5, comment: 'nice' })));
await check('signed-in customer CANNOT create a review AS someone else', () =>
  assertFails(addDoc(collection(customer, 'reviews'), { productId: 'p1', userId: 'other-uid', rating: 5, comment: 'nice' })));
await check('anon CANNOT create a review', () =>
  assertFails(addDoc(collection(anon, 'reviews'), { productId: 'p1', userId: 'ghost', rating: 5, comment: 'nice' })));
await check('nobody (even the author) can edit a review', () => assertFails(updateDoc(doc(customer, 'reviews', 'r1'), { rating: 1 })));
await check('nobody (even admin) can delete a review via the client rules', () => assertFails(deleteDoc(doc(admin, 'reviews', 'r1'))));

console.log(`\n${pass} passed, ${fail} failed`);
await testEnv.cleanup();
process.exit(fail > 0 ? 1 : 0);
