import { ExtractedFields, TranscriptInput } from '../types.js';
import {
  extractCompanyName,
  extractBusinessHours,
  extractOfficeAddress,
  extractServicesSupported,
  extractEmergencyDefinition,
  extractEmergencyRoutingRules,
  extractNonEmergencyRoutingRules,
  extractCallTransferRules,
  extractIntegrationConstraints,
  generateOfficeHoursFlowSummary,
  generateAfterHoursFlowSummary,
} from '../extractors/index.js';
import { normalizeText } from './text-normalizer.js';

/**
 * Main extraction orchestrator
 * Runs all field extractors on normalized text
 */
export async function extractAllFields(
  transcript: TranscriptInput
): Promise<ExtractedFields> {
  console.log(`[Extractor] Processing: ${transcript.filename}`);

  // Normalize text once for reuse
  const normalizedText = normalizeText(transcript.content);

  // Run all extractors
  const companyName = extractCompanyName(transcript.content);
  const businessHours = extractBusinessHours(transcript.content);
  const officeAddress = extractOfficeAddress(transcript.content);
  const servicesSupported = extractServicesSupported(transcript.content);
  const emergencyDefinition = extractEmergencyDefinition(transcript.content);
  const emergencyRoutingRules =
    extractEmergencyRoutingRules(transcript.content);
  const nonEmergencyRoutingRules = extractNonEmergencyRoutingRules(
    transcript.content
  );
  const callTransferRules = extractCallTransferRules(transcript.content);
  const integrationConstraints = extractIntegrationConstraints(
    transcript.content
  );

  // Generate summaries
  const officeHoursFlowSummary = generateOfficeHoursFlowSummary(
    businessHours,
    nonEmergencyRoutingRules,
    emergencyRoutingRules
  );
  const afterHoursFlowSummary = generateAfterHoursFlowSummary(
    transcript.content
  );

  const extracted: ExtractedFields = {
    company_name: companyName,
    business_hours: businessHours,
    office_address: officeAddress,
    services_supported: servicesSupported,
    emergency_definition: emergencyDefinition,
    emergency_routing_rules: emergencyRoutingRules,
    non_emergency_routing_rules: nonEmergencyRoutingRules,
    call_transfer_rules: callTransferRules,
    integration_constraints: integrationConstraints,
    office_hours_flow_summary: officeHoursFlowSummary,
    after_hours_flow_summary: afterHoursFlowSummary,
  };

  // Log extraction summary
  console.log(
    `[Extractor] Extracted ${companyName ? 1 : 0} company, ${
      businessHours ? 1 : 0
    } business hours, ${servicesSupported.length} services, ${
      emergencyRoutingRules.length
    } emergency routes`
  );

  return extracted;
}
