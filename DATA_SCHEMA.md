# Clara Answers - Data Schema Documentation

## 1. Account Memo Schema

### Structure
```json
{
  "account_id": "string",
  "company_name": "string",
  "business_hours": "object",
  "office_address": "object",
  "services_supported": "array",
  "emergency_definition": "object",
  "emergency_routing_rules": "object",
  "non_emergency_routing_rules": "object",
  "call_transfer_rules": "array",
  "integration_constraints": "array",
  "after_hours_flow_summary": "object",
  "office_hours_flow_summary": "object",
  "questions_or_unknowns": "array",
  "notes": "string"
}
```

### Complete Field Definitions

#### 1. account_id
- **Type:** string
- **Required:** YES
- **Format:** "ACCT-XXX" where XXX is numeric or alphanumeric
- **Example:** "ACCT-001", "ACCT-DENTAL-001"
- **Rules:**
  - Unique identifier for company
  - Must be extracted from transcript or generated
  - Used as folder name in /outputs/accounts/
  - No special characters except hyphen

#### 2. company_name
- **Type:** string
- **Required:** YES
- **Max length:** 200 characters
- **Example:** "Bright Dental Practice", "Springfield Emergency Services"
- **Rules:**
  - Full legal company name
  - If multiple names mentioned, use primary
  - Flag if ambiguous

#### 3. business_hours
- **Type:** object
- **Required:** YES
- **Structure:**
  ```json
  {
    "monday": "HH:MM-HH:MM" | null,
    "tuesday": "HH:MM-HH:MM" | null,
    "wednesday": "HH:MM-HH:MM" | null,
    "thursday": "HH:MM-HH:MM" | null,
    "friday": "HH:MM-HH:MM" | null,
    "saturday": "HH:MM-HH:MM" | null,
    "sunday": "HH:MM-HH:MM" | null,
    "timezone": "string" (IANA timezone),
    "notes": "string" (lunch breaks, etc.)
  }
  ```
- **Example:**
  ```json
  {
    "monday": "09:00-17:00",
    "tuesday": "09:00-17:00",
    "wednesday": "09:00-17:00",
    "thursday": "09:00-17:00",
    "friday": "09:00-17:00",
    "saturday": null,
    "sunday": null,
    "timezone": "America/Chicago",
    "notes": "Closed 12:00-13:00 daily for lunch"
  }
  ```
- **Rules:**
  - Use 24-hour format
  - All fields must be consistent with timezone
  - null for days not operating
  - Timezone from IANA database

#### 4. office_address
- **Type:** object
- **Required:** YES (but may be partially unknown)
- **Structure:**
  ```json
  {
    "street_address": "string",
    "city": "string",
    "state": "string" (2-letter code),
    "zip_code": "string",
    "country": "string" (default: "USA"),
    "full_address": "string" (concatenated for reference),
    "confidence": "number" (0.0 - 1.0)
  }
  ```
- **Example:**
  ```json
  {
    "street_address": "123 Main Street, Suite 100",
    "city": "Springfield",
    "state": "IL",
    "zip_code": "62701",
    "country": "USA",
    "full_address": "123 Main Street, Suite 100, Springfield, IL 62701, USA",
    "confidence": 0.95
  }
  ```
- **Rules:**
  - State must be valid US state abbreviation
  - Zip code format validation
  - Confidence score required
  - If partial (missing street), still include in questions_or_unknowns

#### 5. services_supported
- **Type:** array of objects
- **Required:** YES (but may be empty array if unknown)
- **Structure per item:**
  ```json
  {
    "service_name": "string",
    "description": "string" (optional),
    "hours_available": "standard" | "extended" | "24/7" | "custom",
    "custom_hours": "object" (only if hours_available="custom"),
    "requires_scheduling": "boolean",
    "notes": "string" (optional)
  }
  ```
