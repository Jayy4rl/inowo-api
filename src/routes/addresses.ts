import { Router, Request, Response } from "express";
import { Address, StrKey, xdr } from "@stellar/stellar-sdk";
import { getIndexerDb } from "../lib/indexerDb";
import { parsePagination, parseSectionPagination } from "../lib/pagination";
import { simulateContractCall } from "../lib/stellar";
import { serializeOrganizerStats } from "../lib/serialize";
import type { ActivityRow, RefundActivityRow } from "../indexer/store";

const router = Router();

// Mirrors MAX_ORGANIZER_EVENTS_PAGE in inowo-Contract/src/lib.rs.
const MAX_ORGANIZER_EVENTS_PAGE = 50;

// The activity response's five sections, in response order. Each is also the
// namespace of its own pagination overrides — ?sponsorships_limit= pages the
// sponsorships section differently from the rest, and so on.
const ACTIVITY_SECTIONS = [
  "organized",
  "sponsorships",
  "tickets",
  "payouts_received",
  "refunds",
] as const;

function validAddress(req: Request, res: Response): string | null {
  const address = req.params.address as string;
  if (!StrKey.isValidEd25519PublicKey(address)) {
    res.status(400).json({ error: "address must be a valid Stellar public key" });
    return null;
  }
  return address;
}

function activity(row: ActivityRow) {
  return {
    event_id: row.eventId,
    ...(row.amount !== null ? { amount: row.amount } : {}),
    ...(row.ticketId !== null ? { ticket_id: row.ticketId } : {}),
    tx_hash: row.txHash,
  };
}

function refundActivity(row: RefundActivityRow) {
  return { type: row.type, ...activity(row) };
}

router.get("/:address/activity", async (req: Request, res: Response) => {
  const address = validAddress(req, res);
  if (!address) return;

  // Shared ?limit=/?offset= pages every section the same way it always has;
  // a ?<section>_limit=/?<section>_offset= pair overrides that section alone
  // (e.g. more sponsorships but fewer tickets), falling back to the shared
  // page for any section without its own override.
  const pages = parseSectionPagination(req.query, ACTIVITY_SECTIONS);
  if (!pages.ok) {
    res.status(400).json({ error: pages.error });
    return;
  }

  const db = getIndexerDb();
  const { organized, sponsorships, tickets, payouts_received, refunds } = pages.pages;
  res.json({
    organized: db.listOrganized(address, organized.limit, organized.offset).map(activity),
    sponsorships: db
      .listSponsorshipsByAddress(address, sponsorships.limit, sponsorships.offset)
      .map(activity),
    tickets: db.listTicketsByAddress(address, tickets.limit, tickets.offset).map(activity),
    payouts_received: db
      .listPayoutsReceived(address, payouts_received.limit, payouts_received.offset)
      .map(activity),
    refunds: db
      .listRefundsByAddress(address, refunds.limit, refunds.offset)
      .map(refundActivity),
  });
});

router.get("/:address/payouts-received-total", async (req: Request, res: Response) => {
  const address = validAddress(req, res);
  if (!address) return;

  res.json({
    address,
    total_received: getIndexerDb().sumPayoutsReceived(address),
  });
});

// On-chain track record straight from the contract's OrganizerStats, not the
// indexer's reconstruction — correct even if the indexer db was never seeded
// or an event predates it. All zeros for an address that has never organized.
router.get("/:address/organizer-stats", async (req: Request, res: Response) => {
  const address = validAddress(req, res);
  if (!address) return;

  const stats = await simulateContractCall(
    "get_organizer_stats",
    new Address(address).toScVal()
  );
  res.json(serializeOrganizerStats(stats));
});

router.get("/:address/organizer-events", async (req: Request, res: Response) => {
  const address = validAddress(req, res);
  if (!address) return;

  const page = parsePagination(req.query, { maxLimit: MAX_ORGANIZER_EVENTS_PAGE });
  if (!page.ok) {
    res.status(400).json({ error: page.error });
    return;
  }

  const addressScVal = new Address(address).toScVal();
  const [ids, stats] = await Promise.all([
    simulateContractCall(
      "get_organizer_events",
      addressScVal,
      xdr.ScVal.scvU32(page.offset),
      xdr.ScVal.scvU32(page.limit)
    ),
    simulateContractCall("get_organizer_stats", addressScVal),
  ]);

  res.json({
    data: ids as number[],
    total: serializeOrganizerStats(stats).events_created,
    limit: page.limit,
    offset: page.offset,
  });
});

export default router;
