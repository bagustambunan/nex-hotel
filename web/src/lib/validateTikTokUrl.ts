// keep in sync with validTikTokUrl() in firestore.rules
const TIKTOK_URL =
  /^https:\/\/(www\.tiktok\.com\/@[A-Za-z0-9._]+\/video\/[0-9]+|vm\.tiktok\.com\/[A-Za-z0-9]+\/?)$/;

export const isTikTokUrl = (url: string) => TIKTOK_URL.test(url.trim());