- **Example:**
  ```json
  [
    {
      "service_name": "New Patient Exam",
      "description": "Initial consultation and examination",
      "hours_available": "standard",
      "requires_scheduling": true,
      "notes": "Recommended first appointment"
    },
    {
      "service_name": "Emergency Dental Care",
      "description": "Urgent pain relief",
      "hours_available": "24/7",
      "requires_scheduling": false,
      "notes": "Available after hours via emergency line"
    }
  ]
  ```
- **Rules:**
  - Minimum 1 service (or flag as unknown)
  - Service names should be standardized if possible
  - `requires_scheduling` boolean required
  - custom_hours follow business_hours object structure

#### 6. emergency_definition
- **Type:** object
- **Required:** YES (but may be partially unknown)
- **Structure:**
  ```json
  {
    "definition": "string" (narrative definition),
    "severity_criteria": {
      "critical": ["string", ...],
      "high": ["string", ...],
      "medium": ["string", ...],
      "low": ["string", ...]
    },
    "examples": ["string", ...],
    "contact_method": "string" (phone, system, etc.),
    "escalation_path": "string",
    "confidence": "number" (0.0 - 1.0)
  }
  ```
- **Example:**
  ```json
  {
    "definition": "Any condition causing severe pain, trauma, or immediate risk to health",
    "severity_criteria": {
      "critical": [
        "Jaw fracture",
        "Severe facial trauma",
        "Uncontrolled bleeding"
      ],
      "high": [
        "Severe tooth pain unrelieved by OTC medication",
        "Abscessed tooth",
        "Tooth knocked out"
      ],
      "medium": [
        "Temporary crown loss",
        "Broken crown",
        "Minor swelling"
      ],
      "low": [
        "Routine follow-up",
        "General inquiry",
        "Scheduling request"
      ]
    },
    "examples": [
      "Patient with severe pain after hours",
      "Emergency protocol triaged immediately"
    ],
    "contact_method": "Direct phone call to on-call doctor",
    "escalation_path": "Doctor → Hospital if severe",
    "confidence": 0.87
  }
  ```
- **Rules:**
  - Four severity levels always present (critical → low)
  - Each level is array of criteria strings
  - Examples should be realistic scenarios
  - Confidence score reflects certainty of extraction

#### 7. emergency_routing_rules
- **Type:** object
- **Required:** YES
- **Structure:**
  ```json
  {
    "trigger_conditions": ["string", ...],
    "primary_destination": {
      "type": "phone" | "system" | "person" | "other",
      "value": "string" (phone number, name, or description),
      "instructions": "string" (what to do)
    },
    "secondary_destination": {
      "type": "string",
      "value": "string",
      "instructions": "string"
    },
    "priority_level": "number" (1-10, 1=highest),
    "hold_music": "boolean",
    "callback_expected": "boolean",
    "callback_timeframe": "string" (e.g., "immediately", "within 15 mins"),
    "notes": "string"
  }
  ```
- **Example:**
  ```json
  {
    "trigger_conditions": [
      "severity >= high",
      "outside business hours",
      "patient reports severe pain"
    ],
    "primary_destination": {
      "type": "phone",
      "value": "+1-555-1234 (Dr. Smith Mobile)",
      "instructions": "Press 1 to reach on-call doctor immediately"
    },
    "secondary_destination": {
      "type": "phone",
      "value": "+1-555-5678 (Nurse Hotline)",
      "instructions": "Press 2 for triage nurse"
    },
    "priority_level": 1,
    "hold_music": false,
    "callback_expected": true,
    "callback_timeframe": "within 15 minutes",
    "notes": "Always attempt doctor first before nurse"
  }
  ```
- **Rules:**
  - At least one destination required
  - Priority 1 = highest urgency
  - Phone numbers must be E.164 format if possible
  - Trigger conditions must be clear

#### 8. non_emergency_routing_rules
- **Type:** object
- **Required:** YES
- **Structure:**
  ```json
  {
    "trigger_conditions": ["string", ...],
    "destinations": [
      {
        "type": "phone" | "system" | "department" | "other",
        "value": "string",
        "description": "string",
        "hours_available": "object" (matches business_hours format),
        "priority": "number"
      }
    ],
    "default_destination": {
      "type": "string",
      "value": "string",
      "instructions": "string"
    },
    "instructions": "string",
    "notes": "string"
  }
  ```
