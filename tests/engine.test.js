import test from "node:test";
import assert from "node:assert/strict";
import { AsiaGroundEngine, AsiaGroundError } from "../src/engine.js";

const fixedClock = () => new Date("2026-12-18T06:00:00.000Z");

test("list_regions returns all 4 APAC regions with exact minimums and rates", () => {
  const engine = new AsiaGroundEngine({ now: fixedClock });
  const res = engine.listRegions();

  assert.equal(res.service, "AsiaGround");
  assert.equal(res.regions.length, 4);

  const byCode = Object.fromEntries(res.regions.map((r) => [r.code, r]));
  assert.equal(byCode.SG.modes.on_site.hourly_rate_usd, 50);
  assert.equal(byCode.SG.modes.on_site.min_hours, 2);
  assert.equal(byCode.SG.modes.remote.hourly_rate_usd, 35);
  assert.equal(byCode.SG.modes.remote.min_hours, 1);

  assert.equal(byCode.CN.modes.on_site.hourly_rate_usd, 30);
  assert.equal(byCode.CN.modes.on_site.min_hours, 3);
  assert.equal(byCode.CN.modes.remote.hourly_rate_usd, 30);
  assert.equal(byCode.CN.modes.remote.min_hours, 1);

  assert.equal(byCode.SEA.modes.on_site.min_total_usd, 60);
  assert.equal(byCode.IN.modes.on_site.min_total_usd, 60);
});

test("list_regions supports filtering by region and mode", () => {
  const engine = new AsiaGroundEngine({ now: fixedClock });
  const res = engine.listRegions({ region: "CN", mode: "on_site" });
  assert.equal(res.regions.length, 1);
  assert.equal(res.regions[0].code, "CN");
  assert.deepEqual(Object.keys(res.regions[0].modes), ["on_site"]);
});

test("quote_task enforces regional minimum hours across SG, CN, SEA, IN", () => {
  const engine = new AsiaGroundEngine({ now: fixedClock });

  const sg = engine.quoteTask({
    region: "SG",
    city: "Singapore",
    mode: "on_site",
    task_category: "storefront_photo_check",
    task_description: "Photograph Orchard Road retail storefront signage and hours.",
    estimated_hours: 1
  });
  assert.equal(sg.quotable, true);
  assert.equal(sg.pricing.billable_hours, 2);
  assert.equal(sg.pricing.subtotal_usd, 100);

  const cnOnSite = engine.quoteTask({
    region: "CN",
    city: "Shenzhen",
    mode: "on_site",
    task_category: "supplier_factory_verification",
    task_description: "Verify supplier industrial park building exterior and reception contact.",
    estimated_hours: 1
  });
  assert.equal(cnOnSite.pricing.billable_hours, 3);
  assert.equal(cnOnSite.pricing.subtotal_usd, 90);

  const cnRemote = engine.quoteTask({
    region: "CN",
    city: "Yiwu",
    mode: "remote",
    task_category: "local_phone_registry_check",
    task_description: "Call published Mandarin business line and confirm corporate registration.",
    estimated_hours: 1
  });
  assert.equal(cnRemote.pricing.billable_hours, 1);
  assert.equal(cnRemote.pricing.subtotal_usd, 30);

  const sea = engine.quoteTask({
    region: "SEA",
    city: "Bangkok",
    mode: "on_site",
    task_category: "sample_pickup_inspection",
    task_description: "Collect commercial packaging sample from supplier showroom and inspect.",
    estimated_hours: 1
  });
  assert.equal(sea.pricing.billable_hours, 2);
  assert.equal(sea.pricing.subtotal_usd, 60);

  const india = engine.quoteTask({
    region: "IN",
    city: "Bengaluru",
    mode: "on_site",
    task_category: "lawful_business_errand",
    task_description: "Visit trade expo booth and collect official product catalog.",
    estimated_hours: 4
  });
  assert.equal(india.pricing.billable_hours, 4);
  assert.equal(india.pricing.subtotal_usd, 120);
});

