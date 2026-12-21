import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "..");

describe("CHANGELOG.md", () => {
  it("exists at the repo root and follows Keep a Changelog", () => {
    const path = join(ROOT, "CHANGELOG.md");

    expect(existsSync(path), "CHANGELOG.md should exist at the repo root").toBe(true);

    const changelog = readFileSync(path, "utf8");
    expect(changelog).toContain("Keep a Changelog");
    expect(changelog).toContain("## [Unreleased]");
  });

  it("gives breaking changes their own recorded section", () => {
    const changelog = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8");

    // Consumers most need breaking changes recorded — the section the file
    // exists for, and the paginated sponsorships change predating it.
    expect(changelog).toMatch(/Breaking changes/);
    expect(changelog).toMatch(/sponsorships/);
  });

  it("has its updating process documented in CONTRIBUTING.md", () => {
    const path = join(ROOT, "CONTRIBUTING.md");

    expect(existsSync(path), "CONTRIBUTING.md should exist at the repo root").toBe(true);

    const contributing = readFileSync(path, "utf8");
    expect(contributing).toContain("CHANGELOG.md");
    expect(contributing).toContain("Unreleased");
  });
});
