import { KEYWORDS } from '../config.js';

/**
 * Extract services supported from transcript
 * Looks for service keywords like "fire protection", "HVAC", "plumbing", etc.
 */
export function extractServicesSupported(text: string): string[] {
  const lowerText = text.toLowerCase();
  const services: string[] = [];
  const foundServices = new Set<string>();

  for (const service of KEYWORDS.SERVICE_KEYWORDS) {
    if (lowerText.includes(service)) {
      // Capitalize first letter
      const formatted =
        service.charAt(0).toUpperCase() + service.slice(1).toLowerCase();
      foundServices.add(formatted);
    }
  }

  return Array.from(foundServices);
}
