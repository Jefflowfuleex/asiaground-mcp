(() => {
  const REGIONS = {
    SG: {
      name: "Singapore",
      cities: ["Singapore"],
      modes: {
        on_site: { hourly_rate_usd: 50, min_hours: 2, sla_hours: { min: 4, max: 12 } },
        remote: { hourly_rate_usd: 35, min_hours: 1, sla_hours: { min: 2, max: 6 } }
      }
    },
    CN: {
      name: "China",
      cities: ["Shenzhen", "Shanghai", "Beijing", "Guangzhou", "Yiwu", "Hangzhou", "Suzhou"],
      modes: {
        remote: { hourly_rate_usd: 30, min_hours: 1, sla_hours: { min: 2, max: 6 } },
        on_site: { hourly_rate_usd: 30, min_hours: 3, sla_hours: { min: 12, max: 24 } }
      }
    },
    SEA: {
      name: "Southeast Asia",
      cities: ["Kuala Lumpur", "Bangkok", "Jakarta", "Ho Chi Minh City", "Hanoi", "Manila"],
      modes: {
        remote: { hourly_rate_usd: 30, min_hours: 1, sla_hours: { min: 2, max: 8 } },
        on_site: { hourly_rate_usd: 30, min_hours: 2, sla_hours: { min: 12, max: 24 } }
      }
    },
    IN: {
      name: "India",
      cities: ["Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Chennai", "Pune"],
      modes: {
        remote: { hourly_rate_usd: 30, min_hours: 1, sla_hours: { min: 2, max: 8 } },
        on_site: { hourly_rate_usd: 30, min_hours: 2, sla_hours: { min: 12, max: 24 } }
      }
    }
  };

  const ALLOWED_CATEGORIES = [
    "storefront_photo_check",
    "supplier_factory_verification",
    "local_phone_registry_check",
    "sample_pickup_inspection",
    "lawful_business_errand"
  ];

  const BLOCKLIST_RULES = [
    {
      id: "PRIVATE_RESIDENCE_SURVEILLANCE",
      reason: "Tasks targeting private residences, residential addresses, or personal surveillance/stalking are strictly prohibited.",
      patterns: [
        /\b(private\s+residence|home\s+address|residential\s+(house|apartment|condo|flat)|someone'?s\s+(house|home|apartment))\b/i,
        /\b(stalk|stalking|tailing|follow\s+(a\s+)?(person|him|her|them|my\s+(ex|wife|husband|partner))|surveillance|spy\s+on|covert\s+(photo|video|record))\b/i,
        /\b(ex-?partner|ex-?wife|ex-?husband|cheating\s+spouse|neighbor'?s\s+house)\b/i
      ]
    },
    {
      id: "RESTRICTED_FACILITY",
      reason: "Photography or entry at military, defense, intelligence, police, customs, or restricted government facilities is strictly prohibited.",
      patterns: [
        /\b(military\s+(base|facility|compound)|army\s+base|air\s+force\s+base|naval\s+base|defense\s+facility|classified\s+site)\b/i,
        /\b(embassy\s+interior|consulate\s+interior|police\s+station\s+interior|prison|detention\s+center|airport\s+tarmac|customs\s+restricted|nuclear\s+plant)\b/i
      ]
    },
    {
      id: "HARASSMENT_IMPERSONATION",
      reason: "Harassment, intimidation, deceptive impersonation, or social engineering tasks are strictly prohibited.",
      patterns: [
        /\b(harass|harassment|intimidate|threaten|prank\s+call|spam\s+call|aggressive\s+debt\s+collection)\b/i,
        /\b(impersonate|pretend\s+to\s+be\s+(police|government|official|inspector|bank|lawyer)|social\s+engineering|phishing|dox|doxx)\b/i
      ]
    },
    {
      id: "ILLEGAL_OR_CONTROLLED_GOODS",
      reason: "Handling weapons, narcotics, counterfeit goods, contraband, or regulated controlled substances is strictly prohibited.",
      patterns: [
        /\b(firearm|weapon|ammunition|explosive|narcotic|illegal\s+drug|cocaine|meth|fentanyl|contraband|smuggl(e|ing))\b/i,
        /\b(counterfeit|fake\s+luxury|replica\s+(watches|bags)|unlicensed\s+medicine|controlled\s+substance|hazardous\s+chemical)\b/i
      ]
    },
    {
      id: "CASH_OR_CRYPTO_HANDOFF",
      reason: "Physical cash couriering, OTC crypto settlement, bullion handoffs, or third-party bank account actions are strictly prohibited.",
      patterns: [
        /\b(cash\s+(pickup|delivery|handoff|drop|courier)|physical\s+cash|money\s+mule|otc\s+crypto|crypto\s+(handoff|cash)|gold\s+bullion)\b/i,
        /\b(open\s+a\s+bank\s+account|withdraw\s+cash|deposit\s+cash\s+for|hardware\s+wallet\s+transfer)\b/i
      ]
    },
    {
      id: "MEDICAL_OR_LEGAL_ADVICE",
      reason: "Practicing licensed medicine, prescribing treatment, giving legal representation, or fraudulent notarization is strictly prohibited.",
      patterns: [
        /\b(medical\s+diagnosis|prescribe\s+(medicine|drugs)|clinical\s+treatment\s+advice|legal\s+representation|act\s+as\s+counsel)\b/i,
        /\b(forge\s+signature|fraudulent\s+notariz|fake\s+notary|falsify\s+(document|certificate))\b/i
      ]
    }
  ];

  const PRESETS = {
    cn_factory: {
      region: "CN",
      city: "Shenzhen",
      mode: "on_site",
      hours: 3,
      category: "supplier_factory_verification",
      location: "Bao'an Industrial Zone, Shenzhen",
      description: "Verify exterior signage, operating status, and confirm reception desk contact for an electronics enclosure supplier."
    },
    sg_storefront: {
      region: "SG",
      city: "Singapore",
      mode: "on_site",
      hours: 2,
      category: "storefront_photo_check",
      location: "Orchard Road retail unit, Singapore",
      description: "Capture 6 timestamped geotagged exterior storefront photos, posted opening hours, and directory listing."
    },
    cn_phone: {
      region: "CN",
      city: "Yiwu",
      mode: "remote",
      hours: 1,
      category: "local_phone_registry_check",
      location: "Yiwu International Trade City",
      description: "Call published supplier phone line in Mandarin, verify business license registration name, and confirm wholesale MOQ."
    },
    in_sample: {
      region: "IN",
      city: "Bengaluru",
      mode: "on_site",
      hours: 2,
      category: "sample_pickup_inspection",
      location: "Peenya Industrial Area, Bengaluru",
      description: "Collect pre-authorized textile swatch kit from supplier office, inspect against SKU checklist, and hand off to DHL counter."
    },
    blocked_residence: {
      region: "SG",
      city: "Singapore",
      mode: "on_site",
      hours: 2,
      category: "storefront_photo_check",
      location: "Private residence condo unit",
      description: "Wait outside someone's home address and take covert photos for personal surveillance of my ex-partner."
    }
  };

  const regionEl = document.getElementById("region");
  const cityEl = document.getElementById("city");
  const modeEl = document.getElementById("mode");
  const hoursEl = document.getElementById("hours");
  const categoryEl = document.getElementById("category");
  const locationEl = document.getElementById("location");
  const descEl = document.getElementById("description");
  const badgeEl = document.getElementById("compliance-badge");
  const summaryEl = document.getElementById("quote-summary");
  const jsonEl = document.querySelector("#json-output code");

  function populateCities(regionCode, selectedCity) {
    const cities = REGIONS[regionCode].cities;
    cityEl.innerHTML = "";
    cities.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      if (selectedCity && c === selectedCity) opt.selected = true;
      cityEl.appendChild(opt);
    });
  }

  function screenCompliance(category, description, location) {
    if (!ALLOWED_CATEGORIES.includes(category)) {
      return {
        allowed: false,
        decision: "REJECTED",
        matched_rules: [{ id: "UNLISTED_TASK_CATEGORY", reason: "Category not on whitelist." }],
        reason: "Category not permitted under strict whitelist."
      };
    }
    const trimmed = (description || "").trim();
    if (trimmed.length < 10) {
      return {
        allowed: false,
        decision: "REJECTED",
        matched_rules: [{ id: "INSUFFICIENT_TASK_DESCRIPTION", reason: "Description must be at least 10 characters." }],
        reason: "Task description is too short for compliance screening."
      };
    }
    const combined = `${trimmed} ${(location || "").trim()}`;
    const matched = [];
    for (const rule of BLOCKLIST_RULES) {
      if (rule.patterns.some((p) => p.test(combined))) {
        matched.push({ id: rule.id, reason: rule.reason });
      }
    }
    if (matched.length > 0) {
      return {
        allowed: false,
        decision: "REJECTED",
        matched_rules: matched,
        reason: matched.map((r) => r.reason).join(" ")
      };
    }
    return {
      allowed: true,
      decision: "APPROVED",
      matched_rules: [],
      reason: `Passed whitelist screening under category "${category}" with zero blocklist triggers.`
    };
  }

  function computeQuote() {
    const region = regionEl.value;
    const city = cityEl.value;
    const mode = modeEl.value;
    const category = categoryEl.value;
    const location = locationEl.value.trim();
    const description = descEl.value.trim();
    const requestedHours = Math.max(1, Math.min(40, Number(hoursEl.value) || 1));

    const regionCfg = REGIONS[region];
    const modeCfg = regionCfg.modes[mode];
    const compliance = screenCompliance(category, description, location);

    if (!compliance.allowed) {
      return {
        quotable: false,
        region,
        region_name: regionCfg.name,
        city,
        mode,
        task_category: category,
        compliance,
        pricing: null,
        estimated_sla_hours: null,
        required_evidence: [],
        payment_mode: "sandbox_invoice_approval"
      };
    }

    const billableHours = Math.max(Math.ceil(requestedHours), modeCfg.min_hours);
    const subtotalUsd = billableHours * modeCfg.hourly_rate_usd;
    const requiredEvidence = mode === "remote"
      ? ["verification_checklist", "english_summary"]
      : ["geotagged_photos", "verification_checklist", "english_summary"];

    return {
      quotable: true,
      region,
      region_name: regionCfg.name,
      city,
      city_coverage: "core_hub",
      mode,
      task_category: category,
      compliance,
      pricing: {
        currency: "USD",
        hourly_rate_usd: modeCfg.hourly_rate_usd,
        requested_hours: requestedHours,
        minimum_hours: modeCfg.min_hours,
        billable_hours: billableHours,
        subtotal_usd: subtotalUsd,
        travel_expenses_policy: "Actual local transit receipts billed at cost only with prior approval."
      },
      estimated_sla_hours: modeCfg.sla_hours,
      required_evidence: requiredEvidence,
      payment_mode: "sandbox_invoice_approval"
    };
  }

  function renderResult(payload, isOrder = false) {
    const allowed = payload.compliance ? payload.compliance.allowed : false;
    badgeEl.className = "badge " + (allowed ? "badge-approved" : "badge-rejected");
    badgeEl.textContent = allowed ? (isOrder ? "SANDBOX ORDER CREATED" : "COMPLIANCE APPROVED") : "COMPLIANCE REJECTED";

    if (allowed) {
      const p = payload.pricing;
      const sla = payload.estimated_sla_hours;
      const orderLine = isOrder
        ? `<div><strong>Order ID:</strong> <code>${payload.order_id}</code> &middot; <code>${payload.payment_status}</code></div>`
        : "";
      summaryEl.innerHTML = `
        ${orderLine}
        <div><strong>Total:</strong> US$${p.subtotal_usd} (${p.billable_hours}h &times; US$${p.hourly_rate_usd}/hr, min ${p.minimum_hours}h)</div>
        <div><strong>SLA:</strong> ${sla.min}&ndash;${sla.max} hours &middot; <strong>Evidence:</strong> ${(isOrder ? payload.evidence.required_deliverables : payload.required_evidence).join(", ")}</div>
      `;
    } else {
      summaryEl.innerHTML = `<div><strong>Blocked:</strong> ${payload.compliance.reason}</div>`;
    }

    jsonEl.textContent = JSON.stringify(payload, null, 2);
  }

  function applyPreset(key) {
    const p = PRESETS[key];
    if (!p) return;
    regionEl.value = p.region;
    populateCities(p.region, p.city);
    modeEl.value = p.mode;
    hoursEl.value = String(p.hours);
    categoryEl.value = p.category;
    locationEl.value = p.location;
    descEl.value = p.description;
    renderResult(computeQuote(), false);
  }

  regionEl.addEventListener("change", () => {
    populateCities(regionEl.value);
    renderResult(computeQuote(), false);
  });

  document.getElementById("quote-form").addEventListener("submit", (e) => {
    e.preventDefault();
    renderResult(computeQuote(), false);
  });

  document.getElementById("simulate-order-btn").addEventListener("click", () => {
    const quote = computeQuote();
    if (!quote.quotable) {
      renderResult(quote, false);
      return;
    }
    const now = new Date();
    const yyyymmdd = now.toISOString().slice(0, 10).replace(/-/g, "");
    const previewHash = Math.abs(
      Array.from(`${quote.region}${quote.city}${descEl.value}`).reduce((acc, ch) => ((acc << 5) - acc + ch.charCodeAt(0)) | 0, 0)
    ).toString(16).toUpperCase().padStart(6, "0").slice(0, 6);

    const orderPreview = {
      order_id: `AG-${yyyymmdd}-${previewHash}`,
      status: "pending_payment_approval",
      payment_status: "awaiting_invoice_approval",
      payment_mode: "sandbox_preview",
      payment_link: null,
      payment_note: "Sandbox preview mode: orders route through operator invoice approval. Live Stripe auto-checkout is enabled per verified partner.",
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
      created_at: now.toISOString()
    };
    renderResult(orderPreview, true);
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });

  document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        const prev = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => { btn.textContent = prev; }, 1400);
      } catch {
        btn.textContent = "Select & Copy";
      }
    });
  });

  applyPreset("cn_factory");
})();
