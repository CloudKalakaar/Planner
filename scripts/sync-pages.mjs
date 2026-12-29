import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const rootAssetsDir = path.join(rootDir, 'assets');

// Remove previous hashed root assets so stale bundles don't pile up
fs.rmSync(rootAssetsDir, { recursive: true, force: true });

for (const entry of fs.readdirSync(distDir)) {
  const src = path.join(distDir, entry);
  const dest = path.join(rootDir, entry);
  fs.cpSync(src, dest, { recursive: true, force: true });
}

console.log('Synced dist/ -> root for branch-based GitHub Pages.');
