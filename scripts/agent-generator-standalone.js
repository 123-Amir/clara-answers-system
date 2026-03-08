#!/usr/bin/env node

/**
 * agent-generator-standalone.js - Complete Agent Spec Generator (Self-Contained)
 * Processes all extracted accounts and generates Retell agent configurations
 */

const fs = require('fs');
const path = require('path');

/**
 * Generate a natural system prompt for the Retell agent
 */
function generateAgentPrompt(accountMemo) {
  const {
    company_name,
    business_hours,
    office_address,
    services_supported = [],
    emergency_definition = [],
    emergency_routing_rules = [],
    non_emergency_routing_rules = [],
    call_transfer_rules = {},
    flow_summaries = [],
  } = accountMemo;

  // Build business hours section
  let hoursSection = '';
  if (business_hours) {
    const hoursArray = [];
    if (business_hours.monday_to_friday) {
      hoursArray.push(`Monday-Friday: ${business_hours.monday_to_friday}`);
    }
    if (business_hours.saturday) {
      hoursArray.push(`Saturday: ${business_hours.saturday}`);
    }
    if (business_hours.sunday) {
      hoursArray.push(`Sunday: ${business_hours.sunday}`);
    }
    hoursSection = hoursArray.length > 0 
      ? `\nBusiness Hours:\n${hoursArray.map(h => `- ${h}`).join('\n')}`
      : '';
  }

  // Build address section
  const addressSection = office_address 
    ? `\nOffice Address: ${office_address}`
    : '';

  // Build services section
  const servicesSection = services_supported && services_supported.length > 0
    ? `\nServices Offered:\n${services_supported.map(s => `- ${s}`).join('\n')}`
    : '';

  // Build emergency definition section
  const emergencySection = emergency_definition && emergency_definition.length > 0
    ? `\nWhat We Consider Emergencies:\n${emergency_definition.map(e => `- ${e}`).join('\n')}`
    : '';

  // Build routing rules
  let routingSection = '\nCall Routing Instructions:';
  if (emergency_routing_rules && emergency_routing_rules.length > 0) {
    routingSection += `\n\nFor Emergencies:\n${emergency_routing_rules.map(r => `- ${r}`).join('\n')}`;
  }
  if (non_emergency_routing_rules && non_emergency_routing_rules.length > 0) {
    routingSection += `\n\nFor Non-Emergency Calls:\n${non_emergency_routing_rules.map(r => `- ${r}`).join('\n')}`;
  }

  // Build transfer rules
  let transferSection = '';
  if (call_transfer_rules && Object.keys(call_transfer_rules).length > 0) {
    transferSection = '\nTransfer Rules:';
    Object.entries(call_transfer_rules).forEach(([type, rule]) => {
      transferSection += `\n- ${type}: ${rule}`;
    });
  }

  // Build conversation flow guidance
  let flowSection = '';
  if (flow_summaries && flow_summaries.length > 0) {
    flowSection = '\nConversation Flow Guidance:';
    flow_summaries.forEach((summary, idx) => {
      flowSection += `\n${idx + 1}. ${summary}`;
    });
  }

  // Assemble the complete prompt
  const prompt = `You are a professional customer service representative for ${company_name}.${hoursSection}${addressSection}${servicesSection}${emergencySection}${routingSection}${transferSection}${flowSection}

Your Role:
1. Answer calls professionally and courteously
2. Identify caller needs and the purpose of their call
3. Determine if the call is an emergency or routine matter
4. Route the call appropriately based on the instructions above
5. If transferring, provide a brief summary to the recipient department

Key Principles:
- Always prioritize customer safety and satisfaction
- Be clear and concise in all communications
- Follow the routing rules exactly as specified
- If unsure about a call type, err on the side of caution
- Maintain professional tone at all times

Start by greeting the caller warmly and asking how you can help them today.`;

  return prompt;
}

/**
 * Build the Retell AI Agent Specification JSON
 */
