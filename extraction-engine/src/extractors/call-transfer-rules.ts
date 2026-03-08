import { CallTransferRule } from '../types.js';

/**
 * Extract call transfer rules from transcript
 * Looks for patterns like "transfer calls to extension 123"
 */
export function extractCallTransferRules(text: string): CallTransferRule[] {
  const rules: CallTransferRule[] = [];

  // Key patterns for transfer rules
  const patterns = [
    /(?:transfer|forward|route|send|connect)[^.]*?(?:to|at)[\s:]*([^\n.,]+)[^.]*?(?:when|if|for)[\s]*([^\n.]+)\./gi,
    /(?:if|when)[^.]*?then[^.]*?transfer[^.]*?(?:to|at)[\s:]*([^\n.]+)\./gi,
    /extension[s]?\s*(\d+)[^.]*?(?:for|when)[\s]*([^\n.]+)\./gi,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1] && match[2]) {
        rules.push({
          destination: match[1].trim(),
          condition: match[2].trim(),
        });
      }
    }
  }

  // Also look for simpler patterns
  const simplePatterns = [
    /transfer.*?to\s+([^\n.,]+)/gi,
    /route.*?to\s+([^\n.,]+)/gi,
  ];

  for (const pattern of simplePatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1]) {
        const destination = match[1].trim();
        // Only add if it looks reasonable
        if (destination.length > 0 && destination.length < 100) {
          rules.push({
            destination,
            condition: 'Based on call routing rules',
          });
        }
      }
    }
  }

  // Remove duplicates
  const uniqueRules = Array.from(
    new Map(rules.map(r => [r.destination + r.condition, r])).values()
  );

  return uniqueRules;
}
