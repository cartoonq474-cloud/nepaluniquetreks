import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { applySiteChrome } from './lib/site-chrome.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const TEMPLATE_DEPTHS = new Map([
  ['templates/blog-index.html', '../'],
  ['templates/blog-post.html', '{{ROOT}}'],
  ['templates/tour-package.html', '../../'],
  ['templates/trek-package.html', '../../']
]);

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'public', 'site-media-archive', 'content', 'scratch']);

function walkHtmlFiles(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const fullPath = path.join(dir, name);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      walkHtmlFiles(fullPath, out);
    } else if (name.endsWith('.html')) {
      out.push(fullPath);
    }
  }
  return out;
}

const files = walkHtmlFiles(REPO_ROOT);
let updatedCount = 0;

for (const filePath of files) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const relPath = path.relative(REPO_ROOT, filePath).split(path.sep).join('/');
  const depth = relPath.split('/').length - 1;
  const rootPrefix = TEMPLATE_DEPTHS.get(relPath) ?? '../'.repeat(depth);

  const nextHtml = applySiteChrome(raw, {
    relPath: relPath.startsWith('templates/tour-') ? 'tour/' : relPath.startsWith('templates/trek-') ? 'trek/' : relPath.startsWith('templates/blog-') ? 'blog/' : relPath,
    rootPrefix,
    stripAssociated: !relPath.startsWith('templates/blog-index')
  });

  if (nextHtml !== raw) {
    fs.writeFileSync(filePath, nextHtml, 'utf8');
    updatedCount++;
  }
}

console.log(`Synced unified header & footer chrome across ${updatedCount} HTML files.`);
