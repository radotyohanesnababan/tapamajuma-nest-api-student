import { PrismaClient } from '../generated/central';
import { LaravelCryptService } from '../src/common/utils/laravel-crypto';
import * as fs from 'fs';
import * as path from 'path';

// Load .env tanpa dependensi dotenv — cukup parse manual.
function loadEnv() {
  const envPath = path.resolve(__dirname, '../.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

async function main() {
  loadEnv();

  const appKey = process.env.APP_KEY;
  const centralUrl = process.env.CENTRAL_DATABASE_URL;
  if (!appKey) throw new Error('APP_KEY tidak ditemukan di .env');
  if (!centralUrl) throw new Error('CENTRAL_DATABASE_URL tidak ditemukan di .env');

  const slug = process.argv[2] || 'dev';
  const crypt = new LaravelCryptService(appKey);
  const prisma = new PrismaClient({ datasources: { db: { url: centralUrl } } });

  try {
    const rows = await prisma.$queryRaw<
      Array<{ slug: string; name: string | null; db_password: string }>
    >`SELECT slug, name, db_password FROM schools WHERE slug = ${slug} LIMIT 1`;

    if (rows.length === 0) throw new Error(`School '${slug}' tidak ditemukan`);
    const school = rows[0];

    console.log(`School      : ${school.name ?? '(tanpa nama)'}`);
    console.log(`Slug        : ${school.slug}`);
    console.log(`Cipher len  : ${school.db_password.length} char`);
    console.log(`Cipher head : ${school.db_password.slice(0, 24)}...`);

    const decrypted = crypt.decrypt(school.db_password);
    const masked =
      decrypted.length > 6
        ? decrypted.slice(0, 4) + '***' + decrypted.slice(-2)
        : '***';
    console.log(`Decrypted   : ${masked}  (len ${decrypted.length})`);

    // Round-trip: encrypt -> decrypt harus identik
    const roundtrip = crypt.decrypt(crypt.encrypt(decrypted));
    if (roundtrip !== decrypted) throw new Error('Round-trip GAGAL');
    console.log('Round-trip  : OK');

    // Cek MAC tampering: ubah 1 char mac, harus throw
    const json = JSON.parse(Buffer.from(school.db_password, 'base64').toString('utf8'));
    json.mac = (json.mac[0] === 'a' ? 'b' : 'a') + json.mac.slice(1);
    const tampered = Buffer.from(JSON.stringify(json)).toString('base64');
    let macRejected = false;
    try { crypt.decrypt(tampered); } catch { macRejected = true; }
    if (!macRejected) throw new Error('MAC tampering TIDAK ditolak — bahaya!');
    console.log('MAC tamper  : rejected ✅');

    console.log('\n✅ Dekripsi terverifikasi.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('❌', e.message);
  process.exit(1);
});