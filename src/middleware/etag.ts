import { createHash } from "node:crypto";
import type { Request, Response } from "express";

export function sendImmutableJson(
  req: Request,
  res: Response,
  body: unknown
): void {
  const etag = `"${createHash("sha256").update(JSON.stringify(body)).digest("base64url")}"`;
  res.set("ETag", etag);

  const ifNoneMatch = req.get("If-None-Match");
  if (ifNoneMatch) {
    const matches = ifNoneMatch.split(",").some((candidate) => {
      const normalized = candidate.trim();
      return normalized === "*" || normalized === etag || normalized.replace(/^W\//, "") === etag;
    });
    if (matches) {
      res.status(304).end();
      return;
    }
  }

  res.json(body);
}
