const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');
const { createServer } = require('node:net');

const root = path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'nhip-personal-planner');
const exe = fs.readdirSync(root).find(name => name.endsWith('.exe') && !name.startsWith('Uninstall'));
if (!exe) throw new Error('The installed Nhịp app was not found.');
const profile = path.join(os.homedir(), 'AppData', 'Roaming', 'nhip-personal-planner');
const target = path.join(profile, 'cove-legacy-export.json');

(async () => {
  const port = await new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(error => error ? reject(error) : resolve(address.port));
    });
  });
  const old = spawn(path.join(root, exe), [`--remote-debugging-port=${port}`], { stdio: 'ignore' });
  try {
    let browser;
    let lastError;
    for (let attempt = 0; attempt < 120; attempt++) {
      try { browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); break; }
      catch (error) { lastError = error; await new Promise(resolve => setTimeout(resolve, 150)); }
    }
    if (!browser) throw lastError;
    const pages = browser.contexts().flatMap(context => context.pages());
    const page = pages.find(candidate => candidate.url().startsWith('file:')) || pages[0];
    if (!page) throw new Error('No Nhịp page available for migration.');
    await page.locator('.sidebar').waitFor({ timeout: 15000 });
    const raw = await page.evaluate(() => localStorage.getItem('nhip-planner-v1'));
    if (!raw) throw new Error('Nhịp has no saved local data to export. Its original profile was left unchanged.');
    const data = JSON.parse(raw);
    if (data.version !== 1 || !Array.isArray(data.tasks) || !Array.isArray(data.notes) || Buffer.byteLength(raw) > 8 * 1024 * 1024) throw new Error('The existing data did not match the supported Cove schema.');
    const temporary = `${target}.${crypto.randomUUID()}.tmp`;
    try {
      fs.writeFileSync(temporary, raw, { encoding: 'utf8', flag: 'wx' });
      // Do not replace a newer Cove export with a stale one.
      const targetExists = fs.existsSync(target);
      if (targetExists && fs.readFileSync(target, 'utf8') !== raw) {
        console.log('Existing Cove import differs; the original export was left in place.');
      } else {
        fs.renameSync(temporary, target);
      }
      console.log(JSON.stringify({ exported: !targetExists, tasks: data.tasks.length, notes: data.notes.length, file: target }, null, 2));
    } finally {
      fs.rmSync(temporary, { force: true });
    }
    await browser.close().catch(() => undefined);
  } finally {
    await new Promise(resolve => {
      if (old.exitCode !== null || old.signalCode !== null) { resolve(); return; }
      const timer = setTimeout(resolve, 5000).unref();
      old.once('exit', () => { clearTimeout(timer); resolve(); });
      old.kill();
    });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
