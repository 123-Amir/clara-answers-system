#!/usr/bin/env node

/**
 * Changelog Generator
 * Creates human-readable markdown changelog from change set
 */

function formatValue(value, indent = 0) {
  const spaces = ' '.repeat(indent);
  
  if (typeof value === 'string') {
    return value;
  }
  
  if (typeof value === 'number') {
    return String(value);
  }
  
  if (Array.isArray(value)) {
    if (value.length === 0) return '(empty)';
    return '\n' + value.map((item, i) => {
      if (typeof item === 'string') {
        return `${spaces}  - ${item}`;
      }
      return `${spaces}  - ${JSON.stringify(item, null, 2).split('\n').map((line, idx) => idx === 0 ? line : spaces + line).join('\n')}`;
    }).join('\n');
  }
  
  if (typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) return '{}';
    return entries.map(([k, v]) => `${spaces}  ${k}: ${formatValue(v, indent + 2)}`).join('\n');
  }
  
  return String(value);
}

function generateChangelog(accountMemo, changes, onboardingData) {
  let changelog = '';
  
  // Header
  changelog += `# Change Log (v1 → v2)\n\n`;
  changelog += `**Generated**: ${new Date().toISOString()}\n`;
  changelog += `**Account**: ${accountMemo.account_id} (${accountMemo.company_name})\n\n`;
  
  // Summary
  changelog += `## Summary\n`;
  if (changes.total_changes > 0) {
    changelog += `${changes.total_changes} field(s) modified or updated\n`;
    if (changes.changed_fields.length > 0) {
      changelog += `Updated fields: ${changes.changed_fields.join(', ')}\n`;
    }
  } else {
    changelog += `No changes detected\n`;
  }
  changelog += '\n';
  
  // Detailed Changes
  if (changes.total_changes > 0) {
    changelog += `## Detailed Changes\n\n`;
    
    // Business Hours
    if (changes.changes.business_hours) {
      const change = changes.changes.business_hours;
      changelog += `### Business Hours\n`;
      changelog += `${change.summary}\n`;
      if (change.old_value.start_time !== change.new_value.start_time) {
        changelog += `* Start time: ${change.old_value.start_time} → ${change.new_value.start_time}\n`;
      }
      if (change.old_value.end_time !== change.new_value.end_time) {
        changelog += `* End time: ${change.old_value.end_time} → ${change.new_value.end_time}\n`;
      }
      changelog += '\n';
    }
    
    // Emergency Routing Rules
    if (changes.changes.emergency_routing_rules) {
      const change = changes.changes.emergency_routing_rules;
      changelog += `### Emergency Routing Rules\n`;
      changelog += `${change.summary}\n`;
      if (change.items && change.items.length > 0) {
        changelog += `**New rules added:**\n`;
        change.items.forEach(rule => {
          changelog += `* "${rule.trigger}" → ${rule.routing}\n`;
        });
      }
      changelog += '\n';
    }
    
    // Non-Emergency Routing Rules
    if (changes.changes.non_emergency_routing_rules) {
      const change = changes.changes.non_emergency_routing_rules;
      changelog += `### Non-Emergency Routing Rules\n`;
      changelog += `${change.summary}\n`;
      if (change.items && change.items.length > 0) {
        changelog += `**New rules added:**\n`;
        change.items.forEach(rule => {
          changelog += `* "${rule.trigger}" → ${rule.routing}\n`;
        });
      }
      changelog += '\n';
    }
    
    // Call Transfer Rules
    if (changes.changes.call_transfer_rules) {
      const change = changes.changes.call_transfer_rules;
      changelog += `### Call Transfer Rules\n`;
      changelog += `${change.summary}\n`;
      if (change.old_value.timeout_seconds !== change.new_value.timeout_seconds) {
        changelog += `* Timeout: ${change.old_value.timeout_seconds} → ${change.new_value.timeout_seconds} seconds\n`;
      }
      if (change.old_value.retry_attempts !== change.new_value.retry_attempts) {
        changelog += `* Retry attempts: ${change.old_value.retry_attempts} → ${change.new_value.retry_attempts}\n`;
      }
      changelog += '\n';
    }
    
    // Integration Constraints
    if (changes.changes.integration_constraints) {
      const change = changes.changes.integration_constraints;
      changelog += `### Integration Constraints\n`;
      changelog += `${change.summary}\n`;
      if (change.items && change.items.length > 0) {
        changelog += `**New constraints added:**\n`;
        change.items.forEach(constraint => {
          changelog += `* Never "${constraint.action}" in ${constraint.system}\n`;
        });
      }
      changelog += '\n';
    }
    
    // Services Supported
    if (changes.changes.services_supported) {
      const change = changes.changes.services_supported;
      changelog += `### Services Supported\n`;
      changelog += `${change.summary}\n`;
      if (change.items && change.items.length > 0) {
        changelog += `**New services added:**\n`;
        change.items.forEach(service => {
          changelog += `* ${service.name}\n`;
        });
      }
      changelog += '\n';
    }
  }
  
  // Fields Unchanged
  const allFields = [
    'company_name', 'office_address', 'emergency_definition', 
    'account_id', 'version'
  ];
  const unchangedFields = allFields.filter(f => !changes.changed_fields.includes(f));
  
  if (unchangedFields.length > 0) {
    changelog += `## Fields Unchanged\n`;
    changelog += `The following fields remain unchanged from v1:\n`;
    unchangedFields.forEach(field => {
      changelog += `- ${field}\n`;
    });
    changelog += '\n';
  }
  
  // Footer
  changelog += `---\n`;
  changelog += `**v2 Created**: ${new Date().toISOString()}\n`;
  changelog += `**Status**: Ready for deployment\n`;
  
  return changelog;
}

module.exports = { generateChangelog };
