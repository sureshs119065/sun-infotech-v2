// Creates the owner login, or resets it. Run: npm run admin
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import bcrypt from 'bcrypt';
import { pool, query } from './db.js';

let muted = false;
const output = new Writable({ write(chunk, enc, done) { if (!muted) process.stdout.write(chunk, enc); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: Boolean(process.stdin.isTTY) });
const lines = rl[Symbol.asyncIterator]();
async function ask(question, secret = false) {
  process.stdout.write(question);
  muted = secret;
  const { value = '' } = await lines.next();
  muted = false;
  if (secret) process.stdout.write('\n');
  return value;
}

const username = (await ask('Admin username: ')).trim();
const password = await ask('New password (10 characters or more): ', true);
const again = await ask('Repeat password: ', true);
rl.close();

const size = Buffer.byteLength(password);
if (!username || password !== again || password.length < 10 || size > 72) {
  console.error('Not saved. Enter a username, and two matching passwords of 10 to 72 characters.');
  process.exit(1);
}
await query(`INSERT INTO admins (id, username, password_hash) VALUES (1, $1, $2)
  ON CONFLICT (id) DO UPDATE SET username = excluded.username, password_hash = excluded.password_hash`,
[username, await bcrypt.hash(password, 12)]);
await query('DELETE FROM sessions'); // logs out every device
await pool.end();
console.log('Admin saved.');
