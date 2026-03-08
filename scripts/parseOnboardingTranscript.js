#!/usr/bin/env node

/**
 * Parse Onboarding Transcript Module
 * Extracts structured updates from plain text onboarding transcripts
 */

function parseTimeExpression(text) {
  // Match patterns like "8am", "8:00am", "8:00 AM", "8:30 AM to 5:00 PM"
  const timePattern = /(\d{1,2}):?(\d{0,2})\s*(am|pm|AM|PM)/g;
  const times = [];
  let match;
  
  while ((match = timePattern.exec(text)) !== null) {
    const hour = parseInt(match[1]);
    const minute = match[2] ? parseInt(match[2]) : 0;
    const period = match[3].toLowerCase();
    const hour24 = period === 'pm' && hour !== 12 ? hour + 12 : (period === 'am' && hour === 12 ? 0 : hour);
    
    times.push({
      hour: hour24,
      minute: minute,
      original: match[0]
    });
  }
  
  return times;
}

function parseBusinessHours(transcript) {
  const hoursPattern = /(?:now\s+)?(?:open|close|operating|hours)[\s\w]*?(?:from|at)?\s*([^.!?]*?(?:am|pm|AM|PM)[^.!?]*)/gi;
  const businessHours = {};
  
  let match;
  while ((match = hoursPattern.exec(transcript)) !== null) {
    const text = match[1];
    const times = parseTimeExpression(text);
    
    if (times.length >= 2) {
      businessHours.updated = true;
      businessHours.raw = text;
      businessHours.start_time = `${String(times[0].hour).padStart(2, '0')}:${String(times[0].minute).padStart(2, '0')}`;
      businessHours.end_time = `${String(times[1].hour).padStart(2, '0')}:${String(times[1].minute).padStart(2, '0')}`;
    } else if (times.length === 1) {
      // Could be closing time
      if (text.toLowerCase().includes('close')) {
        businessHours.updated = true;
        businessHours.end_time = `${String(times[0].hour).padStart(2, '0')}:${String(times[0].minute).padStart(2, '0')}`;
        businessHours.raw = text;
      }
    }
  }
  
  return Object.keys(businessHours).length > 0 ? businessHours : null;
}

function parseEmergencyRoutingRules(transcript) {
  const emergencyRules = [];
  
  // Pattern: "emergency X calls go/route to Y"
  const emergencyPattern = /emergency\s+([^.!?]+?)\s+(?:calls?\s+)?(?:go|route|transfer|send)\s+(?:to|to the)\s+([^.!?]+?)(?:[.!?]|$)/gi;
  
  let match;
  while ((match = emergencyPattern.exec(transcript)) !== null) {
    emergencyRules.push({
      trigger: match[1].trim(),
      routing: match[2].trim(),
      raw: match[0]
    });
  }
  
  return emergencyRules.length > 0 ? emergencyRules : [];
}

function parseNonEmergencyRoutingRules(transcript) {
  const nonEmergencyRules = [];
  
  // Pattern: "non-emergency/standard X calls go to Y"
  const nonEmergPattern = /(?:non-emergency|standard|routine|regular)\s+([^.!?]+?)\s+(?:calls?\s+)?(?:go|route|transfer|send)\s+(?:to|to the)\s+([^.!?]+?)(?:[.!?]|$)/gi;
  
  let match;
  while ((match = nonEmergPattern.exec(transcript)) !== null) {
    nonEmergencyRules.push({
      trigger: match[1].trim(),
      routing: match[2].trim(),
      raw: match[0]
    });
  }
  
  return nonEmergencyRules.length > 0 ? nonEmergencyRules : [];
}

function parseCallTransferRules(transcript) {
  const transferRules = {};
  
  // Pattern: "timeout X seconds"
  const timeoutPattern = /timeout\s+(\d+)\s+seconds/gi;
  const match = timeoutPattern.exec(transcript);
  if (match) {
    transferRules.timeout_seconds = parseInt(match[1]);
    transferRules.raw = match[0];
  }
  
  // Pattern: "retry X times"
  const retryPattern = /retry\s+(\d+)\s+times?/gi;
  const retryMatch = retryPattern.exec(transcript);
  if (retryMatch) {
    transferRules.retry_attempts = parseInt(retryMatch[1]);
    transferRules.raw = retryMatch[0];
  }
  
  return Object.keys(transferRules).length > 0 ? transferRules : null;
}

function parseIntegrationConstraints(transcript) {
  const constraints = [];
  
  // Pattern: "never/don't create X in Y" or "never/don't use X"
  const constraintPattern = /(?:never|don't|do not)\s+(?:create|use|call|send|access)\s+([^.!?]+?)(?:\s+in\s+([^.!?]+?))?(?:[.!?]|$)/gi;
  
  let match;
  while ((match = constraintPattern.exec(transcript)) !== null) {
    constraints.push({
      action: match[1].trim(),
      system: match[2] ? match[2].trim() : 'any',
      raw: match[0]
    });
  }
  
  return constraints.length > 0 ? constraints : [];
}

function parseServicesSupported(transcript) {
  const services = [];
  
  // Pattern: "added/add service X" or "we now offer X"
  const servicePattern = /(?:added?|now\s+offer|provide)\s+(?:service\s+)?([^.!?]+?)(?:[.!?]|$)/gi;
  
  let match;
  while ((match = servicePattern.exec(transcript)) !== null) {
    const service = match[1].trim();
    if (!service.includes('time') && !service.includes('second') && service.length > 3) {
      services.push({
        name: service,
        raw: match[0]
      });
    }
  }
  
  return services.length > 0 ? services : [];
}

function parseOnboardingTranscript(transcriptText) {
  const parsed = {
    business_hours: parseBusinessHours(transcriptText),
    emergency_routing_rules: parseEmergencyRoutingRules(transcriptText),
    non_emergency_routing_rules: parseNonEmergencyRoutingRules(transcriptText),
    call_transfer_rules: parseCallTransferRules(transcriptText),
    integration_constraints: parseIntegrationConstraints(transcriptText),
    services_supported: parseServicesSupported(transcriptText),
    detected_fields: [],
    raw_mentions: []
  };
  
  // Build detected fields list
  if (parsed.business_hours) parsed.detected_fields.push('business_hours');
  if (parsed.emergency_routing_rules.length > 0) parsed.detected_fields.push('emergency_routing_rules');
  if (parsed.non_emergency_routing_rules.length > 0) parsed.detected_fields.push('non_emergency_routing_rules');
  if (parsed.call_transfer_rules) parsed.detected_fields.push('call_transfer_rules');
  if (parsed.integration_constraints.length > 0) parsed.detected_fields.push('integration_constraints');
  if (parsed.services_supported.length > 0) parsed.detected_fields.push('services_supported');
  
  // Collect raw mentions for transparency
  if (parsed.business_hours) parsed.raw_mentions.push(parsed.business_hours.raw);
  parsed.emergency_routing_rules.forEach(r => parsed.raw_mentions.push(r.raw));
  parsed.non_emergency_routing_rules.forEach(r => parsed.raw_mentions.push(r.raw));
  if (parsed.call_transfer_rules) parsed.raw_mentions.push(parsed.call_transfer_rules.raw);
  parsed.integration_constraints.forEach(c => parsed.raw_mentions.push(c.raw));
  parsed.services_supported.forEach(s => parsed.raw_mentions.push(s.raw));
  
  return parsed;
}

module.exports = { parseOnboardingTranscript };