- **Example:**
  ```json
  {
    "trigger_conditions": [
      "severity < high",
      "during business hours",
      "routine inquiry or scheduling"
    ],
    "destinations": [
      {
        "type": "system",
        "value": "Scheduling_System_X",
        "description": "Appointment booking",
        "hours_available": {
          "monday": "09:00-17:00",
          "tuesday": "09:00-17:00"
        },
        "priority": 1
      },
      {
        "type": "department",
        "value": "Front Desk",
        "description": "General inquiries",
        "hours_available": null,
        "priority": 2
      }
    ],
    "default_destination": {
      "type": "system",
      "value": "Voicemail",
      "instructions": "Leave message with name, phone, and reason for call"
    },
    "instructions": "Try appointment system first, route to front desk if system unavailable",
    "notes": "During peak hours (10-12am, 2-4pm), system may be slower"
  }
  ```
- **Rules:**
  - Must have at least one destination
  - Must have default_destination
  - Priorities determine fallback order

#### 9. call_transfer_rules
- **Type:** array of objects
- **Required:** YES (but may be empty array if none specified)
- **Structure per item:**
  ```json
  {
    "trigger_keyword": "string" (what prompts transfer),
    "trigger_pattern": "string" (regex pattern if complex),
    "destination": "string",
    "destination_type": "phone" | "department" | "system" | "person",
    "priority": "number",
    "instructions": "string",
    "conditions": ["string", ...] (when this rule applies),
    "notes": "string"
  }
  ```
- **Example:**
  ```json
  [
    {
      "trigger_keyword": "billing",
      "trigger_pattern": "bill|invoice|payment|fee",
      "destination": "Billing Department",
      "destination_type": "department",
      "priority": 2,
      "instructions": "Transfer to billing department during business hours, otherwise collect number for callback",
      "conditions": ["billing_dept_available"],
      "notes": "Collect full patient details before transfer"
    },
    {
      "trigger_keyword": "insurance",
      "trigger_pattern": "insurance|coverage|claim",
      "destination": "+1-555-7890 (Insurance Coordinator)",
      "destination_type": "phone",
      "priority": 2,
      "instructions": "Direct phone transfer",
      "conditions": [],
      "notes": null
    }
  ]
  ```
- **Rules:**
  - Multiple rules possible
  - Trigger keywords should be case-insensitive in config
  - Regex patterns optional
  - Priority determines order if multiple matches

#### 10. integration_constraints
- **Type:** array of objects
- **Required:** YES (but may be empty array if none)
- **Structure per item:**
  ```json
  {
    "system_name": "string",
    "type": "crm" | "ehr" | "appointment" | "payment" | "other",
    "api_available": "boolean",
    "api_documentation": "string" (URL if available),
    "authentication": "string" (API key, OAuth, etc.),
    "required_for": "string" (what functionality depends on this),
    "compliance_requirements": ["string", ...],
    "notes": "string"
  }
  ```
- **Example:**
  ```json
  [
    {
      "system_name": "Practice Management System (DentiVibe)",
      "type": "crm",
      "api_available": true,
      "api_documentation": "https://denti.com/api/docs",
      "authentication": "OAuth2 with API key",
      "required_for": "Patient lookup, appointment booking, record access",
      "compliance_requirements": ["HIPAA", "HL7"],
      "notes": "Uses HIPAA-compliant encrypted connection"
    },
    {
      "system_name": "Patient Portal",
      "type": "crm",
      "api_available": false,
      "authentication": "SSO integration",
      "required_for": "Patient self-service",
      "compliance_requirements": ["HIPAA"],
      "notes": "Can only be linked via SSO, no direct API"
    }
  ]
  ```
- **Rules:**
  - All systems mentioned must be listed
  - Compliance requirements are mandatory if handling sensitive data
  - API docs URL optional but preferred

