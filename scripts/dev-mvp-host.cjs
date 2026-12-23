'use strict';

const { spawn } = require('node:child_process');
const { createConnection } = require('node:net');
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('dotenv');

function createHostDevEnvironment(root, profileText, inherited = process.env) {
  const profile = parse(profileText);
  const postgresPort = Number(profile.POSTGRES_PUBLISHED_PORT);
  if (!Number.isInteger(postgresPort) || postgresPort < 1 || postgresPort > 65535) {
    throw new Error('.env.mvp.local doit definir POSTGRES_PUBLISHED_PORT (1-65535).');
  }

  return {
    ...inherited,
    ENV_FILE: path.resolve(root, '.env.mvp.local'),
    DATABASE_HOST: '127.0.0.1',
    DATABASE_PORT: String(postgresPort),
    CORS_ORIGINS: 'http://localhost:3001,http://127.0.0.1:3001',
    NEXT_PUBLIC_SIGASP_API_URL: 'http://localhost:3000/api/v1',
  };
}

function assertPostgresReachable(port) {
  return new Promise((resolve, reject) => {
    const socket = createConnection({ host: '127.0.0.1', port });
    socket.setTimeout(2000);
    socket.once('connect', () => {
      socket.destroy();
      resolve();
    });
    socket.once('timeout', () => {
      socket.destroy();
      reject(new Error(`PostgreSQL n'est pas joignable sur 127.0.0.1:${port}.`));
    });
    socket.once('error', () => {
      socket.destroy();
      reject(new Error(`PostgreSQL n'est pas joignable sur 127.0.0.1:${port}.`));
    });
  });
}

async function main() {
  const root = path.resolve(__dirname, '..');
  const envFile = path.join(root, '.env.mvp.local');
  if (!fs.existsSync(envFile)) {
    throw new Error('Profil .env.mvp.local absent. Lancez npm run mvp:start une première fois.');
  }

  const profileText = fs.readFileSync(envFile, 'utf8');
  const environment = createHostDevEnvironment(root, profileText);
  const databasePort = Number(environment.DATABASE_PORT);
  try {
    await assertPostgresReachable(databasePort);
  } catch {
    throw new Error(`PostgreSQL du profil MVP est indisponible sur 127.0.0.1:${databasePort}. Démarrez le projet Docker existant avec npm run mvp:start.`);
  }

  process.stdout.write(`Profil MVP hôte: API 3000, Web 3001, PostgreSQL ${databasePort}.\n`);
  const concurrentlyEntry = path.join(
    path.dirname(require.resolve('concurrently/package.json')),
    'dist', 'bin', 'index.js',
  );
  const child = spawn(process.execPath, [
    concurrentlyEntry,
    '--kill-others-on-fail',
    '--names', 'api,web',
    'npm run dev:api',
    'npm run dev:web',
  ], {
    cwd: root,
    env: environment,
    stdio: 'inherit',
  });
  child.once('error', (error) => {
    process.stderr.write(`Démarrage npm impossible: ${error.message}\n`);
    process.exitCode = 1;
  });
  child.once('exit', (code, signal) => {
    if (signal) process.kill(process.pid, signal);
    else process.exitCode = code ?? 1;
  });
}

if (require.main === module) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = { createHostDevEnvironment };
