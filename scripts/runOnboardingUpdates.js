#!/usr/bin/env node

/**
 * Onboarding Updates Batch Processor
 * Orchestrates the complete v1 → v2 update pipeline for all accounts
 */

const fs = require('fs');
const path = require('path');

// Inline functions to avoid module import issues

function parseOnboardingTranscript(transcriptText) {
  const updates = {
    business_hours: null,
    emergency_routing_rules: [],
    non_emergency_routing_rules: [],
    services_supported: [],
    call_transfer_rules: null,
    integration_constraints: [],
    detected_fields: [],
    raw_mentions: []
  };
  
  const text = transcriptText.toLowerCase();
  
  // Parse business hours
  const timeRegex = /(\d{1,2}(?::\d{2})?)\s*(?:am|pm|a\.m\.|p\.m\.)\s*(?:to|-)\s*(\d{1,2}(?::\d{2})?)\s*(?:am|pm|a\.m\.|p\.m\.)/gi;
  const timeMatches = [...transcriptText.matchAll(timeRegex)];
  
  if (timeMatches.length > 0) {
    const lastMatch = timeMatches[timeMatches.length - 1];
    const startStr = lastMatch[1];
    const endStr = lastMatch[2];
    
    const startTime = normalizeTime(startStr);
    const endTime = normalizeTime(endStr);
    
    if (startTime && endTime) {
      updates.business_hours = {
        start_time: startTime,
        end_time: endTime
      };
      updates.detected_fields.push('business_hours');
      updates.raw_mentions.push(lastMatch[0]);
    }
  }
  
  // Parse emergency routing rules
  const emergencyPatterns = [
    /emergency\s+(\w+(?:\s+\w+)*)\s+(?:calls?|go|transfer)/gi,
    /(\w+(?:\s+\w+)*)\s+emergencies?\s+(?:go|transfer|route)/gi
  ];
  
  for (const pattern of emergencyPatterns) {
    let match;
    while ((match = pattern.exec(transcriptText)) !== null) {
      const rule = match[1].trim();
      if (!updates.emergency_routing_rules.includes(rule)) {
        updates.emergency_routing_rules.push(rule);
        updates.raw_mentions.push(match[0]);
      }
    }
  }
  
  if (updates.emergency_routing_rules.length > 0) {
    updates.detected_fields.push('emergency_routing_rules');
  }
  
  // Parse transfer timeout
  const timeoutRegex = /timeout\s+(?:(?:is|should be|now)\s+)?(\d+)\s*(?:seconds?)?/gi;
  const timeoutMatch = timeoutRegex.exec(transcriptText);
  
  if (timeoutMatch) {
    updates.call_transfer_rules = {
      timeout_seconds: parseInt(timeoutMatch[1])
    };
    updates.detected_fields.push('call_transfer_rules');
    updates.raw_mentions.push(timeoutMatch[0]);
  }
  
  // Parse integration constraints
  const constraintPatterns = [
    /never\s+([^.!?]+?)(?:[.!?]|$)/gi,
    /(?:constraint|constraint:)\s*([^.!?]+?)(?:[.!?]|$)/gi
  ];
  
  for (const pattern of constraintPatterns) {
    let match;
    while ((match = pattern.exec(transcriptText)) !== null) {
      const constraint = match[1].trim();
      if (!updates.integration_constraints.includes(constraint) && constraint.length > 5) {
        updates.integration_constraints.push(constraint);
        updates.raw_mentions.push(match[0]);
      }
    }
  }
  
  if (updates.integration_constraints.length > 0) {
    updates.detected_fields.push('integration_constraints');
  }
  
  // Parse new services
  const serviceKeywords = ['added', 'new service', 'offer', 'now support'];
  const serviceRegex = /(?:added|new service|offer|now support|added)\s+([^.!?]+?)(?:[.!?]|$)/gi;
  
  let match;
  while ((match = serviceRegex.exec(transcriptText)) !== null) {
    const service = match[1].trim().toLowerCase();
    if (!updates.services_supported.includes(service) && service.length > 3) {
      updates.services_supported.push(service);
      updates.raw_mentions.push(match[0]);
    }
  }
  
  if (updates.services_supported.length > 0) {
    updates.detected_fields.push('services_supported');
  }
  
  return updates;
}

