export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

export type PaginationParams =
  | {
      ok: true;
      /** False when the client sent neither `limit` nor `offset`. */
      paginated: boolean;
      limit: number;
      offset: number;
    }
  | { ok: false; error: string };

function parseNonNegativeInt(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : null;
}

/**
 * Reads `?limit=` and `?offset=`. Sending either one opts into pagination,
 * with `limit` defaulting to `defaultLimit` and `offset` to 0. `maxLimit`
 * lets a route cap `limit` below `MAX_LIMIT` to match a contract-side page
 * size (e.g. sponsorships, capped at the contract's `MAX_SPONSORSHIP_PAGE`).
 */
export function parsePagination(
  query: Record<string, unknown>,
  { defaultLimit = DEFAULT_LIMIT, maxLimit = MAX_LIMIT }: { defaultLimit?: number; maxLimit?: number } = {}
): PaginationParams {
  const { limit: rawLimit, offset: rawOffset } = query;
  if (rawLimit === undefined && rawOffset === undefined) {
    return { ok: true, paginated: false, limit: defaultLimit, offset: 0 };
  }

  const limit = rawLimit === undefined ? defaultLimit : parseNonNegativeInt(rawLimit);
  if (limit === null || limit < 1 || limit > maxLimit) {
    return { ok: false, error: `limit must be an integer between 1 and ${maxLimit}` };
  }

  const offset = rawOffset === undefined ? 0 : parseNonNegativeInt(rawOffset);
  if (offset === null) {
    return { ok: false, error: "offset must be a non-negative integer" };
  }

  return { ok: true, paginated: true, limit, offset };
}

/** Per-section `limit`/`offset` pair, for endpoints that paginate several lists at once. */
export interface SectionPage {
  limit: number;
  offset: number;
}

export type SectionPagination =
  | { ok: true; pages: Record<string, SectionPage> }
  | { ok: false; error: string };

/**
 * Parses the shared `?limit=`/`?offset=` page plus optional per-section
 * overrides of the form `?<section>_limit=`/`?<section>_offset=` (e.g.
 * `sponsorships_limit`), for endpoints that return several independently
 * paginable sections in one response. A section with no override falls back
 * to the shared page, so existing shared-pagination callers keep their exact
 * behaviour. Invalid values — shared or section-specific — are rejected.
 * A `*_limit`/`*_offset` parameter naming an unknown section is rejected
 * too rather than silently ignored: a typo like `sponsorship_limit` should
 * fail loudly, not quietly page nothing.
 */
export function parseSectionPagination(
  query: Record<string, unknown>,
  sections: readonly string[]
): SectionPagination {
  const shared = parsePagination(query);
  if (!shared.ok) return shared;

  const known = new Set(sections);
  for (const key of Object.keys(query)) {
    const match = /^(.+)_(limit|offset)$/.exec(key);
    if (match && !known.has(match[1])) {
      return { ok: false, error: `unknown pagination parameter "${key}"` };
    }
  }

  const pages: Record<string, SectionPage> = {};
  for (const section of sections) {
    let { limit, offset } = shared;
    const rawLimit = query[`${section}_limit`];
    if (rawLimit !== undefined) {
      const parsed = parseNonNegativeInt(rawLimit);
      if (parsed === null || parsed < 1 || parsed > MAX_LIMIT) {
        return {
          ok: false,
          error: `${section}_limit must be an integer between 1 and ${MAX_LIMIT}`,
        };
      }
      limit = parsed;
    }
    const rawOffset = query[`${section}_offset`];
    if (rawOffset !== undefined) {
      const parsed = parseNonNegativeInt(rawOffset);
      if (parsed === null) {
        return { ok: false, error: `${section}_offset must be a non-negative integer` };
      }
      offset = parsed;
    }
    pages[section] = { limit, offset };
  }

  return { ok: true, pages };
}

/** The ids `[start, start + length)` that exist, given `count` events numbered from 0. */
export function idRange(count: number, start = 0, length = count): number[] {
  const end = Math.min(start + length, count);
  return start >= end ? [] : Array.from({ length: end - start }, (_, i) => start + i);
}