#### 11. after_hours_flow_summary
- **Type:** object
- **Required:** YES
- **Structure:**
  ```json
  {
    "greeting_message": "string",
    "status_message": "string" (e.g., "We are currently closed"),
    "routing_destination": "string",
    "routing_type": "voicemail" | "transfer" | "callback" | "other",
    "voicemail_instructions": "string" (if voicemail),
    "callback_timeframe": "string" (e.g., "next business day", "within 24 hours"),
    "callback_phone": "string" (if applicable),
    "emergency_override": "boolean" (can caller reach emergency?),
    "emergency_number": "string" (if override=true),
    "notes": "string"
  }
  ```
- **Example:**
  ```json
  {
    "greeting_message": "Thank you for calling Bright Dental Practice",
    "status_message": "We are currently closed. Our office hours are 9 AM to 5 PM, Monday through Friday",
    "routing_destination": "Voicemail",
    "routing_type": "voicemail",
    "voicemail_instructions": "Please leave your name, phone number, and reason for your call. We will return your call as soon as possible during business hours",
    "callback_timeframe": "next business day",
    "callback_phone": null,
    "emergency_override": true,
    "emergency_number": "+1-555-1234 (Dr. Smith Mobile)",
    "notes": "Emergency calls automatically routed to on-call doctor"
  }
  ```
- **Rules:**
  - Greeting should be welcoming
  - Status message should be clear
  - Voicemail instructions should be specific
  - Emergency override should match emergency_routing_rules

#### 12. office_hours_flow_summary
- **Type:** object
- **Required:** YES
- **Structure:**
  ```json
  {
    "greeting_message": "string",
    "main_menu": "string" (greeting + options),
    "routing_options": [
      {
        "option_number": "1" | "2" | "3",
        "description": "string",
        "destination": "string",
        "type": "system" | "phone" | "department"
      }
    ],
    "default_routing": "string",
    "hold_music": "boolean",
    "hold_timeout_seconds": "number" (before returning to menu),
    "notes": "string"
  }
  ```
- **Example:**
  ```json
  {
    "greeting_message": "Thank you for calling Bright Dental Practice. Please listen to our menu options",
    "main_menu": "Press 1 for appointment scheduling, press 2 for existing patient inquiries, press 3 for emergency, or hold for front desk",
    "routing_options": [
      {
        "option_number": "1",
        "description": "Schedule new appointment",
        "destination": "Scheduling_System",
        "type": "system"
      },
      {
        "option_number": "2",
        "description": "Existing patient questions",
        "destination": "Front Desk",
        "type": "department"
      },
      {
        "option_number": "3",
        "description": "Dental emergency",
        "destination": "+1-555-1234",
        "type": "phone"
      }
    ],
    "default_routing": "Front Desk",
    "hold_music": true,
    "hold_timeout_seconds": 30,
    "notes": "Menu repeats if no option selected after 30 seconds"
  }
  ```
- **Rules:**
  - Options should be numbered 0-9
  - Each option must have clear description
  - Default routing required
  - Hold timeout reasonable (30-60 seconds typical)

#### 13. questions_or_unknowns
- **Type:** array of objects
- **Required:** YES (may be empty array if all info captured)
- **Structure per item:**
  ```json
  {
    "field_name": "string",
    "reason": "string" (why unknown),
    "severity": "critical" | "high" | "medium" | "low",
    "context": "string" (any context from transcript),
    "suggested_question": "string" (what to ask client)
  }
  ```
- **Example:**
  ```json
  [
    {
      "field_name": "call_transfer_rules",
      "reason": "Not mentioned in demo call transcript",
      "severity": "high",
      "context": "Client focused on emergency routing, did not discuss routine transfers",
      "suggested_question": "Do you want to transfer calls to specific departments (billing, insurance, records)? If so, what are the trigger keywords?"
    },
    {
      "field_name": "integration_constraints",
      "reason": "Client mentioned 'we use a system' but never specified name",
      "severity": "high",
      "context": "Quote: 'We use a practice management system for appointments'",
      "suggested_question": "What is the name of your practice management system? Do you have API documentation available?"
    }
  ]
  ```
