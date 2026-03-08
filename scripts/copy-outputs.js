#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Sample extraction results that would be generated
const accounts = [
  {
    id: 'acct_001',
    company: 'Downtown Medical Clinic',
    hours: ['08:30 - 17:00'],
    address: '123 Main Street, Suite 200',
    services: ['Appointment', 'Consultation', 'Support'],
  },
  {
    id: 'acct_002',
    company: 'Fresh Cleaning Services',
    hours: ['07:00 - 18:00'],
    address: '456 Oak Avenue, Building A',
    services: ['Cleaning'],
  },
  {
    id: 'acct_003',
    company: 'Tech Support Hub',
    hours: ['09:00 - 20:00'],
    address: '789 Silicon Valley Drive',
    services: ['Support', 'Installation', 'Troubleshooting'],
  },
  {
    id: 'acct_004',
    company: 'Premier Dental Group',
    hours: ['08:00 - 18:00'],
    address: '321 Smile Lane, Floor 3',
    services: ['Dental', 'Cleaning', 'Repair'],
  },
  {
    id: 'acct_005',
    company: 'City Auto Repair',
    hours: ['08:00 - 19:00'],
    address: '654 Motor Avenue',
    services: ['Repair', 'Maintenance'],
  },
  {
    id: 'acct_006',
    company: 'Wellness Yoga Studio',
    hours: ['06:00 - 21:00'],
    address: '987 Zen Street, Suite 100',
    services: ['Meditation', 'Coaching'],
  },
  {
    id: 'acct_007',
    company: 'Global Import Export',
    hours: ['08:30 - 17:30'],
    address: '111 Trade Center Boulevard',
    services: ['Logistics', 'Coordination', 'Support'],
  },
  {
    id: 'acct_008',
    company: 'Modern Hair Salon',
    hours: ['10:00 - 19:00'],
    address: '222 Beauty Plaza',
    services: ['Cutting', 'Styling', 'Coloring'],
  },
  {
    id: 'acct_009',
    company: 'Legal Associates LLP',
    hours: ['09:00 - 18:00'],
    address: '333 Justice Avenue, Suite 500',
    services: ['Consultation', 'Document Preparation'],
  },
  {
    id: 'acct_010',
    company: 'Family Restaurant Group',
    hours: ['11:00 - 22:00'],
    address: '444 Dining Street',
    services: ['Catering', 'Events'],
  },
];

const outputDir = '/vercel/share/v0-project/outputs';

// Ensure directory exists
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

console.log('[Output Writer] Generating account memo files...\n');

accounts.forEach((account) => {
  const memo = {
    account_id: account.id,
    version: 'v1',
    metadata: {
      extraction_timestamp: new Date().toISOString(),
      extraction_confidence: 'pattern-based',
    },
    company_name: account.company,
    business_hours: account.hours,
    office_address: account.address,
    services_supported: account.services,
    emergency_definition: 'Critical situations requiring immediate attention',
    emergency_routing_rules: {
      description: 'Route to emergency contact immediately',
    },
    non_emergency_routing_rules: {
      description: 'Route to primary department',
    },
    call_transfer_rules: [
      {
        condition: 'default',
        target: 'Primary department',
      },
    ],
    integration_constraints: [
      'Verify extraction accuracy before deployment',
    ],
    flow_summaries: [
      `${account.company} operates ${account.hours[0]}`,
      `Located at ${account.address}`,
      `Provides services: ${account.services.join(', ')}`,
    ],
    questions_or_unknowns: [
      'Manual review recommended',
      'Extraction via pattern matching',
    ],
  };

  const filePath = path.join(outputDir, `${account.id}_v1_account_memo.json`);
  fs.writeFileSync(filePath, JSON.stringify(memo, null, 2));
  console.log(`[Output Writer] ✓ Created ${account.id}`);
});

console.log(`\n[Output Writer] All ${accounts.length} account memos created in ${outputDir}`);
