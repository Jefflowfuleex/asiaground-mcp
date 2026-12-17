> **Rebranded to GroundCall (Global)**
>
> AsiaGround has been rebranded and expanded globally as **GroundCall** — *"Software has Tool Call. The physical world has GroundCall."*
>
> - **New GitHub Repository:** https://github.com/Jefflowfuleex/groundcall-mcp
> - **New Global Landing Page & Simulator:** https://jefflowfuleex.github.io/groundcall-mcp/
> - **New Google A2A Agent Card:** https://jefflowfuleex.github.io/groundcall-mcp/.well-known/agent.json
>
> This repository is kept as a redirect archive. Please use groundcall-mcp for all new integrations.

# AsiaGround MCP & A2A

**The A2A & MCP ground-execution layer for Singapore, China, Southeast Asia, and India.**

AsiaGround is a Singapore-operated commercial ground-execution interface that allows AI agents to discover regional coverage, run strict whitelist compliance screening, calculate deterministic USD quotes, and place sandbox orders for physical and remote business verifications across APAC.

- **Landing Page & Interactive Simulator:** https://jefflowfuleex.github.io/asiaground-mcp/
- **Google A2A Agent Card:** https://jefflowfuleex.github.io/asiaground-mcp/.well-known/agent.json
- **Runtime:** Node.js 18+ (ESM, zero external runtime dependencies)
- **Payment Mode:** Sandbox preview (`payment_status: "awaiting_invoice_approval"`); live Stripe auto-checkout is enabled per verified partner.

## Coverage & Transparent Pricing

| Region | Core Cities | Remote Verification | On-Site Execution | Typical SLA |
| :--- | :--- | :--- | :--- | :--- |
| **SG** (Singapore) | Singapore | US$35/hr, 1h min (US$35) | US$50/hr, 2h min (US$100) | 2–6h remote / 4–12h on-site |
| **CN** (China) | Shenzhen, Shanghai, Beijing, Guangzhou, Yiwu, Hangzhou, Suzhou | US$30/hr, 1h min (US$30) | US$30/hr, 3h min (US$90) | 2–6h remote / 12–24h on-site |
| **SEA** (Southeast Asia) | Kuala Lumpur, Bangkok, Jakarta, Ho Chi Minh City, Hanoi, Manila | US$30/hr, 1h min (US$30) | US$30/hr, 2h min (US$60) | 2–8h remote / 12–24h on-site |
| **IN** (India) | Bengaluru, Mumbai, Delhi NCR, Hyderabad, Chennai, Pune | US$30/hr, 1h min (US$30) | US$30/hr, 2h min (US$60) | 2–8h remote / 12–24h on-site |

## MCP Tools

1. `list_regions` — List covered APAC regions, cities, hourly rates, minimums, SLAs, and whitelisted task categories.
2. `quote_task` — Run mandatory whitelist & blocklist compliance screening and return a deterministic itemized USD quote and evidence checklist.
3. `create_order` — Create a compliance-screened order with a deterministic `AG-YYYYMMDD-XXXXXX` ID in sandbox invoice approval mode.
4. `get_order_status` — Retrieve order status, payment approval state, timeline, and structured evidence schema (`geotagged_photos`, `verification_checklist`, `english_summary`, `completed_at`).

## Quickstart

```bash
git clone https://github.com/Jefflowfuleex/asiaground-mcp.git
cd asiaground-mcp
npm test
npm start
```

### Claude Desktop / Cursor MCP Config

```json
{
  "mcpServers": {
    "asiaground": {
      "command": "node",
      "args": ["/absolute/path/to/asiaground-mcp/bin/asiaground-mcp.js"]
    }
  }
}
```

## Strict Whitelist Compliance Policy

Only five commercial B2B task categories are permitted:

- `storefront_photo_check`
- `supplier_factory_verification`
- `local_phone_registry_check`
- `sample_pickup_inspection`
- `lawful_business_errand`

Requests involving private residences, personal surveillance/stalking, military/government/restricted facilities, harassment/impersonation, illegal or controlled goods, cash/crypto handoffs, or licensed medical/legal advice are rejected automatically.

## License

MIT — see [LICENSE](./LICENSE).
