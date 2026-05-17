import { logger } from "./logger";

export function parseDate(value: string): Date | null {
    if (!value || value === '') return null;
    
    const timestamp = Date.parse(value);
    if (isNaN(timestamp)) {
        logger.warn(`Invalid date: "${value}", using current date as fallback`);
        return new Date();
    }
    return new Date(timestamp);
};

export function parseIntWithDefault(value: string, defaultValue: number = 0): number {
    if (!value || value === '') return defaultValue;
    const parsed = parseInt(value);
    return isNaN(parsed) ? defaultValue : parsed;
};

export function truncateString(value: string, maxLength: number = 50): string {
    if (!value) return '';
    return value.length > maxLength ? value.substring(0, maxLength) : value;
};

export function parseFloatWithDefault(value: string, defaultValue: number = 0): number {
    if (!value || value === '') return defaultValue;
    const parsed = parseFloat(value);
    return isNaN(parsed) ? defaultValue : parsed;
};

// Search by single OR multiple values → return all matching keys
export function getKeysByValue<K, V>(
  map: Map<K, V>,
  searchValue: V | V[]
): K[] {
  const searchSet = new Set(
    Array.isArray(searchValue) ? searchValue : [searchValue]
  );

  const keys: K[] = [];

  for (const [key, value] of map.entries()) {
    if (searchSet.has(value)) {
      keys.push(key);
    }
  }

  return keys;
}

export function getKeysByPredicate<K, V>(
  map: Map<K, V>,
  predicate: (value: V) => boolean
): K[] {
  const keys: K[] = [];

  for (const [key, value] of map.entries()) {
    if (predicate(value)) {
      keys.push(key);
    }
  }

  return keys;
}
