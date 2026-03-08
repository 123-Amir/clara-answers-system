# Clara Answers - Detailed Workflow Document

## 1. End-to-End Workflow Overview

This document describes the detailed workflow from transcript input through versioned output generation.

---

## 2. Pipeline Workflow

### Phase 1: Initialization

```
┌─────────────────────────────────────────────────┐
│ 1. SYSTEM SETUP                                 │
├─────────────────────────────────────────────────┤
│                                                 │
│ ✓ Load configuration (config/system_config.json) │
│ ✓ Load extraction rules (config/extraction_rules.json) │
│ ✓ Load schemas (config/schema_definitions.json) │
│ ✓ Initialize extraction module                  │
│ ✓ Initialize transformation module              │
│ ✓ Initialize versioning module                  │
│ ✓ Initialize storage module                     │
│ ✓ Load/create pipeline tracker                  │
│                                                 │
│ STATE: System ready for processing              │
└─────────────────────────────────────────────────┘
```

### Phase 2: Transcript Scanning

```
┌─────────────────────────────────────────────────┐
│ 2. DISCOVER INPUT TRANSCRIPTS                   │
├─────────────────────────────────────────────────┤
│                                                 │
│ ✓ Scan /data/transcripts/demo/ → 5 files       │
│ ✓ Scan /data/transcripts/onboarding/ → 5 files │
│ ✓ Build file list with metadata:                │
│   - File path                                   │
│   - Filename                                    │
│   - Type (demo or onboarding)                   │
│   - File size                                   │
│   - Modification time                           │
│                                                 │
│ STATE: 10 transcripts identified and queued    │
└─────────────────────────────────────────────────┘
```

### Phase 3: Batch Processing Loop

```
┌──────────────────────────────────────────────────────────────┐
│ 3. MAIN PROCESSING LOOP (for each of 10 transcripts)         │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  FOR transcript_1 TO transcript_10:                          │
│  {                                                           │
│      EXECUTE: Transcript Processing Workflow (see below)     │
│      UPDATE: pipeline_tracker.json                           │
│      CATCH: errors → mark status="error", continue           │
│  }                                                           │
│                                                              │
│ STATE: All transcripts processed (complete or errored)       │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Transcript Processing Workflow (Detailed)

### Step 1: Pre-Processing

```
INPUT: transcript_file.txt

┌─────────────────────────────────────────────────┐
│ A. READ TRANSCRIPT                              │
├─────────────────────────────────────────────────┤
│                                                 │
│ ✓ Read file from disk                          │
│ ✓ Detect encoding (UTF-8, ASCII, etc.)         │
│ ✓ Validate file is not empty                   │
│ ✓ Store raw content in memory                  │
│ ✓ Note: File size, read timestamp              │
│                                                 │
│ OUTPUT: raw_transcript (string)                 │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ B. NORMALIZE TEXT                               │
├─────────────────────────────────────────────────┤
│                                                 │
│ ✓ Remove extra whitespace                      │
│ ✓ Standardize line breaks                      │
│ ✓ Convert to lowercase for matching            │
│ ✓ Preserve original for reference              │
│ ✓ Remove special formatting chars              │
│                                                 │
│ OUTPUT: normalized_transcript (string)          │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ C. PARSE TRANSCRIPT STRUCTURE                   │
├─────────────────────────────────────────────────┤
│                                                 │
│ Identify sections by detecting patterns:        │
│                                                 │
│ [HEADER]                                        │
│   account_id, date, agent_name                 │
│                                                 │
│ [CONVERSATION] (main content)                   │
│   Speaker: Agent / Customer alternating        │
│                                                 │
│ [FOOTER]                                        │
│   Duration, call_id, recording_link            │
│                                                 │
│ OUTPUT: transcript_structure = {                │
│   header: {...},                                │
│   conversation: [{speaker, text}, ...],         │
│   footer: {...}                                 │
│ }                                               │
└─────────────────────────────────────────────────┘
```

### Step 2: Extraction

```
INPUT: transcript_structure, normalized_transcript

