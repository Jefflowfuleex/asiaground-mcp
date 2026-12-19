# AsiaGround MCP & A2A

**AsiaGround is now [GroundCall](https://github.com/Jefflowfuleex/groundcall-mcp).** This repository preserves the earlier Singapore-operated sandbox. Use GroundCall for new integrations, examples and contributions.

[Current simulator](https://agents.talentpool.com.sg/) · [Current discovery metadata](https://agents.talentpool.com.sg/.well-known/agent.json) · [Migration steps](#quickstart)

Both versions use fictional examples. A preview sends no request to a worker. The legacy `payment_status` value `awaiting_invoice_approval` and the checkout wording in the old payment note describe a simulated order. The local engine returns `payment_link: null`.

## Quickstart

Use Node.js 18 or later. Clone the current repository in a separate directory so you can compare the two versions.

```sh
git clone https://github.com/Jefflowfuleex/groundcall-mcp.git
cd groundcall-mcp
npm test
```

GroundCall uses ES modules and needs no runtime dependency installation. Run `npm start` for MCP over standard input and output. Its A2A example is a separate read-only local catalog.

### Claude Desktop / Cursor MCP Config

Replace the old `asiaground` entry and its `bin/asiaground-mcp.js` path with the current server. Use the absolute path on your computer.

```json
{
  "mcpServers": {
    "groundcall": {
      "command": "node",
      "args": ["/absolute/path/to/groundcall-mcp/bin/groundcall-mcp.js"]
    }
  }
}
```

After reconnecting, call `list_regions` and choose a complete description from `example_descriptions`. Run the [storefront example](https://github.com/Jefflowfuleex/groundcall-mcp#what-the-sandbox-accepts) with `quote_task`. The Singapore on-site preview should return US$100 for the two-hour minimum. Singapore's remote example changed from US$35/hour to US$50/hour. Refresh cached rates and use a new preview ID in the current session.

To contribute, [add a screening test in GroundCall](https://github.com/Jefflowfuleex/groundcall-mcp#contribute-a-screening-test). Use fictional text and exclude personal data, credentials and private records.

## Coverage & Transparent Pricing

The table records the original AsiaGround simulation. Its time windows were illustrative estimates. For current examples, consult [GroundCall regions](https://github.com/Jefflowfuleex/groundcall-mcp#regions).

| Region | Core Cities | Remote Verification | On-Site Execution | Legacy example window |
| :--- | :--- | :--- | :--- | :--- |
| **SG** (Singapore) | Singapore | US$35/hr, 1h min (US$35) | US$50/hr, 2h min (US$100) | 2–6h remote / 4–12h on-site |
| **CN** (China) | Shenzhen, Shanghai, Beijing, Guangzhou, Yiwu, Hangzhou, Suzhou | US$30/hr, 1h min (US$30) | US$30/hr, 3h min (US$90) | 2–6h remote / 12–24h on-site |
| **SEA** (Southeast Asia) | Kuala Lumpur, Bangkok, Jakarta, Ho Chi Minh City, Hanoi, Manila | US$30/hr, 1h min (US$30) | US$30/hr, 2h min (US$60) | 2–8h remote / 12–24h on-site |
| **IN** (India) | Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Pune | US$30/hr, 1h min (US$30) | US$30/hr, 2h min (US$60) | 2–8h remote / 12–24h on-site |

## MCP Tools

The legacy interface exposed four tools. GroundCall retains the tool names. Quote and order previews require a fixed example. Current order IDs start with `GC-`.

1. `list_regions` — List covered APAC regions, cities, hourly rates, minimums, estimated windows, and whitelisted task categories.
2. `quote_task` — Run mandatory whitelist & blocklist compliance screening and return a deterministic itemized USD quote and evidence checklist.
3. `create_order` — Create a compliance-screened order with a deterministic `AG-YYYYMMDD-XXXXXX` ID in sandbox invoice approval mode.
4. `get_order_status` — Retrieve order status, payment approval state, timeline, and structured evidence schema (`geotagged_photos`, `verification_checklist`, `english_summary`, `completed_at`).

## Strict Whitelist Compliance Policy

AsiaGround accepted five commercial categories. GroundCall retains them as legacy aliases.

- `storefront_photo_check`
- `supplier_factory_verification`
- `local_phone_registry_check`
- `sample_pickup_inspection`
- `lawful_business_errand`

Requests involving private residences, personal surveillance/stalking, military/government/restricted facilities, harassment/impersonation, illegal or controlled goods, cash/crypto handoffs, or licensed medical/legal advice are prohibited. Automated screening can miss unsafe requests. A preview gives no permission to act.

## Historical reference

The rebrand introduced the line “Software has Tool Call. The physical world has GroundCall.”

The original [AsiaGround simulator](https://jefflowfuleex.github.io/asiaground-mcp/) and [agent metadata](https://jefflowfuleex.github.io/asiaground-mcp/.well-known/agent.json) are legacy links. To inspect the old code locally, use `git clone https://github.com/Jefflowfuleex/asiaground-mcp.git`, then run `npm test` from `asiaground-mcp/`. Use the [GroundCall README](https://github.com/Jefflowfuleex/groundcall-mcp) for current behavior.

## License

MIT — see [LICENSE](./LICENSE).
