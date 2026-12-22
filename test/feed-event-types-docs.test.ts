import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { FEED_EVENT_TYPES } from "../src/indexer/store";

const ROOT = join(__dirname, "..");
const LINK = "#feed-event-types";

describe("feed event type documentation", () => {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  const section = (readme.split("### Feed event types")[1] ?? "").split(/\n#{1,3} /)[0];
  const spec = parse(readFileSync(join(ROOT, "openapi.yaml"), "utf8")) as {
    paths: Record<string, { get: { description: string } }>;
  };

  it("README has one section listing every FeedEventType", () => {
    expect(section.length).toBeGreaterThan(0);
    for (const type of FEED_EVENT_TYPES) {
      expect(section, `README feed types section is missing ${type}`).toContain(`\`${type}\``);
    }
  });

  it("links to it from both activity endpoints' openapi descriptions", () => {
    expect(spec.paths["/api/activity"].get.description).toContain(LINK);
    expect(spec.paths["/api/addresses/{address}/activity"].get.description).toContain(LINK);
  });
});