┌─────────────────────────────────────────────────┐
│ D. EXTRACT ACCOUNT IDENTIFIER                   │
├─────────────────────────────────────────────────┤
│                                                 │
│ Search patterns in order of priority:          │
│                                                 │
│ 1. Header field: "Account ID: ACCT-001"       │
│ 2. Footer field: "account=ACCT-001"           │
│ 3. Company name match: lookup against known    │
│    account mappings                            │
│                                                 │
│ Fallback: Generate placeholder "NEW-<random>"  │
│           Flag for manual review                │
│                                                 │
│ OUTPUT: account_id (string)                     │
│ CONFIDENCE: high/medium/low                     │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ E. EXTRACT COMPANY INFORMATION                  │
├─────────────────────────────────────────────────┤
│                                                 │
│ Pattern: "company name is X" / "we are X"      │
│ Also search conversation for company refs      │
│                                                 │
│ Extract:                                        │
│   - company_name (string)                      │
│   - company_type (e.g., "dental practice")    │
│   - industry (e.g., "healthcare")              │
│   - number_of_locations (int, if mentioned)   │
│                                                 │
│ Flag if multiple companies mentioned            │
│                                                 │
│ OUTPUT: company_info = {                        │
│   company_name: "Bright Dental",                │
│   company_type: "dental practice",              │
│   industry: "healthcare",                       │
│   confidence: 0.95                              │
│ }                                               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ F. EXTRACT BUSINESS HOURS                       │
├─────────────────────────────────────────────────┤
│                                                 │
│ Search for patterns:                            │
│   - "open 9am to 5pm Monday through Friday"   │
│   - "9-5 M-F"                                   │
│   - "office hours: 8:30 - 6:00"                │
│                                                 │
│ Parse & normalize to standard format:           │
│   DayOfWeek: HH:MM - HH:MM                     │
│                                                 │
│ Handle special cases:                           │
│   - Weekend hours (if mentioned)                │
│   - Lunch breaks / closed periods               │
│   - Holidays (if mentioned)                     │
│                                                 │
│ OUTPUT: business_hours = {                      │
│   "monday": "09:00-17:00",                      │
│   "tuesday": "09:00-17:00",                     │
│   "wednesday": "09:00-17:00",                   │
│   "thursday": "09:00-17:00",                    │
│   "friday": "09:00-17:00",                      │
│   "saturday": null,                             │
│   "sunday": null,                               │
│   "timezone": "America/New_York" (inferred or  │
│                                    provided),   │
│   "notes": "Closed for lunch 12-1pm"           │
│ }                                               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ G. EXTRACT PHYSICAL ADDRESS                     │
├─────────────────────────────────────────────────┤
│                                                 │
│ Pattern: "located at..." / "address is..."    │
│ Also search conversation for address mentions  │
│                                                 │
│ Components:                                     │
│   - street_address                              │
│   - city                                        │
│   - state                                       │
│   - zip_code                                    │
│   - country (default: USA)                      │
│                                                 │
│ Validation:                                     │
│   - Verify zip code format                      │
│   - Check state abbreviation valid              │
│   - Flag incomplete addresses                   │
│                                                 │
│ OUTPUT: office_address = {                      │
│   street_address: "123 Main St, Suite 100",    │
│   city: "Springfield",                          │
│   state: "IL",                                  │
│   zip_code: "62701",                            │
│   country: "USA",                               │
│   full_address: "123 Main St, Suite 100...",   │
│   confidence: 0.85                              │
│ }                                               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ H. EXTRACT SERVICES                             │
├─────────────────────────────────────────────────┤
│                                                 │
│ Pattern: "we offer X, Y, and Z services"      │
│ Build from context clues throughout            │
│                                                 │
│ For each service mentioned:                     │
│   - service_name                                │
│   - description (optional)                      │
│   - hours_available (standard, specific, or     │
│                      24/7)                      │
│   - requires_scheduling (boolean)               │
│                                                 │
│ OUTPUT: services_supported = [                  │
│   {                                             │
│     "service_name": "New Patient Exam",         │
│     "description": "Initial consultation",      │
│     "hours_available": "standard",              │
│     "requires_scheduling": true                 │
│   },                                            │
│   ...                                           │
│ ]                                               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ I. EXTRACT EMERGENCY DEFINITIONS                │
├─────────────────────────────────────────────────┤
│                                                 │
│ Pattern: "emergency is..." / "urgent means..." │
│                                                 │
│ Extract:                                        │
│   - emergency_definition (string description)   │
│   - severity_criteria (what qualifies)          │
│   - examples (given in call, if any)            │
│   - contact_method (phone, etc.)                │
│                                                 │
│ Categories:                                     │
│   - Critical (life-threatening)                 │
│   - High (urgent, immediate)                    │
│   - Medium (soon, within hours)                 │
│   - Low (can wait, schedule later)              │
│                                                 │
│ OUTPUT: emergency_definition = {                │
│   "definition": "Severe pain, trauma, or...",   │
│   "severity_criteria": {                        │
│     "critical": ["life-threatening", ...],      │
│     "high": ["severe pain", ...],               │
│     "medium": ["moderate issues", ...],         │
│     "low": ["routine follow-up", ...]           │
│   },                                            │
│   "confidence": 0.87                            │
│ }                                               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ J. EXTRACT ROUTING RULES                        │
├─────────────────────────────────────────────────┤
│                                                 │
│ Emergency Routing:                              │
│   Pattern: "emergency calls go to..."          │
│   Extract: destination, priority, conditions    │
│                                                 │
│ Non-Emergency Routing:                          │
│   Pattern: "schedule appointment..." etc.      │
│   Extract: destination, availability, process  │
│                                                 │
│ Call Transfer Rules:                            │
│   Pattern: "if customer asks for..., transfer" │
│   Extract: trigger conditions, destinations    │
│                                                 │
│ OUTPUT: routing_rules = {                       │
│   "emergency_routing": {                        │
│     "destination": "Owner Mobile: 555-1234",    │
│     "priority": 1,                              │
│     "conditions": ["severity==critical"]        │
│   },                                            │
│   "non_emergency_routing": {                    │
│     "destination": "Scheduling system",         │
│     "instructions": "Use system X",             │
│     "priority": 2                               │
│   },                                            │
│   "call_transfer_rules": [                      │
│     {                                           │
│       "trigger": "patient requests billing",    │
│       "destination": "Billing Dept",            │
│       "priority": 2                             │
│     }                                           │
│   ]                                             │
│ }                                               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ K. EXTRACT AFTER-HOURS FLOW                     │
├─────────────────────────────────────────────────┤
│                                                 │
│ Pattern: "after hours, tell them to..." etc.   │
│                                                 │
│ Extract:                                        │
│   - greeting message (what to say)              │
│   - routing destination                        │
│   - voicemail instructions                      │
│   - callback expectations                       │
│                                                 │
│ OUTPUT: after_hours_flow_summary = {            │
│   "greeting": "Thank you for calling...",       │
│   "routing": "voicemail",                       │
│   "voicemail_instructions": "Leave name, #...", │
│   "callback_timeframe": "next business day",    │
│   "emergency_override": true                    │
│ }                                               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ L. EXTRACT INTEGRATION CONSTRAINTS              │
├─────────────────────────────────────────────────┤
│                                                 │
│ Pattern: "we use X system" / "integrate with Y" │
│                                                 │
│ Extract:                                        │
│   - External systems (CRM, EHR, etc.)           │
│   - API integrations needed                     │
│   - Database connections                        │
│   - Security requirements                       │
│   - Compliance (HIPAA, PCI-DSS, etc.)           │
│                                                 │
│ OUTPUT: integration_constraints = [             │
│   {                                             │
│     "system": "Practice Management System X",    │
│     "type": "appointment_booking",              │
│     "api_available": true,                      │
│     "compliance": ["HIPAA"]                     │
│   }                                             │
│ ]                                               │
│                                                 │
│ Notes: If mentioned, extract details            │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ M. BUILD EXTRACTED DATA OBJECT                  │
├─────────────────────────────────────────────────┤
│                                                 │
│ Combine all extractions:                        │
│                                                 │
│ extracted_data = {                              │
│   account_id,                                   │
│   company_info,                                 │
│   business_hours,                               │
│   office_address,                               │
│   services_supported,                           │
│   emergency_definition,                         │
│   emergency_routing_rules,                      │
│   non_emergency_routing_rules,                  │
│   call_transfer_rules,                          │
│   integration_constraints,                      │
│   after_hours_flow_summary,                     │
│   office_hours_flow_summary,                    │
│   confidence_scores: { field: score, ... },     │
│   extraction_method: "rule_based",              │
│   extraction_timestamp,                         │
│   missing_fields: [list of empty fields]        │
│ }                                               │
│                                                 │
│ OUTPUT: extracted_data                          │
└─────────────────────────────────────────────────┘
```

### Step 3: Transformation

```
INPUT: extracted_data

