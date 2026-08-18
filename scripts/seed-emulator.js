// Seeds the LOCAL Firebase emulator suite (Auth + Firestore) with minimal
// test data for the AaliyaTraders audit. Never touches production —
// requires FIRESTORE_EMULATOR_HOST / FIREBASE_AUTH_EMULATOR_HOST to be set,
// which redirects the Admin SDK away from the real cloud project entirely.
const admin = require('firebase-admin');

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  console.error('Refusing to run: emulator host env vars are not set. This script must only run against local emulators.');
  process.exit(1);
}

admin.initializeApp({ projectId: 'aaliyatradersshop' });
const db = admin.firestore();
const auth = admin.auth();

async function main() {
  const now = admin.firestore.FieldValue.serverTimestamp();

  await db.collection('categories').doc('cat-grocery').set({ name: 'Grocery', icon: 'bi-basket', active: true });
  await db.collection('categories').doc('cat-snacks').set({ name: 'Snacks', icon: 'bi-cup-straw', active: true });
  await db.collection('categories').doc('cat-hidden').set({ name: 'Hidden Category', icon: 'bi-eye-slash', active: false });

  await db.collection('products').doc('prod-rice').set({
    name: 'Basmati Rice 5kg', description: 'Premium long-grain rice.', price: 500, oldPrice: 600,
    categoryId: 'cat-grocery', stock: 20, imageUrl: 'https://placehold.co/400x400?text=Rice', active: true,
    ratingAvg: 4.5, ratingCount: 2, createdAt: now, updatedAt: now,
  });
  await db.collection('products').doc('prod-oil').set({
    name: 'Sunflower Oil 1L', description: 'Refined cooking oil.', price: 150,
    categoryId: 'cat-grocery', stock: 0, imageUrl: 'https://placehold.co/400x400?text=Oil', active: true,
    createdAt: now, updatedAt: now,
  });
  await db.collection('products').doc('prod-chips').set({
    name: 'Potato Chips', description: 'Crispy salted chips.', price: 20,
    categoryId: 'cat-snacks', stock: 50, imageUrl: 'https://placehold.co/400x400?text=Chips', active: true,
    createdAt: now, updatedAt: now,
  });
  await db.collection('products').doc('prod-inactive').set({
    name: 'Discontinued Item', description: 'Should never appear publicly.', price: 99,
    categoryId: 'cat-snacks', stock: 5, imageUrl: 'https://placehold.co/400x400?text=Hidden', active: false,
    createdAt: now, updatedAt: now,
  });

  await db.collection('offers').doc('offer-1').set({ title: 'Weekend Special', subtitle: '10% off groceries', icon: 'bi-tag', active: true, order: 1, createdAt: now, updatedAt: now });

  await db.collection('settings').doc('shopInfo').set({
    shopName: 'AaliyaTraders', description: 'Village store', email: 'test@aaliyatraders.test',
    phone: '9999999999', address: 'Test Village', photoUrl: '', updatedAt: now,
  });
  await db.collection('settings').doc('homeBanner').set({
    eyebrow: 'Welcome', title: 'Fresh groceries daily', subtitle: 'Order now', buttonText: 'Shop now',
    buttonLink: '/products', icon: 'bi-stars', active: true, updatedAt: now,
  });

  // Disposable test admin account.
  let uid;
  try {
    const user = await auth.createUser({ email: 'test-admin@aaliyatraders.test', password: 'TestAdmin123!', displayName: 'Test Admin' });
    uid = user.uid;
  } catch (e) {
    const user = await auth.getUserByEmail('test-admin@aaliyatraders.test');
    uid = user.uid;
  }
  await db.collection('admins').doc(uid).set({ uid, name: 'Test Admin', email: 'test-admin@aaliyatraders.test', role: 'admin' });

  // Disposable test customer account.
  let custUid;
  try {
    const cust = await auth.createUser({ email: 'test-customer@aaliyatraders.test', password: 'TestCust123!', displayName: 'Test Customer' });
    custUid = cust.uid;
  } catch (e) {
    const cust = await auth.getUserByEmail('test-customer@aaliyatraders.test');
    custUid = cust.uid;
  }
  await db.collection('users').doc(custUid).set({
    uid: custUid, name: 'Test Customer', email: 'test-customer@aaliyatraders.test', mobile: '9876543210',
    village: 'Testville', houseNumber: '12', street: 'Main Street', landmark: 'Near well', createdAt: now, updatedAt: now,
  });

  console.log('Seed complete. Admin uid=' + uid + ' Customer uid=' + custUid);
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
