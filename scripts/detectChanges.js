#!/usr/bin/env node

/**
 * Change Detection Engine
 * Compares v1 memo with parsed onboarding updates and generates change set
 */

function deepEqual(obj1, obj2) {
  if (obj1 === obj2) return true;
  if (obj1 == null || obj2 == null) return obj1 === obj2;
  if (typeof obj1 !== typeof obj2) return false;
  
  if (typeof obj1 === 'object') {
    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);
    if (keys1.length !== keys2.length) return false;
    
    for (const key of keys1) {
      if (!keys2.includes(key)) return false;
      if (!deepEqual(obj1[key], obj2[key])) return false;
    }
    return true;
  }
  
  return false;
}

function formatValue(value) {
  if (typeof value === 'object') {
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}

function generateSummary(field, type, oldVal, newVal) {
  switch (field) {
    case 'business_hours':
      if (oldVal.end_time !== newVal.end_time) {
        return `End time: ${oldVal.end_time} → ${newVal.end_time}`;
      }
      if (oldVal.start_time !== newVal.start_time) {
        return `Start time: ${oldVal.start_time} → ${newVal.start_time}`;
      }
      return 'Hours updated';
    
    case 'call_transfer_rules':
      const changes = [];
      if (oldVal.timeout_seconds !== newVal.timeout_seconds) {
        changes.push(`Timeout: ${oldVal.timeout_seconds} → ${newVal.timeout_seconds} seconds`);
      }
      if (oldVal.retry_attempts !== newVal.retry_attempts) {
        changes.push(`Retries: ${oldVal.retry_attempts} → ${newVal.retry_attempts}`);
      }
      return changes.join(', ');
    
    case 'emergency_routing_rules':
    case 'non_emergency_routing_rules':
      return type === 'added' ? `Added ${newVal.length} rule(s)` : `Modified ${newVal.length} rule(s)`;
    
    case 'integration_constraints':
      return type === 'added' ? `Added ${newVal.length} constraint(s)` : 'Constraints updated';
    
    case 'services_supported':
      return type === 'added' ? `Added ${newVal.length} service(s)` : 'Services updated';
    
    default:
      return `${field} updated`;
  }
}

function detectChanges(existingMemo, onboardingData) {
  const changes = {
    account_id: existingMemo.account_id,
    version: 'v1 → v2',
    changed_fields: [],
    changes: {},
    total_changes: 0
  };
  
  // Check business_hours
  if (onboardingData.business_hours) {
    const oldHours = existingMemo.business_hours || {};
    const newHours = onboardingData.business_hours;
    
    if (!deepEqual(oldHours, newHours)) {
      changes.changed_fields.push('business_hours');
      changes.changes.business_hours = {
        field: 'business_hours',
        type: 'modified',
        old_value: oldHours,
        new_value: newHours,
        summary: generateSummary('business_hours', 'modified', oldHours, newHours)
      };
      changes.total_changes++;
    }
  }
  
  // Check emergency_routing_rules
  if (onboardingData.emergency_routing_rules.length > 0) {
    const oldRules = existingMemo.emergency_routing_rules || [];
    const newRules = [...oldRules, ...onboardingData.emergency_routing_rules];
    
    changes.changed_fields.push('emergency_routing_rules');
    changes.changes.emergency_routing_rules = {
      field: 'emergency_routing_rules',
      type: onboardingData.emergency_routing_rules.length > 0 ? 'added' : 'modified',
      items: onboardingData.emergency_routing_rules,
      summary: generateSummary('emergency_routing_rules', 'added', oldRules, newRules)
    };
    changes.total_changes++;
  }
  
  // Check non_emergency_routing_rules
  if (onboardingData.non_emergency_routing_rules.length > 0) {
    const oldRules = existingMemo.non_emergency_routing_rules || [];
    const newRules = [...oldRules, ...onboardingData.non_emergency_routing_rules];
    
    changes.changed_fields.push('non_emergency_routing_rules');
    changes.changes.non_emergency_routing_rules = {
      field: 'non_emergency_routing_rules',
      type: 'added',
      items: onboardingData.non_emergency_routing_rules,
      summary: generateSummary('non_emergency_routing_rules', 'added', oldRules, newRules)
    };
    changes.total_changes++;
  }
  
  // Check call_transfer_rules
  if (onboardingData.call_transfer_rules) {
    const oldRules = existingMemo.call_transfer_rules || {};
    const newRules = { ...oldRules, ...onboardingData.call_transfer_rules };
    
    if (!deepEqual(oldRules, newRules)) {
      changes.changed_fields.push('call_transfer_rules');
      changes.changes.call_transfer_rules = {
        field: 'call_transfer_rules',
        type: 'modified',
        old_value: oldRules,
        new_value: newRules,
        summary: generateSummary('call_transfer_rules', 'modified', oldRules, newRules)
      };
      changes.total_changes++;
    }
  }
  
  // Check integration_constraints
  if (onboardingData.integration_constraints.length > 0) {
    const oldConstraints = existingMemo.integration_constraints || [];
    const newConstraints = [...oldConstraints, ...onboardingData.integration_constraints];
    
    changes.changed_fields.push('integration_constraints');
    changes.changes.integration_constraints = {
      field: 'integration_constraints',
      type: 'added',
      items: onboardingData.integration_constraints,
      summary: generateSummary('integration_constraints', 'added', oldConstraints, newConstraints)
    };
    changes.total_changes++;
  }
  
  // Check services_supported
  if (onboardingData.services_supported.length > 0) {
    const oldServices = existingMemo.services_supported || [];
    const newServices = [...oldServices, ...onboardingData.services_supported];
    
    changes.changed_fields.push('services_supported');
    changes.changes.services_supported = {
      field: 'services_supported',
      type: 'added',
      items: onboardingData.services_supported,
      summary: generateSummary('services_supported', 'added', oldServices, newServices)
    };
    changes.total_changes++;
  }
  
  return changes;
}

module.exports = { detectChanges };
