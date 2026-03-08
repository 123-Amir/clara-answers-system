# Clara Answers Automation System - Architecture Design

## 1. System Overview

A batch-processing automation pipeline that converts customer call transcripts into structured agent configurations and account documentation, with built-in versioning and change tracking.

**Core Flow:** Transcript Input → Extraction → Structuring → Agent Config Generation → Versioned Output

---

## 2. System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                        INPUT LAYER                                   │
│  /data/transcripts/demo/*.txt + /data/transcripts/onboarding/*.txt  │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    ORCHESTRATION LAYER                               │
│  Batch Processor (Node.js/Python CLI or n8n workflow)               │
│  - Iterates through all 10 transcripts                              │
│  - Manages pipeline execution                                       │
│  - Handles versioning logic                                         │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│ EXTRACTION       │  │  EXTRACTION      │  │ EXTRACTION       │
│ MODULE           │  │  MODULE          │  │ MODULE           │
│                  │  │                  │  │                  │
│ Rule-based       │  │ Open-source LLM  │  │ Hybrid Approach  │
│ Parser           │  │ (Ollama)         │  │ (Rules + LLM)    │
│                  │  │                  │  │                  │
│ Extract:         │  │ Extract:         │  │ Extract:         │
│ - Company name   │  │ - Same fields    │  │ - Same fields    │
│ - Services       │  │ - Better         │  │ - Better         │
│ - Hours          │  │   semantic       │  │   accuracy       │
│ - Routing rules  │  │   understanding  │  │ - Rule fallback  │
└──────────────────┘  └──────────────────┘  └──────────────────┘
        │                      │                      │
        └──────────────────────┼──────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  TRANSFORMATION LAYER                                │
│  Account Memo Generator + Retell Agent Config Generator             │
│  - Normalizes extracted data into standard formats                  │
│  - Populates both JSON schemas                                      │
│  - Identifies missing/unknown information                           │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  VERSIONING LAYER                                    │
│  Version Controller                                                  │
│  - Checks if account_id exists                                      │
│  - If NEW: Create v1, store outputs                                 │
│  - If EXISTS: Compare with latest version, increment, generate      │
│    changelog, store alongside previous versions                     │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    STORAGE LAYER                                     │
│  /outputs/accounts/<account_id>/v1/                                 │
│  /outputs/accounts/<account_id>/v2/                                 │
│  /outputs/accounts/<account_id>/v3/                                 │
│  - account_memo.json                                                │
│  - retell_agent_spec.json                                           │
│  - changelog.md (v2+ only)                                          │
│  - _metadata.json (tracking, timestamps)                            │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                   TRACKING LAYER                                     │
│  Simple JSON-based Task Tracker                                      │
│  /outputs/pipeline_tracker.json                                     │
│  - Status per transcript (pending, processing, complete, error)     │
│  - Execution timestamps                                             │
│  - Error logs                                                       │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. Folder Structure

```
clara-answers-automation/
│
├── data/                              # INPUT FOLDER
│   ├── transcripts/
│   │   ├── demo/
│   │   │   ├── demo_call_1.txt
│   │   │   ├── demo_call_2.txt
│   │   │   ├── demo_call_3.txt
│   │   │   ├── demo_call_4.txt
│   │   │   └── demo_call_5.txt
│   │   └── onboarding/
│   │       ├── onboard_call_1.txt
│   │       ├── onboard_call_2.txt
│   │       ├── onboard_call_3.txt
│   │       ├── onboard_call_4.txt
│   │       └── onboard_call_5.txt
│   └── reference/                     # Optional reference docs
│       ├── routing_rules_template.md
│       └── emergency_definitions.md
│
├── src/                               # CORE LOGIC
│   ├── extractors/
│   │   ├── rule_based_extractor.js    # Pattern matching, keywords
│   │   ├── llm_extractor.js           # Ollama integration (optional)
│   │   └── extraction_utils.js        # Helper functions
│   │
│   ├── transformers/
│   │   ├── account_memo_builder.js    # Builds account_memo.json
│   │   ├── retell_config_builder.js   # Builds retell_agent_spec.json
│   │   └── schemas.js                 # JSON schema definitions
│   │
│   ├── versioning/
│   │   ├── version_manager.js         # Handles v1→v2 transitions
│   │   ├── changelog_generator.js     # Diffs and creates changelog.md
│   │   └── storage_manager.js         # File I/O operations
│   │
│   ├── tracking/
│   │   └── task_tracker.js            # Maintains pipeline_tracker.json
│   │
│   └── orchestration/
│       └── batch_processor.js         # Main entry point
│
├── outputs/                           # OUTPUT FOLDER (generated)
│   ├── accounts/
│   │   ├── ACCT-001/
│   │   │   ├── v1/
│   │   │   │   ├── account_memo.json
│   │   │   │   ├── retell_agent_spec.json
│   │   │   │   └── _metadata.json
│   │   │   ├── v2/
│   │   │   │   ├── account_memo.json
│   │   │   │   ├── retell_agent_spec.json
│   │   │   │   ├── changelog.md
│   │   │   │   └── _metadata.json
│   │   ├── ACCT-002/
│   │   │   └── ... (same structure)
│   │   └── ...
│   │
│   ├── pipeline_tracker.json          # Master tracking file
│   └── logs/
│       ├── 2024-03-06_run_1.log
│       └── 2024-03-06_run_2.log
│
├── config/
│   ├── extraction_rules.json          # Regex patterns, keywords for rule extractor
│   ├── schema_definitions.json        # Field validations
│   └── system_config.json             # Paths, settings, LLM config
│
├── tests/
│   ├── sample_transcripts/
│   │   ├── demo_sample.txt
│   │   └── onboard_sample.txt
│   ├── expected_outputs/
│   │   ├── account_memo_sample.json
│   │   └── agent_spec_sample.json
│   └── test_runner.js
│
├── docs/
│   ├── ARCHITECTURE.md                # This file
│   ├── WORKFLOW.md                    # Detailed workflow steps
│   ├── DATA_SCHEMA.md                 # Field definitions
│   └── EXTRACTION_GUIDE.md            # Rules and patterns
│
├── package.json                       # Node.js dependencies
├── README.md
└── .env.example
```

---

## 4. Data Flow: Transcript → Agent Configuration

### Flow Diagram (Text Representation)

```
DEMO CALL TRANSCRIPT
│
├─ [1] PARSE HEADER
│   └─ Extract Account ID (e.g., "ACCT-001")
│
├─ [2] EXTRACT CORE DATA
│   ├─ Company information
│   ├─ Business hours
│   ├─ Services offered
│   ├─ Emergency definitions
│   └─ Routing rules
│
├─ [3] NORMALIZE & VALIDATE
│   ├─ Standardize time formats
│   ├─ Validate URLs/phone numbers
│   ├─ Check against schema
│   └─ Flag missing required fields
│
├─ [4] POPULATE ACCOUNT MEMO
│   ├─ All extracted fields → account_memo.json
│   └─ Missing fields → "questions_or_unknowns" array
│
├─ [5] BUILD RETELL AGENT CONFIG
│   ├─ Translate routing rules → agent logic
│   ├─ Create system_prompt from business context
│   ├─ Define voice_style and behavior
│   └─ Set version = 1
│
├─ [6] CREATE VERSION v1 OUTPUTS
│   ├─ /outputs/accounts/ACCT-001/v1/account_memo.json
│   ├─ /outputs/accounts/ACCT-001/v1/retell_agent_spec.json
│   └─ /outputs/accounts/ACCT-001/v1/_metadata.json
│
└─ [7] LOG TO TRACKER
    └─ Mark transcript as "complete"

─────────────────────────────────────────────────

ONBOARDING CALL TRANSCRIPT (for same account)
│
├─ [1] CHECK FOR EXISTING ACCOUNT
│   └─ ACCT-001 exists → proceed to update
│
├─ [2] EXTRACT NEW/UPDATED DATA
│   └─ Same extraction as demo, but may have refinements
│
├─ [3] LOAD PREVIOUS VERSION (v1)
│   ├─ Read account_memo.json from v1
│   └─ Read retell_agent_spec.json from v1
│
├─ [4] DEEP COMPARE
│   ├─ Identify fields that changed
│   ├─ Identify fields that are now clarified
│   └─ Track what was added/removed/modified
│
├─ [5] GENERATE v2 OUTPUTS
│   ├─ Merge updates into account_memo.json (v2)
│   ├─ Rebuild retell_agent_spec.json (v2) with updated logic
│   ├─ Generate changelog.md (explains what changed)
│   └─ Create _metadata.json with version info
│
├─ [6] CREATE VERSION v2 FOLDER
│   ├─ /outputs/accounts/ACCT-001/v2/account_memo.json
│   ├─ /outputs/accounts/ACCT-001/v2/retell_agent_spec.json
│   ├─ /outputs/accounts/ACCT-001/v2/changelog.md
│   └─ /outputs/accounts/ACCT-001/v2/_metadata.json
│
└─ [7] UPDATE TRACKER
    ├─ Mark onboarding transcript as "complete"
    └─ Update account status to v2
```

---

## 5. Module Descriptions

### 5.1 Extraction Layer

**Purpose:** Convert unstructured transcript text into structured data.

**Components:**

- **rule_based_extractor.js**
  - Uses regex patterns and keyword matching
  - Fast, deterministic, zero cost
  - Configuration: `/config/extraction_rules.json` contains patterns like:
    - `company_name_pattern`: Match "Company is X" or "We are X"
    - `hours_pattern`: Match "open 9 AM to 5 PM"
    - `emergency_pattern`: Match severity definitions
    - `routing_pattern`: Match call transfer rules
  - Output: Raw extracted object with confidence scores
  - Fallback: If confidence < threshold, mark for manual review

- **extraction_utils.js**
  - `normalizePhoneNumber()` - standardize phone formats
  - `normalizeHours()` - convert "9am-5pm" → "09:00-17:00"
  - `normalizeAddress()` - parse and validate addresses
  - `flagMissing()` - identify missing required fields

**Extraction Output Structure:**
```javascript
{
  account_id: "ACCT-001",
  company_name: "...",
  extracted_fields: {
    business_hours: {...},
    services: [...],
    emergency_definition: {...},
    ...
  },
  confidence_scores: {
    company_name: 0.95,
    business_hours: 0.87,
    ...
  },
  extraction_timestamp: "2024-03-06T10:30:00Z",
  extraction_method: "rule_based"
}
```

---

### 5.2 Transformation Layer

**Purpose:** Convert extracted data into two standardized output formats.

**Components:**

- **account_memo_builder.js**
  - Accepts extraction output
  - Maps each field to `account_memo.json` schema
  - Populates all 15 required fields:
    - account_id, company_name, business_hours, office_address
    - services_supported, emergency_definition, emergency_routing_rules
    - non_emergency_routing_rules, call_transfer_rules
    - integration_constraints, after_hours_flow_summary
    - office_hours_flow_summary, questions_or_unknowns, notes
  - For missing fields, adds entry to `questions_or_unknowns` with field name and context

- **retell_config_builder.js**
  - Accepts extraction output
  - Creates Retell-compatible agent configuration
  - Generates `system_prompt` from business context
  - Translates routing rules into agent behavior logic
  - Sets voice_style based on service type and company tone
  - Determines timezone from business_hours
  - Version starts at "1.0"

- **schemas.js**
  - Defines JSON schema for validation
  - Field type definitions: string, number, object, array
  - Required vs. optional fields
  - Allowed values enums (for status, priority, etc.)
  - Validation rules (min/max length, format validation)

---

### 5.3 Versioning & Change Tracking Layer

**Purpose:** Support multiple versions with clear change history.

**Components:**

- **version_manager.js**
  - `detectAccountId(extractedData)` → returns account_id
  - `loadLatestVersion(account_id)` → reads v1, v2, etc., returns latest
  - `getNextVersionNumber(account_id)` → determines if creating v1 or v2+
  - `createNewVersion(account_id, newData, previousVersion)` → orchestrates v1 or vN+1 creation
  - Returns version number and metadata

- **changelog_generator.js**
  - Accepts: previous version memo, new version memo
  - Compares field-by-field using deep diff
  - Categorizes changes:
    - **Added**: New fields populated
    - **Modified**: Existing field values changed
    - **Clarified**: Unknown field now has value
    - **Removed**: Field was cleared (rare)
  - Generates human-readable `changelog.md`:
    ```markdown
    # Changelog: ACCT-001 (v1 → v2)
    
    ## Added
    - office_address: "123 Main St, Suite 100"
    
    ## Modified
    - business_hours: Changed from "9-5 M-F" → "8:30-6 M-F"
    - emergency_definition: Clarified severity thresholds
    
    ## Clarified
    - call_transfer_rules: Now has specific priority ordering
    
    ---
    Generated: 2024-03-06 | Changed fields: 4 | Status: v2 Ready
    ```

- **storage_manager.js**
  - `createVersionFolder(account_id, version_number)` → creates directory structure
  - `writeVersionFiles(account_id, version, memo_json, agent_json, metadata)` → writes to disk
  - `readVersionFolder(account_id, version)` → reads all files for a version
  - `listVersions(account_id)` → returns all versions for an account

---

### 5.4 Task Tracking Layer

**Purpose:** Monitor pipeline execution status and enable resumability.

**Components:**

- **task_tracker.js**
  - Maintains `/outputs/pipeline_tracker.json`
  - Tracks each of the 10 input files:
    ```json
    {
      "tracked_tasks": [
        {
          "transcript_id": "demo_call_1",
          "transcript_path": "data/transcripts/demo/demo_call_1.txt",
          "account_id": "ACCT-001",
          "call_type": "demo",
          "status": "complete",
          "version_created": 1,
          "processed_timestamp": "2024-03-06T10:30:00Z",
          "error": null
        },
        {
          "transcript_id": "onboard_call_1",
          "transcript_path": "data/transcripts/onboarding/onboard_call_1.txt",
          "account_id": "ACCT-001",
          "call_type": "onboarding",
          "status": "complete",
          "version_created": 2,
          "processed_timestamp": "2024-03-06T11:15:00Z",
          "error": null
        },
        ...
      ],
      "summary": {
        "total_transcripts": 10,
        "complete": 10,
        "pending": 0,
        "errors": 0,
        "unique_accounts": 5,
        "total_versions_created": 8,
        "last_run": "2024-03-06T11:45:00Z"
      }
    }
    ```
  - Enables resuming from failures without reprocessing complete tasks
  - Status values: `pending`, `processing`, `complete`, `error`

---

### 5.5 Orchestration Layer

**Purpose:** Coordinate all modules and execute the end-to-end pipeline.

**Components:**

- **batch_processor.js** (Main Entry Point)
  - Reads all 10 transcript files from `data/transcripts/`
  - For each transcript:
    1. Check tracker status (skip if already complete)
    2. Mark as "processing"
    3. Run extraction (rule-based or LLM)
    4. Run transformation
    5. Determine account_id
    6. Check if account exists
    7. If NEW: call version_manager to create v1
    8. If EXISTS: load latest version, compare, generate v2+, create changelog
    9. Write all outputs to storage
    10. Update tracker with "complete" status
  - Error handling:
    - Catch and log errors
    - Mark transcript as "error"
    - Continue processing other transcripts
    - Generate error summary report
  - Final report: Summary of all processed accounts and versions

---

## 6. Versioning System

### How Versioning Works

**Demo Call (First Contact) → v1 Creation:**
```
Demo Transcript → Extraction → Transform → 
/outputs/accounts/ACCT-001/v1/
  ├── account_memo.json (all extracted fields)
  ├── retell_agent_spec.json (v: "1.0")
  └── _metadata.json (created_at, source: "demo_call_1")
```

**Onboarding Call (Follow-up) → v2 Creation:**
```
Onboarding Transcript → Extraction → Transform → Compare with v1 →
/outputs/accounts/ACCT-001/v2/
  ├── account_memo.json (updated with new info)
  ├── retell_agent_spec.json (v: "2.0", updated logic)
  ├── changelog.md (field-by-field diff)
  └── _metadata.json (created_at, source: "onboard_call_1", parent_version: 1)
```

**Version Metadata (_metadata.json):**
```json
{
  "account_id": "ACCT-001",
  "version": 1,
  "created_at": "2024-03-06T10:30:00Z",
  "source_transcript": "demo_call_1.txt",
  "call_type": "demo",
  "extraction_method": "rule_based",
  "extraction_confidence": 0.88,
  "parent_version": null,
  "fields_with_unknowns": [
    "integration_constraints",
    "call_transfer_rules"
  ],
  "processing_duration_ms": 1240
}
```

**Version Comparison & Changelog Generation:**
```
v1 account_memo.json vs v2 account_memo.json
    ↓
Diff Engine (field-by-field comparison)
    ↓
Categorize changes (added/modified/clarified)
    ↓
Generate changelog.md with:
    - Change summary
    - Detailed field-level changes
    - Rationale (if documented in transcript)
    - Version metadata
```

---

## 7. Batch Processing Workflow: 10 Transcripts → Outputs

### Execution Sequence

```
START BATCH PROCESSOR
│
├─ Load /outputs/pipeline_tracker.json (or create if missing)
│
├─ LOOP: For each of 10 transcripts
│   │
│   ├─ Check tracker: Is this transcript already processed?
│   │   ├─ YES → Skip to next transcript
│   │   └─ NO → Continue
│   │
│   ├─ Read transcript file
│   ├─ Update tracker: status = "processing"
│   │
│   ├─ EXTRACT DATA
│   │   ├─ Run rule-based extractor
│   │   ├─ Flag low-confidence fields
│   │   └─ Get: account_id, extracted_fields
│   │
│   ├─ TRANSFORM TO STANDARD FORMATS
│   │   ├─ Build account_memo.json
│   │   └─ Build retell_agent_spec.json (v1)
│   │
│   ├─ VERSION CHECK
│   │   ├─ Does /outputs/accounts/<account_id>/ exist?
│   │   │   ├─ NO (first contact - demo call)
│   │   │   │   ├─ Create v1 folder
│   │   │   │   ├─ Write account_memo.json (v1)
│   │   │   │   ├─ Write retell_agent_spec.json (v: "1.0")
│   │   │   │   ├─ Write _metadata.json (v1)
│   │   │   │   └─ Update tracker: version_created = 1
│   │   │   │
│   │   │   └─ YES (follow-up contact - onboarding call)
│   │   │       ├─ Load latest version (v1 or vN)
│   │   │       ├─ Compare old vs new data
│   │   │       ├─ Determine next version number (v2)
│   │   │       ├─ Create v2 folder
│   │   │       ├─ Write updated account_memo.json (v2)
│   │   │       ├─ Write updated retell_agent_spec.json (v: "2.0")
│   │   │       ├─ Generate & write changelog.md
│   │   │       ├─ Write _metadata.json (v2, parent: 1)
│   │   │       └─ Update tracker: version_created = 2
│   │
│   ├─ Update tracker: status = "complete"
│   └─ Continue to next transcript
│
├─ GENERATE SUMMARY REPORT
│   ├─ Total transcripts processed: 10
│   ├─ Accounts created: (count unique account_ids)
│   ├─ Versions generated: (total v1, v2, etc.)
│   ├─ Errors encountered: (count)
│   ├─ Processing time: (total duration)
│   └─ Next steps: Review outputs, manual QA
│
├─ Save updated pipeline_tracker.json
│
└─ END BATCH PROCESSOR
```

### Expected Output State After Full Run

```
✓ 10 transcripts processed (5 demo, 5 onboarding)
✓ ~5 unique accounts identified
✓ ~5 v1 versions created (from demo calls)
✓ ~5 v2 versions created (from onboarding calls)
✓ Total ~10 account folders in /outputs/accounts/
✓ Total ~10 changelog.md files (one per v2+)
✓ pipeline_tracker.json shows 100% completion
```

---

## 8. Key Design Decisions

### Decision 1: Extraction Method
- **Primary:** Rule-based extraction (regex + keyword matching)
- **Reasoning:** Zero cost, fully reproducible, no external dependencies
- **Optional:** Can extend with open-source LLM (Ollama) for better semantic understanding
- **Fallback:** Always maintains low-confidence flags for manual review

### Decision 2: Storage Strategy
- **Format:** JSON files in local filesystem
- **Reasoning:** Version control friendly, easy to diff, no database complexity
- **Portability:** Entire `/outputs` folder can be backed up or migrated
- **Scalability:** Up to ~100 accounts manageable; beyond that, consider database

### Decision 3: Versioning Approach
- **Folder-based:** v1, v2, v3 subfolders maintain separate artifacts
- **Reasoning:** Clear separation, easy to revert, supports parallel comparisons
- **Changelog:** Auto-generated diffs stored with each version

### Decision 4: Batch Processing
- **Sequential processing:** One transcript at a time
- **Reasoning:** Prevents resource conflicts, clear error tracking
- **Resumability:** Tracker enables resuming after failures without reprocessing

### Decision 5: Missing Data Handling
- **Strategy:** Never hallucinate; always flag as "unknown"
- **Implementation:** `questions_or_unknowns` array in account_memo
- **QA:** Manual review required before agent deployment

---

## 9. Deployment & Execution

### Execution Methods

**Option A: Node.js CLI**
```bash
$ node src/orchestration/batch_processor.js
```

**Option B: n8n Workflow (Local Docker)**
```
n8n workflow configured with:
  → Read transcript files
  → Call extraction module
  → Call transformation module
  → Call versioning module
  → Write outputs
  → Update tracker
```

**Option C: Scheduled Cron Job**
```
0 2 * * * cd /path/to/project && node src/orchestration/batch_processor.js >> logs/daily.log 2>&1
```

### Environment Setup
- `.env` file with:
  - `INPUT_DIR=data/transcripts`
  - `OUTPUT_DIR=outputs`
  - `EXTRACTION_METHOD=rule_based|llm|hybrid`
  - `LOG_LEVEL=info|debug|error`

---

## 10. Success Criteria

- [x] All 10 transcripts processed without errors
- [x] 5 unique accounts identified with unique IDs
- [x] Every account has v1 (from demo) and v2 (from onboarding)
- [x] `account_memo.json` contains all 15 required fields
- [x] `retell_agent_spec.json` is Retell-compatible
- [x] `changelog.md` clearly explains v1→v2 changes
- [x] `pipeline_tracker.json` shows 100% completion
- [x] Zero cost (no paid APIs, open-source only)
- [x] Fully reproducible and runnable locally
- [x] No hallucinated data (unknowns properly flagged)

---

## Next Steps

1. **Detailed Data Schema** (SCHEMA.md)
   - Exact field definitions for both JSON outputs
   - Validation rules and constraints

2. **Extraction Rules** (extraction_rules.json)
   - Regex patterns for each data field
   - Keyword/pattern matching examples

3. **Workflow Implementation** (see WORKFLOW.md)
   - Step-by-step module implementation guide

4. **Test Framework**
   - Sample transcripts with expected outputs
   - Validation test suite
