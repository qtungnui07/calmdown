const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function cleanTestProfile(root) {
  const name = path.basename(root);
  if (!/^cove-(native|installed)-test-[A-Za-z0-9]+$/.test(name)) {
    throw new Error('Refusing to remove a directory that is not a Cove test profile.');
  }
  // These are only the browser children that use this unique test-owned profile.
  // In particular, the user's normal Cove app and other WebView2/Edge instances are excluded.
  const escaped = root.replace(/'/g, "''");
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `
      $owned = @(Get-CimInstance Win32_Process -Filter "Name = 'msedgewebview2.exe'" | Where-Object { $_.CommandLine -like '*${escaped}*' })
      if ($owned.Count) { $owned | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue } }
      if ($owned.Count) { Wait-Process -Id $owned.ProcessId -Timeout 10000 -ErrorAction SilentlyContinue }
    `], { timeout: 20000, windowsHide: true });
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 150 });
  } catch {
    console.warn(`Temporary test profile retained at ${root}`);
  }
}

module.exports = { cleanTestProfile };
