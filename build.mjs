// Compatibility build runner: syncs built-in posts manifest, executes `astro build` + `pagefind --site dist`.
// Keeps `node build.mjs` working for both Cloudflare Pages and GitHub Actions.
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const isWin = process.platform === 'win32';
const bin = (name) => join(ROOT, 'node_modules', '.bin', isWin ? `${name}.cmd` : name);

function run(cmd, args) {
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: 'inherit',
    env: process.env,
    shell: isWin,
  });
  if (res.error) throw res.error;
  if (res.status !== 0) process.exit(res.status ?? 1);
}

run(process.execPath, [join(ROOT, 'scripts', 'gen-builtin.mjs')]);
run(bin('astro'), ['build']);
run(bin('pagefind'), ['--site', 'dist']);