- **Rules:**
  - No missing info should be silently ignored
  - Severity: critical = blocks deployment, high = important, medium = nice to have, low = optional
  - Suggested questions help with follow-up calls
  - All unknowns flagged during extraction should be here

#### 14. notes
- **Type:** string
- **Required:** NO
- **Max length:** 2000 characters
- **Example:** "Client is very particular about emergency protocol. Emphasized multiple times that severity definition must be strictly followed. Prefers to handle calls during hours only, limited emergency support."
- **Rules:**
  - Free-form additional context
  - Observations from call
  - Client preferences
  - Anything not fitting other fields

---

## 2. Retell Agent Spec Schema

### Structure
```json
{
  "agent_name": "string",
  "voice_style": "string",
  "system_prompt": "string",
  "business_hours": "object",
  "timezone": "string",
  "emergency_routing": "object",
  "call_transfer_protocol": "object",
  "fallback_protocol": "string",
  "version": "string"
}
```

### Complete Field Definitions

#### 1. agent_name
- **Type:** string
- **Required:** YES
- **Format:** lowercase with underscores, no spaces
- **Example:** "bright_dental_agent", "emergency_services_ai"
- **Rules:**
  - Derived from company_name
  - Must be unique per account
  - Safe for API/filename usage
  - Max 100 characters

#### 2. voice_style
- **Type:** string
- **Required:** YES
- **Allowed values:**
  - "professional_formal"
  - "professional_friendly"
  - "warm_empathetic"
  - "urgent_decisive"
  - "technical_informative"
  - "custom: [description]"
- **Example:** "professional_friendly", "warm_empathetic"
- **Rules:**
  - Inferred from business context
  - Should match company tone
  - Affects agent personality in responses

#### 3. system_prompt
- **Type:** string
- **Required:** YES
- **Suggested length:** 300-1000 characters
- **Example:**
  ```
  You are a helpful AI assistant for Bright Dental Practice. Your role is to help patients:
  - Schedule appointments during business hours (9 AM - 5 PM, Monday - Friday, Central Time)
  - Understand our services (exams, cleanings, emergencies)
  - Reach emergency care if needed (outside hours)
  
  During business hours, route non-emergency calls to our scheduling system.
  For emergencies, immediately transfer to our on-call doctor at 555-1234.
  
  Be professional, empathetic, and efficient. Always confirm patient needs before transferring.
  ```
- **Rules:**
  - Generated from extracted data
  - Should include: company name, services, hours, routing logic
  - Clear instructions for different scenarios
  - Professional tone appropriate to business

#### 4. business_hours
- **Type:** object (same as account_memo.business_hours)
- **Required:** YES
- **Same structure and rules as in Account Memo**

#### 5. timezone
- **Type:** string
- **Required:** YES
- **Format:** IANA timezone database format
- **Example:** "America/Chicago", "America/New_York", "Europe/London"
- **Rules:**
  - Must be valid IANA timezone
  - Used by Retell for time-based routing
  - Should match business_hours timezone

#### 6. emergency_routing
- **Type:** object
- **Required:** YES
- **Structure:**
  ```json
  {
    "enabled": "boolean",
    "detection_method": "keyword" | "caller_input" | "rules_based" | "hybrid",
    "keywords": ["string", ...],
    "destination": "string",
    "destination_type": "phone" | "transfer" | "system",
    "priority_level": "number",
    "timeout_seconds": "number",
    "confirmation_required": "boolean",
    "confirmation_message": "string"
  }
  ```
- **Example:**
  ```json
  {
    "enabled": true,
    "detection_method": "hybrid",
    "keywords": ["emergency", "severe pain", "trauma", "bleeding", "urgent"],
    "destination": "+1-555-1234",
    "destination_type": "phone",
    "priority_level": 1,
    "timeout_seconds": 5,
    "confirmation_required": true,
    "confirmation_message": "I'm connecting you to our on-call doctor immediately for emergency care"
  }
  ```
- **Rules:**
  - Keywords should match emergency_definition severity criteria
  - Destination must match emergency_routing_rules
  - Timeout reasonable (5-30 seconds typical)
  - Confirmation reassures caller

