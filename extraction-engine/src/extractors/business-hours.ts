import { KEYWORDS, TIME_PATTERN, DAY_PATTERN } from '../config.js';
import { BusinessHours } from '../types.js';

/**
 * Extract business hours from transcript
 * Looks for patterns like "Monday to Friday 8am to 5pm"
 */
export function extractBusinessHours(text: string): BusinessHours | null {
  const lowerText = text.toLowerCase();

  // Find a line mentioning business hours
  let hoursLine: string | null = null;
  for (const keyword of KEYWORDS.BUSINESS_HOURS) {
    const idx = lowerText.indexOf(keyword);
    if (idx !== -1) {
      // Get the line containing this keyword
      const lines = text.split('\n');
      const lineIdx = text.substring(0, idx).split('\n').length - 1;
      hoursLine = lines[lineIdx];
      break;
    }
  }

  if (!hoursLine) {
    return null;
  }

  // Extract days
  const dayMatches = hoursLine.match(DAY_PATTERN);
  let days = 'unknown';
  if (dayMatches && dayMatches.length >= 2) {
    days = `${dayMatches[0]} to ${dayMatches[dayMatches.length - 1]}`;
  } else if (dayMatches && dayMatches.length === 1) {
    days = dayMatches[0];
  }

  // Extract times
  const timeMatches = hoursLine.match(TIME_PATTERN);
  if (!timeMatches || timeMatches.length < 2) {
    return null;
  }

  const startTime = timeMatches[0].trim();
  const endTime = timeMatches[timeMatches.length - 1].trim();

  return {
    days,
    start_time: startTime,
    end_time: endTime,
  };
}
