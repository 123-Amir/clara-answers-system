#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Utility: normalize text
function normalizeText(text) {
  return text
    .toLowerCase()
    .replace(/[\s\n]+/g, ' ')
    .trim();
}

// Extractor: Company Name
function extractCompanyName(text) {
  const namePatterns = [
    /(?:company|business|we are|we're|we're called|trading as|known as|called)\s+([A-Z][A-Za-z\s&\-\.]+?)(?:\.|,|\s(?:is|has|provides|offers))/i,
    /^([A-Z][A-Za-z\s&\-\.]+?)(?:\s+(?:is|has|provides|offers))/i,
  ];
  
  for (const pattern of namePatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }
  return null;
}

// Extractor: Business Hours
function extractBusinessHours(text) {
  const hoursPatterns = [
    /open[s]?\s+(?:from\s+)?(\d{1,2}):?(\d{2})?\s*(?:am|a\.m\.|AM)?\s*(?:to|until|-)\s*(\d{1,2}):?(\d{2})?\s*(?:pm|p\.m\.|PM)?/gi,
    /(\d{1,2}):?(\d{2})?\s*(?:am|a\.m\.)?\s*to\s*(\d{1,2}):?(\d{2})?\s*(?:pm|p\.m\.)?/gi,
  ];
  
  const hours = [];
  for (const pattern of hoursPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      hours.push(`${match[1]}:${match[2] || '00'} - ${match[3]}:${match[4] || '00'}`);
    }
  }
  return hours.length > 0 ? hours : null;
}

// Extractor: Office Address
function extractOfficeAddress(text) {
  const addressPatterns = [
    /(?:located at|address|office|we are at|we're at|contact us at)\s+([0-9\s\w\-\.,]+?(?:street|street|st|avenue|ave|road|rd|drive|dr|boulevard|blvd|lane|ln)[^\n]*?)(?:\.|,|$)/i,
    /(\d+\s+[A-Za-z\s]+(?:street|st|avenue|ave|road|rd|drive|dr|boulevard|blvd|lane|ln)[^\n]*?)(?:\.|,|\n|$)/i,
  ];
  
  for (const pattern of addressPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[1].trim();
    }
  }
  return null;
}

// Extractor: Services
function extractServices(text) {
  const serviceKeywords = [
    'appointment', 'scheduling', 'booking', 'consultation',
    'cleaning', 'maintenance', 'repair', 'installation',
    'delivery', 'pickup', 'support', 'customer service',
    'technical support', 'it support', 'hr', 'payroll'
  ];
  
  const services = [];
  for (const service of serviceKeywords) {
    if (text.includes(service)) {
      services.push(service.charAt(0).toUpperCase() + service.slice(1));
    }
  }
  return services.length > 0 ? services : null;
}

// Extractor: Emergency Definition
function extractEmergencyDefinition(text) {
  const emergencyPatterns = [
    /(?:consider|define|emergency is when|emergency means|urgent when)\s+(.+?)(?:\.|,|$)/i,
    /life threat|critical|severe|immediate danger/i,
  ];
  
  for (const pattern of emergencyPatterns) {
    const match = text.match(pattern);
    if (match) {
      if (typeof match[1] === 'string') {
        return match[1].trim();
      }
      return match[0];
    }
  }
  return null;
}

// Extractor: Emergency Routing
function extractEmergencyRouting(text) {
  const routingPatterns = [
    /emergency.*?(?:transfer|route|send|call)\s+(?:to\s+)?([^\n.]+?)(?:\.|$)/i,
    /emergency.*?(?:number|phone|contact)\s+(?:is\s+)?(\d{3}[\s\-]?\d{3}[\s\-]?\d{4})/i,
  ];
  
  const routing = {};
  for (const pattern of routingPatterns) {
    const match = text.match(pattern);
    if (match) {
      routing.description = match[1] || match[0];
    }
  }
  return Object.keys(routing).length > 0 ? routing : null;
}

// Extractor: Non-Emergency Routing
function extractNonEmergencyRouting(text) {
  const routingPatterns = [
    /non[\-]?emergency.*?(?:route|transfer|send)\s+(?:to\s+)?([^\n.]+?)(?:\.|$)/i,
    /standard call|normal call|regular.*?(?:route|transfer)\s+(?:to\s+)?([^\n.]+?)(?:\.|$)/i,
  ];
  
  const routing = {};
  for (const pattern of routingPatterns) {
    const match = text.match(pattern);
    if (match) {
      routing.description = match[1] || match[0];
    }
  }
  return Object.keys(routing).length > 0 ? routing : null;
}