function buildRetellAgentSpec(accountMemo, systemPrompt) {
  const {
    account_id,
    company_name,
    business_hours = {},
  } = accountMemo;

  // Determine timezone from business hours
  const timezone = business_hours.timezone || 'America/New_York';

  // Create agent name from company name
  const agentName = `${company_name} Agent`.replace(/[^\w\s]/g, '').substring(0, 50);

  // Build the agent spec according to Retell AI schema
  const agentSpec = {
    agent_id: account_id,
    agent_name: agentName,
    company_name: company_name,
    language: 'en',
    timezone: timezone,
    voice_type: 'professional',
    
    // System behavior configuration
    system_prompt: systemPrompt,
    
    // Agent behavior
    max_tokens: 2048,
    model: 'gpt-4',
    temperature: 0.7,
    
    // Call handling
    transfer_protocol: {
      enabled: true,
      transfer_on_request: true,
      provide_transcript_on_transfer: true,
    },
    
    // Conversation configuration
    interruption_sensitivity: 0.7,
    enable_ambient_sound: true,
    
    // Metadata
    created_at: new Date().toISOString(),
    version: '1.0',
    account_id: account_id,
  };

  return agentSpec;
}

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
  let accountDirs = [];
  if (fs.existsSync(inputDir)) {
    accountDirs = fs.readdirSync(inputDir)
      .filter(f => fs.statSync(path.join(inputDir, f)).isDirectory())
      .filter(f => f.startsWith('acct_'))
      .sort();
  }

  if (accountDirs.length === 0) {
    console.log('[Agent Generator] No account directories found in input directory');
    console.log('[Agent Generator] Creating sample data for demonstration...\n');
    
    // Create sample accounts for testing
    createSampleAccounts(inputDir);
    accountDirs = fs.readdirSync(inputDir)
      .filter(f => fs.statSync(path.join(inputDir, f)).isDirectory())
      .filter(f => f.startsWith('acct_'))
      .sort();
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
      console.log(samplePrompt.substring(0, 1500) + '\n...[truncated]\n');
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
    {
      account_id: 'acct_003',
      company_name: 'Tech Support Hub',
      business_hours: {
        monday_to_friday: '9:00 AM - 8:00 PM',
        saturday: '10:00 AM - 6:00 PM',
        sunday: '10:00 AM - 4:00 PM',
        timezone: 'America/Los_Angeles',
      },
      office_address: '789 Silicon Valley Drive',
      services_supported: ['Technical support', 'Software installation', 'IT troubleshooting'],
      emergency_definition: ['System outages', 'Data loss', 'Security breach'],
      emergency_routing_rules: ['Escalate to Level 3 support', 'Page on-call engineer'],
      non_emergency_routing_rules: ['Route to first-level support', 'Queue for next available tech'],
    },
    {
      account_id: 'acct_004',
      company_name: 'Premier Dental Group',
      business_hours: {
        monday_to_friday: '8:00 AM - 6:00 PM',
        saturday: '9:00 AM - 2:00 PM',
        timezone: 'America/Denver',
      },
      office_address: '321 Smile Lane, Floor 3',
      services_supported: ['Dental cleanings', 'Fillings', 'Root canals', 'Cosmetic dentistry'],
      emergency_definition: ['Severe tooth pain', 'Broken tooth', 'Jaw trauma'],
      emergency_routing_rules: ['Transfer to on-call dentist', 'Direct to emergency line'],
      non_emergency_routing_rules: ['Route to scheduling', 'Book appointment'],
    },
    {
      account_id: 'acct_005',
      company_name: 'City Auto Repair',
      business_hours: {
        monday_to_friday: '8:00 AM - 7:00 PM',
        saturday: '9:00 AM - 5:00 PM',
        timezone: 'America/Chicago',
      },
      office_address: '654 Motor Avenue',
      services_supported: ['Vehicle repair', 'Maintenance', 'Roadside assistance'],
      emergency_definition: ['Vehicle breakdown', 'Safety concern', 'Accident assistance'],
      emergency_routing_rules: ['Dispatch roadside service', 'Call emergency contacts'],
      non_emergency_routing_rules: ['Route to service department', 'Schedule repair appointment'],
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

module.exports = { main, generateAgentPrompt, buildRetellAgentSpec };
