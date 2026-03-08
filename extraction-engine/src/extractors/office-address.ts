import { KEYWORDS, ADDRESS_PATTERN } from '../config.js';
import { OfficeAddress } from '../types.js';

/**
 * Extract office address from transcript
 * Looks for patterns like "123 Main St, Springfield, IL 62701"
 * Returns null if not found (non-hallucination)
 */
export function extractOfficeAddress(text: string): OfficeAddress | null {
  const lowerText = text.toLowerCase();

  // Find context around address keywords
  for (const keyword of KEYWORDS.ADDRESS_KEYWORDS) {
    const idx = lowerText.indexOf(keyword);
    if (idx !== -1) {
      const afterKeyword = text.substring(idx);
      const match = afterKeyword.match(ADDRESS_PATTERN);
      
      if (match && match.length >= 5) {
        return {
          street: `${match[1]} ${match[2]}`.trim(),
          city: match[3].trim(),
          state: match[4].trim(),
          zip: match[5] ? match[5].trim() : '',
        };
      }
    }
  }

  // Try to find any address pattern in the text
  const match = text.match(ADDRESS_PATTERN);
  if (match && match.length >= 5) {
    return {
      street: `${match[1]} ${match[2]}`.trim(),
      city: match[3].trim(),
      state: match[4].trim(),
      zip: match[5] ? match[5].trim() : '',
    };
  }

  return null;
}
