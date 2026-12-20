const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

if (process.env.NODE_ENV === 'production') {
  require('./server.js');
} else {
startLocalSite();
}

function startLocalSite() {

const configPath = path.join(process.env.USERPROFILE || process.env.HOME || '', '.cloudflared', 'config.yml');
const cloudflaredPath = [
  'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
  'C:\\Program Files\\cloudflared\\cloudflared.exe',
].find((candidate) => fs.existsSync(candidate)) || 'cloudflared';

const children = [];

function stopChildren() {
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill();
  }
}

if (!fs.existsSync(configPath)) {
  console.log('Cloudflare tunnel config was not found. JengaLink will be available at http://127.0.0.1:3000 only.');
} else {
  const tunnel = spawn(cloudflaredPath, [
    'tunnel',
    '--config',
    configPath,
    'run',
    'jengalink-tunnel',
  ], { stdio: 'inherit' });
  tunnel.on('exit', (code) => {
    if (code) {
      console.log('The public tunnel stopped. https://getjengalink.co.ke stays offline until you run npm start again.');
    }
  });
  children.push(tunnel);
  console.log('Public site: https://getjengalink.co.ke');
}

const server = spawn(process.execPath, [path.join(__dirname, 'server.js')], {
  stdio: 'inherit',
  env: process.env,
});
children.push(server);
server.on('exit', (code) => {
  stopChildren();
  process.exit(code ?? 0);
});

process.on('SIGINT', () => {
  stopChildren();
  process.exit(0);
});
process.on('SIGTERM', () => {
  stopChildren();
  process.exit(0);
});
}
