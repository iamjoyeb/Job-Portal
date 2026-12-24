import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';

function fail(message) {
  console.error(`\n[dev] ${message}\n`);
  process.exit(1);
}

const serverModules = path.join(rootDir, 'server', 'node_modules');
const clientModules = path.join(rootDir, 'client', 'node_modules');

if (!existsSync(serverModules) || !existsSync(clientModules)) {
  fail(
    'Dependencies are not installed yet. Run "npm run install:all" from the repository root first.',
  );
}

const hasServerEnvFile = existsSync(path.join(rootDir, 'server', '.env'));
const hasInlineEnv = Boolean(process.env.MONGODB_URI && process.env.JWT_SECRET);

if (!hasServerEnvFile && !hasInlineEnv) {
  fail(
    'server/.env is missing. Copy server/.env.example to server/.env, then set JWT_SECRET ' +
      '(64+ hex characters) and MONGODB_URI. See the README "Quick start" section.',
  );
}

const npmCli = process.env.npm_execpath;
const canUseNodeForNpm = Boolean(npmCli && /\.[cm]?js$/i.test(npmCli) && existsSync(npmCli));

function spawnNpm(args) {
  if (canUseNodeForNpm) {
    return spawn(process.execPath, [npmCli, ...args], {
      cwd: rootDir,
      stdio: 'inherit',
      env: process.env,
    });
  }

  return spawn(isWindows ? 'npm.cmd' : 'npm', args, {
    cwd: rootDir,
    stdio: 'inherit',
    env: process.env,
    shell: isWindows,
    detached: !isWindows,
  });
}

const targets = [
  { name: 'server', args: ['run', 'dev', '--prefix', 'server'] },
  { name: 'client', args: ['run', 'dev', '--prefix', 'client'] },
];

const children = new Map();
let stopping = false;

function killTree(child) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;

  if (isWindows) {
    const killer = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
      stdio: 'ignore',
      windowsHide: true,
    });
    killer.on('error', () => {
      try {
        child.kill();
      } catch {
        // The child may already have exited.
      }
    });
    return;
  }

  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    try {
      child.kill('SIGTERM');
    } catch {
      // The child may already have exited.
    }
  }
}

function stopAll(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;

  for (const child of children.values()) killTree(child);

  const timer = setTimeout(() => process.exit(code), 2000);
  timer.unref();
}

console.log(
  '[dev] Starting API and SPA together. API: http://localhost:5000 · SPA: http://localhost:5173',
);

for (const target of targets) {
  const child = spawnNpm(target.args);
  children.set(target.name, child);

  child.on('error', (error) => {
    console.error(`[dev] Failed to start ${target.name}: ${error.message}`);
    stopAll(1);
  });

  child.on('exit', (code, signal) => {
    children.delete(target.name);

    if (stopping) {
      if (children.size === 0) process.exit(process.exitCode ?? 0);
      return;
    }

    const reason = signal ? `signal ${signal}` : `code ${code ?? 0}`;
    console.error(`[dev] ${target.name} exited with ${reason}. Stopping the other process.`);
    stopAll(code || (signal ? 1 : 0));
  });
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
