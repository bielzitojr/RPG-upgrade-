import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const noOpen = process.argv.includes('--no-open');

function isPortFree(port) {
  return new Promise((resolve) => {
    const tester = net
      .createServer()
      .once('error', () => resolve(false))
      .once('listening', () => {
        tester.close(() => resolve(true));
      })
      .listen(port, '0.0.0.0');
  });
}

async function findFreePort(startPort = 3000, maxTries = 25) {
  for (let i = 0; i < maxTries; i++) {
    const port = startPort + i;
    if (await isPortFree(port)) {
      return port;
    }
  }
  return startPort;
}

function runNpmInstall() {
  return new Promise((resolve, reject) => {
    console.log('Instalando dependencias do jogo (primeira vez)...');
    const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const child = spawn(npmCmd, ['install'], {
      cwd: rootDir,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`npm install falhou com codigo ${code}`));
    });
    child.on('error', reject);
  });
}

function waitForServer(url, timeoutMs = 45000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const ping = () => {
      if (Date.now() - startedAt > timeoutMs) {
        reject(new Error('Tempo esgotado aguardando o servidor do jogo iniciar.'));
        return;
      }
      const req = http.get(url, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) {
          resolve();
        } else {
          setTimeout(ping, 250);
        }
      });
      req.on('error', () => {
        setTimeout(ping, 250);
      });
      req.setTimeout(1500, () => {
        req.destroy();
        setTimeout(ping, 250);
      });
    };
    ping();
  });
}

function findWindowsAppBrowser() {
  const localAppData = process.env.LOCALAPPDATA || '';
  const programFiles = process.env.ProgramFiles || 'C:\\Program Files';
  const programFilesX86 =
    process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';

  const candidates = [
    path.join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(programFiles, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(localAppData, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(programFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(localAppData, 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ];

  for (const exePath of candidates) {
    if (exePath && fs.existsSync(exePath)) {
      return exePath;
    }
  }
  return null;
}

function openGameWindow(url) {
  if (process.platform === 'win32') {
    const browserExe = findWindowsAppBrowser();
    if (browserExe) {
      const child = spawn(
        browserExe,
        [`--app=${url}`, '--window-size=1280,780'],
        { detached: true, stdio: 'ignore' },
      );
      child.unref();
      return;
    }
    const fallback = spawn('cmd', ['/c', 'start', '', url], {
      detached: true,
      stdio: 'ignore',
    });
    fallback.unref();
    return;
  }

  if (process.platform === 'darwin') {
    const chromeApp = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    const edgeApp = '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge';
    if (fs.existsSync(chromeApp)) {
      const child = spawn(chromeApp, [`--app=${url}`], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
      return;
    }
    if (fs.existsSync(edgeApp)) {
      const child = spawn(edgeApp, [`--app=${url}`], {
        detached: true,
        stdio: 'ignore',
      });
      child.unref();
      return;
    }
    const child = spawn('open', [url], { detached: true, stdio: 'ignore' });
    child.unref();
    return;
  }

  const linuxBrowsers = [
    'google-chrome',
    'chromium',
    'chromium-browser',
    'microsoft-edge',
  ];
  for (const bin of linuxBrowsers) {
    try {
      const child = spawn(bin, [`--app=${url}`], {
        detached: true,
        stdio: 'ignore',
      });
      child.on('error', () => {});
      child.unref();
      return;
    } catch {
      // tenta o proximo
    }
  }
  const fallback = spawn('xdg-open', [url], {
    detached: true,
    stdio: 'ignore',
  });
  fallback.unref();
}

async function main() {
  const tsxCli = path.join(rootDir, 'node_modules', 'tsx', 'dist', 'cli.mjs');
  if (!fs.existsSync(tsxCli)) {
    await runNpmInstall();
  }

  const port = await findFreePort(3000);
  const url = `http://localhost:${port}`;
  const healthUrl = `http://127.0.0.1:${port}/`;

  console.log('Iniciando RPG Game (Biel 3D)...');
  const serverProc = spawn(process.execPath, [tsxCli, 'server.ts'], {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      PORT: String(port),
      DISABLE_HMR: 'true',
    },
  });

  const shutdown = () => {
    if (!serverProc.killed) {
      serverProc.kill('SIGTERM');
    }
  };
  process.on('SIGINT', () => {
    shutdown();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    shutdown();
    process.exit(0);
  });

  serverProc.on('exit', (code) => {
    process.exit(code ?? 0);
  });

  await waitForServer(healthUrl);
  console.log(`READY_URL=${url}`);
  console.log(`Jogo aberto em ${url}`);
  console.log('Mantenha esta janela aberta enquanto joga. Pressione Ctrl+C para fechar.');

  if (!noOpen) {
    openGameWindow(url);
  }
}

main().catch((err) => {
  console.error('Erro ao iniciar o jogo:', err?.message || err);
  process.exit(1);
});
