const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { spawn, execFileSync } = require('node:child_process');
const { createServer } = require('node:net');
const { chromium } = require('@playwright/test');

const { cleanTestProfile } = require('./native-test-profile.cjs');

const executable = path.join(os.homedir(), 'AppData', 'Local', 'Cove', 'cove-app.exe');
const exportFile = path.join(os.homedir(), 'AppData', 'Roaming', 'nhip-personal-planner', 'cove-legacy-export.json');
const expected = JSON.parse(fs.readFileSync(exportFile, 'utf8'));
const originalSource = fs.readFileSync(exportFile, 'utf8');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cove-installed-test-'));
fs.mkdirSync(path.join(profile, 'legacy'), { recursive: true });
fs.copyFileSync(exportFile, path.join(profile, 'legacy', 'cove-legacy-export.json'));

(async () => {
  const port = await new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(error => error ? reject(error) : resolve(address.port));
    });
  });
  const child = spawn(executable, [`--remote-debugging-port=${port}`], {
    stdio: 'ignore',
    env: {
      ...process.env,
      COVE_TEST_DATA_DIR: profile,
      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${port} --remote-debugging-address=127.0.0.1`,
    },
  });
  let browser;
  let lastError;
  try {
    for (let attempt = 0; attempt < 120; attempt++) {
      try { browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); break; }
      catch (error) { lastError = error; await new Promise(resolve => setTimeout(resolve, 150)); }
    }
    if (!browser) throw lastError;
    const context = browser.contexts()[0];
    const page = context.pages()[0] || await context.waitForEvent('page', { timeout: 30000 });
    await page.locator('.sidebar').waitFor({ timeout: 20000 });
    const data = await page.evaluate(() => JSON.parse(localStorage.getItem('nhip-planner-v1') || 'null'));
    if (!data || data.tasks.length !== expected.tasks.length || data.notes.length !== expected.notes.length) throw new Error('Installed Cove did not preserve all tasks and notes.');
    if (fs.readFileSync(exportFile, 'utf8') !== originalSource) throw new Error('Cove changed the export source during import.');
    const runtime = await page.evaluate(() => window.coveDesktop.getRuntimeInfo());
    if (runtime.engine !== 'Rust + WebView2' || runtime.platform !== 'windows') throw new Error('Installed app is not the expected native runtime.');
    const script = `
      $all = @(Get-CimInstance Win32_Process)
      $ids = [System.Collections.Generic.HashSet[int]]::new()
      [void]$ids.Add(${child.pid})
      do {
        $added = $false
        foreach ($process in $all) {
          if ($ids.Contains([int]$process.ParentProcessId) -and $ids.Add([int]$process.ProcessId)) { $added = $true }
        }
      } while ($added)
      $memory = (Get-Process -ErrorAction SilentlyContinue | Where-Object { $ids.Contains($_.Id) } | Measure-Object -Property WorkingSet64 -Sum).Sum
      [pscustomobject]@{ processes = $ids.Count; workingSetBytes = [long]$memory } | ConvertTo-Json -Compress
    `;
    const memory = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8' }));
    if (!(memory.workingSetBytes > 0) || memory.processes < 2) throw new Error('Could not measure the native process group.');
    fs.mkdirSync('test-results-native', { recursive: true });
    fs.writeFileSync('test-results-native/installed-report.json', JSON.stringify({ runtime, tasks: data.tasks.length, notes: data.notes.length, importSourcePreserved: true, ...memory }, null, 2));
    console.log(JSON.stringify({ profileIsolated: true, runtime, tasks: data.tasks.length, notes: data.notes.length, importSourcePreserved: true, ...memory }, null, 2));
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      await new Promise((resolve, reject) => {
        const close = spawn('taskkill', ['/PID', String(child.pid)], { stdio: 'ignore' });
        close.once('exit', resolve);
        close.once('error', reject);
      });
      await exited;
    }
    if (browser) await browser.close().catch(() => undefined);
    cleanTestProfile(profile);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
