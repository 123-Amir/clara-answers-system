import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { AccountMemo, ProcessingResult } from '../types.js';
import { PATHS } from '../config.js';

/**
 * Write account memo to output directory
 * Creates folder structure: outputs/accounts/<account_id>/v1/account_memo.json
 */
export async function writeAccountMemo(
  memo: AccountMemo
): Promise<ProcessingResult> {
  try {
    const accountDir = join(PATHS.OUTPUTS_BASE, memo.account_id, PATHS.VERSION);

    // Create directory structure
    await mkdir(accountDir, { recursive: true });

    // Write account memo JSON
    const outputPath = join(accountDir, 'account_memo.json');
    const jsonContent = JSON.stringify(memo, null, 2);

    await writeFile(outputPath, jsonContent, 'utf-8');

    console.log(`[Writer] Successfully wrote: ${outputPath}`);

    return {
      success: true,
      accountId: memo.account_id,
      outputPath,
      fieldsExtracted: countExtractedFields(memo),
      unknownsCount: memo.questions_or_unknowns.length,
    };
  } catch (error) {
    console.error('[Writer] Error writing account memo:', error);
    return {
      success: false,
      accountId: memo.account_id,
      outputPath: '',
      fieldsExtracted: 0,
      unknownsCount: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Count how many fields were successfully extracted
 */
function countExtractedFields(memo: AccountMemo): number {
  let count = 0;

  if (memo.company_name) count++;
  if (memo.business_hours) count++;
  if (memo.office_address) count++;
  if (memo.services_supported.length > 0) count++;
  if (memo.emergency_definition.length > 0) count++;
  if (memo.emergency_routing_rules.length > 0) count++;
  if (memo.non_emergency_routing_rules.length > 0) count++;
  if (memo.call_transfer_rules.length > 0) count++;
  if (memo.integration_constraints.length > 0) count++;
  if (memo.office_hours_flow_summary) count++;
  if (memo.after_hours_flow_summary) count++;

  return count;
}
