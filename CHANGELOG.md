# Changelog

All notable changes to the public HTTP API of this project are documented in
this file. See [CONTRIBUTING.md](./CONTRIBUTING.md) for how and when to add
entries.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- `GET /api/events/:id/budget-total` — the sum of every active budget line's
  amount, with removed lines excluded, so clients no longer sum the
  `/budget-lines` array themselves.
- `GET /api/events/:id/receipts` — every payout of an event that has a receipt
  attached, in payout-id order, so clients no longer need to fetch every payout
  and filter client-side for a non-null `receipt_hash`.
- Per-section pagination on `GET /api/addresses/:address/activity`: alongside the
  shared `?limit=`/`?offset=`, each section accepts its own
  `?<section>_limit=`/`?<section>_offset=` (`organized`, `sponsorships`,
  `tickets`, `payouts_received`, `refunds`), falling back to the shared page
  when a section has no override. Shared-pagination behaviour is unchanged.
- This changelog itself, plus the documented process for keeping it current in
  [CONTRIBUTING.md](./CONTRIBUTING.md).

### Changed

- Nothing yet.

### Breaking changes

- None in this release. Going forward, any change that alters a response shape,
  status code, or the meaning of a query parameter is recorded here under
  "Breaking changes" *before* the release that ships it — the pagination change
  below is the kind of thing this section exists for.

## [1.0.0]

### Breaking changes (predating this changelog)

- `GET /api/events/:id/sponsorships` became paginated: the contract's
  `get_sponsorships` moved to a `(start, limit)` page of at most
  `MAX_SPONSORSHIP_PAGE` (50) entries, so the unpaginated (bare-array) response
  only covers an event's first 50 sponsorships; a busier event needs explicit
  `?limit=`/`?offset=` paging to see the rest.
