// Ayrshare API integration helper
export interface AyrsharePost {
  post: string;
  platforms: string[];
  media_urls?: string[];
  scheduleDate?: string;
  shortenLinks?: boolean;
  autoHashtag?: boolean;
}

export interface AyrshareResponse {
  status: string;
  id: string;
  postIds?: Record<string, string>;
  errors?: string[];
}

export const SUPPORTED_PLATFORMS = [
  { id: 'facebook', name: 'Facebook', icon: 'fab fa-facebook-f', color: 'text-blue-600' },
  { id: 'instagram', name: 'Instagram', icon: 'fab fa-instagram', color: 'text-pink-500' },
  { id: 'twitter', name: 'X (Twitter)', icon: 'fab fa-twitter', color: 'text-blue-400' },
  { id: 'linkedin', name: 'LinkedIn', icon: 'fab fa-linkedin', color: 'text-blue-700' },
  { id: 'tiktok', name: 'TikTok', icon: 'fab fa-tiktok', color: 'text-black' },
  { id: 'youtube', name: 'YouTube', icon: 'fab fa-youtube', color: 'text-red-600' },
  { id: 'pinterest', name: 'Pinterest', icon: 'fab fa-pinterest', color: 'text-red-500' },
  { id: 'reddit', name: 'Reddit', icon: 'fab fa-reddit', color: 'text-orange-600' },
  { id: 'snapchat', name: 'Snapchat', icon: 'fab fa-snapchat', color: 'text-yellow-400' },
  { id: 'telegram', name: 'Telegram', icon: 'fab fa-telegram', color: 'text-blue-500' },
  { id: 'threads', name: 'Threads', icon: 'fas fa-at', color: 'text-black' },
  { id: 'bluesky', name: 'Bluesky', icon: 'fas fa-cloud', color: 'text-sky-500' },
  { id: 'google_business', name: 'Google Business', icon: 'fab fa-google', color: 'text-green-600' }
];

export function getPlatformInfo(platformId: string) {
  return SUPPORTED_PLATFORMS.find(p => p.id === platformId) || {
    id: platformId,
    name: platformId,
    icon: 'fas fa-share-alt',
    color: 'text-gray-600'
  };
}
