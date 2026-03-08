import { loadTranscripts } from './loaders/transcript-loader.js';
import { extractAllFields } from './processors/extractor.js';
import { generateAccountId } from './builders/account-id-generator.js';
import { buildAccountMemo, validateAccountMemo } from './builders/json-builder.js';
import { writeAccountMemo } from './writers/output-writer.js';
import { ProcessingResult } from './types.js';

/**
 * Main entry point
 * Orchestrates the entire extraction pipeline
 */
async function main(): Promise<void> {
  console.log('='.repeat(60));
  console.log('Clara Answers - Transcript Extraction Engine');
  console.log('='.repeat(60));

  try {
    // Step 1: Load transcripts
    console.log('\n[Main] Step 1: Loading transcripts...');
    const transcripts = await loadTranscripts();

    if (transcripts.length === 0) {
      console.warn('[Main] No transcripts found. Create sample files in datasets/transcripts/');
      return;
    }

    console.log(`[Main] Loaded ${transcripts.length} transcripts\n`);

    // Step 2: Process each transcript
    const results: ProcessingResult[] = [];

    for (let i = 0; i < transcripts.length; i++) {
      const transcript = transcripts[i];
      console.log(
        `\n[Main] Processing transcript ${i + 1}/${transcripts.length}: ${
          transcript.filename
        }`
      );

      try {
        // Extract fields
        const extractedFields = await extractAllFields(transcript);

        // Generate account ID
        const accountId = generateAccountId(i);

        // Build account memo
        const accountMemo = buildAccountMemo(
          accountId,
          extractedFields,
          transcript.filename
        );

        // Validate schema
        if (!validateAccountMemo(accountMemo)) {
          throw new Error('Invalid account memo schema');
        }

        // Write output
        const result = await writeAccountMemo(accountMemo);
        results.push(result);

        console.log(
          `[Main] ✓ Successfully processed ${accountId} (${result.fieldsExtracted}/11 fields, ${result.unknownsCount} unknowns)`
        );
      } catch (error) {
        console.error(
          `[Main] ✗ Error processing ${transcript.filename}:`,
          error
        );
        results.push({
          success: false,
          accountId: `acct_${String(i + 1).padStart(3, '0')}`,
          outputPath: '',
          fieldsExtracted: 0,
          unknownsCount: 0,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Step 3: Print summary report
    console.log('\n' + '='.repeat(60));
    console.log('EXTRACTION SUMMARY REPORT');
    console.log('='.repeat(60));

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    const totalFieldsExtracted = results
      .filter(r => r.success)
      .reduce((sum, r) => sum + r.fieldsExtracted, 0);
    const totalUnknowns = results
      .filter(r => r.success)
      .reduce((sum, r) => sum + r.unknownsCount, 0);

    console.log(`Total Transcripts:     ${transcripts.length}`);
    console.log(`Successful:            ${successful}`);
    console.log(`Failed:                ${failed}`);
    console.log(`Total Fields Extracted: ${totalFieldsExtracted}/${successful * 11}`);
    console.log(`Total Unknowns Found:  ${totalUnknowns}`);
    console.log(`Success Rate:          ${((successful / transcripts.length) * 100).toFixed(1)}%`);

    console.log('\nDetailed Results:');
    for (const result of results) {
      const status = result.success ? '✓' : '✗';
      console.log(
        `  ${status} ${result.accountId}: ${result.outputPath || result.error}`
      );
    }

    console.log('\n' + '='.repeat(60));
    console.log('All output files saved to: ./outputs/accounts/');
    console.log('='.repeat(60));
  } catch (error) {
    console.error('[Main] Fatal error:', error);
    process.exit(1);
  }
}

// Run main
main().catch(error => {
  console.error('Unhandled error:', error);
  process.exit(1);
});
