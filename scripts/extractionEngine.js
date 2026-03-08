import fs from 'fs';
import path from 'path';

/**
 * Extracts structured account memo data from a transcript
 * Returns JSON with extracted information
 */
export function extractAccountMemo(transcript) {
  const lines = transcript.split('\n');
  
  // Extract metadata
  const metadata = {
    duration: extractField(lines, 'Duration'),
    date: extractField(lines, 'Date'),
    callType: extractField(lines, '\\[Call:')
  };

  // Extract customer type/industry
  const industry = extractIndustry(transcript);
  
  // Extract support categories
  const categories = extractSupportCategories(transcript);
  
  // Extract integrations
  const integrations = extractIntegrations(transcript);
  
  // Extract escalation rules
  const escalationRules = extractEscalationRules(transcript);
  
  // Extract tone/requirements
  const toneAndRequirements = extractToneAndRequirements(transcript);
  
  // Extract volume metrics
  const metrics = extractMetrics(transcript);

  return {
    metadata,
    industry,
    categories,
    integrations,
    escalationRules,
    tone: toneAndRequirements.tone,
    requirements: toneAndRequirements.requirements,
    metrics,
    timestamp: new Date().toISOString()
  };
}

function extractField(lines, pattern) {
  const regex = new RegExp(pattern + ':\\s*(.+)', 'i');
  for (const line of lines) {
    const match = line.match(regex);
    if (match) return match[1].trim();
  }
  return null;
}

function extractIndustry(transcript) {
  const industries = {
    'e-commerce': ['shopify', 'inventory', 'shipping', 'fedex', 'product availability', 'ecommerce'],
    'saas': ['project management', 'zendesk', 'help desk', 'knowledge base', 'feature requests'],
    'healthcare': ['healthcare', 'doctors', 'hipaa', 'medical staff', 'medication', 'auth0'],
    'fintech': ['fintech', 'investment', 'portfolio', 'compliance', 'regulatory', 'bloomberg'],
    'general': ['billing', 'customer support', 'automation']
  };

  const lowerTranscript = transcript.toLowerCase();
  for (const [industry, keywords] of Object.entries(industries)) {
    if (keywords.some(keyword => lowerTranscript.includes(keyword))) {
      return industry;
    }
  }
  return 'general';
}

function extractSupportCategories(transcript) {
  const categories = new Set();
  const categoryPatterns = {
    'Billing': ['billing', 'payment', 'invoice', 'subscription', 'refund', 'charge'],
    'Order Status': ['order', 'tracking', 'shipping', 'delivery', 'status'],
    'Product Info': ['product', 'feature', 'spec', 'information', 'details'],
    'Account Management': ['account', 'login', 'password', 'authentication', 'setup'],
    'Returns': ['return', 'refund', 'exchange', 'back'],
    'Technical Support': ['technical', 'error', 'bug', 'issue', 'broken'],
    'Compliance': ['hipaa', 'compliance', 'regulation', 'audit', 'privacy'],
    'Market Info': ['market', 'investment', 'portfolio', 'financial'],
    'API Support': ['api', 'endpoint', 'integration', 'authentication']
  };

  const lowerTranscript = transcript.toLowerCase();
  for (const [category, keywords] of Object.entries(categoryPatterns)) {
    if (keywords.some(keyword => lowerTranscript.includes(keyword))) {
      categories.add(category);
    }
  }

  return Array.from(categories).length > 0 ? Array.from(categories) : ['General'];
}

function extractIntegrations(transcript) {
  const integrations = new Set();
  const integrationPatterns = {
    'Shopify': ['shopify'],
    'FedEx': ['fedex'],
    'DHL': ['dhl'],
    'Zendesk': ['zendesk'],
    'Auth0': ['auth0'],
    'REST API': ['rest api', 'api integration'],
    'Bloomberg': ['bloomberg'],
    'CRM': ['crm', 'salesforce'],
    'SEC Data': ['sec filing', 'sec data'],
    'Custom Database': ['custom', 'proprietary database']
  };

  const lowerTranscript = transcript.toLowerCase();
  for (const [integration, keywords] of Object.entries(integrationPatterns)) {
    if (keywords.some(keyword => lowerTranscript.includes(keyword))) {
      integrations.add(integration);
    }
  }

  return Array.from(integrations);
}

function extractEscalationRules(transcript) {
  const rules = [];
  
  // Extract escalation thresholds
  const refundMatch = transcript.match(/refund.*?\$?(\d+)/i);
  if (refundMatch) {
    rules.push({
      type: 'refund_threshold',
      threshold: parseInt(refundMatch[1]),
      action: 'escalate'
    });
  }

  // Extract human-required scenarios
  const scenarios = ['portfolio', 'refund', 'complaint', 'complex', 'edge case', 'roadmap', 'feature request'];
  const lowerTranscript = transcript.toLowerCase();
  
  scenarios.forEach(scenario => {
    if (lowerTranscript.includes(scenario)) {
      rules.push({
        type: scenario,
        action: 'escalate'
      });
    }
  });

  return rules.length > 0 ? rules : [{ type: 'default', action: 'handle_autonomously' }];
}

function extractToneAndRequirements(transcript) {
  const tone = [];
  const requirements = [];

  const toneMappings = {
    'friendly': ['friendly', 'warm', 'empathetic'],
    'professional': ['professional', 'formal', 'business'],
    'cautious': ['cautious', 'careful', 'regulatory', 'compliance'],
    'helpful': ['helpful', 'proactive', 'suggest']
  };

  const requirementsMappings = {
    'real-time_responses': ['real-time', 'within minutes', 'immediate'],
    'audit_logging': ['audit', 'log', 'compliance', 'regulatory'],
    'multiple_languages': ['multiple languages', 'internationalization'],
    'role_based': ['user role', 'admin', 'different behaviors']
  };

  const lowerTranscript = transcript.toLowerCase();

  for (const [t, keywords] of Object.entries(toneMappings)) {
    if (keywords.some(keyword => lowerTranscript.includes(keyword))) {
      tone.push(t);
    }
  }

  for (const [req, keywords] of Object.entries(requirementsMappings)) {
    if (keywords.some(keyword => lowerTranscript.includes(keyword))) {
      requirements.push(req);
    }
  }

  return {
    tone: tone.length > 0 ? tone : ['professional', 'helpful'],
    requirements: requirements.length > 0 ? requirements : []
  };
}

function extractMetrics(transcript) {
  const metrics = {};

  // Extract daily inquiry volume
  const volumeMatches = transcript.match(/(\d+)\s*(inquiry|question|email|ticket)s?\s*(?:per day|daily|a day)/gi);
  if (volumeMatches && volumeMatches.length > 0) {
    const match = volumeMatches[0].match(/(\d+)/);
    if (match) metrics.daily_inquiries = parseInt(match[1]);
  }

  // Extract automation percentage
  const percentMatches = transcript.match(/(\d+)%\s*(automatable|autonomous|automatic)/i);
  if (percentMatches && percentMatches.length > 0) {
    const match = percentMatches[0].match(/(\d+)/);
    if (match) metrics.automation_percentage = parseInt(match[1]);
  }

  // Extract team size
  const teamMatches = transcript.match(/(\d+)\s*(person|people|staff|team)/i);
  if (teamMatches && teamMatches.length > 0) {
    const match = teamMatches[0].match(/(\d+)/);
    if (match) metrics.team_size = parseInt(match[1]);
  }

  return metrics;
}

export default { extractAccountMemo };
