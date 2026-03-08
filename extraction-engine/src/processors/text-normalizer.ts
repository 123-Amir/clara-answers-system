import { FILLER_WORDS } from '../config.js';

/**
 * Normalize transcript text for extraction
 * - Lowercase
 * - Remove extra whitespace
 * - Remove filler words
 * - Normalize punctuation
 */
export function normalizeText(text: string): string {
  if (!text) return '';

  // Convert to lowercase
  let normalized = text.toLowerCase();

  // Remove extra whitespace
  normalized = normalized.replace(/\s+/g, ' ').trim();

  // Remove filler words
  for (const filler of FILLER_WORDS) {
    const pattern = new RegExp(`\\b${filler}\\b`, 'gi');
    normalized = normalized.replace(pattern, '');
  }

  // Clean up remaining multiple spaces
  normalized = normalized.replace(/\s+/g, ' ').trim();

  return normalized;
}

/**
 * Split text into sentences
 */
export function splitIntoSentences(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 0);
}

/**
 * Extract a line containing a keyword
 */
export function findLineWithKeyword(text: string, keywords: string[]): string | null {
  const lines = text.split('\n');
  
  for (const line of lines) {
    const lowerLine = line.toLowerCase();
    for (const keyword of keywords) {
      if (lowerLine.includes(keyword.toLowerCase())) {
        return line;
      }
    }
  }
  
  return null;
}

/**
 * Extract text between start and end keywords
 */
export function extractBetween(
  text: string,
  startKeyword: string,
  endKeyword: string
): string | null {
  const lowerText = text.toLowerCase();
  const startIdx = lowerText.indexOf(startKeyword.toLowerCase());
  const endIdx = lowerText.indexOf(endKeyword.toLowerCase());

  if (startIdx === -1 || endIdx === -1 || startIdx >= endIdx) {
    return null;
  }

  return text.substring(startIdx + startKeyword.length, endIdx).trim();
}
