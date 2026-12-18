import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const root = process.cwd();
const html = readFileSync(resolve(root, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)=["']([^"'#?]+)["']/g)]
  .map((match) => match[1])
  .filter((ref) => !/^(?:[a-z]+:|\/\/|mailto:|tel:)/i.test(ref));
const missing = [];
for (const ref of refs) {
  const target = resolve(root, decodeURIComponent(ref.replace(/^\//, '')));
  if (target !== root && !target.startsWith(root + sep)) {
    missing.push(ref + ' (outside project)');
  } else if (!existsSync(target)) {
    missing.push(ref);
  }
}
if (missing.length) {
  console.error('Missing local assets referenced by index.html:');
  for (const ref of [...new Set(missing)]) console.error(' - ' + ref);
  process.exitCode = 1;
} else {
  console.log(`Checked ${refs.length} local HTML asset references: all exist.`);
}
