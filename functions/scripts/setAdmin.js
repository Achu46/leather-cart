const admin = require("firebase-admin");

admin.initializeApp();

async function run() {
  const uid = process.argv[2];
  if (!uid) {
    throw new Error("Usage: node setAdmin.js <UID>");
  }
  await admin.auth().setCustomUserClaims(uid, { admin: true });
  console.log(`Admin claim set for ${uid}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
