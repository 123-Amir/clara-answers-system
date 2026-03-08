#!/usr/bin/env node

/**
 * generateAgents.js - Batch Agent Spec Generator
 * Processes all extracted accounts and generates Retell agent configurations
 */

const fs = require('fs');
const path = require('path');

// Load modules using absolute paths
const generateAgentPromptModule = require(path.join(__dirname, 'generateAgentPrompt.js'));
const buildAgentSpecModule = require(path.join(__dirname, 'buildAgentSpec.js'));

const { generateAgentPrompt } = generateAgentPromptModule;
const { buildRetellAgentSpec } = buildAgentSpecModule;

/**
 * Main batch processing function
 */
async function main() {
  const inputDir = '/tmp/extraction-outputs';
  const outputDir = '/tmp/agent-specs';

  console.log('[Agent Generator] Starting batch agent specification generation...\n');
  console.log(`[Agent Generator] Input directory: ${inputDir}`);
  console.log(`[Agent Generator] Output directory: ${outputDir}\n`);

  // Create output directory
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Discover all accounts
  const accountDirs = fs.readdirSync(inputDir)
    .filter(f => fs.statSync(path.join(inputDir, f)).isDirectory())
    .filter(f => f.startsWith('acct_'))
    .sort();

  if (accountDirs.length === 0) {
    console.error('[Agent Generator] ✗ No account directories found in input directory');
    console.log('[Agent Generator] Creating sample data for demonstration...\n');
    
    // Create sample accounts for testing
    createSampleAccounts(inputDir);
    accountDirs.push(...fs.readdirSync(inputDir)
      .filter(f => fs.statSync(path.join(inputDir, f)).isDirectory())
      .filter(f => f.startsWith('acct_'))
      .sort());
  }

  console.log(`[Agent Generator] Found ${accountDirs.length} accounts to process\n`);
  console.log('[Agent Generator] Processing accounts...\n');

  const results = [];
  let successCount = 0;
  let errorCount = 0;

  // Process each account
  for (const accountDir of accountDirs) {
    try {
      console.log(`[Agent Generator] Processing ${accountDir}...`);

      const accountPath = path.join(inputDir, accountDir, 'v1', 'account_memo.json');
      
      if (!fs.existsSync(accountPath)) {
        throw new Error(`Account memo not found: ${accountPath}`);
      }

      // Load account memo
      const accountMemoText = fs.readFileSync(accountPath, 'utf-8');
      const accountMemo = JSON.parse(accountMemoText);

      // Ensure account_id is set
      accountMemo.account_id = accountDir;

      // Generate prompt
      const systemPrompt = generateAgentPrompt(accountMemo);

      // Build agent spec
      const agentSpec = buildRetellAgentSpec(accountMemo, systemPrompt);

      // Create output directory structure
      const outputPath = path.join(outputDir, accountDir, 'v1');
      if (!fs.existsSync(outputPath)) {
        fs.mkdirSync(outputPath, { recursive: true });
      }

      // Write agent spec file
      const agentSpecPath = path.join(outputPath, 'agent_spec.json');
      fs.writeFileSync(agentSpecPath, JSON.stringify(agentSpec, null, 2));

      // Also write system prompt as separate file for reference
      const promptPath = path.join(outputPath, 'system_prompt.txt');
      fs.writeFileSync(promptPath, systemPrompt);

      results.push({
        account_id: accountDir,
        status: 'success',
        company_name: accountMemo.company_name,
        prompt_length: systemPrompt.length,
        agent_name: agentSpec.agent_name,
        output_path: agentSpecPath,
      });

      console.log(`  ✓ Generated agent spec for ${accountMemo.company_name}`);
      console.log(`  ✓ System prompt: ${systemPrompt.length} characters`);
      console.log(`  ✓ Saved to ${path.relative(process.cwd(), agentSpecPath)}\n`);

      successCount++;
    } catch (error) {
      console.error(`  ✗ Error processing ${accountDir}: ${error.message}\n`);
      results.push({
        account_id: accountDir,
        status: 'error',
        error: error.message,
      });
      errorCount++;
    }
  }

  // Print summary
  console.log('\n' + '='.repeat(70));
  console.log('AGENT SPECIFICATION GENERATION SUMMARY');
  console.log('='.repeat(70) + '\n');

  console.log(`Total accounts processed: ${accountDirs.length}`);
  console.log(`✓ Successful: ${successCount}`);
  console.log(`✗ Errors: ${errorCount}\n`);

  // Print results table
  console.log('ACCOUNT RESULTS:');
  console.log('-'.repeat(70));
  
  results.forEach(result => {
    if (result.status === 'success') {
      console.log(`✓ ${result.account_id.padEnd(10)} | ${result.company_name.padEnd(30)} | ${result.agent_name}`);
    } else {
      console.log(`✗ ${result.account_id.padEnd(10)} | Error: ${result.error}`);
    }
  });

  console.log('-'.repeat(70) + '\n');

  // Save results report
  const reportPath = path.join(outputDir, 'generation_report.json');
  fs.writeFileSync(reportPath, JSON.stringify({
    generated_at: new Date().toISOString(),
    total_accounts: accountDirs.length,
    successful: successCount,
    failed: errorCount,
    results: results,
  }, null, 2));

  console.log(`[Agent Generator] ✓ Generation report saved to ${path.relative(process.cwd(), reportPath)}`);
  console.log(`[Agent Generator] ✓ Output directory: ${outputDir}\n`);

  // Display sample prompt
  if (successCount > 0) {
    const firstSuccess = results.find(r => r.status === 'success');
    const samplePromptPath = path.join(outputDir, firstSuccess.account_id, 'v1', 'system_prompt.txt');
    if (fs.existsSync(samplePromptPath)) {
      const samplePrompt = fs.readFileSync(samplePromptPath, 'utf-8');
      console.log('\n' + '='.repeat(70));
      console.log('SAMPLE SYSTEM PROMPT (First Account)');
      console.log('='.repeat(70) + '\n');
      console.log(samplePrompt.substring(0, 1000) + '\n...[truncated]\n');
    }
  }

  console.log(`[Agent Generator] ✓ Batch processing complete!\n`);

  return {
    success: errorCount === 0,
    total: accountDirs.length,
    successful: successCount,
    failed: errorCount,
  };
}

