/**
 * Опционально: при наличии интернета скачивает референсные фото с Unsplash в JPEG
 * и сохраняет в public/images/tovary как tovar-1.jpg … tovar-9.jpg (остальные — копии).
 * Запуск: node scripts/fetch-tovar-from-unsplash.mjs
 */
import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'public', 'images', 'tovary');

const sources = [
  ['tovar-1.jpg', 'https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?w=800&h=800&fit=crop&fm=jpg&q=85'],
  ['tovar-2.jpg', 'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=800&h=800&fit=crop&fm=jpg&q=85'],
  ['tovar-3.jpg', 'https://images.unsplash.com/photo-1585659722983-3a675dabf23d?w=800&h=800&fit=crop&fm=jpg&q=85'],
  ['tovar-4.jpg', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=800&h=800&fit=crop&fm=jpg&q=85'],
  ['tovar-5.jpg', 'https://images.unsplash.com/photo-1631545806609-fafd88d414f5?w=800&h=800&fit=crop&fm=jpg&q=85'],
  ['tovar-6.jpg', 'https://images.unsplash.com/photo-1634554142618-b9e8085d6ab3?w=800&h=800&fit=crop&fm=jpg&q=85'],
  ['tovar-7.jpg', 'https://images.unsplash.com/photo-1558317374-067fb5f30001?w=800&h=800&fit=crop&fm=jpg&q=85'],
  ['tovar-8.jpg', 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=800&h=800&fit=crop&fm=jpg&q=85'],
  ['tovar-9.jpg', 'https://images.unsplash.com/photo-1556911220-bff31c812dba?w=800&h=800&fit=crop&fm=jpg&q=85'],
];

function download(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: { 'User-Agent': 'TM-servis-local-fetch/1.0' },
        timeout: 60_000,
      },
      (res) => {
        if (res.statusCode === 301 || res.statusCode === 302) {
          const loc = res.headers.location;
          res.resume();
          if (!loc) return reject(new Error('Redirect without location'));
          return resolve(download(loc));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode}`));
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('timeout'));
    });
  });
}

fs.mkdirSync(outDir, { recursive: true });

for (const [name, url] of sources) {
  const dest = path.join(outDir, name);
  process.stdout.write(`Fetching ${name}… `);
  try {
    const buf = await download(url);
    fs.writeFileSync(dest, buf);
    console.log(`${(buf.length / 1024).toFixed(1)} KB`);
  } catch (e) {
    console.log('skip:', e.message);
  }
}

const pairs = [
  ['tovar-5.jpg', 'tovar-10.jpg'],
  ['tovar-3.jpg', 'tovar-11.jpg'],
  ['tovar-8.jpg', 'tovar-12.jpg'],
];
for (const [from, to] of pairs) {
  const a = path.join(outDir, from);
  const b = path.join(outDir, to);
  if (fs.existsSync(a)) fs.copyFileSync(a, b);
}

const aboutUrl =
  'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=900&h=700&fit=crop&fm=jpg&q=85';
const aboutPath = path.join(root, 'public', 'images', 'o-nas-vitrina.jpg');
process.stdout.write('Fetching o-nas-vitrina.jpg… ');
try {
  const buf = await download(aboutUrl);
  fs.mkdirSync(path.dirname(aboutPath), { recursive: true });
  fs.writeFileSync(aboutPath, buf);
  console.log(`${(buf.length / 1024).toFixed(1)} KB`);
} catch (e) {
  console.log('skip:', e.message);
}

console.log('Готово. Сайт по-прежнему использует только пути /images/...');
