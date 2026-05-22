import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npmCommand = isWindows ? 'npm' : 'npm';

const processes = [
  start('frontend', ['run', 'dev', '--workspace', 'frontend']),
  start('backend', ['run', 'dev', '--workspace', 'backend']),
];

let shuttingDown = false;

console.log('Starting NexCart dev servers...');
console.log('Frontend: check the Vite "Local" URL below');
console.log('Backend:  http://localhost:3000/api');
console.log('Press Ctrl+C to stop both servers.\n');

function start(name, args) {
  const child = spawn(npmCommand, args, {
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: isWindows,
  });

  child.stdout.on('data', (chunk) => writeOutput(name, chunk, false));
  child.stderr.on('data', (chunk) => writeOutput(name, chunk, true));
  child.stdout.on('error', ignoreBrokenPipe);
  child.stderr.on('error', ignoreBrokenPipe);

  child.on('exit', (code, signal) => {
    if (shuttingDown) {
      return;
    }

    const reason = signal ? `signal ${signal}` : `code ${code}`;
    console.error(`[${name}] exited with ${reason}`);
    shutdown(code || 1);
  });

  return child;
}

function ignoreBrokenPipe(error) {
  if (error.code !== 'EPIPE') {
    throw error;
  }
}

function writeOutput(name, chunk, isError) {
  const output = chunk
    .toString()
    .split(/\r?\n/)
    .map((line) => (line ? `[${name}] ${line}` : line))
    .join('\n');

  const stream = isError ? process.stderr : process.stdout;

  if (!stream.destroyed) {
    stream.write(output);
  }
}

function shutdown(exitCode = 0) {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  for (const child of processes) {
    if (!child.killed) {
      child.kill();
    }
  }

  process.exit(exitCode);
}

process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());
