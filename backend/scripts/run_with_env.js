'use strict';

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { spawnSync } = require('child_process');

const backendEnv = path.resolve(__dirname, '..', '.env');
const rootEnv = path.resolve(__dirname, '..', '..', '.env');

if (fs.existsSync(rootEnv)) {
  dotenv.config({ path: rootEnv, override: true });
}
if (fs.existsSync(backendEnv)) {
  dotenv.config({ path: backendEnv, override: true });
}
if (!fs.existsSync(backendEnv) && !fs.existsSync(rootEnv)) {
  dotenv.config({ override: true });
}

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node backend/scripts/run_with_env.js <command> [...args]');
  process.exit(1);
}

const result = spawnSync(args[0], args.slice(1), {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env }
});

process.exit(result.status === null ? 1 : result.status);
