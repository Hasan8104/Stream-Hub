export const BRAND_CONFIG = {
  name: 'StreamHub',
  tagline: 'Creator Video Platform',
  ownerChannelId: 'channel-owner',
  ownerHandle: '@streamhub_creator',
  ownerName: 'StreamHub Studio',
} as const;

export const VIDEO_CATEGORIES = [
  'All',
  'Tech',
  'Coding',
  'Vlogs',
  'Tutorials',
  'Gaming',
  'Music',
  'Design',
  'Science',
] as const;

export type VideoCategory = (typeof VIDEO_CATEGORIES)[number];
