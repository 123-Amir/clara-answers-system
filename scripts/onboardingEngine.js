import fs from 'fs';
import path from 'path';

/**
 * Parses onboarding transcript to detect changes
 */
export function parseOnboardingUpdates(transcript) {
  const updates = {
    new_categories: [],
    removed_categories: [],
    updated_policies: [],
    new_integrations: [],
    tone_adjustments: [],
    escalation_changes: [],
    feature_additions: [],
    timestamp: new Date().toISOString()
  };

  const lowerTranscript = transcript.toLowerCase();

  // Detect new support categories
  const categoryKeywords = {
    'subscription_management': ['subscription', 'plan change', 'upgrade', 'downgrade'],
    'product_recommendations': ['recommend', 'suggestion', 'related product'],
    'api_documentation': ['api', 'endpoint', 'documentation'],
    'reporting': ['reporting', 'analytics', 'dashboard', 'metrics'],
    'wealth_management': ['wealth', 'management', 'portfolio advice']
  };

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some(kw => lowerTranscript.includes(kw))) {
      updates.new_categories.push({
        category,
        source: 'onboarding_update',
        confidence: 'high'
      });
    }
  }

  // Detect policy changes
  const policyPatterns = [
    { pattern: /return.*?(\d+)\s*day/i, field: 'return_window_days' },
    { pattern: /refund.*?\$?(\d+)/i, field: 'refund_threshold' },
    { pattern: /escalate.*?(\$?\d+)/i, field: 'escalation_threshold' }
  ];

  policyPatterns.forEach(({ pattern, field }) => {
    const match = transcript.match(pattern);
    if (match) {
      updates.updated_policies.push({
        field,
        value: match[1],
        type: 'change'
      });
    }
  });

  // Detect new integrations
  const integrationPatterns = ['dhl', 'crm', 'api', 'database', 'sec data', 'bloomberg'];
  integrationPatterns.forEach(integration => {
    if (lowerTranscript.includes(integration) && !transcript.includes(`just added`)) {
      updates.new_integrations.push(integration);
    }
  });

  // Detect tone adjustments
  const toneKeywords = {
    'more_empathetic': ['empathetic', 'emotional', 'caring', 'understanding'],
    'more_cautious': ['cautious', 'careful', 'conservative', 'careful'],
    'more_proactive': ['proactive', 'suggest', 'recommend', 'anticipate'],
    'more_friendly': ['friendly', 'warm', 'personal']
  };

  for (const [adjustment, keywords] of Object.entries(toneKeywords)) {
    if (keywords.some(kw => lowerTranscript.includes(kw))) {
      updates.tone_adjustments.push(adjustment);
    }
  }

  // Detect escalation rule changes
  const escalationPatterns = [
    { pattern: /role.*differentiat/i, update: 'role_based_escalation' },
    { pattern: /lower.*threshold/i, update: 'lower_escalation_threshold' },
    { pattern: /raise.*threshold/i, update: 'raise_escalation_threshold' }
  ];

  escalationPatterns.forEach(({ pattern, update }) => {
    if (pattern.test(transcript)) {
      updates.escalation_changes.push(update);
    }
  });

  // Detect feature additions
  const featureKeywords = [
    'compliance documentation',
    'audit logging',
    'role-based responses',
    'product recommendations',
    'api help',
    'pre-approved talking points'
  ];

  featureKeywords.forEach(feature => {
    if (lowerTranscript.includes(feature)) {
      updates.feature_additions.push(feature);
    }
  });

  return updates;
}

/**
 * Generates a patch to update v1 spec to v2
 */
