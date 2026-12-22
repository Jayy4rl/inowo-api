import type { NextFunction, Request, Response } from "express";
import type { EventStatus } from "../types/contract";

export const ACTIVE_CACHE_CONTROL = "no-cache, max-age=0";
export const IMMUTABLE_CACHE_CONTROL = "public, max-age=31536000, immutable";

export function setDefaultGetCacheControl(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.method === "GET") {
    res.set("Cache-Control", ACTIVE_CACHE_CONTROL);
  }
  next();
}

export function setEventCacheControl(res: Response, status: EventStatus): void {
  if (status === "Ended" || status === "Cancelled") {
    res.set("Cache-Control", IMMUTABLE_CACHE_CONTROL);
  }
}
