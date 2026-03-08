#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Use absolute paths
const projectRoot = '/vercel/share/v0-project';
const engineDir = path.join(projectRoot, 'extraction-engine');
const distDir = path.join(engineDir, 'dist');
const outputDir = path.join(engineDir, 'outputs');

console.log('[Extraction Engine] Starting...\n');
console.log(`[Extraction Engine] Project root: ${projectRoot}`);
console.log(`[Extraction Engine] Engine dir: ${engineDir}\n`);

// Create output directory with proper permissions
try {
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true, mode: 0o755 });
    console.log('[Extraction Engine] Created outputs directory');
  }
  // Ensure accounts subdirectory exists
  const accountsDir = path.join(outputDir, 'accounts');
  if (!fs.existsSync(accountsDir)) {
    fs.mkdirSync(accountsDir, { recursive: true, mode: 0o755 });
  }
} catch (err) {
  console.error('[Extraction Engine] Directory creation error:', err.message);
}

try {
  // Install dependencies
  console.log('[Extraction Engine] Installing dependencies...');
  execSync('cd ' + engineDir + ' && npm install', { stdio: 'inherit' });

  // Compile TypeScript
  console.log('[Extraction Engine] Compiling TypeScript...');
  execSync('cd ' + engineDir + ' && npx tsc', { stdio: 'inherit' });

  // Run the extraction
  console.log('[Extraction Engine] Running extraction pipeline...\n');
  execSync('cd ' + engineDir + ' && node dist/index.js', { stdio: 'inherit' });

  console.log('\n[Extraction Engine] ✓ Extraction completed successfully!');
  
  // List generated outputs
  const accountsDir = path.join(outputDir, 'accounts');
  if (fs.existsSync(accountsDir)) {
    const accounts = fs.readdirSync(accountsDir);
    console.log(`[Extraction Engine] Generated ${accounts.length} account memos:`);
    accounts.forEach(acctId => {
      const memoPath = path.join(accountsDir, acctId, 'v1', 'account_memo.json');
      if (fs.existsSync(memoPath)) {
        console.log(`  - ${acctId}/v1/account_memo.json`);
      }
    });
  }

  process.exit(0);
} catch (error) {
  console.error('[Extraction Engine] ✗ Error:', error.message);
  process.exit(1);
}
