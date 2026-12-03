// Starts Vite with .env loaded first, so Node's fetch can use HTTPS_PROXY.
// Node fixes its proxy at startup, which is too early for Vite's own .env loading.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const env = { ...process.env };
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/i);
    if (m && !(m[1] in process.env)) env[m[1]] = m[2];
  }
}

const vite = spawn(process.execPath, ['--use-env-proxy', 'node_modules/vite/bin/vite.js', ...process.argv.slice(2)], {
  env,
  stdio: 'inherit',
});
vite.on('exit', (code) => process.exit(code ?? 0));
