# Clara Answers Automation System - Setup Guide

## Installation Steps

### Step 1: Verify Node.js Installation

```bash
node --version
# Should be v18.0.0 or higher

npm --version
# Any recent version works
```

If Node.js is not installed:
- Download from https://nodejs.org/ (LTS version recommended)
- Or use Homebrew: `brew install node`

### Step 2: Project Structure

The project is already structured with:

```
.
├── dataset/              # Sample transcripts included
├── scripts/              # Pipeline engines
├── workflows/            # n8n automation
├── outputs/              # Generated outputs (created on first run)
├── logs/                 # Execution logs (created on first run)
└── README.md
```

### Step 3: Run the Pipeline

```bash
# Navigate to project directory
cd path/to/clara-answers

# Run the full pipeline
node scripts/runFullPipeline.js
```

### Step 4: Verify Execution

Check the following to confirm success:

```bash
# Verify outputs were created
ls -la outputs/accounts/

# Check pipeline logs
cat logs/pipeline.log

# View a generated agent spec
cat outputs/accounts/account_demo_1/v1/agent_spec.json

# View a changelog
cat outputs/accounts/account_demo_1/v2/changelog.json
```

## File Descriptions

### Input Files

**Demo Transcripts** (`dataset/demo_calls/`)
- `demo_1.txt` - Account Setup (Billing-focused)
- `demo_2.txt` - E-commerce Setup (Shopify, FedEx)
- `demo_3.txt` - SaaS Support (Zendesk integration)
- `demo_4.txt` - Healthcare Support (HIPAA, Auth0)
- `demo_5.txt` - Financial Services (Bloomberg, compliance)

**Onboarding Transcripts** (`dataset/onboarding_calls/`)
- `onboarding_1.txt` - Updates to demo_1 (new categories, policy changes)
- `onboarding_2.txt` - Updates to demo_2 (expansion, new integrations)
- `onboarding_3.txt` - Updates to demo_3 (feature knowledge base)
- `onboarding_4.txt` - Updates to demo_4 (compliance refinement)
- `onboarding_5.txt` - Updates to demo_5 (wealth management)

### Output Files

**Pipeline A Outputs** (`outputs/accounts/{account_id}/v1/`)

1. **account_memo.json** - Extracted structured data
   ```json
   {
     "metadata": { "date", "duration" },
     "industry": "e-commerce",
     "categories": ["Billing", "Order Status", ...],
     "integrations": ["Shopify", "FedEx"],
     "escalationRules": [...],
     "metrics": { "daily_inquiries": 200 }
   }
   ```

2. **agent_spec.json** - Agent configuration
   ```json
   {
     "version": "v1",
     "account_id": "account_demo_1",
     "agent_config": { "name", "model", "temperature" },
     "system_prompt": "...",
     "support_categories": [...],
     "integrations": [...],
     "escalation_rules": [...],
     "requirements": { "real_time_capable", "audit_logging_required" }
   }
   ```

**Pipeline B Outputs** (`outputs/accounts/{account_id}/v2/`)

1. **agent_spec.json** - Updated specification
2. **changelog.json** - Human-readable change summary
   ```json
   {
     "version": "v2",
     "total_changes": 3,
     "change_summary": [
       "Added support for: subscription_management",
       "Updated refund_threshold: $100 → $75"
     ]
   }
   ```
3. **update_patch.json** - Technical change details

### Logs

**pipeline.log** - Complete execution log
```
[2024-03-08T14:23:45.123Z] [INFO] Pipeline started
[2024-03-08T14:23:46.456Z] [SUCCESS] Demo call processed: demo_1.txt
[2024-03-08T14:23:47.789Z] [ERROR] Processing error: ...
```

## Script Components

### extractionEngine.js

**Purpose**: Extract structured data from transcripts

**Key Functions**:
- `extractAccountMemo(transcript)` - Main extraction function
- `extractIndustry(transcript)` - Identify business type
- `extractSupportCategories(transcript)` - Find support topics
- `extractIntegrations(transcript)` - Detect API integrations
- `extractEscalationRules(transcript)` - Find human escalation triggers
- `extractMetrics(transcript)` - Extract volume and team metrics

