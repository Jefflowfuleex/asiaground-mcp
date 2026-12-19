import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AGENT_CARD_PATH = path.resolve(__dirname, "./fixtures/agent-pre-retirement.json");
const NOJEKYLL_PATH = path.resolve(__dirname, "../docs/.nojekyll");

test("Historical card preserves the pre-retirement sandbox contract", () => {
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

test("retired public discovery exposes no tools or endpoint", () => {
  const read = name => fs.readFileSync(path.join(__dirname, "../docs", name), "utf8");
  const card = JSON.parse(read(".well-known/agent.json"));
  assert.equal(card.status, "retired");
  assert.deepEqual(card.skills, []);
  assert.equal(card.successorWebsite, "https://mybx.io/");
  for (const k of ["url","paymentMode","endpoint","authentication"]) assert.equal(k in card, false);
  assert.ok(Object.values(card.capabilities).every(v => v === false));
  const html = read("index.html");
  assert.match(html, /href="https:\/\/mybx\.io\/"/);
  assert.doesNotMatch(html, /<script|<form|http-equiv="refresh"|agents\.talentpool/i);
  assert.match(read("llms.txt"), /retired/);
});