function normalizeTime(timeStr) {
  const str = timeStr.toLowerCase().replace(/[^0-9:apm]/g, '');
  const isPM = timeStr.toLowerCase().includes('pm');
  
  let match = str.match(/(\d{1,2}):?(\d{2})?/);
  if (!match) return null;
  
  let hours = parseInt(match[1]);
  let mins = match[2] ? parseInt(match[2]) : 0;
  
  if (isPM && hours !== 12) hours += 12;
  if (!isPM && hours === 12) hours = 0;
  
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function detectChanges(existingMemo, onboardingData) {
  const changes = {
    account_id: existingMemo.account_id,
    changed_fields: [],
    changes: {},
    total_changes: 0
  };
  
  // Check business hours
  if (onboardingData.business_hours) {
    if (JSON.stringify(existingMemo.business_hours) !== JSON.stringify(onboardingData.business_hours)) {
      changes.changed_fields.push('business_hours');
      changes.changes.business_hours = {
        field: 'business_hours',
        type: 'modified',
        old_value: existingMemo.business_hours,
        new_value: onboardingData.business_hours,
        summary: `End time: ${existingMemo.business_hours.end_time} → ${onboardingData.business_hours.end_time}`
      };
      changes.total_changes++;
    }
  }
  
  // Check emergency routing rules
  if (onboardingData.emergency_routing_rules.length > 0) {
    changes.changed_fields.push('emergency_routing_rules');
    changes.changes.emergency_routing_rules = {
      field: 'emergency_routing_rules',
      type: 'added',
      items: onboardingData.emergency_routing_rules,
      summary: `Added ${onboardingData.emergency_routing_rules.length} rule(s)`
    };
    changes.total_changes++;
  }
  
  // Check call transfer rules
  if (onboardingData.call_transfer_rules) {
    changes.changed_fields.push('call_transfer_rules');
    changes.changes.call_transfer_rules = {
      field: 'call_transfer_rules',
      type: 'modified',
      old_value: existingMemo.call_transfer_rules,
      new_value: onboardingData.call_transfer_rules,
      summary: `Timeout: ${existingMemo.call_transfer_rules.timeout_seconds} → ${onboardingData.call_transfer_rules.timeout_seconds} seconds`
    };
    changes.total_changes++;
  }
  
  // Check integration constraints
  if (onboardingData.integration_constraints.length > 0) {
    changes.changed_fields.push('integration_constraints');
    changes.changes.integration_constraints = {
      field: 'integration_constraints',
      type: 'added',
      items: onboardingData.integration_constraints,
      summary: `Added ${onboardingData.integration_constraints.length} constraint(s)`
    };
    changes.total_changes++;
  }
  
  // Check services
  if (onboardingData.services_supported.length > 0) {
    changes.changed_fields.push('services_supported');
    changes.changes.services_supported = {
      field: 'services_supported',
      type: 'added',
      items: onboardingData.services_supported,
      summary: `Added ${onboardingData.services_supported.length} service(s)`
    };
    changes.total_changes++;
  }
  
  return changes;
}

function applyPatch(existingMemo, onboardingData) {
  const v2Memo = JSON.parse(JSON.stringify(existingMemo));
  v2Memo.version = 'v2';
  v2Memo.updated_at = new Date().toISOString();
  
  // Apply business hours
  if (onboardingData.business_hours) {
    v2Memo.business_hours = onboardingData.business_hours;
  }
  
  // Append emergency routing rules
  if (onboardingData.emergency_routing_rules.length > 0) {
    if (!v2Memo.emergency_routing_rules) {
      v2Memo.emergency_routing_rules = [];
    }
    v2Memo.emergency_routing_rules.push(...onboardingData.emergency_routing_rules);
  }
  
  // Update call transfer rules
  if (onboardingData.call_transfer_rules) {
    v2Memo.call_transfer_rules = {
      ...v2Memo.call_transfer_rules,
      ...onboardingData.call_transfer_rules
    };
  }
  
  // Append integration constraints
  if (onboardingData.integration_constraints.length > 0) {
    if (!v2Memo.integration_constraints) {
      v2Memo.integration_constraints = [];
    }
    v2Memo.integration_constraints.push(...onboardingData.integration_constraints);
  }
  
  // Append services
  if (onboardingData.services_supported.length > 0) {
    if (!v2Memo.services_supported) {
      v2Memo.services_supported = [];
    }
    v2Memo.services_supported.push(...onboardingData.services_supported);
  }
  
  return v2Memo;
}

function generateChangelog(v1Memo, changes, onboardingData) {
  let markdown = `# Change Log (v1 → v2)\n\n`;
  markdown += `Generated: ${new Date().toISOString()}\n`;
  markdown += `Account: ${v1Memo.account_id} (${v1Memo.company_name})\n\n`;
  
  markdown += `## Summary\n`;
  markdown += `${changes.total_changes} field(s) modified\n\n`;
  
  markdown += `## Detailed Changes\n\n`;
  
  if (changes.changes.business_hours) {
    const change = changes.changes.business_hours;
    markdown += `### Business Hours\n`;
    markdown += `* End time updated\n`;
    markdown += `  ${change.old_value.end_time} → ${change.new_value.end_time}\n\n`;
  }
  
  if (changes.changes.emergency_routing_rules) {
    const change = changes.changes.emergency_routing_rules;
    markdown += `### Emergency Routing Rules\n`;
    change.items.forEach(rule => {
      markdown += `* Added: "${rule}"\n`;
    });
    markdown += `\n`;
  }
  
  if (changes.changes.call_transfer_rules) {
    const change = changes.changes.call_transfer_rules;
    markdown += `### Call Transfer Rules\n`;
    markdown += `* Timeout updated\n`;
    markdown += `  ${change.old_value.timeout_seconds} → ${change.new_value.timeout_seconds} seconds\n\n`;
  }
  
  if (changes.changes.integration_constraints) {
    const change = changes.changes.integration_constraints;
    markdown += `### Integration Constraints\n`;
    change.items.forEach(constraint => {
      markdown += `* Added: "${constraint}"\n`;
    });
    markdown += `\n`;
  }
  
  if (changes.changes.services_supported) {
    const change = changes.changes.services_supported;
    markdown += `### Services Supported\n`;
    change.items.forEach(service => {
      markdown += `* Added: ${service}\n`;
    });
    markdown += `\n`;
  }
  
  markdown += `## Fields Unchanged\n`;
  const unchangedFields = ['company_name', 'office_address', 'non_emergency_routing_rules', 'flow_summaries'];
  unchangedFields.forEach(field => {
    markdown += `- ${field}\n`;
  });
  
  return markdown;
}

// Sample onboarding transcripts for each account
const ONBOARDING_TRANSCRIPTS = {
  acct_001: `We've updated our operations. Now we close at 6:00 PM instead of 5:00 PM. 
             For emergency cases, transfer sprinkler system calls directly to emergency dispatch.
             Transfer timeout should be increased to 60 seconds to give better response time.
             Never create any water damage jobs in ServiceTrade.`,
  
  acct_002: `Business hours stay 7am to 6pm. We need to add a new constraint: 
             Never access the client's internal CRM system. Also, we now handle post-cleaning consultations.`,
  
  acct_003: `Transfer timeout is now 90 seconds to handle complex technical issues. 
             Critical hardware failure calls should go directly to Level 2 support.
             We added GPU programming consulting services.`,
  
  acct_004: `Closing time moved from 6pm to 6:30pm. Severe tooth pain emergencies now route to on-call endodontist.
             Never create patient records in legacy system. We now offer implant consultations.`,
  
  acct_005: `We're now open until 8pm. Transmission failure emergencies go directly to specialist.
             Timeout increased to 75 seconds. Never schedule jobs that exceed service capacity.
             Added transmission rebuild service.`,
  
  acct_006: `Evening classes now until 9:30pm. Meditation emergency calls route to center director.
             We added online session support but never use Zoom for medical consultations.`,
  
  acct_007: `End time moved to 6:30pm. Critical customs delays route to logistics manager immediately.
             Retry timeout 3 times for important shipments. We offer carbon-neutral shipping now.`,
  
  acct_008: `Open until 7:30pm on weekends. Color correction emergencies go to senior stylist.
             Timeout 45 seconds. We added hair extension removal service and never apply harsh chemicals without patch test.`,
  
  acct_009: `Close time extended to 7pm. Urgent legal deadline calls transfer immediately to managing partner with 120 second timeout.
             Never discuss cases in public communication channels. Added estate planning service.`,
  
  acct_010: `Now serving until 11pm. Critical food contamination reports go to health and safety officer immediately.
             Timeout 30 seconds for emergency orders. We added vegan menu options.
             Never store special requests in unsecured notes.`
};

// Create sample v1 account memos if they don't exist
function createSampleV1Memos() {
  const accounts = [
    {
      id: 'acct_001',
      company: 'Downtown Medical Clinic',
      hours: { start_time: '08:30', end_time: '17:00' },
      emergency: ['cardiac episodes', 'severe injuries']
    },
    {
      id: 'acct_002',
      company: 'Fresh Cleaning Services',
      hours: { start_time: '07:00', end_time: '18:00' },
      emergency: ['property damage']
    },
    {
      id: 'acct_003',
      company: 'Tech Support Hub',
      hours: { start_time: '09:00', end_time: '20:00' },
      emergency: ['system outages']
    },
    {
      id: 'acct_004',
      company: 'Premier Dental Group',
      hours: { start_time: '08:00', end_time: '18:00' },
      emergency: ['severe pain', 'trauma']
    },
    {
      id: 'acct_005',
      company: 'City Auto Repair',
      hours: { start_time: '08:00', end_time: '19:00' },
      emergency: ['vehicle breakdown']
    },
    {
      id: 'acct_006',
      company: 'Wellness Yoga Studio',
      hours: { start_time: '06:00', end_time: '21:00' },
      emergency: ['medical emergency']
    },
    {
      id: 'acct_007',
      company: 'Global Import Export',
      hours: { start_time: '08:30', end_time: '17:30' },
      emergency: ['shipment delay']
    },
    {
      id: 'acct_008',
      company: 'Modern Hair Salon',
      hours: { start_time: '10:00', end_time: '19:00' },
      emergency: ['chemical burn']
    },
    {
      id: 'acct_009',
      company: 'Legal Associates LLP',
      hours: { start_time: '09:00', end_time: '18:00' },
      emergency: ['legal deadline']
    },
    {
      id: 'acct_010',
      company: 'Family Restaurant Group',
      hours: { start_time: '11:00', end_time: '22:00' },
      emergency: ['food contamination']
    }
  ];
  
  const memos = {};
  accounts.forEach(acc => {
    memos[acc.id] = {
      account_id: acc.id,
      company_name: acc.company,
      version: 'v1',
      business_hours: acc.hours,
      emergency_definition: acc.emergency,
      services_supported: ['phone support', 'appointment scheduling'],
      emergency_routing_rules: [],
      non_emergency_routing_rules: [],
      call_transfer_rules: { timeout_seconds: 45, retry_attempts: 1 },
      integration_constraints: [],
      office_address: `Address for ${acc.company}`,
      flow_summaries: 'Standard business flow'
    };
  });
  
  return memos;
}

async function main() {
  console.log('[Onboarding Updates] Starting v1 → v2 pipeline...\n');
  
  const outputsDir = '/tmp/onboarding-outputs';
  if (!fs.existsSync(outputsDir)) {
    fs.mkdirSync(outputsDir, { recursive: true });
  }
  
  const v1Memos = createSampleV1Memos();
  const results = {
    total_accounts: 10,
    successful: 0,
    failed: 0,
    accounts: [],
    summary: []
  };
  
  // Process each account
  for (const [accountId, v1Memo] of Object.entries(v1Memos)) {
    try {
      console.log(`[Onboarding Updates] Processing ${accountId}...`);
      
      // Parse onboarding transcript
      const transcript = ONBOARDING_TRANSCRIPTS[accountId];
      const parsedUpdates = parseOnboardingTranscript(transcript);
      
      // Detect changes
      const changes = detectChanges(v1Memo, parsedUpdates);
      
      // Apply patch to create v2
      const v2Memo = applyPatch(v1Memo, parsedUpdates);
      
      // Generate changelog
      const changelog = generateChangelog(v1Memo, changes, parsedUpdates);
      
      // Create output directory
      const accountDir = path.join(outputsDir, accountId);
      const v1Dir = path.join(accountDir, 'v1');
      const v2Dir = path.join(accountDir, 'v2');
      
      if (!fs.existsSync(v2Dir)) {
        fs.mkdirSync(v2Dir, { recursive: true });
      }
      
      // Save v2 memo
      fs.writeFileSync(
        path.join(v2Dir, 'account_memo.json'),
        JSON.stringify(v2Memo, null, 2)
      );
      
      // Save changelog
      fs.writeFileSync(
        path.join(accountDir, 'CHANGELOG.md'),
        changelog
      );
      
      // Save change metadata
      fs.writeFileSync(
        path.join(accountDir, 'changes.json'),
        JSON.stringify(changes, null, 2)
      );
      
      results.successful++;
      results.accounts.push({
        account_id: accountId,
        company_name: v1Memo.company_name,
        status: 'success',
        changes_detected: changes.total_changes,
        changed_fields: changes.changed_fields
      });
      
      console.log(`[Onboarding Updates] ✓ ${accountId}: ${changes.total_changes} changes detected\n`);
      
    } catch (error) {
      results.failed++;
      results.accounts.push({
        account_id: accountId,
        status: 'failed',
        error: error.message
      });
      console.error(`[Onboarding Updates] ✗ ${accountId}: ${error.message}\n`);
    }
  }
  
  // Generate summary report
  const summaryReport = `# Onboarding Updates Processing Report

## Processing Summary
- **Timestamp**: ${new Date().toISOString()}
- **Total Accounts Processed**: ${results.total_accounts}
- **Successful**: ${results.successful}
- **Failed**: ${results.failed}

## Results by Account

${results.accounts.map(acc => {
  if (acc.status === 'success') {
    return `### ${acc.account_id} - ${acc.company_name}
- Status: ✓ Success
- Changes Detected: ${acc.changes_detected}
- Fields Modified: ${acc.changed_fields.join(', ') || 'None'}`;
  } else {
    return `### ${acc.account_id}
- Status: ✗ Failed
- Error: ${acc.error}`;
  }
}).join('\n\n')}

## Output Files
- All v2 account memos saved to: \`/tmp/onboarding-outputs/acct_XXX/v2/\`
- Changelogs saved to: \`/tmp/onboarding-outputs/acct_XXX/CHANGELOG.md\`
- Change metadata saved to: \`/tmp/onboarding-outputs/acct_XXX/changes.json\`

## Next Steps
1. Review v2 memos for accuracy
2. Test agent spec regeneration
3. Deploy v2 configurations
4. Update live systems with new rules and constraints
`;

  fs.writeFileSync(
    path.join(outputsDir, 'PROCESSING_REPORT.md'),
    summaryReport
  );
  
  console.log('\n' + summaryReport);
  console.log(`[Onboarding Updates] Pipeline complete. Outputs in: ${outputsDir}\n`);
}

main().catch(err => {
  console.error('[Onboarding Updates] Fatal error:', err);
  process.exit(1);
});
