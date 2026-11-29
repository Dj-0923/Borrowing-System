'use strict';

process.env.FIREBASE_AUTH_EMULATOR_HOST =
  process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST =
  process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';

const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const projectId = process.env.GCLOUD_PROJECT || 'borrowing-system-lendy';
const testEmail = 'borrower@example.test';
const testPassword = 'LendyLocal123!';

initializeApp({ projectId });

async function seedEmulator() {
  const auth = getAuth();
  let user;

  try {
    user = await auth.getUserByEmail(testEmail);
    user = await auth.updateUser(user.uid, {
      displayName: 'Local Test Borrower',
      password: testPassword,
      emailVerified: true,
    });
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
    user = await auth.createUser({
      email: testEmail,
      password: testPassword,
      displayName: 'Local Test Borrower',
      emailVerified: true,
    });
  }

  const firestore = getFirestore();
  const batch = firestore.batch();
  batch.set(
    firestore.collection('accounts').doc(user.uid),
    {
      name: 'Local Test Borrower',
      email: testEmail,
      role: 'student',
      idNumber: 'LOCAL-001',
      status: 'active',
      mustChangePassword: false,
    },
    { merge: true },
  );
  batch.set(
    firestore.collection('equipment').doc('EQ-LOCAL-CAMERA'),
    {
      name: 'Local Test Camera',
      category: 'Camera',
      tag: 'CAM-LOCAL',
      brand: 'Lendy',
      details: 'Local Firebase Emulator test item',
      location: 'Emulator Lab',
      maintenance: false,
    },
    { merge: true },
  );
  await batch.commit();

  console.log('Local Firebase test data is ready.');
  console.log(`Email: ${testEmail}`);
  console.log(`Password: ${testPassword}`);
  console.log('Equipment QR value: EQ-LOCAL-CAMERA');
}

seedEmulator().catch((error) => {
  console.error('Could not seed Firebase Emulator test data:', error);
  process.exitCode = 1;
});