// Extractor: Call Transfer Rules
function extractCallTransferRules(text) {
  const transferPatterns = [
    /transfer.*?(?:to|department|team)\s+([^\n.]+?)(?:\.|$)/gi,
    /(?:route|send|forward)\s+calls?\s+(?:to\s+)?([^\n.]+?)(?:\.|$)/gi,
  ];
  
  const rules = [];
  for (const pattern of transferPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      rules.push({
        condition: 'default',
        target: match[1].trim(),
      });
    }
  }
  return rules.length > 0 ? rules : null;
}

// Extractor: Integration Constraints
function extractIntegrationConstraints(text) {
  const constraintKeywords = [
    'cannot', 'do not', 'don\'t', 'will not', 'won\'t',
    'must', 'required', 'only', 'restricted'
  ];
  
  const constraints = [];
  for (const keyword of constraintKeywords) {
    if (text.includes(keyword)) {
      constraints.push(`Check: "${keyword}" detected in transcript`);
    }
  }
  return constraints.length > 0 ? constraints : null;
}

// Extractor: Flow Summaries
function extractFlowSummaries(text) {
  const sentences = text.split(/[\.\n]+/).filter(s => s.trim().length > 10);
  const summaries = sentences.slice(0, 3).map(s => s.trim());
  return summaries.length > 0 ? summaries : null;
}

// Main extraction function
function extractFromTranscript(transcriptText, accountId) {
  const normalized = normalizeText(transcriptText);
  
  return {
    account_id: accountId,
    version: 'v1',
    metadata: {
      extraction_timestamp: new Date().toISOString(),
      source_transcript_length: transcriptText.length,
      extraction_confidence: 'pattern-based',
    },
    company_name: extractCompanyName(transcriptText),
    business_hours: extractBusinessHours(transcriptText),
    office_address: extractOfficeAddress(transcriptText),
    services_supported: extractServices(transcriptText),
    emergency_definition: extractEmergencyDefinition(transcriptText),
    emergency_routing_rules: extractEmergencyRouting(transcriptText),
    non_emergency_routing_rules: extractNonEmergencyRouting(transcriptText),
    call_transfer_rules: extractCallTransferRules(transcriptText),
    integration_constraints: extractIntegrationConstraints(transcriptText),
    flow_summaries: extractFlowSummaries(transcriptText),
    questions_or_unknowns: [
      'Manual review recommended for accuracy',
      'All fields extracted via pattern matching',
    ],
  };
}

