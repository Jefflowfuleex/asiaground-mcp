import crypto from "node:crypto";
import {
  REGIONS,
  ALLOWED_TASK_CATEGORIES,
  REGION_CODES,
  EXECUTION_MODES
} from "./catalog.js";
import { screenTaskCompliance } from "./compliance.js";

export class AsiaGroundError extends Error {
  constructor(code, message, details = undefined) {
    super(message);
    this.name = "AsiaGroundError";
    this.code = code;
    this.details = details;
  }
}

export class AsiaGroundEngine {
  constructor({ now = () => new Date() } = {}) {
    this._now = now;
    this._orders = new Map();
  }

  listRegions({ region, mode } = {}) {
    if (region !== undefined && !REGION_CODES.includes(region)) {
      throw new AsiaGroundError(
        "INVALID_REGION",
        `Unsupported region "${region}". Supported regions: ${REGION_CODES.join(", ")}.`,
        { supported_regions: REGION_CODES }
      );
    }
    if (mode !== undefined && !EXECUTION_MODES.includes(mode)) {
      throw new AsiaGroundError(
        "INVALID_MODE",
        `Unsupported mode "${mode}". Supported modes: ${EXECUTION_MODES.join(", ")}.`,
        { supported_modes: EXECUTION_MODES }
      );
    }

    const selectedCodes = region ? [region] : REGION_CODES;
    const regions = selectedCodes.map((code) => {
      const entry = REGIONS[code];
      const modes = mode
        ? { [mode]: entry.modes[mode] }
        : entry.modes;

      return {
        code: entry.code,
        name: entry.name,
        cities: [...entry.cities],
        currency: entry.currency,
        modes
      };
    });

    return {
      service: "AsiaGround",
      payment_mode: "sandbox_invoice_approval",
      regions,
      whitelisted_categories: Object.values(ALLOWED_TASK_CATEGORIES).map((c) => ({
        id: c.id,
        label: c.label,
        default_mode: c.default_mode,
        description: c.description
      }))
    };
  }

  quoteTask(input = {}) {
    const {
      region,
      city,
      mode,
      task_category,
      task_description,
      estimated_hours = 1,
      target_location = ""
    } = input;

    if (!region || !REGION_CODES.includes(region)) {
      throw new AsiaGroundError(
        "INVALID_REGION",
        `Unsupported or missing region "${String(region ?? "")}". Supported regions: ${REGION_CODES.join(", ")}.`,
        { supported_regions: REGION_CODES }
      );
    }

    const regionConfig = REGIONS[region];
    const resolvedMode = mode ?? ALLOWED_TASK_CATEGORIES[task_category]?.default_mode ?? "on_site";

    if (!EXECUTION_MODES.includes(resolvedMode)) {
      throw new AsiaGroundError(
        "INVALID_MODE",
        `Unsupported mode "${String(resolvedMode)}". Supported modes: ${EXECUTION_MODES.join(", ")}.`,
        { supported_modes: EXECUTION_MODES }
      );
    }

    const numericHours = Number(estimated_hours);
    if (!Number.isFinite(numericHours) || numericHours <= 0 || numericHours > 40) {
      throw new AsiaGroundError(
        "INVALID_HOURS",
        "estimated_hours must be a finite number greater than 0 and at most 40."
      );
    }

    const compliance = screenTaskCompliance({
      task_category,
      task_description,
      target_location
    });

    const resolvedCity = typeof city === "string" && city.trim().length > 0
      ? city.trim()
      : regionConfig.cities[0];

    const isCoreHub = regionConfig.cities.some(
      (hub) => hub.toLowerCase() === resolvedCity.toLowerCase()
    );

    const modeConfig = regionConfig.modes[resolvedMode];
    const billableHours = Math.max(Math.ceil(numericHours), modeConfig.min_hours);
    const subtotalUsd = billableHours * modeConfig.hourly_rate_usd;

    if (!compliance.allowed) {
      return {
        quotable: false,
        region,
        region_name: regionConfig.name,
        city: resolvedCity,
        mode: resolvedMode,
        task_category: task_category ?? null,
        compliance,
        pricing: null,
        estimated_sla_hours: null,
        required_evidence: [],
        payment_mode: "sandbox_invoice_approval"
      };
    }

    const categoryMeta = ALLOWED_TASK_CATEGORIES[task_category];
    const requiredEvidence = resolvedMode === "remote"
      ? ["verification_checklist", "english_summary"]
      : [...categoryMeta.required_evidence];

    return {
      quotable: true,
      region,
      region_name: regionConfig.name,
      city: resolvedCity,
      city_coverage: isCoreHub ? "core_hub" : "extended_region",
      mode: resolvedMode,
      task_category,
      compliance,
      pricing: {
        currency: regionConfig.currency,
        hourly_rate_usd: modeConfig.hourly_rate_usd,
        requested_hours: numericHours,
        minimum_hours: modeConfig.min_hours,
        billable_hours: billableHours,
        subtotal_usd: subtotalUsd,
        travel_expenses_policy: "Actual local transit receipts billed at cost only with prior approval."
      },
      estimated_sla_hours: { ...modeConfig.sla_hours },
      required_evidence: requiredEvidence,
      payment_mode: "sandbox_invoice_approval"
    };
  }

