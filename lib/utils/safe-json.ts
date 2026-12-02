/**
 * Safe JSON parsing utility to prevent DoS attacks and handle errors gracefully
 */
export function safeJsonParse<T = unknown>(json: string, fallback?: T): T | null {
  try {
    // Limit input size to prevent DoS attacks
    if (json.length > 10_000_000) {
      console.warn('[safeJsonParse] Input too large, rejecting');
      return fallback ?? null;
    }

    const parsed = JSON.parse(json);
    return parsed as T;
  } catch (error) {
    console.warn('[safeJsonParse] Failed to parse JSON:', error instanceof Error ? error.message : 'Unknown error');
    return fallback ?? null;
  }
}

/**
 * Strict JSON parse that throws on invalid input
 */
export function strictJsonParse<T = unknown>(json: string): T {
  if (json.length > 10_000_000) {
    throw new Error('JSON input too large');
  }

  try {
    return JSON.parse(json) as T;
  } catch (error) {
    throw new Error(`Invalid JSON: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
