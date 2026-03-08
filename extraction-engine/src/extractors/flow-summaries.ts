/**
 * Generate flow summaries from extracted routing rules
 */
export function generateOfficeHoursFlowSummary(
  businessHours: any,
  officeRoutingRules: any[],
  emergencyRules: any[]
): string | null {
  if (!businessHours && officeRoutingRules.length === 0) {
    return null;
  }

  const parts: string[] = [];

  if (businessHours) {
    parts.push(
      `During business hours (${businessHours.days}, ${businessHours.start_time} - ${businessHours.end_time}):`
    );
  }

  if (officeRoutingRules.length > 0) {
    const destinations = officeRoutingRules
      .map(r => r.destination)
      .join(', ');
    parts.push(`Route incoming calls to: ${destinations}`);
  }

  if (emergencyRules.length > 0) {
    const emergencyDests = emergencyRules
      .map(r => r.destination)
      .join(', ');
    parts.push(`Emergency calls route to: ${emergencyDests}`);
  }

  return parts.length > 0 ? parts.join('. ') + '.' : null;
}

export function generateAfterHoursFlowSummary(text: string): string | null {
  const lowerText = text.toLowerCase();

  const afterHoursPatterns = [
    /after hours[^.]+\./i,
    /after business hours[^.]+\./i,
    /outside business hours[^.]+\./i,
    /after.*close[d]?[^.]+\./i,
    /on weekends[^.]+\./i,
    /on holidays[^.]+\./i,
  ];

  for (const pattern of afterHoursPatterns) {
    const match = text.match(pattern);
    if (match) {
      return match[0].trim();
    }
  }

  // If no explicit after-hours info, generate a default
  if (
    (lowerText.includes('business hours') || lowerText.includes('office hours')) &&
    lowerText.includes('after')
  ) {
    return 'After business hours, calls are routed according to emergency protocols.';
  }

  return null;
}
