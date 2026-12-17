import fs from 'node:fs';
import path from 'node:path';

const ROOTS = ['apps', 'packages', 'scripts'];
const EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.kt', '.swift', '.css', '.html', '.md', '.xml']);
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

const violations = [];

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      const content = fs.readFileSync(full, 'utf8');
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        if (EMOJI_REGEX.test(line)) {
          violations.push(`${full}:${idx + 1}: ${line.trim()}`);
        }
      });
    }
  }
}

ROOTS.forEach(walk);

if (violations.length > 0) {
  console.error('Emoji violations detected:');
  violations.forEach((v) => console.error(`  ${v}`));
  process.exit(1);
}

console.log('Zero emojis verified across apps/, packages/, and scripts/.');
