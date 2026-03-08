#!/usr/bin/env node

/**
 * Patch Application Engine
 * Safely applies detected changes to create v2 memo
 */

function applyPatch(existingMemo, onboardingData) {
  // Create deep copy of v1 memo
  const v2Memo = JSON.parse(JSON.stringify(existingMemo));
  
  // Update version and timestamp
  v2Memo.version = 'v2';
  v2Memo.updated_at = new Date().toISOString();
  v2Memo.updated_from_onboarding = true;
  
  // Apply business_hours if changed
  if (onboardingData.business_hours) {
    v2Memo.business_hours = {
      ...v2Memo.business_hours,
      ...onboardingData.business_hours
    };
    // Remove temporary fields
    delete v2Memo.business_hours.updated;
    delete v2Memo.business_hours.raw;
  }
  
  // Append emergency_routing_rules (don't replace)
  if (onboardingData.emergency_routing_rules && onboardingData.emergency_routing_rules.length > 0) {
    v2Memo.emergency_routing_rules = v2Memo.emergency_routing_rules || [];
    
    onboardingData.emergency_routing_rules.forEach(newRule => {
      // Check if rule already exists (avoid duplicates)
      const exists = v2Memo.emergency_routing_rules.some(r => 
        r.trigger === newRule.trigger && r.routing === newRule.routing
      );
      
      if (!exists) {
        v2Memo.emergency_routing_rules.push({
          trigger: newRule.trigger,
          routing: newRule.routing
        });
      }
    });
  }
  
  // Append non_emergency_routing_rules (don't replace)
  if (onboardingData.non_emergency_routing_rules && onboardingData.non_emergency_routing_rules.length > 0) {
    v2Memo.non_emergency_routing_rules = v2Memo.non_emergency_routing_rules || [];
    
    onboardingData.non_emergency_routing_rules.forEach(newRule => {
      const exists = v2Memo.non_emergency_routing_rules.some(r =>
        r.trigger === newRule.trigger && r.routing === newRule.routing
      );
      
      if (!exists) {
        v2Memo.non_emergency_routing_rules.push({
          trigger: newRule.trigger,
          routing: newRule.routing
        });
      }
    });
  }
  
  // Apply call_transfer_rules (merge)
  if (onboardingData.call_transfer_rules) {
    v2Memo.call_transfer_rules = {
      ...v2Memo.call_transfer_rules,
      ...onboardingData.call_transfer_rules
    };
    delete v2Memo.call_transfer_rules.raw;
  }
  
  // Append integration_constraints (don't replace)
  if (onboardingData.integration_constraints && onboardingData.integration_constraints.length > 0) {
    v2Memo.integration_constraints = v2Memo.integration_constraints || [];
    
    onboardingData.integration_constraints.forEach(newConstraint => {
      const exists = v2Memo.integration_constraints.some(c =>
        c.action === newConstraint.action && c.system === newConstraint.system
      );
      
      if (!exists) {
        v2Memo.integration_constraints.push({
          action: newConstraint.action,
          system: newConstraint.system
        });
      }
    });
  }
  
  // Append services_supported (don't replace)
  if (onboardingData.services_supported && onboardingData.services_supported.length > 0) {
    v2Memo.services_supported = v2Memo.services_supported || [];
    
    onboardingData.services_supported.forEach(newService => {
      const exists = v2Memo.services_supported.some(s =>
        s.toLowerCase() === newService.name.toLowerCase()
      );
      
      if (!exists) {
        v2Memo.services_supported.push(newService.name);
      }
    });
  }
  
  // Clean up temporary fields
  delete v2Memo.questions_or_unknowns; // Re-evaluate unknowns in next phase if needed
  
  return v2Memo;
}

module.exports = { applyPatch };
