import { RoutingRule } from '../types.js';

/**
 * Extract non-emergency routing rules from transcript
 * Looks for patterns like "regular calls go to department X"
 */
export function extractNonEmergencyRoutingRules(text: string): RoutingRule[] {
  const rules: RoutingRule[] = [];
  const lowerText = text.toLowerCase();

  // Key patterns for non-emergency routing
  const patterns = [
    /(?:regular|non-emergency|business hours|scheduled)[^.]*?(?:call|route|transfer)[^.]*?(?:to|at)[\s:]*([^\n.]+)\./gi,
    /(?:office hours|business hours)[^.]*?(?:route|transfer|go)[\s:]*([^\n.]+)\./gi,
    /normal call[^.]*?(?:route|go|transfer)[\s:]*([^\n.]+)\./gi,
    /(?:during office hours|during business hours)[^.]*?(?:route|transfer)[\s:]*([^\n.]+)\./gi,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1]) {
        const dest = match[1].trim();
        if (dest.length > 0 && dest.length < 100) {
          rules.push({
            condition: 'Non-emergency / regular call',
            destination: dest,
            notes: 'Extracted from transcript',
          });
        }
      }
    }
  }

  // Remove duplicates
  const uniqueRules = Array.from(
    new Map(rules.map(r => [r.destination, r])).values()
  );

  return uniqueRules;
}