┌─────────────────────────────────────────────────┐
│ N. BUILD ACCOUNT MEMO JSON                      │
├─────────────────────────────────────────────────┤
│                                                 │
│ Map extracted fields → account_memo.json:       │
│                                                 │
│ Field Mapping:                                  │
│   account_id ← extracted.account_id             │
│   company_name ← extracted.company_info.name    │
│   business_hours ← extracted.business_hours     │
│   office_address ← extracted.office_address     │
│   services_supported ← extracted.services_...   │
│   emergency_definition ← extracted.emergency... │
│   emergency_routing_rules ← extracted.emerg...  │
│   non_emergency_routing_rules ← extracted...    │
│   call_transfer_rules ← extracted.call_trans... │
│   integration_constraints ← extracted.integ...  │
│   after_hours_flow_summary ← extracted.after... │
│   office_hours_flow_summary ← extracted.office..│
│   questions_or_unknowns ← [all missing fields]  │
│   notes ← any additional context                │
│                                                 │
│ Validation:                                     │
│   - All 15 required fields present              │
│   - Data types match schema                     │
│   - No null values in required fields           │
│   - Flag missing data as questions_or_unknowns  │
│                                                 │
│ OUTPUT: account_memo = {                        │
│   "account_id": "ACCT-001",                     │
│   "company_name": "Bright Dental",              │
│   ... all 15 fields ...                         │
│   "questions_or_unknowns": [                    │
│     {                                           │
│       "field": "call_transfer_rules",           │
│       "reason": "Not mentioned in transcript"   │
│     }                                           │
│   ],                                            │
│   "notes": "Additional context..."              │
│ }                                               │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ O. BUILD RETELL AGENT CONFIG JSON               │
├─────────────────────────────────────────────────┤
│                                                 │
│ Field Population:                               │
│                                                 │
│   agent_name ← company_name + "_agent"          │
│   voice_style ← inferred from business context  │
│                 (professional, friendly, etc.)  │
│   system_prompt ← generated from:               │
│     - Company info                              │
│     - Services offered                          │
│     - Business hours                            │
│     - Routing rules                             │
│                                                 │
│   business_hours ← extracted.business_hours     │
│   timezone ← extracted from address or hours    │
│   emergency_routing ← extracted rules           │
│   call_transfer_protocol ← extracted rules      │
│   fallback_protocol ← default: voicemail        │
│   version ← "1.0" (for demo calls)              │
│                                                 │
│ System Prompt Generation:                       │
│   "You are a helpful agent for [Company]..."    │
│   "During business hours ([hours]), you..."     │
│   "For emergencies: [routing]..."               │
│   "For routine: [routing]..."                   │
│   "Always [guidelines]..."                      │
│                                                 │
│ OUTPUT: retell_agent_spec = {                   │
│   "agent_name": "bright_dental_agent",          │
│   "voice_style": "professional_and_friendly",   │
│   "system_prompt": "You are...",                │
│   "business_hours": {...},                      │
│   "timezone": "America/Chicago",                │
│   "emergency_routing": {...},                   │
│   "call_transfer_protocol": {...},              │
│   "fallback_protocol": "send to voicemail",     │
│   "version": "1.0"                              │
│ }                                               │
└─────────────────────────────────────────────────┘
```

### Step 4: Versioning & Storage

```
INPUT: account_id, account_memo, retell_agent_spec