**Example Usage**:
```javascript
import { extractAccountMemo } from './scripts/extractionEngine.js';

const transcript = fs.readFileSync('demo_1.txt', 'utf-8');
const memo = extractAccountMemo(transcript);
console.log(memo.industry);     // "e-commerce"
console.log(memo.categories);   // ["Billing", "Order Status", ...]
```

### specGenerator.js

**Purpose**: Generate Retell Agent Specifications

**Key Functions**:
- `generateAgentSpec(accountMemo, accountId)` - Create full agent spec
- `generateSystemPrompt(accountMemo)` - Build agent personality
- `generateToneInstructions(tone)` - Tone guidelines
- `generateExampleResponses(categories)` - Response templates

**Example Usage**:
```javascript
import { generateAgentSpec } from './scripts/specGenerator.js';

const spec = generateAgentSpec(memo, 'account_demo_1');
console.log(spec.system_prompt);  // Agent instructions
console.log(spec.support_categories);  // ["Billing", "Order Status", ...]
```

### onboardingEngine.js

**Purpose**: Detect changes and generate v2 specifications

**Key Functions**:
- `parseOnboardingUpdates(transcript)` - Detect what changed
- `generateUpdatePatch(v1Spec, updates)` - Create upgrade patch
- `generateChangelog(accountId, patch)` - Document changes

**Example Usage**:
```javascript
import { parseOnboardingUpdates, generateUpdatePatch } from './scripts/onboardingEngine.js';

const updates = parseOnboardingUpdates(onboardingTranscript);
console.log(updates.new_categories);  // Categories added
console.log(updates.updated_policies);  // Policy changes

const { patch, updatedSpec } = generateUpdatePatch(v1Spec, updates);
console.log(patch.total_changes);  // Number of changes
```

### runFullPipeline.js

**Purpose**: Orchestrate complete automation workflow

**Key Functions**:
- `runPipelineA()` - Process all demo transcripts
- `runPipelineB()` - Process all onboarding transcripts
- `runFullPipeline()` - Execute both pipelines sequentially

**Example Usage**:
```bash
node scripts/runFullPipeline.js
```

**Output**:
```
INFO: Starting Pipeline A: Demo Call Processing
SUCCESS: Demo call processed: demo_1.txt | {...}
INFO: Pipeline A completed
INFO: Starting Pipeline B: Onboarding Call Processing
SUCCESS: Onboarding call processed: onboarding_1.txt | {...}
...
PIPELINE EXECUTION SUMMARY
==============================================================
Total Transcripts Processed: 10
Successful Extractions: 5
Agent Specs Generated: 5
Successful Updates (v1→v2): 5
Errors: 0
```

## Working with the Pipeline

### Adding Custom Transcripts

1. Add new transcript files to `/dataset/demo_calls/` or `/dataset/onboarding_calls/`
2. Run pipeline: `node scripts/runFullPipeline.js`
3. Outputs automatically generate in `/outputs/accounts/`

The extraction engine automatically handles:
- New industries (e-commerce, SaaS, healthcare, fintech, general)
- New support categories (billing, order status, product info, etc.)
- New integrations (Shopify, Zendesk, Auth0, etc.)

### Customizing Extraction Logic

Edit `extractionEngine.js` to adjust pattern matching:

```javascript
// Add new industry
const industries = {
  'legal-services': ['law', 'attorney', 'contract', 'litigation'],
  // Add your industry here
};

// Add new support category
const categoryPatterns = {
  'Document Review': ['document', 'review', 'analysis'],
  // Add your category here
};
```

### Customizing Agent Specifications

Edit `specGenerator.js` to adjust agent configuration:

```javascript
// Change model
agent_config: {
  model: 'gpt-4-turbo',  // Change from 'gpt-4'
  temperature: 0.5,       // Adjust creativity (0-1)
  max_tokens: 2048        // Increase response length
}

// Add custom tone instructions
if (tone.includes('your-tone')) {
  instructions.push('Your custom instruction');
}
```

