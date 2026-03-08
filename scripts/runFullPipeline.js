#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { extractAccountMemo } from './extractionEngine.js';
import { generateAgentSpec } from './specGenerator.js';
import { parseOnboardingUpdates, generateUpdatePatch, generateChangelog } from './onboardingEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATASET_DIR = path.join(__dirname, '../dataset');
const OUTPUTS_DIR = path.join(__dirname, '../outputs');
const LOGS_DIR = path.join(__dirname, '../logs');

// Account mapping for demo to onboarding calls
const ACCOUNT_MAPPING = {
  'demo_1.txt': 'onboarding_1.txt',
  'demo_2.txt': 'onboarding_2.txt',
  'demo_3.txt': 'onboarding_3.txt',
  'demo_4.txt': 'onboarding_4.txt',
  'demo_5.txt': 'onboarding_5.txt'
};

class PipelineLogger {
  constructor(logDir) {
    this.logDir = logDir;
    this.logFile = path.join(logDir, 'pipeline.log');
    this.logs = [];
    this.initializeLogDir();
  }

  initializeLogDir() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  log(level, message, data = null) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [${level}] ${message}`;
    const fullEntry = data ? `${logEntry} | ${JSON.stringify(data)}` : logEntry;
    
    this.logs.push(fullEntry);
    console.log(logEntry);
    
    if (data) {
      console.log(`  Details: ${JSON.stringify(data, null, 2)}`);
    }
  }

  saveLog() {
    fs.writeFileSync(this.logFile, this.logs.join('\n'));
  }
}

class ClaraPipeline {
  constructor() {
    this.logger = new PipelineLogger(LOGS_DIR);
    this.stats = {
      total_transcripts_processed: 0,
      successful_extractions: 0,
      successful_specs_generated: 0,
      successful_updates: 0,
      errors: 0,
      accounts_processed: []
    };
  }

  ensureDirectories() {
    [DATASET_DIR, OUTPUTS_DIR, LOGS_DIR].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * Pipeline A: Process demo calls
   */
  async runPipelineA() {
    this.logger.log('INFO', 'Starting Pipeline A: Demo Call Processing');

    const demoCalls = path.join(DATASET_DIR, 'demo_calls');
    const demoFiles = fs.readdirSync(demoCalls)
      .filter(f => f.endsWith('.txt'))
      .sort();

    for (const file of demoFiles) {
      try {
        const filePath = path.join(demoCalls, file);
        const transcript = fs.readFileSync(filePath, 'utf-8');
        this.stats.total_transcripts_processed++;

        // Extract account memo
        const accountMemo = extractAccountMemo(transcript);
        this.stats.successful_extractions++;

        // Generate account ID from filename
        const accountId = `account_${file.replace('.txt', '')}`;

        // Generate agent spec
        const agentSpec = generateAgentSpec(accountMemo, accountId);
        this.stats.successful_specs_generated++;

        // Create output directories
        const accountDir = path.join(OUTPUTS_DIR, 'accounts', accountId, 'v1');
        fs.mkdirSync(accountDir, { recursive: true });

        // Save extracted memo
        fs.writeFileSync(
          path.join(accountDir, 'account_memo.json'),
          JSON.stringify(accountMemo, null, 2)
        );

        // Save agent spec
        fs.writeFileSync(
          path.join(accountDir, 'agent_spec.json'),
          JSON.stringify(agentSpec, null, 2)
        );

        this.logger.log('SUCCESS', `Demo call processed: ${file}`, {
          account_id: accountId,
          industry: accountMemo.industry,
          categories: accountMemo.categories.length,
          integrations: accountMemo.integrations.length
        });

        this.stats.accounts_processed.push(accountId);

      } catch (error) {
        this.stats.errors++;
        this.logger.log('ERROR', `Failed to process demo call: ${file}`, {
          error: error.message,
          stack: error.stack
        });
      }
    }

    this.logger.log('INFO', 'Pipeline A completed');
  }

  /**
   * Pipeline B: Process onboarding calls and generate updates
   */
  async runPipelineB() {
    this.logger.log('INFO', 'Starting Pipeline B: Onboarding Call Processing');

    const onboardingCalls = path.join(DATASET_DIR, 'onboarding_calls');
    const onboardingFiles = fs.readdirSync(onboardingCalls)
      .filter(f => f.endsWith('.txt'))
      .sort();

    for (const file of onboardingFiles) {
      try {
        const filePath = path.join(onboardingCalls, file);
        const transcript = fs.readFileSync(filePath, 'utf-8');

        // Find corresponding demo call
        const demoFile = Object.keys(ACCOUNT_MAPPING).find(
          key => ACCOUNT_MAPPING[key] === file
        );

        if (!demoFile) {
          this.logger.log('WARN', `No corresponding demo call for: ${file}`);
          continue;
        }

        const accountId = `account_${demoFile.replace('.txt', '')}`;

        // Load v1 spec
        const v1SpecPath = path.join(OUTPUTS_DIR, 'accounts', accountId, 'v1', 'agent_spec.json');
        if (!fs.existsSync(v1SpecPath)) {
          this.logger.log('WARN', `V1 spec not found for account: ${accountId}`);
          continue;
        }

        const v1Spec = JSON.parse(fs.readFileSync(v1SpecPath, 'utf-8'));

        // Parse onboarding updates
        const updates = parseOnboardingUpdates(transcript);

        // Generate update patch
        const { patch, updatedSpec } = generateUpdatePatch(v1Spec, updates);

        // Generate changelog
        const changelog = generateChangelog(accountId, patch);

        // Create v2 output directory
        const v2Dir = path.join(OUTPUTS_DIR, 'accounts', accountId, 'v2');
        fs.mkdirSync(v2Dir, { recursive: true });

        // Save v2 spec
        fs.writeFileSync(
          path.join(v2Dir, 'agent_spec.json'),
          JSON.stringify(updatedSpec, null, 2)
        );

        // Save changelog
        fs.writeFileSync(
          path.join(v2Dir, 'changelog.json'),
          JSON.stringify(changelog, null, 2)
        );

        // Save patch for reference
        fs.writeFileSync(
          path.join(v2Dir, 'update_patch.json'),
          JSON.stringify(patch, null, 2)
        );

        this.stats.successful_updates++;

        this.logger.log('SUCCESS', `Onboarding call processed: ${file}`, {
          account_id: accountId,
          changes_detected: patch.total_changes,
          new_categories: updates.new_categories.length,
          new_integrations: updates.new_integrations.length
        });

      } catch (error) {
        this.stats.errors++;
        this.logger.log('ERROR', `Failed to process onboarding call: ${file}`, {
          error: error.message,
          stack: error.stack
        });
      }
    }

    this.logger.log('INFO', 'Pipeline B completed');
  }

  /**
   * Run both pipelines sequentially
   */
  async runFullPipeline() {
    const startTime = new Date();

    try {
      this.ensureDirectories();
      this.logger.log('INFO', 'Clara Answers Automation Pipeline Started');
      this.logger.log('INFO', `Dataset directory: ${DATASET_DIR}`);
      this.logger.log('INFO', `Output directory: ${OUTPUTS_DIR}`);

      // Run Pipeline A
      await this.runPipelineA();

      // Run Pipeline B
      await this.runPipelineB();

      const endTime = new Date();
      const duration = (endTime - startTime) / 1000;

      // Log final statistics
      this.logger.log('INFO', 'Pipeline execution completed', this.stats);
      this.logger.log('INFO', `Total execution time: ${duration.toFixed(2)}s`);

      // Print summary
      this.printSummary();

      // Save logs
      this.logger.saveLog();

      return { success: true, stats: this.stats };

    } catch (error) {
      this.logger.log('FATAL', 'Pipeline execution failed', {
        error: error.message,
        stack: error.stack
      });
      this.logger.saveLog();
      throw error;
    }
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('PIPELINE EXECUTION SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total Transcripts Processed: ${this.stats.total_transcripts_processed}`);
    console.log(`Successful Extractions: ${this.stats.successful_extractions}`);
    console.log(`Agent Specs Generated: ${this.stats.successful_specs_generated}`);
    console.log(`Successful Updates (v1→v2): ${this.stats.successful_updates}`);
    console.log(`Errors: ${this.stats.errors}`);
    console.log(`Accounts Processed: ${this.stats.accounts_processed.join(', ')}`);
    console.log(`Log file: ${this.logger.logFile}`);
    console.log('='.repeat(60) + '\n');
  }
}

// Main execution
const pipeline = new ClaraPipeline();
pipeline.runFullPipeline()
  .then(() => {
    console.log('✓ Pipeline execution completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('✗ Pipeline execution failed:', error);
    process.exit(1);
  });

export default { ClaraPipeline };
