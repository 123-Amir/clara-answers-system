/**
 * Core data types for the extraction engine
 */

export interface TranscriptInput {
  filename: string;
  content: string;
}

export interface BusinessHours {
  days: string;
  start_time: string;
  end_time: string;
}

export interface OfficeAddress {
  street: string;
  city: string;
  state: string;
  zip: string;
}

export interface RoutingRule {
  condition: string;
  destination: string;
  notes?: string;
}

export interface CallTransferRule {
  destination: string;
  condition: string;
}

export interface ExtractedFields {
  company_name: string | null;
  business_hours: BusinessHours | null;
  office_address: OfficeAddress | null;
  services_supported: string[];
  emergency_definition: string[];
  emergency_routing_rules: RoutingRule[];
  non_emergency_routing_rules: RoutingRule[];
  call_transfer_rules: CallTransferRule[];
  integration_constraints: string[];
  office_hours_flow_summary: string | null;
  after_hours_flow_summary: string | null;
}

export interface AccountMemo {
  account_id: string;
  company_name: string | null;
  business_hours: BusinessHours | null;
  office_address: OfficeAddress | null;
  services_supported: string[];
  emergency_definition: string[];
  emergency_routing_rules: RoutingRule[];
  non_emergency_routing_rules: RoutingRule[];
  call_transfer_rules: CallTransferRule[];
  integration_constraints: string[];
  office_hours_flow_summary: string | null;
  after_hours_flow_summary: string | null;
  questions_or_unknowns: string[];
  extraction_metadata: {
    source_transcript: string;
    extracted_at: string;
    version: string;
  };
}

export interface ProcessingResult {
  success: boolean;
  accountId: string;
  outputPath: string;
  fieldsExtracted: number;
  unknownsCount: number;
  error?: string;
}
