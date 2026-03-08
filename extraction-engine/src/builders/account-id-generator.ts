/**
 * Generate sequential account IDs
 * acct_001, acct_002, acct_003, etc.
 */
export function generateAccountId(index: number): string {
  const paddedIndex = String(index + 1).padStart(3, '0');
  return `acct_${paddedIndex}`;
}
