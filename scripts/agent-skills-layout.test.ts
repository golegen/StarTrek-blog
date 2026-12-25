import { lstatSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { packAgentSkill } from "./vite-agent-skill-zip.ts";

/**
 * Skills live in `.agents/skills`, where most coding agents look. The Skill
 * that is published to users is installed by them, not loaded from the
 * repository, so it has none.
 */
const root = path.resolve(import.meta.dirname, "..");
const PUBLISHED = "StarTrek-blog";

const skills = readdirSync(path.join(root, ".agents/skills")).filter((name) =>
  lstatSync(path.join(root, ".agents/skills", name)).isDirectory(),
);
const internal = skills.filter((name) => name !== PUBLISHED);

describe("agent skills", () => {
  it("marks every internal skill so an installer does not offer it", () => {
    for (const name of internal) {
      const skill = readFileSync(
        path.join(root, ".agents/skills", name, "SKILL.md"),
        "utf8",
      );
      const frontmatter = skill.slice(0, skill.indexOf("\n---", 3));
      expect(frontmatter, name).toMatch(/^metadata:\n\s+internal: true$/m);
    }
  });

  it("packs the published skill alone into the zip the Worker serves", () => {
    const folders = new Set(
      Object.keys(unzipSync(packAgentSkill(root))).map(
        (name) => name.split("/")[0],
      ),
    );
    expect([...folders]).toEqual([PUBLISHED]);
  });
});
