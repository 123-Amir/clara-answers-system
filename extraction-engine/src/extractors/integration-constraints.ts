import { KEYWORDS } from '../config.js';

/**
 * Extract integration constraints from transcript
 * Looks for limitations, requirements, and restrictions
 */
export function extractIntegrationConstraints(text: string): string[] {
  const constraints: string[] = [];
  const lowerText = text.toLowerCase();

  // Key patterns for constraints
  const patterns = [
    /(?:must|must not|cannot|can not|requirement|constraint|limitation|not allowed|prohibited)[^.]+\./gi,
    /(?:do not|don't)[^.]+(?:call|transfer|route)[^.]*\./gi,
    /(?:only|never)[^.]*(?:during|after|before)[^.]+\./gi,
  ];

  for (const pattern of patterns) {
    const matches = text.match(pattern);
    if (matches) {
      constraints.push(
        ...matches.map(m => m.trim()).filter(m => m.length > 10)
      );
    }
  }

  // Also search for explicit constraint keywords
  for (const keyword of KEYWORDS.CONSTRAINT_KEYWORDS) {
    if (lowerText.includes(keyword)) {
      // Try to extract the full sentence
      const idx = lowerText.indexOf(keyword);
      const startIdx = Math.max(0, text.lastIndexOf('.', idx) + 1);
      const endIdx = text.indexOf('.', idx + keyword.length);
      
      if (endIdx > idx) {
        const sentence = text.substring(startIdx, endIdx + 1).trim();
        if (sentence.length > 10 && sentence.length < 200) {
          constraints.push(sentence);
        }
      }
    }
  }

  // Remove duplicates
  return Array.from(new Set(constraints));
}
