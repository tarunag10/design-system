// Dependency-free lint: JavaScript syntax for every source file plus JSON validity.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';

const projectRoot = process.cwd();
const roots = ['src', 'scripts', 'test', 'evals'];
const jsonFiles = ['package.json', 'vercel.json'];
const problems = [];

function walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.(?:js|mjs)$/.test(entry) ? [full] : [];
  });
}

const jsFiles = roots
  .flatMap((root) => walk(join(projectRoot, root)))
  .filter((file) => !file.includes('node_modules'));

for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    problems.push(`${relative(projectRoot, file)}: ${(result.stderr || result.stdout).trim()}`);
  }
}

for (const file of jsonFiles) {
  try {
    JSON.parse(readFileSync(join(projectRoot, file), 'utf8'));
  } catch (error) {
    problems.push(`${file}: ${error.message}`);
  }
}

if (problems.length) {
  for (const problem of problems) console.error(`ERROR: ${problem}`);
  process.exit(1);
}

console.log(`Lint passed: ${jsFiles.length} JS files, ${jsonFiles.length} JSON files`);
