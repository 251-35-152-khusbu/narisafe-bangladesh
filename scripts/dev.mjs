import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';

function startProcess(name, command, colorCode) {
  const child = spawn(command, {
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: true,
  });

  const prefix = `\x1b[${colorCode}m[${name}]\x1b[0m`;

  child.stdout?.on('data', (chunk) => {
    const lines = chunk.toString().split(/\r?\n/);
    for (const line of lines) {
      if (line.trim()) console.log(`${prefix} ${line}`);
    }
  });

  child.stderr?.on('data', (chunk) => {
    const lines = chunk.toString().split(/\r?\n/);
    for (const line of lines) {
      if (line.trim()) console.error(`${prefix} ${line}`);
    }
  });

  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`${prefix} exited with code ${code}`);
    }
  });

  return child;
}

console.log('Starting NariSafe Bangladesh (Backend :5000 + Frontend :5173)...');
const backend = startProcess('backend', 'npm --prefix backend run dev', '35');
const frontend = startProcess('frontend', 'npm --prefix frontend run dev', '36');

function shutdown() {
  if (isWindows) {
    if (backend.pid) spawn(`taskkill /PID ${backend.pid} /T /F`, { shell: true });
    if (frontend.pid) spawn(`taskkill /PID ${frontend.pid} /T /F`, { shell: true });
  } else {
    backend.kill();
    frontend.kill();
  }
  setTimeout(() => process.exit(0), 200);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
