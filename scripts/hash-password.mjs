// Usage: node scripts/hash-password.mjs "new password"
// Prints a hash you can store as the admin password (the admin panel also lets you change it).
import { randomBytes, scryptSync } from "node:crypto";
const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error("Password must be at least 12 characters.");
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
console.log(`scrypt$16384$${salt.toString("base64")}$${hash.toString("base64")}`);