### Monitoring Pipeline Execution

Real-time logging shows progress:

```bash
# Watch logs as pipeline runs
tail -f logs/pipeline.log

# Or run in background and check later
node scripts/runFullPipeline.js > pipeline_run.log 2>&1 &
```

### Troubleshooting Common Issues

#### Issue: "Cannot find module"

```
Error: Cannot find module './extractionEngine.js'
```

**Solution**:
```bash
# Ensure you're in the project directory
cd path/to/clara-answers

# Verify script files exist
ls scripts/

# Run with full path
node scripts/runFullPipeline.js
```

#### Issue: "dataset directory not found"

```
Error: ENOENT: no such file or directory
```

**Solution**:
```bash
# Create dataset if needed
mkdir -p dataset/demo_calls
mkdir -p dataset/onboarding_calls

# Add transcript files
cp your_transcript.txt dataset/demo_calls/demo_1.txt
```

#### Issue: Permission denied on output

```
Error: EACCES: permission denied, open 'outputs/...'
```

**Solution**:
```bash
# Fix permissions
chmod -R 755 outputs/
chmod -R 755 logs/

# Or run with elevated privileges (not recommended)
sudo node scripts/runFullPipeline.js
```

#### Issue: Out of memory error

```
JavaScript heap out of memory
```

**Solution**:
```bash
# Increase Node.js memory allocation
NODE_OPTIONS=--max-old-space-size=2048 node scripts/runFullPipeline.js
```

## Integration with n8n

### Option A: Using Docker (Recommended)

```bash
# Start n8n
docker run -it --rm -p 5678:5678 n8nio/n8n

# Access at http://localhost:5678
```

### Option B: Local Installation

```bash
# Install n8n
npm install -g n8n

# Start n8n
n8n start

# Access at http://localhost:5678
```

### Import Workflow

1. Open n8n web interface
2. Click menu (three dots) → "Import from File"
3. Select `workflows/n8n_workflow.json`
4. Click "Import"
5. Configure credentials (SMTP for email notifications)
6. Click "Execute"

### Workflow Node Configuration

Edit HTTP endpoints in n8n workflow:

```
Default: http://localhost:3000/api/pipeline/...

For remote: https://your-server.com/api/pipeline/...
```

## Performance Tuning

### Parallel Processing

Currently processes sequentially. To enable parallel processing:

```javascript
// In runFullPipeline.js
// Change from:
for (const file of demoFiles) { ... }

// To:
await Promise.all(
  demoFiles.map(file => processDemoFile(file))
);
```

### Batch Size Optimization

For large datasets:

```javascript
const BATCH_SIZE = 50;

// Process in batches
for (let i = 0; i < files.length; i += BATCH_SIZE) {
  const batch = files.slice(i, i + BATCH_SIZE);
  // Process batch
}
```

## Production Checklist

- [ ] All transcript files present in `/dataset/`
- [ ] Outputs directory has write permissions
- [ ] Logs directory has write permissions
- [ ] Node.js version 18+ installed
- [ ] First test run completed successfully
- [ ] Logs reviewed for errors
- [ ] Output JSON files validated
- [ ] Deployment environment configured
- [ ] Error notifications configured (for n8n)
- [ ] Backup strategy for outputs implemented

## Next Steps

1. **Verify Installation**: Run `node scripts/runFullPipeline.js`
2. **Review Outputs**: Check `/outputs/accounts/`
3. **Check Logs**: Review `/logs/pipeline.log`
4. **Customize**: Edit extraction patterns as needed
5. **Deploy**: Move to production environment
6. **Monitor**: Set up logging and notifications

## Support Resources

- **Logs**: Check `/logs/pipeline.log` for execution details
- **Code**: Review scripts in `/scripts/` directory
- **Examples**: Sample outputs in `/outputs/accounts/`
- **Documentation**: Full README.md in project root

For additional questions, review the README.md or examine the inline code comments in the script files.
