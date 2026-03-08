import { KEYWORDS } from '../config.js';
import { findLineWithKeyword } from '../processors/text-normalizer.js';

/**
 * Extract company name from transcript
 * Looks for patterns like "company name is XYZ", "we are ABC Corp", etc.
 */
export function extractCompanyName(text: string): string | null {
  const lowerText = text.toLowerCase();

  // Try to find company name with intro keywords
  for (const keyword of KEYWORDS.COMPANY_INTRO) {
    const idx = lowerText.indexOf(keyword);
    if (idx !== -1) {
      const afterKeyword = text.substring(idx + keyword.length);
      // Extract until period, comma, or newline
      const match = afterKeyword.match(/^\s*([^.,\n]+)/);
      if (match && match[1]) {
        const name = match[1].trim();
        // Filter out obvious non-names
        if (name.length > 2 && name.length < 100 && !name.includes('will')) {
          return name;
        }
      }
    }
  }

  // Try first sentence if it looks like a company intro
  const firstLine = text.split('\n')[0];
  if (
    firstLine &&
    firstLine.length < 100 &&
    (firstLine.includes('company') || firstLine.includes('call center'))
  ) {
    const match = firstLine.match(/[A-Z][a-zA-Z0-9\s&.,'-]+/);
    if (match) {
      return match[0].trim();
    }
  }

  return null;
}
