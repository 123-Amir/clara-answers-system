import { RoutingRule } from '../types.js';
import { PHONE_PATTERN } from '../config.js';

/**
 * Extract emergency routing rules from transcript
 * Looks for patterns like "emergency calls go to 555-1234"
 */
export function extractEmergencyRoutingRules(text: string): RoutingRule[] {
  const rules: RoutingRule[] = [];
  const lowerText = text.toLowerCase();

  // Key patterns for emergency routing
  const patterns = [
    /emergency[^.]*?(?:call|route|transfer|go|dispatch)[^.]*?(?:to|at|number)[\s:]*([\d\-.\s()]+)[^.]*\./gi,
    /dispatch[^.]*?(?:to|at|number)[\s:]*([\d\-.\s()]+)[^.]*\./gi,
    /emergency transfer[^.]*?(?:to|at)[\s:]*([^\n.]+)\./gi,
    /([0-9]{3}[-.\s]?[0-9]{3}[-.\s]?[0-9]{4})[^.]*emergency[^.]*\./gi,
  ];

  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      if (match[1]) {
        rules.push({
          condition: 'Emergency call',
          destination: match[1].trim(),
          notes: 'Extracted from transcript',
        });
      }
    }
  }

  // Also look for explicit emergency number mentions
  const phoneMatches = text.match(PHONE_PATTERN);
  if (phoneMatches) {
    const beforeContext = text.substring(
      Math.max(0, text.indexOf(phoneMatches[0]) - 50),
      text.indexOf(phoneMatches[0])
    );
    
    if (
      beforeContext.toLowerCase().includes('emergency') ||
      beforeContext.toLowerCase().includes('dispatch')
    ) {
      rules.push({
        condition: 'Emergency call',
        destination: phoneMatches[0],
        notes: 'Extracted from transcript context',
      });
    }
  }

  // Remove duplicates based on destination
  const uniqueRules = Array.from(
    new Map(rules.map(r => [r.destination, r])).values()
  );

  return uniqueRules;
}