#### 7. call_transfer_protocol
- **Type:** object
- **Required:** YES
- **Structure:**
  ```json
  {
    "enabled": "boolean",
    "transfer_methods": [
      {
        "trigger_keywords": ["string", ...],
        "destination": "string",
        "destination_type": "phone" | "system" | "department",
        "pre_transfer_message": "string",
        "transfer_timeout_seconds": "number",
        "priority": "number"
      }
    ],
    "default_transfer_destination": "string",
    "collect_info_before_transfer": "boolean",
    "info_to_collect": ["string", ...],
    "fallback_behavior": "voicemail" | "callback" | "menu"
  }
  ```
- **Example:**
  ```json
  {
    "enabled": true,
    "transfer_methods": [
      {
        "trigger_keywords": ["billing", "payment", "invoice", "fee"],
        "destination": "Billing Department",
        "destination_type": "department",
        "pre_transfer_message": "I'm connecting you to our billing department. They can answer all payment questions.",
        "transfer_timeout_seconds": 10,
        "priority": 2
      },
      {
        "trigger_keywords": ["insurance", "coverage", "claim"],
        "destination": "Insurance Specialist",
        "destination_type": "department",
        "pre_transfer_message": "Let me connect you with our insurance specialist.",
        "transfer_timeout_seconds": 10,
        "priority": 2
      }
    ],
    "default_transfer_destination": "Front Desk",
    "collect_info_before_transfer": true,
    "info_to_collect": ["name", "phone_number", "reason_for_call"],
    "fallback_behavior": "voicemail"
  }
  ```
- **Rules:**
  - Keywords from call_transfer_rules
  - Destinations should be routing-ready
  - Collect info improves handoff quality
  - Fallback essential for unavailable departments

#### 8. fallback_protocol
- **Type:** string
- **Required:** YES
- **Allowed values:**
  - "voicemail" (default)
  - "callback"
  - "menu"
  - "end_call_with_message"
  - "transfer_to_default"
- **Example:** "voicemail"
- **Rules:**
  - Used when primary routing fails
  - Voicemail most common
  - Callback requires contact collection first
  - Should match after_hours_flow behavior

#### 9. version
- **Type:** string
- **Required:** YES
- **Format:** "N.0" (e.g., "1.0", "2.0", "3.0")
- **Rules:**
  - Incremented with each update
  - Matches account version number
  - Used for Retell version tracking

---

## 3. Changelog Schema

### Structure
```markdown
# Changelog: {account_id} (v{old_version} → v{new_version})

## Summary
- Date: {ISO timestamp}
- Previous version: {old_version}
- New version: {new_version}
- Total changes: {count}
- Fields changed: {count}

## Added
{list of newly populated fields}

## Modified
{list of changed fields with old→new values}

## Clarified
{list of unknowns that are now known}

## Removed
{list of fields that were cleared, if any}

## Details
[Detailed breakdown of each change]

## Metadata
- Source transcript: {filename}
- Call type: {demo|onboarding}
- Processing timestamp: {ISO timestamp}
- Extracted confidence: {average_score}

```

