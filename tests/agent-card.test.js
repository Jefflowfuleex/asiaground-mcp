import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AGENT_CARD_PATH = path.resolve(__dirname, "../docs/.well-known/agent.json");
const NOJEKYLL_PATH = path.resolve(__dirname, "../docs/.nojekyll");

test("A2A agent.json is valid JSON matching AsiaGround schema and GitHub Pages endpoints", () => {
  assert.ok(fs.existsSync(NOJEKYLL_PATH), "docs/.nojekyll must exist so GitHub Pages serves .well-known/");
  const raw = fs.readFileSync(AGENT_CARD_PATH, "utf8");
  const card = JSON.parse(raw);

  assert.equal(card.name, "AsiaGround");
  assert.equal(card.url, "https://jefflowfuleex.github.io/asiaground-mcp/");
  assert.equal(card.paymentMode, "sandbox_invoice_approval");
  assert.deepEqual(card.coverage.regions, ["SG", "CN", "SEA", "IN"]);
  assert.equal(card.skills.length, 4);
  assert.deepEqual(
    card.skills.map((s) => s.id),
    ["list_regions", "quote_task", "create_order", "get_order_status"]
  );
  assert.equal(card.compliance.whitelistedCategories.length, 5);
});
