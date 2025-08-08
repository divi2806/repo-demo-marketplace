/**
 * Convert a comma-separated string of numbers to Uint8Array
 * Used for converting stored private keys to the format needed by Solana
 */
export function Uint8ArrayFromString(str: string): Uint8Array {
  // Remove any whitespace and split by comma
  const values = str.trim().split(',').map(val => parseInt(val.trim(), 10));
  return new Uint8Array(values);
}

/**
 * Format a number with commas for thousands separators
 */
export function formatNumberWithCommas(num: number): string {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Truncate a string (like an address) to show beginning and end with ... in the middle
 */
export function truncateString(str: string, startChars: number = 6, endChars: number = 4): string {
  if (!str) return "";
  if (str.length <= startChars + endChars) return str;
  return `${str.substring(0, startChars)}...${str.substring(str.length - endChars)}`;
} 