┌─────────────────────────────────────────────────┐
│ P. DETERMINE VERSION STRATEGY                   │
├─────────────────────────────────────────────────┤
│                                                 │
│ Check: Does /outputs/accounts/<account_id>/    │
│        already exist?                           │
│                                                 │
│ Path exists?                                    │
│   NO  → Version Strategy: NEW ACCOUNT (v1)      │
│   YES → Version Strategy: UPDATE (v2+)          │
│                                                 │
│ OUTPUT: version_strategy = "new" | "update"     │
│ OUTPUT: target_version = 1 or 2 or 3...         │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ Q. CREATE VERSION v1 (NEW ACCOUNT)              │
├─────────────────────────────────────────────────┤
│                                                 │
│ Applies when: account doesn't exist yet         │
│                                                 │
│ Actions:                                        │
│   ✓ Create folder:                              │
│     /outputs/accounts/<account_id>/v1/          │
│   ✓ Set version in agent spec: version = "1.0"  │
│   ✓ Write account_memo.json                     │
│   ✓ Write retell_agent_spec.json                │
│   ✓ Create _metadata.json:                      │
│     {                                           │
│       "version": 1,                             │
│       "created_at": "2024-03-06T10:30:00Z",     │
│       "source_transcript": "demo_call_1.txt",   │
│       "call_type": "demo",                      │
│       "parent_version": null                    │
│     }                                           │
│   ✓ No changelog (first version)                │
│                                                 │
│ STATE: v1 created and written to disk           │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│ R. CREATE VERSION v2+ (EXISTING ACCOUNT)        │
├─────────────────────────────────────────────────┤
│                                                 │
│ Applies when: account already exists (v1+)     │
│                                                 │
│ Step 1: Load Previous Version                   │
│   ✓ Read latest version folder (v1, v2, etc.) │
│   ✓ Load previous account_memo.json             │
│   ✓ Load previous retell_agent_spec.json        │
│                                                 │
│ Step 2: Deep Comparison                         │
│   ✓ For each field in account_memo:             │
│     - Compare old_value vs new_value            │
│     - If different: categorize as "modified"    │
│     - If old was null, new has value: "added"   │
│     - If old had value, new is null: "removed"  │
│     - Track: field_name, old_val, new_val       │
│                                                 │
│ Step 3: Determine Version Number                │
│   ✓ List existing versions (v1, v2, etc.)       │
│   ✓ Get max version number (N)                  │
│   ✓ Set next_version = N + 1                    │
│                                                 │
│ Step 4: Generate Changelog                      │
│   ✓ Create changelog.md with:                   │
│     - Header: "Changelog ACCT-001 (vN → vN+1)"  │
│     - Added section                             │
│     - Modified section                          │
│     - Clarified section (unknowns now filled)    │
│     - Summary statistics                        │
│                                                 │
│ Step 5: Create New Version Folder               │
│   ✓ Create /outputs/accounts/<id>/v(N+1)/       │
│   ✓ Set version in agent spec: version = "N.0"  │
│   ✓ Write account_memo.json (updated)           │
│   ✓ Write retell_agent_spec.json (updated)      │
│   ✓ Create _metadata.json:                      │
│     {                                           │
│       "version": N+1,                           │
│       "created_at": "2024-03-06T11:15:00Z",     │
│       "source_transcript": "onboard_call_1.txt",│
│       "call_type": "onboarding",                │
│       "parent_version": N,                      │
│       "changes": {                              │
│         "added": [field_names],                 │
│         "modified": [field_names],              │
│         "removed": [field_names]                │
│       }                                         │
│     }                                           │
│   ✓ Write changelog.md                          │
│                                                 │
│ STATE: vN+1 created with full changelog         │
└─────────────────────────────────────────────────┘
```

### Step 5: Tracker Update

```
INPUT: transcript_id, account_id, version_created, status

