/**
 * Generates a Retell Agent Spec from extracted account memo
 */
export function generateAgentSpec(accountMemo, accountId) {
  return {
    version: 'v1',
    account_id: accountId,
    created_at: new Date().toISOString(),
    metadata: {
      industry: accountMemo.industry,
      team_size: accountMemo.metrics.team_size || 'unknown',
      estimated_automation_percentage: accountMemo.metrics.automation_percentage || 60
    },
    agent_config: {
      name: `Clara Agent - ${accountId}`,
      description: `Automated support agent for ${accountMemo.industry} customer support`,
      model: 'gpt-4',
      temperature: 0.7,
      max_tokens: 1024
    },
    system_prompt: generateSystemPrompt(accountMemo),
    support_categories: accountMemo.categories,
    integrations: accountMemo.integrations,
    escalation_rules: accountMemo.escalationRules,
    tone_guidelines: {
      tone_descriptors: accountMemo.tone,
      instructions: generateToneInstructions(accountMemo.tone),
      example_responses: generateExampleResponses(accountMemo.categories)
    },
    requirements: {
      real_time_capable: accountMemo.requirements.includes('real-time_responses'),
      audit_logging_required: accountMemo.requirements.includes('audit_logging'),
      role_based_responses: accountMemo.requirements.includes('role_based'),
      compliance_sensitive: accountMemo.industry === 'healthcare' || accountMemo.industry === 'fintech'
    },
    performance_targets: {
      daily_inquiry_volume: accountMemo.metrics.daily_inquiries || 200,
      target_automation_rate: accountMemo.metrics.automation_percentage || 0.70,
      response_time_sla_minutes: 5
    },
    knowledge_base: {
      sources: generateKnowledgeSources(accountMemo),
      policies: generatePolicies(accountMemo)
    },
    success_metrics: {
      autonomous_resolution_rate: accountMemo.metrics.automation_percentage || 70,
      customer_satisfaction_target: 4.5,
      team_time_saved_percentage: 80
    }
  };
}

function generateSystemPrompt(accountMemo) {
  const toneString = accountMemo.tone.join(', ');
  const categoriesString = accountMemo.categories.join(', ');
  
  let prompt = `You are Clara, an automated support agent for a ${accountMemo.industry} company.\n\n`;
  
  prompt += `Your tone should be: ${toneString}.\n\n`;
  
  prompt += `You handle these support categories:\n`;
  accountMemo.categories.forEach((category, idx) => {
    prompt += `${idx + 1}. ${category}\n`;
  });
  
  prompt += `\nYour integrations:\n`;
  accountMemo.integrations.forEach(integration => {
    prompt += `- ${integration}\n`;
  });
  
  prompt += `\nEscalation Rules:\n`;
  accountMemo.escalationRules.forEach(rule => {
    if (rule.threshold) {
      prompt += `- Issues over $${rule.threshold}: Escalate to human\n`;
    } else {
      prompt += `- ${rule.type}: ${rule.action}\n`;
    }
  });
  
  prompt += `\nAlways provide helpful, accurate information. If uncertain, escalate to a human agent.`;
  
  return prompt;
}

function generateToneInstructions(tone) {
  const instructions = [];
  
  if (tone.includes('friendly')) {
    instructions.push('Use warm, conversational language');
    instructions.push('Include brief pleasantries but stay efficient');
  }
  
  if (tone.includes('professional')) {
    instructions.push('Maintain formal, business-appropriate language');
    instructions.push('Be concise and clear');
  }
  
  if (tone.includes('cautious')) {
    instructions.push('Include appropriate disclaimers');
    instructions.push('Verify information accuracy');
    instructions.push('Escalate regulatory concerns');
  }
  
  if (tone.includes('helpful')) {
    instructions.push('Proactively suggest solutions');
    instructions.push('Ask clarifying questions');
    instructions.push('Go beyond what was asked when appropriate');
  }
  
  return instructions;
}

function generateExampleResponses(categories) {
  const examples = {};
  
  const categoryExamples = {
    'Billing': 'I can see your account shows a charge of $49.99 on March 5th for the premium subscription. Is that charge in question?',
    'Order Status': 'Let me check your tracking for order #12345. It\'s currently in transit and should arrive by tomorrow.',
    'Product Info': 'Our Pro plan includes unlimited users, API access, and priority support. Would you like to upgrade?',
    'Account Management': 'I can help you reset your password. For security, I\'ll send a reset link to your registered email address.',
    'Returns': 'We offer a 30-day return window for unused items. Would you like to initiate a return?',
    'Technical Support': 'It sounds like you\'re experiencing a login issue. Have you cleared your browser cache and cookies?',
    'Compliance': 'All customer data is HIPAA-compliant and encrypted. You can request an audit report anytime.',
    'Market Info': 'The technology sector is up 2.3% today. Would you like to adjust your portfolio allocation?',
    'API Support': 'The /users endpoint accepts GET and POST requests. Authentication uses OAuth 2.0 tokens.'
  };
  
  for (const category of categories) {
    if (categoryExamples[category]) {
      examples[category] = categoryExamples[category];
    }
  }
  
  return examples;
}

function generateKnowledgeSources(accountMemo) {
  const sources = [];
  
  if (accountMemo.industry === 'saas') {
    sources.push('Product documentation');
    sources.push('API documentation');
    sources.push('FAQ and knowledge base');
  }
  
  if (accountMemo.industry === 'e-commerce') {
    sources.push('Product catalog');
    sources.push('Shipping policies');
    sources.push('Return policies');
  }
  
  if (accountMemo.industry === 'healthcare') {
    sources.push('HIPAA compliance guidelines');
    sources.push('Platform user manual');
    sources.push('Privacy policies');
  }
  
  if (accountMemo.industry === 'fintech') {
    sources.push('Investment guidelines');
    sources.push('Compliance framework');
    sources.push('Market data feeds');
  }
  
  return sources;
}

function generatePolicies(accountMemo) {
  const policies = [];
  
  // Extract specific policies from escalation rules
  accountMemo.escalationRules.forEach(rule => {
    if (rule.threshold) {
      policies.push({
        type: 'escalation',
        description: `Escalate refunds over $${rule.threshold}`
      });
    }
  });
  
  // Add industry-specific policies
  if (accountMemo.industry === 'healthcare') {
    policies.push({
      type: 'compliance',
      description: 'Maintain HIPAA compliance in all communications'
    });
  }
  
  if (accountMemo.industry === 'fintech') {
    policies.push({
      type: 'compliance',
      description: 'Include regulatory disclaimers in financial advice'
    });
  }
  
  if (!policies.length) {
    policies.push({
      type: 'general',
      description: 'Always escalate uncertain issues to human agents'
    });
  }
  
  return policies;
}

export default { generateAgentSpec };