export function generateUpdatePatch(v1Spec, onboardingUpdates) {
  const patch = {
    version: 'v2',
    account_id: v1Spec.account_id,
    updated_at: new Date().toISOString(),
    changes: [],
    previous_version: 'v1'
  };

  // Apply category changes
  if (onboardingUpdates.new_categories.length > 0) {
    const newCategories = onboardingUpdates.new_categories.map(c => c.category);
    patch.changes.push({
      type: 'support_categories',
      action: 'add',
      values: newCategories
    });
    // Update the spec
    v1Spec.support_categories = [...v1Spec.support_categories, ...newCategories];
  }

  // Apply policy changes
  if (onboardingUpdates.updated_policies.length > 0) {
    onboardingUpdates.updated_policies.forEach(policy => {
      patch.changes.push({
        type: 'policy',
        field: policy.field,
        old_value: v1Spec.knowledge_base.policies.find(p => p.description.includes(policy.field))?.value,
        new_value: policy.value,
        action: 'update'
      });
    });
  }

  // Apply integration changes
  if (onboardingUpdates.new_integrations.length > 0) {
    patch.changes.push({
      type: 'integrations',
      action: 'add',
      values: onboardingUpdates.new_integrations
    });
    v1Spec.integrations = [...v1Spec.integrations, ...onboardingUpdates.new_integrations];
  }

  // Apply tone adjustments
  if (onboardingUpdates.tone_adjustments.length > 0) {
    patch.changes.push({
      type: 'tone',
      adjustments: onboardingUpdates.tone_adjustments,
      action: 'refine'
    });
  }

  // Apply escalation changes
  if (onboardingUpdates.escalation_changes.length > 0) {
    patch.changes.push({
      type: 'escalation_rules',
      modifications: onboardingUpdates.escalation_changes,
      action: 'update'
    });
  }

  // Apply feature additions
  if (onboardingUpdates.feature_additions.length > 0) {
    patch.changes.push({
      type: 'features',
      additions: onboardingUpdates.feature_additions,
      action: 'add'
    });
  }

  // Count of changes
  patch.total_changes = patch.changes.length;
  patch.change_summary = generateChangeSummary(patch.changes);

  return { patch, updatedSpec: v1Spec };
}

function generateChangeSummary(changes) {
  const summary = [];
  
  changes.forEach(change => {
    switch (change.type) {
      case 'support_categories':
        summary.push(`Added support for: ${change.values.join(', ')}`);
        break;
      case 'policy':
        summary.push(`Updated ${change.field}: ${change.old_value} → ${change.new_value}`);
        break;
      case 'integrations':
        summary.push(`Integrated with: ${change.values.join(', ')}`);
        break;
      case 'tone':
        summary.push(`Tone adjustments: ${change.adjustments.join(', ')}`);
        break;
      case 'escalation_rules':
        summary.push(`Escalation rules refined: ${change.modifications.join(', ')}`);
        break;
      case 'features':
        summary.push(`New features: ${change.additions.join(', ')}`);
        break;
    }
  });

  return summary;
}

/**
 * Generates changelog from patch
 */
export function generateChangelog(accountId, patch) {
  const changelog = {
    version: 'v2',
    account_id: accountId,
    generated_at: new Date().toISOString(),
    upgrade_summary: `Upgrade from ${patch.previous_version} to ${patch.version}`,
    total_changes: patch.total_changes,
    changes_by_category: categorizeChanges(patch.changes),
    detailed_changes: patch.changes,
    change_summary: patch.change_summary,
    recommendations: generateUpgradeRecommendations(patch.changes),
    rollback_instructions: 'To rollback, restore the previous version from /outputs/accounts/{account_id}/v1/'
  };

  return changelog;
}

function categorizeChanges(changes) {
  const categories = {
    functionality: [],
    policy: [],
    integration: [],
    behavior: [],
    compliance: []
  };

  changes.forEach(change => {
    if (change.type === 'support_categories' || change.type === 'features') {
      categories.functionality.push(change);
    } else if (change.type === 'policy') {
      categories.policy.push(change);
    } else if (change.type === 'integrations') {
      categories.integration.push(change);
    } else if (change.type === 'tone' || change.type === 'escalation_rules') {
      categories.behavior.push(change);
    }
  });

  return categories;
}

function generateUpgradeRecommendations(changes) {
  const recommendations = [];

  changes.forEach(change => {
    if (change.type === 'integrations') {
      recommendations.push(`New integrations detected. Ensure API credentials are configured: ${change.values.join(', ')}`);
    }
    if (change.type === 'support_categories') {
      recommendations.push(`New support categories added. Review training data for: ${change.values.join(', ')}`);
    }
    if (change.type === 'policy') {
      recommendations.push(`Policy updates detected. Verify compliance with new rules.`);
    }
  });

  if (recommendations.length === 0) {
    recommendations.push('Review all changes before deployment.');
  }

  return recommendations;
}

export default { parseOnboardingUpdates, generateUpdatePatch, generateChangelog };
