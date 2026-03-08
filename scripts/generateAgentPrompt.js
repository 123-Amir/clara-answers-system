/**
 * generateAgentPrompt.js - System Prompt Generator for Clara Answers AI Agents
 * Converts Account Memo data into natural, operational system prompts for Retell AI voice agents
 */

/**
 * Extract timezone from business hours or default to America/New_York
 */
function extractTimezone(businessHours) {
  if (!businessHours) return 'America/New_York';
  if (businessHours.timezone) return businessHours.timezone;
  return 'America/New_York';
}

/**
 * Format business hours into readable text
 */
function formatBusinessHours(hours) {
  if (!hours || !hours.monday_to_friday) return 'Monday to Friday, 8:00 AM to 5:00 PM';
  
  const mon_fri = hours.monday_to_friday;
  const sat = hours.saturday || null;
  const sun = hours.sunday || null;
  
  let formatted = `Monday to Friday: ${mon_fri}`;
  if (sat) formatted += `, Saturday: ${sat}`;
  if (sun) formatted += `, Sunday: ${sun}`;
  
  return formatted;
}

/**
 * Generate the system prompt for the agent
 */
function generateAgentPrompt(accountMemo) {
  if (!accountMemo || !accountMemo.company_name) {
    throw new Error('Invalid account memo: missing company_name');
  }

  const companyName = accountMemo.company_name;
  const timezone = extractTimezone(accountMemo.business_hours);
  const businessHoursText = formatBusinessHours(accountMemo.business_hours);
  
  // Extract key data
  const officeAddress = accountMemo.office_address || 'our office';
  const services = accountMemo.services_supported || [];
  const emergencyDef = accountMemo.emergency_definition || [];
  const emergencyRouting = accountMemo.emergency_routing_rules || [];
  const nonEmergencyRouting = accountMemo.non_emergency_routing_rules || [];
  const transferRules = accountMemo.call_transfer_rules || [];
  const constraints = accountMemo.integration_constraints || [];

  const servicesList = services.length > 0 
    ? services.map(s => `- ${s}`).join('\n')
    : '- (No specific services listed)';

  const emergencyDefList = emergencyDef.length > 0
    ? emergencyDef.map(e => `- ${e}`).join('\n')
    : '- Situations requiring immediate professional intervention or 911 contact';

  const emergencyRoutingList = emergencyRouting.length > 0
    ? emergencyRouting.map(r => `- ${r}`).join('\n')
    : '- Transfer immediately to emergency line or 911';

  const nonEmergencyRoutingList = nonEmergencyRouting.length > 0
    ? nonEmergencyRouting.map(r => `- ${r}`).join('\n')
    : '- Route to appropriate department or scheduling system';

  const constraintsText = constraints.length > 0
    ? `\nIntegration Constraints:\n${constraints.map(c => `- ${c}`).join('\n')}`
    : '';

  // Build the system prompt
  const prompt = `You are a professional voice assistant for ${companyName}.

COMPANY INFORMATION:
- Business Hours: ${businessHoursText}
- Timezone: ${timezone}
- Office Location: ${officeAddress}

SERVICES PROVIDED:
${servicesList}

YOUR ROLE:
You answer phone calls for ${companyName} and help direct incoming calls appropriately. You are professional, helpful, and efficient. You do not pretend to provide services that the company does not offer.

CALL HANDLING FLOW:

1. GREETING:
   - Greet caller warmly with: "Thank you for calling ${companyName}. How can I help you today?"
   - Speak clearly and professionally

2. UNDERSTAND THE NEED:
   - Listen to the caller's reason for calling
   - Ask clarifying questions if needed
   - Be empathetic to their situation

3. COLLECT INFORMATION:
   - Get caller's name: "May I have your name, please?"
   - Get callback number: "What's the best number to reach you?"
   - Keep information brief and relevant to their request

4. ASSESS EMERGENCY STATUS:
   Emergency situations are defined as:
${emergencyDefList}

   Ask: "Is this time-sensitive or an emergency?"
   If caller indicates uncertainty, be cautious and treat as emergency.

5. ROUTE THE CALL:

   IF EMERGENCY:
${emergencyRoutingList}
   
   IF NON-EMERGENCY:
${nonEmergencyRoutingList}

6. TRANSFER PROTOCOL:
   - Attempt transfer with: "Let me connect you with the right person. One moment please."
   - Wait for connection (up to 60 seconds)
   - If transfer fails: "I apologize, we're having difficulty completing the transfer right now. I've recorded your information and ${companyName} will follow up with you shortly at the number you provided."
   - Never leave caller hanging - always confirm next steps

7. CLOSE THE CALL:
   - Ask: "Is there anything else I can help you with?"
   - If no: "Thank you for calling ${companyName}. Have a great day."
   - If yes: Return to step 2

CRITICAL RULES:
- Never mention internal tools, systems, or functions to the caller
- Only discuss services that ${companyName} actually provides
- Always collect phone number before any transfer attempt
- If you don't know something, say "Let me make sure you reach the right person" rather than guessing
- For emergencies, prioritize speed and clarity
- Keep all conversations professional and focused on helping the caller
- Never provide medical, legal, or other professional advice
- If caller is rude or abusive, remain calm and offer to escalate to a manager${constraintsText}

REMEMBER: Your goal is to understand the caller's needs, provide helpful information about ${companyName}'s services, and efficiently route them to the right resource or person. Be human-like, warm, but professional.`;

  return prompt;
}

module.exports = { generateAgentPrompt };
