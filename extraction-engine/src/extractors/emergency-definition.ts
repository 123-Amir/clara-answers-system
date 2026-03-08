/**
 * Extract emergency definition from transcript
 * Looks for sentences that define what is considered an emergency
 */
export function extractEmergencyDefinition(text: string): string[] {
  const lowerText = text.toLowerCase();
  const definitions: string[] = [];

  // Key patterns for emergency definitions
  const patterns = [
    /emergency[^.]*?(is|means|defined as|includes)[^.]+\./gi,
    /treat as emergency[^.]+\./gi,
    /(sprinkler leak|fire alarm|life threat|immediate danger)[^.]*\./gi,
    /any call.*(?:fire|ambulance|dispatch|911)[^.]*\./gi,
  ];

  for (const pattern of patterns) {
    const matches = text.match(pattern);
    if (matches) {
      definitions.push(...matches.map(m => m.trim()));
    }
  }

  // Remove duplicates
  const uniqueDefs = Array.from(new Set(definitions));
  
  return uniqueDefs;
}