┌─────────────────────────────────────────────────┐
│ S. UPDATE PIPELINE TRACKER                      │
├─────────────────────────────────────────────────┤
│                                                 │
│ Update /outputs/pipeline_tracker.json:          │
│                                                 │
│ For the current transcript entry:                │
│   ✓ Set status = "complete"                     │
│   ✓ Set version_created = (1 or 2 or 3...)      │
│   ✓ Set processed_timestamp = now()             │
│   ✓ Clear error (if success)                    │
│                                                 │
│ Update summary:                                 │
│   ✓ Increment complete count                    │
│   ✓ Update last_run timestamp                   │
│   ✓ Recalculate unique accounts                 │
│   ✓ Recalculate total versions                  │
│                                                 │
│ OUTPUT: Updated tracker written to disk         │
└─────────────────────────────────────────────────┘
```

---

## 4. Error Handling Workflow

```
IF ERROR OCCURS during processing:

┌─────────────────────────────────────────────────┐
│ ERROR HANDLING                                  │
├─────────────────────────────────────────────────┤
│                                                 │
│ ✓ Catch exception                               │
│ ✓ Log error details:                            │
│   - Error message                               │
│   - Error type/stack trace                      │
│   - Transcript being processed                  │
│   - Stage where error occurred                  │
│ ✓ Update tracker:                               │
│   - status = "error"                            │
│   - error = error_message                       │
│   - error_timestamp = now()                     │
│ ✓ Continue to next transcript                   │
│ ✓ Generate error report at end                  │
│                                                 │
│ NOTE: Errors do NOT stop processing             │
│       All transcripts are processed             │
└─────────────────────────────────────────────────┘

