import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const requiredFiles = [
  'index.html',
  'styles.css',
  'LICENSE',
  'README.md',
  'DEVPOST_SUBMISSION.md',
  'package.json',
  'assets/favicon.svg',
  'assets/cover-banner.svg',
  'src/config.js',
  'src/audio.js',
  'src/storage.js',
  'src/renderer.js',
  'src/simulation.js',
  'src/main.js'
];

let failed = false;

console.log('Checking required submission files...');
for (const rel of requiredFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    console.error(`  [MISSING] ${rel}`);
    failed = true;
  } else {
    const size = fs.statSync(full).size;
    console.log(`  [OK] ${rel} (${size} bytes)`);
  }
}

const jsFiles = [
  'src/config.js',
  'src/audio.js',
  'src/storage.js',
  'src/renderer.js',
  'src/simulation.js',
  'src/main.js',
  'scripts/serve.mjs',
  'scripts/check.mjs'
];

console.log('\nRunning JavaScript syntax checks...');
for (const rel of jsFiles) {
  const full = path.join(ROOT, rel);
  const res = spawnSync(process.execPath, ['--check', full], { encoding: 'utf8' });
  if (res.status !== 0) {
    console.error(`  [SYNTAX ERROR] ${rel}`);
    console.error(res.stderr || res.stdout);
    failed = true;
  } else {
    console.log(`  [OK] ${rel}`);
  }
}

console.log('\nVerifying module imports resolve cleanly...');
const importRegex = /from\s+['"](\.[^'"]+)['"]/g;
for (const rel of jsFiles.filter((f) => f.startsWith('src/'))) {
  const full = path.join(ROOT, rel);
  const text = fs.readFileSync(full, 'utf8');
  let match;
  while ((match = importRegex.exec(text)) !== null) {
    const target = path.resolve(path.dirname(full), match[1]);
    if (!fs.existsSync(target)) {
      console.error(`  [BROKEN IMPORT] ${rel} -> ${match[1]}`);
      failed = true;
    }
  }
}
console.log('  [OK] Import graph checked.');

console.log('\nChecking index.html local asset references...');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const refRegex = /(?:href|src)="([^"]+)"/g;
let refMatch;
while ((refMatch = refRegex.exec(html)) !== null) {
  const ref = refMatch[1];
  if (ref.startsWith('http') || ref.startsWith('#') || ref.startsWith('data:')) continue;
  const target = path.join(ROOT, ref);
  if (!fs.existsSync(target)) {
    console.error(`  [BROKEN REF] index.html -> ${ref}`);
    failed = true;
  } else {
    console.log(`  [OK] ${ref}`);
  }
}

if (failed) {
  console.error('\nValidation FAILED.');
  process.exit(1);
}
console.log('\nAll checks PASSED.');
