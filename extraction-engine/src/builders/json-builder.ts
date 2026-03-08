import { ExtractedFields, AccountMemo } from '../types.js';

/**
 * Build account memo JSON from extracted fields
 * Handles unknown fields and generates questions
 */
export function buildAccountMemo(
  accountId: string,
  fields: ExtractedFields,
  sourceTranscript: string
): AccountMemo {
  const questions: string[] = [];

  // Identify unknowns and add appropriate questions
  if (!fields.company_name) {
    questions.push('What is the company name?');
  }

  if (!fields.business_hours) {
    questions.push(
      'What are the business hours? (e.g., Monday-Friday 8am-5pm)'
    );
  }

  if (!fields.office_address) {
    questions.push('What is the office address?');
  }

  if (fields.services_supported.length === 0) {
    questions.push('What services does the company provide?');
  }

  if (fields.emergency_definition.length === 0) {
    questions.push(
      'How is an emergency defined? What situations require emergency routing?'
    );
  }

  if (fields.emergency_routing_rules.length === 0) {
    questions.push(
      'Where should emergency calls be routed? What is the emergency number/destination?'
    );
  }

  if (fields.non_emergency_routing_rules.length === 0) {
    questions.push(
      'Where should non-emergency calls be routed during business hours?'
    );
  }

  if (fields.call_transfer_rules.length === 0) {
    questions.push('Are there specific call transfer rules? (department routing, extensions, etc)'
    );
  }

  if (fields.integration_constraints.length === 0) {
    questions.push(
      'Are there any constraints or limitations on call routing? (e.g., cannot transfer at certain times, must maintain certain protocols)'
    );
  }

  if (!fields.office_hours_flow_summary) {
    questions.push(
      'How should the call flow be summarized for office hours?'
    );
  }

  if (!fields.after_hours_flow_summary) {
    questions.push(
      'What is the protocol for handling calls after business hours?'
    );
  }

  const memo: AccountMemo = {
    account_id: accountId,
    company_name: fields.company_name,
    business_hours: fields.business_hours,
    office_address: fields.office_address,
    services_supported: fields.services_supported,
    emergency_definition: fields.emergency_definition,
    emergency_routing_rules: fields.emergency_routing_rules,
    non_emergency_routing_rules: fields.non_emergency_routing_rules,
    call_transfer_rules: fields.call_transfer_rules,
    integration_constraints: fields.integration_constraints,
    office_hours_flow_summary: fields.office_hours_flow_summary,
    after_hours_flow_summary: fields.after_hours_flow_summary,
    questions_or_unknowns: questions,
    extraction_metadata: {
      source_transcript: sourceTranscript,
      extracted_at: new Date().toISOString(),
      version: 'v1',
    },
  };

  return memo;
}

/**
 * Validate account memo has required structure
 */
export function validateAccountMemo(memo: AccountMemo): boolean {
  return (
    memo.account_id &&
    typeof memo.questions_or_unknowns === 'object' &&
    Array.isArray(memo.questions_or_unknowns) &&
    memo.extraction_metadata &&
    memo.extraction_metadata.version === 'v1'
  );
}