Error Categories:
├─ Read errors (file not found, unreadable)
├─ Extraction errors (parsing fails, data invalid)
├─ Transformation errors (schema mismatch, invalid data)
├─ Storage errors (cannot write files, disk full)
└─ Versioning errors (comparison fails, metadata error)
```

---

## 5. End-of-Batch Report

```
┌─────────────────────────────────────────────────┐
│ FINAL SUMMARY REPORT                            │
├─────────────────────────────────────────────────┤
│                                                 │
│ Batch Processing Complete!                      │
│                                                 │
│ === RESULTS ===                                 │
│ Total transcripts: 10                           │
│ Complete:         10 ✓                          │
│ Errors:           0                             │
│ Processing time:  5 minutes 42 seconds          │
│                                                 │
│ === OUTPUTS ===                                 │
│ Unique accounts:  5                             │
│   - ACCT-001                                    │
│   - ACCT-002                                    │
│   - ACCT-003                                    │
│   - ACCT-004                                    │
│   - ACCT-005                                    │
│                                                 │
│ Versions created: 10 total                      │
│   - v1 versions:  5 (from demo calls)           │
│   - v2 versions:  5 (from onboarding calls)     │
│                                                 │
│ Files written:    30 total                      │
│   - account_memo.json:    10                    │
│   - retell_agent_spec.json: 10                  │
│   - changelog.md:         5                     │
│   - _metadata.json:       10                    │
│                                                 │
│ === UNKNOWNS FLAGGED ===                        │
│ Total fields flagged: 8                         │
│ By account:                                     │
│   - ACCT-001: 2 unknowns                        │
│   - ACCT-002: 1 unknown                         │
│   - ACCT-003: 2 unknowns                        │
│   - ACCT-004: 2 unknowns                        │
│   - ACCT-005: 1 unknown                         │
│                                                 │
│ === NEXT STEPS ===                              │
│ 1. Review questions_or_unknowns for each       │
│    account                                      │
│ 2. Conduct manual QA on samples                 │
│ 3. Test Retell agent specs in staging           │
│ 4. Validate routing logic                       │
│ 5. Deploy to production when ready              │
│                                                 │
│ === OUTPUT LOCATION ===                         │
│ /outputs/accounts/ - All versioned configs      │
│ /outputs/pipeline_tracker.json - Processing     │
│                      status                     │
│                                                 │
│ Report generated: 2024-03-06 16:45:32 UTC       │
└─────────────────────────────────────────────────┘
```

---

## 6. Workflow State Machine

```
State transitions for each transcript:

PENDING
    ↓
PROCESSING (extraction)
    ↓
PROCESSING (transformation)
    ↓
PROCESSING (versioning)
    ↓
PROCESSING (storage write)
    ├─ SUCCESS → COMPLETE
    └─ ERROR → ERROR (error details logged)

Pipeline state:
INITIALIZING
    ↓
SCANNING_INPUTS
    ↓
PROCESSING (loop through transcripts)
    ├─ Transcript 1: PENDING → COMPLETE
    ├─ Transcript 2: PENDING → COMPLETE
    ├─ ... (transcripts 3-9)
    └─ Transcript 10: PENDING → COMPLETE
    ↓
GENERATING_REPORT
    ↓
COMPLETE

All states saved to pipeline_tracker.json
```

---

## 7. Data Integrity Checks

```
Throughout the workflow, perform validations:

✓ Extraction:
   - Confidence scores all > threshold?
   - Required fields present (at least partially)?
   - Data types match expected?

✓ Transformation:
   - All required JSON fields populated?
   - No null values where forbidden?
   - Enum values valid?

✓ Versioning:
   - Version number incremented correctly?
   - Previous version readable?
   - Metadata timestamps valid?

✓ Storage:
   - Files written successfully?
   - File sizes reasonable?
   - Can files be re-read?

✓ Tracking:
   - Status values valid?
   - Timestamps in chronological order?
   - Summary counts match actual files?

Failures → logged, flagged for review, continue processing
```

---

## 8. Resumability & Idempotency

### Resumability
- If batch fails at transcript 7, tracker shows 6 complete
- Rerun will skip 1-6, process 7-10
- No duplicate processing

### Idempotency
- Running same transcript twice creates same output
- File overwrites are safe (same content)
- Tracker updates are idempotent

### Rollback
- Keep backup of /outputs before batch run
- If issues found, can restore and reprocess
- Version history prevents data loss

---

## Next Steps

1. **Implement** the Extraction Module (rule_based_extractor.js)
2. **Implement** the Transformation Module (account_memo_builder.js, retell_config_builder.js)
3. **Implement** the Versioning Module (version_manager.js, changelog_generator.js)
4. **Implement** the Orchestration Layer (batch_processor.js)
5. **Test** with sample transcripts
6. **Execute** full batch on 10 transcripts