/**
 * Create sample accounts for testing if extraction output doesn't exist
 */
function createSampleAccounts(inputDir) {
  const samples = [
    {
      account_id: 'acct_001',
      company_name: 'Downtown Medical Clinic',
      business_hours: {
        monday_to_friday: '8:30 AM - 5:00 PM',
        timezone: 'America/New_York',
      },
      office_address: '123 Main Street, Suite 200',
      services_supported: ['Appointment scheduling', 'Medical consultations', 'Emergency referrals'],
      emergency_definition: ['Chest pain', 'Severe bleeding', 'Difficulty breathing', 'Severe injury'],
      emergency_routing_rules: ['Transfer immediately to 911', 'Alert on-call physician'],
      non_emergency_routing_rules: ['Route to front desk', 'Schedule with available doctor'],
    },
    {
      account_id: 'acct_002',
      company_name: 'Fresh Cleaning Services',
      business_hours: {
        monday_to_friday: '7:00 AM - 6:00 PM',
        saturday: '8:00 AM - 4:00 PM',
        timezone: 'America/Chicago',
      },
      office_address: '456 Oak Avenue, Building A',
      services_supported: ['Residential cleaning', 'Commercial cleaning', 'Deep cleaning'],
      emergency_definition: ['Property damage', 'Immediate cleanup needed'],
      emergency_routing_rules: ['Transfer to supervisor', 'Dispatch emergency team'],
      non_emergency_routing_rules: ['Route to booking team', 'Schedule appointment'],
    },
  ];

  samples.forEach(sample => {
    const dir = path.join(inputDir, sample.account_id, 'v1');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'account_memo.json'),
      JSON.stringify(sample, null, 2)
    );
  });

  console.log(`[Agent Generator] Created ${samples.length} sample accounts for demonstration\n`);
}

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    console.error('[Agent Generator] Fatal error:', error.message);
    process.exit(1);
  });
}

module.exports = { main };