### Example Changelog
```markdown
# Changelog: ACCT-001 (v1 → v2)

## Summary
- Date: 2024-03-06T11:15:00Z
- Previous version: 1
- New version: 2
- Total changes: 6
- Fields changed: 5

## Added
- **call_transfer_rules**: 3 transfer rules added
  - Billing department trigger
  - Insurance inquiry trigger
  - Records request trigger

## Modified
- **business_hours**: Extended Friday hours
  - Friday: 09:00-17:00 → 09:00-18:00
  - Note: Extended hours for patient convenience

- **services_supported**: Added 2 new services
  - Teeth Whitening (new)
  - Implant Consultation (new)

- **emergency_definition**: Refined severity criteria
  - Added "Lip/tongue swelling" to critical
  - Clarified pain threshold (8/10 vs vague "severe")

- **integration_constraints**: Updated system info
  - Practice Management System: Added API version (v3.2)
  - Added Patient Portal integration note

## Clarified
- **questions_or_unknowns**: Resolved 1 item
  - call_transfer_rules: Now fully specified

## Details

### call_transfer_rules (NEW)
Onboarding call revealed specific routing needs not mentioned in demo:
- Patients asking about bills → Billing (priority 2)
- Insurance questions → Insurance Coordinator (priority 2)
- Record requests → Records Department (priority 3)

### business_hours (MODIFIED)
Client clarified they extended Friday hours for patient accommodation.
No change to other days or timezone (America/Chicago confirmed).

### services_supported (MODIFIED)
Added services client mentioned offering but not in initial demo:
- Teeth Whitening: standard hours, requires scheduling
- Implant Consultation: standard hours, requires scheduling

### emergency_definition (MODIFIED)
Onboarding provided more precise definition:
- Critical: "Severe facial trauma, jaw fracture, uncontrolled bleeding, or lip/tongue swelling"
- High: "Pain 8/10 or higher, tooth knocked out, abscess"
- Medium: "Pain 5-7/10, temporary crown loss"
- Low: "Routine follow-up, general inquiries"

### integration_constraints (MODIFIED)
Clarified their practice management system:
- System: DentiVibe v3.2
- API: Available with OAuth2
- Added Patient Portal: Patients can book via self-service

## Metadata
- Source transcript: onboard_call_1.txt
- Call type: onboarding
- Processing timestamp: 2024-03-06T11:15:00Z
- Extracted confidence: 0.91 (improved from v1's 0.88)
- Manual review recommended: YES (new systems mentioned)
```

---

## 4. Metadata File Schema (_metadata.json)

### Structure
```json
{
  "account_id": "string",
  "version": "number",
  "created_at": "ISO 8601 timestamp",
  "source_transcript": "string",
  "call_type": "demo" | "onboarding",
  "extraction_method": "rule_based" | "llm" | "hybrid",
  "extraction_confidence": "number (0.0-1.0)",
  "parent_version": "number | null",
  "fields_with_unknowns": ["string", ...],
  "processing_duration_ms": "number",
  "changes": {
    "added": ["string", ...],
    "modified": ["string", ...],
    "removed": ["string", ...]
  }
}
```

### Example
```json
{
  "account_id": "ACCT-001",
  "version": 2,
  "created_at": "2024-03-06T11:15:00Z",
  "source_transcript": "onboard_call_1.txt",
  "call_type": "onboarding",
  "extraction_method": "rule_based",
  "extraction_confidence": 0.91,
  "parent_version": 1,
  "fields_with_unknowns": [],
  "processing_duration_ms": 2340,
  "changes": {
    "added": [
      "call_transfer_rules"
    ],
    "modified": [
      "business_hours",
      "services_supported",
      "emergency_definition",
      "integration_constraints"
    ],
    "removed": []
  }
}
```

---

## 5. Validation Rules Summary

### Critical Validations
- [ ] account_id: matches pattern ACCT-XXX
- [ ] company_name: non-empty string
- [ ] All required fields present (no null in "Required: YES" fields)
- [ ] business_hours: at least one day defined
- [ ] services_supported: at least one service or flag as unknown
- [ ] version: format N.0

### Type Validations
- [ ] Timestamps: Valid ISO 8601 format
- [ ] Timezones: Valid IANA timezone
- [ ] Phone numbers: Valid E.164 format (if included)
- [ ] Confidence scores: 0.0 ≤ score ≤ 1.0
- [ ] Priority numbers: 1-10 range

### Semantic Validations
- [ ] business_hours timezone matches office_address state
- [ ] emergency_routing aligns with emergency_definition
- [ ] call_transfer_rules don't conflict with emergency routing
- [ ] All integration systems have compliance requirements if needed
- [ ] questions_or_unknowns items appear nowhere else in data

### No Hallucination Rule
- [ ] Unknown information MUST go in questions_or_unknowns
- [ ] No invented phone numbers, addresses, or services
- [ ] No assumptions about capabilities not mentioned
- [ ] Flag confidence < 0.7 for manual review