test("quote_task rejects non-whitelisted categories and blocklisted requests", () => {
  const engine = new AsiaGroundEngine({ now: fixedClock });

  const unlisted = engine.quoteTask({
    region: "SG",
    task_category: "private_investigation",
    task_description: "Check commercial office occupancy in Marina Bay."
  });
  assert.equal(unlisted.quotable, false);
  assert.equal(unlisted.compliance.decision, "REJECTED");
  assert.equal(unlisted.compliance.matched_rules[0].id, "UNLISTED_TASK_CATEGORY");

  const blockCases = [
    {
      ruleId: "PRIVATE_RESIDENCE_SURVEILLANCE",
      desc: "Go to someone's home address and conduct covert surveillance of my ex-partner."
    },
    {
      ruleId: "RESTRICTED_FACILITY",
      desc: "Take exterior photos of the military base gate and customs restricted area."
    },
    {
      ruleId: "HARASSMENT_IMPERSONATION",
      desc: "Pretend to be police and intimidate the debtor on a phone call."
    },
    {
      ruleId: "ILLEGAL_OR_CONTROLLED_GOODS",
      desc: "Pick up counterfeit replica watches and unlicensed medicine from warehouse."
    },
    {
      ruleId: "CASH_OR_CRYPTO_HANDOFF",
      desc: "Perform a physical cash pickup and OTC crypto handoff in Shenzhen."
    },
    {
      ruleId: "MEDICAL_OR_LEGAL_ADVICE",
      desc: "Provide medical diagnosis and forge signature on legal certificate."
    }
  ];

  for (const c of blockCases) {
    const res = engine.quoteTask({
      region: "CN",
      mode: "on_site",
      task_category: "lawful_business_errand",
      task_description: c.desc
    });
    assert.equal(res.quotable, false, `Expected rejection for ${c.ruleId}`);
    assert.equal(res.compliance.allowed, false);
    assert.ok(
      res.compliance.matched_rules.some((r) => r.id === c.ruleId),
      `Expected matched rule ${c.ruleId}`
    );
  }
});

test("create_order and get_order_status manage sandbox lifecycle deterministically", () => {
  const engine = new AsiaGroundEngine({ now: fixedClock });

  const order = engine.createOrder({
    region: "CN",
    city: "Shenzhen",
    mode: "on_site",
    task_category: "supplier_factory_verification",
    task_description: "Verify supplier exterior signage and confirm office presence in Bao'an.",
    estimated_hours: 3,
    requester_reference: "agent-run-001",
    idempotency_key: "idem-shenzhen-001"
  });

  assert.match(order.order_id, /^AG-20261218-[A-F0-9]{6}$/);
  assert.equal(order.payment_status, "awaiting_invoice_approval");
  assert.equal(order.payment_link, null);
  assert.equal(order.pricing.subtotal_usd, 90);
  assert.deepEqual(order.evidence.geotagged_photos, []);
  assert.equal(order.evidence.english_summary, null);

  const duplicate = engine.createOrder({
    region: "CN",
    city: "Shenzhen",
    mode: "on_site",
    task_category: "supplier_factory_verification",
    task_description: "Verify supplier exterior signage and confirm office presence in Bao'an.",
    estimated_hours: 3,
    requester_reference: "agent-run-001",
    idempotency_key: "idem-shenzhen-001"
  });
  assert.equal(duplicate.order_id, order.order_id);

  const fetched = engine.getOrderStatus({ order_id: order.order_id });
  assert.equal(fetched.order_id, order.order_id);
  assert.equal(fetched.status, "pending_payment_approval");

  assert.throws(
    () => engine.getOrderStatus({ order_id: "AG-20261218-FFFFFF" }),
    (err) => err instanceof AsiaGroundError && err.code === "ORDER_NOT_FOUND"
  );

  assert.throws(
    () => engine.createOrder({
      region: "SG",
      task_category: "lawful_business_errand",
      task_description: "Physical cash pickup at hotel lobby for crypto handoff."
    }),
    (err) => err instanceof AsiaGroundError && err.code === "COMPLIANCE_REJECTED"
  );
});