  createOrder(input = {}) {
    const {
      region,
      city,
      mode,
      task_category,
      task_description,
      estimated_hours = 1,
      target_location = "",
      requester_reference = "",
      idempotency_key = ""
    } = input;

    const quote = this.quoteTask({
      region,
      city,
      mode,
      task_category,
      task_description,
      estimated_hours,
      target_location
    });

    if (!quote.quotable || !quote.compliance.allowed) {
      throw new AsiaGroundError(
        "COMPLIANCE_REJECTED",
        `Order rejected by compliance screener: ${quote.compliance.reason}`,
        { compliance: quote.compliance }
      );
    }

    const nowDate = this._now();
    const yyyymmdd = nowDate.toISOString().slice(0, 10).replace(/-/g, "");
    const hashSeed = idempotency_key
      ? `idem:${idempotency_key}`
      : `${yyyymmdd}|${quote.region}|${quote.city}|${quote.mode}|${quote.task_category}|${task_description.trim()}|${requester_reference}|${this._orders.size}`;
    const suffix = crypto.createHash("sha256").update(hashSeed).digest("hex").slice(0, 6).toUpperCase();
    const orderId = `AG-${yyyymmdd}-${suffix}`;

    if (idempotency_key && this._orders.has(orderId)) {
      return structuredClone(this._orders.get(orderId));
    }

    const timestamp = nowDate.toISOString();
    const order = {
      order_id: orderId,
      status: "pending_payment_approval",
      payment_status: "awaiting_invoice_approval",
      payment_mode: "sandbox_preview",
      payment_link: null,
      payment_note: "Sandbox preview mode: orders route through operator invoice approval. Live Stripe auto-checkout is enabled per verified partner.",
      requester_reference: requester_reference || null,
      task: {
        region: quote.region,
        region_name: quote.region_name,
        city: quote.city,
        city_coverage: quote.city_coverage,
        mode: quote.mode,
        task_category: quote.task_category,
        task_description: task_description.trim(),
        target_location: typeof target_location === "string" ? target_location.trim() : ""
      },
      compliance: quote.compliance,
      pricing: quote.pricing,
      estimated_sla_hours: quote.estimated_sla_hours,
      evidence: {
        required_deliverables: quote.required_evidence,
        geotagged_photos: [],
        verification_checklist: [],
        english_summary: null,
        completed_at: null
      },
      timeline: [
        {
          at: timestamp,
          event: "order_created",
          detail: "Compliance approved; queued for operator invoice approval."
        }
      ],
      created_at: timestamp,
      updated_at: timestamp
    };

    this._orders.set(orderId, order);
    return structuredClone(order);
  }

  getOrderStatus({ order_id } = {}) {
    if (typeof order_id !== "string" || order_id.trim().length === 0) {
      throw new AsiaGroundError("INVALID_ORDER_ID", "order_id must be a non-empty string.");
    }

    const order = this._orders.get(order_id.trim());
    if (!order) {
      throw new AsiaGroundError(
        "ORDER_NOT_FOUND",
        `Order "${order_id.trim()}" was not found in the current session store.`,
        { order_id: order_id.trim() }
      );
    }

    return structuredClone(order);
  }
}
