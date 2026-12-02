import { describe, expect, it } from "vitest";
import { verifyCitations } from "../src/server/citations";

const sources = [{ id: "team-members" }, { id: "workspace-roles" }];
describe("Grounded citation membership", () => {
  it("accepts individual and combined retrieved policy IDs", () => {
    expect(() =>
      verifyCitations(
        "Invite members [team-members]. Check your role [team-members, workspace-roles].",
        sources,
      ),
    ).not.toThrow();
  });
  it.each([
    "A claim [team-members, fabricated-policy]. A second claim [team-members].",
    "A claim [fabricated-policy].",
    "A claim [1].",
    "A claim with no policy citation.",
  ])("rejects unsupported or absent citations: %s", (text) => {
    expect(() => verifyCitations(text, sources)).toThrow(
      "citation verification",
    );
  });
  it("does not interpret code subscripts or a Markdown link label as a citation", () => {
    expect(() =>
      verifyCitations(
        'Use `headers["Authorization"]`.\n```js\nvalues[0]\n```\n[Open settings](/settings) [team-members]',
        sources,
      ),
    ).not.toThrow();
  });
  it("does not accept a citation hidden only in code", () => {
    expect(() => verifyCitations("`[team-members]`", sources)).toThrow(
      "citation verification",
    );
  });
});
