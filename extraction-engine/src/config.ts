/**
 * Configuration and pattern definitions
 */

export const PATHS = {
  TRANSCRIPTS_DIR: './datasets/transcripts',
  OUTPUTS_BASE: './outputs/accounts',
  VERSION: 'v1',
};

export const KEYWORDS = {
  COMPANY_INTRO: [
    'company name is',
    'we are',
    'this is',
    'i represent',
    'representing',
    'on behalf of',
    'call center for',
  ],
  BUSINESS_HOURS: [
    'business hours',
    'office hours',
    'open',
    'hours of operation',
    'available',
    'operating hours',
  ],
  ADDRESS_KEYWORDS: [
    'located at',
    'address is',
    'office at',
    'headquarters',
    'based in',
    'located in',
  ],
  EMERGENCY_KEYWORDS: [
    'emergency',
    'urgent',
    'critical',
    'life threat',
    'dispatch',
    'fire',
    'ambulance',
    ' 911',
    'immediate',
  ],
  SERVICE_KEYWORDS: [
    'fire protection',
    'hvac',
    'plumbing',
    'electrical',
    'heating',
    'cooling',
    'sprinkler',
    'alarm',
    'security',
    'maintenance',
    'repair',
  ],
  TRANSFER_KEYWORDS: [
    'transfer',
    'forward',
    'route',
    'connect',
    'send to',
    'dial',
    'call',
  ],
  CONSTRAINT_KEYWORDS: [
    'constraint',
    'limitation',
    'must',
    'must not',
    'cannot',
    'can not',
    'requirement',
    'requirement',
    'not allowed',
    'prohibited',
  ],
};

export const FILLER_WORDS = [
  'um',
  'uh',
  'like',
  'you know',
  'i mean',
  'basically',
  'actually',
  'so',
  'well',
  'anyway',
];

export const TIME_PATTERN = /(\d{1,2}):?(\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?/gi;
export const DAY_PATTERN = /monday|tuesday|wednesday|thursday|friday|saturday|sunday/gi;
export const PHONE_PATTERN = /(\d{3})[-.\s]?(\d{3})[-.\s]?(\d{4})/g;
export const ADDRESS_PATTERN = /(\d+)\s+([a-zA-Z\s]+),\s*([a-zA-Z\s]+),\s*([A-Z]{2})\s*(\d{5})?/;
