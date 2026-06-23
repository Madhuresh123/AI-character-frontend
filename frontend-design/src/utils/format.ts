/**
 * Utility functions for text formatting.
 */

/**
 * Truncates a description string to a maximum length.
 * If the string length exceeds maxLength, it is truncated to exactly
 * maxLength characters followed by an ellipsis character ("…").
 * If the string length is maxLength or fewer, it is returned in full.
 *
 * @param text - The description text to potentially truncate
 * @param maxLength - Maximum number of characters before truncation (default: 120)
 * @returns The original text if within limit, or truncated text + "…"
 */
export function truncateDescription(text: string, maxLength: number = 120): string {
  if (text.length <= maxLength) {
    return text;
  }
  return text.slice(0, maxLength) + '…';
}