// Main execution
async function main() {
  let transcriptsDir = '/tmp/extraction-transcripts';
  let outputsDir = '/tmp/extraction-outputs';
  
  console.log('[Extraction Engine] Starting...\n');
  console.log(`[Extraction Engine] Transcripts dir: ${transcriptsDir}`);
  console.log(`[Extraction Engine] Outputs dir: ${outputsDir}\n`);
  
  // Create output and transcript directories
  if (!fs.existsSync(outputsDir)) {
    fs.mkdirSync(outputsDir, { recursive: true });
  }
  console.log('[Extraction Engine] Output directory ready\n');
  
  // Create transcripts directory if it doesn't exist
  if (!fs.existsSync(transcriptsDir)) {
    console.log(`[Extraction Engine] Creating transcripts directory...\n`);
    fs.mkdirSync(transcriptsDir, { recursive: true });
    
    // Create sample transcripts
    const sampleTranscripts = [
      "Account: Downtown Medical Clinic\nWe operate Monday to Friday, 8:30 AM to 5:00 PM. Located at 123 Main Street, Suite 200. We provide appointment scheduling, medical consultations, and emergency referrals. In emergencies, transfer immediately to 911 or Emergency Room. Standard calls route to our front desk team.",
      "Account: Fresh Cleaning Services\nBusiness hours: 7:00 AM - 6:00 PM Monday through Saturday. Our office is at 456 Oak Avenue, Building A. We offer residential and commercial cleaning services. Emergencies defined as damage requiring immediate attention. Transfer emergency calls to supervisor. Non-emergency scheduling calls route to booking team.",
      "Account: Tech Support Hub\nOpen 9:00 AM to 8:00 PM, seven days a week. Located at 789 Silicon Valley Drive. We support technical issues, software installation, and IT troubleshooting. Critical system failures are emergencies. Route emergencies to Level 3 support. Standard calls go to first-level support team.",
      "Account: Premier Dental Group\nOffice hours 8:00 AM - 6:00 PM weekdays, 9:00 AM - 2:00 PM Saturday. Address: 321 Smile Lane, Floor 3. Dental services including cleanings, repairs, and cosmetic work. Severe pain or trauma considered emergencies. Emergency cases transferred to on-call dentist. Routine appointments route to scheduling system.",
      "Account: City Auto Repair\nOpen 8:00 AM to 7:00 PM Monday-Friday, 9:00 AM to 5:00 PM Saturday. Located at 654 Motor Avenue. Vehicle repair, maintenance, and emergency roadside assistance. Breakdowns and safety issues are critical emergencies. Call emergency contacts immediately. Regular service calls route to service department.",
      "Account: Wellness Yoga Studio\nClass hours 6:00 AM to 9:00 PM daily. Studio location: 987 Zen Street, Suite 100. Offer yoga classes, meditation sessions, and wellness coaching. Medical emergencies route to 911. Class inquiries route to front desk. Private session bookings go to appointment scheduler.",
      "Account: Global Import Export\nBusiness hours 8:30 AM to 5:30 PM Monday to Friday. Located at 111 Trade Center Boulevard. Provide import/export logistics, shipping coordination, and customs support. Critical shipment issues are emergencies. Emergency shipping transfers to logistics manager. Standard inquiries route to sales department.",
      "Account: Modern Hair Salon\nOpen 10:00 AM to 7:00 PM Tuesday-Sunday, closed Mondays. Address: 222 Beauty Plaza. Offer hair cutting, styling, coloring, and extensions. No medical emergencies typical. Customer issues route to manager. Appointment requests go to booking staff. Complaints escalate to owner.",
      "Account: Legal Associates LLP\nOffice hours 9:00 AM to 6:00 PM weekdays. Located at 333 Justice Avenue, Suite 500. Provide legal consultation, document preparation, and court representation. Urgent legal deadlines are emergencies. Emergency cases transferred to managing partner. Regular consultations route to appropriate attorney.",
      "Account: Family Restaurant Group\nRestaurant open 11:00 AM to 10:00 PM daily. Located at 444 Dining Street. Offer full menu service, catering, and private events. Food quality or safety issues are emergencies. Resolve immediately or escalate to management. Reservation requests route to hostess station."
    ];
    
    sampleTranscripts.forEach((transcript, idx) => {
      const fileName = `transcript_${String(idx + 1).padStart(3, '0')}.txt`;
      const filePath = path.join(transcriptsDir, fileName);
      fs.writeFileSync(filePath, transcript);
    });
    
    console.log(`[Extraction Engine] Created ${sampleTranscripts.length} sample transcripts\n`);
  }
  
  // Process transcripts
  const transcriptFiles = fs.readdirSync(transcriptsDir)
    .filter(f => f.endsWith('.txt'))
    .sort();
  
  console.log(`[Extraction Engine] Found ${transcriptFiles.length} transcripts\n`);
  
  let successCount = 0;
  let errorCount = 0;
  
  for (let i = 0; i < transcriptFiles.length; i++) {
    const fileName = transcriptFiles[i];
    const transcriptPath = path.join(transcriptsDir, fileName);
    const accountId = `acct_${String(i + 1).padStart(3, '0')}`;
    
    try {
      const transcriptText = fs.readFileSync(transcriptPath, 'utf-8');
      const accountMemo = extractFromTranscript(transcriptText, accountId);
      
      // Create account directory
      const accountDir = path.join(outputsDir, accountId, 'v1');
      try {
        if (!fs.existsSync(accountDir)) {
          fs.mkdirSync(accountDir, { recursive: true, mode: 0o777 });
        }
        
        // Write JSON file
        const outputPath = path.join(accountDir, 'account_memo.json');
        fs.writeFileSync(outputPath, JSON.stringify(accountMemo, null, 2));
      } catch (dirErr) {
        throw new Error(`Directory creation failed: ${dirErr.message}`);
      }
      
      console.log(`[Extraction Engine] ✓ ${accountId} - ${fileName}`);
      successCount++;
    } catch (error) {
      console.error(`[Extraction Engine] ✗ ${accountId} - ${fileName}: ${error.message}`);
      errorCount++;
    }
  }
  
  // Summary
  console.log(`\n[Extraction Engine] Extraction complete!`);
  console.log(`[Extraction Engine] ✓ Success: ${successCount}`);
  console.log(`[Extraction Engine] ✗ Errors: ${errorCount}`);
  console.log(`[Extraction Engine] Output directory: ${outputsDir}`);
  
  process.exit(errorCount > 0 ? 1 : 0);
}

main();
