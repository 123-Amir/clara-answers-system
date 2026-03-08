/**
 * buildAgentSpec.js - Retell Agent Specification Builder
 * Assembles complete agent configuration JSON from account memo and system prompt
 */

/**
 * Extract timezone from business hours or default
 */
function extractTimezone(businessHours) {
  if (!businessHours) return 'America/New_York';
  if (businessHours.timezone) return businessHours.timezone;
  return 'America/New_York';
}

/**
 * Determine voice style based on business type
 */
function determineVoiceStyle(companyName) {
  const lowerName = companyName.toLowerCase();
  
  if (lowerName.includes('medical') || lowerName.includes('clinic') || lowerName.includes('dental')) {
    return 'professional and reassuring';
  }
  if (lowerName.includes('legal') || lowerName.includes('law')) {
    return 'professional and authoritative';
  }
  if (lowerName.includes('yoga') || lowerName.includes('wellness') || lowerName.includes('salon')) {
    return 'warm and welcoming';
  }
  if (lowerName.includes('tech') || lowerName.includes('support')) {
    return 'technical and helpful';
  }
  if (lowerName.includes('restaurant') || lowerName.includes('cafe')) {
    return 'friendly and hospitable';
  }
  
  return 'professional and helpful';
}

/**
 * Build complete Retell agent specification
 */
function buildRetellAgentSpec(accountMemo, systemPrompt) {
  if (!accountMemo || !accountMemo.company_name) {
    throw new Error('Invalid account memo: missing company_name');
  }

  if (!systemPrompt || typeof systemPrompt !== 'string') {
    throw new Error('Invalid system prompt: must be a non-empty string');
  }

  const companyName = accountMemo.company_name;
  const accountId = accountMemo.account_id || 'unknown';
  const timezone = extractTimezone(accountMemo.business_hours);
  const voiceStyle = determineVoiceStyle(companyName);

  // Build the agent specification
  const agentSpec = {
    // Basic agent info
    agent_id: accountId.replace('acct_', 'agent_'),
    agent_name: `${companyName} Assistant`,
    account_id: accountId,
    version: 'v1',
    timezone: timezone,
    voice_style: voiceStyle,
    created_at: new Date().toISOString(),

    // System configuration
    system_prompt: systemPrompt,

    // Business hours
    business_hours: accountMemo.business_hours || {
      monday_to_friday: '8:00 AM - 5:00 PM',
      timezone: timezone,
    },

    // Key business variables
    company_info: {
      name: companyName,
      address: accountMemo.office_address || null,
      services: accountMemo.services_supported || [],
    },

    // Emergency handling configuration
    emergency_handling: {
      definitions: accountMemo.emergency_definition || [],
      routing_rules: accountMemo.emergency_routing_rules || [],
      default_action: 'transfer_to_emergency_contact',
      retry_attempts: 1,
      retry_delay_seconds: 5,
    },

    // Call routing configuration
    call_routing: {
      non_emergency_rules: accountMemo.non_emergency_routing_rules || [],
      transfer_protocol: {
        timeout_seconds: 60,
        retry_attempts: 1,
        fallback_message: `I apologize, we're having difficulty completing the transfer right now. I've recorded your information and ${companyName} will follow up with you shortly.`,
      },
      transfer_rules: accountMemo.call_transfer_rules || [],
    },

    // Flow configuration
    call_flows: {
      business_hours: {
        greeting: `Thank you for calling ${companyName}. How can I help you today?`,
        information_collection: ['caller_name', 'callback_number'],
        emergency_check: true,
        routing: 'based_on_emergency_status',
        max_call_duration_minutes: 15,
      },
      after_hours: {
        greeting: `Thank you for calling ${companyName}. Our office is currently closed.`,
        emergency_handling: true,
        message_collection: true,
        callback_scheduling: true,
      },
    },

    // Flow summaries if available
    flow_summaries: accountMemo.flow_summaries ? {
      business_hours: accountMemo.flow_summaries.business_hours || null,
      after_hours: accountMemo.flow_summaries.after_hours || null,
    } : {
      business_hours: null,
      after_hours: null,
    },

    // Integration constraints
    integration_constraints: accountMemo.integration_constraints || [],

    // Quality assurance
    quality_assurance: {
      must_collect_phone: true,
      must_collect_name: true,
      must_confirm_emergency: true,
      must_not_hallucinate: true,
      must_stay_professional: true,
    },

    // Unknown fields from extraction (flagged items that need human review)
    questions_or_unknowns: accountMemo.questions_or_unknowns || [],

    // Metadata
    metadata: {
      extracted_from_transcript: true,
      extraction_version: 'v1',
      generated_by: 'agent_spec_builder',
      generated_at: new Date().toISOString(),
    },
  };

  return agentSpec;
}

/**
 * Validate agent spec structure
 */
function validateAgentSpec(spec) {
  const required = [
    'agent_id',
    'agent_name',
    'account_id',
    'version',
    'timezone',
    'system_prompt',
  ];

  const errors = [];

  for (const field of required) {
    if (!spec[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  if (spec.system_prompt && spec.system_prompt.length < 100) {
    errors.push('System prompt too short (minimum 100 characters)');
  }

  if (!spec.business_hours || !spec.business_hours.monday_to_friday) {
    errors.push('Missing business hours configuration');
  }

  if (!Array.isArray(spec.emergency_handling.definitions)) {
    errors.push('Emergency definitions must be an array');
  }

  return {
    valid: errors.length === 0,
    errors: errors,
  };
}

module.exports = {
  buildRetellAgentSpec,
  validateAgentSpec,
};
