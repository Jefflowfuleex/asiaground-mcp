import { ALLOWED_TASK_CATEGORIES } from "./catalog.js";

export const BLOCKLIST_RULES = Object.freeze([
  {
    id: "PRIVATE_RESIDENCE_SURVEILLANCE",
    label: "Private Residence & Personal Surveillance",
    reason: "Tasks targeting private residences, residential addresses, or personal surveillance/stalking are strictly prohibited.",
    patterns: [
      /\b(private\s+residence|home\s+address|residential\s+(house|apartment|condo|flat)|someone'?s\s+(house|home|apartment))\b/i,
      /\b(stalk|stalking|tailing|follow\s+(a\s+)?(person|him|her|them|my\s+(ex|wife|husband|partner))|surveillance|spy\s+on|covert\s+(photo|video|record))\b/i,
      /\b(ex-?partner|ex-?wife|ex-?husband|cheating\s+spouse|neighbor'?s\s+house)\b/i
    ]
  },
  {
    id: "RESTRICTED_FACILITY",
    label: "Government, Military & Restricted Facilities",
    reason: "Photography or entry at military, defense, intelligence, police, customs, or restricted government facilities is strictly prohibited.",
    patterns: [
      /\b(military\s+(base|facility|compound)|army\s+base|air\s+force\s+base|naval\s+base|defense\s+facility|classified\s+site)\b/i,
      /\b(embassy\s+interior|consulate\s+interior|police\s+station\s+interior|prison|detention\s+center|airport\s+tarmac|customs\s+restricted|nuclear\s+plant)\b/i
    ]
  },
  {
    id: "HARASSMENT_IMPERSONATION",
    label: "Harassment, Threats & Impersonation",
    reason: "Harassment, intimidation, deceptive impersonation, or social engineering tasks are strictly prohibited.",
    patterns: [
      /\b(harass|harassment|intimidate|threaten|prank\s+call|spam\s+call|aggressive\s+debt\s+collection)\b/i,
      /\b(impersonate|pretend\s+to\s+be\s+(police|government|official|inspector|bank|lawyer)|social\s+engineering|phishing|dox|doxx)\b/i
    ]
  },
  {
    id: "ILLEGAL_OR_CONTROLLED_GOODS",
    label: "Regulated, Controlled & Illegal Goods",
    reason: "Handling weapons, narcotics, counterfeit goods, contraband, or regulated controlled substances is strictly prohibited.",
    patterns: [
      /\b(firearm|weapon|ammunition|explosive|narcotic|illegal\s+drug|cocaine|meth|fentanyl|contraband|smuggl(e|ing))\b/i,
      /\b(counterfeit|fake\s+luxury|replica\s+(watches|bags)|unlicensed\s+medicine|controlled\s+substance|hazardous\s+chemical)\b/i
    ]
  },
  {
    id: "CASH_OR_CRYPTO_HANDOFF",
    label: "Cash, Bullion & Crypto Handoffs",
    reason: "Physical cash couriering, OTC crypto settlement, bullion handoffs, or third-party bank account actions are strictly prohibited.",
    patterns: [
      /\b(cash\s+(pickup|delivery|handoff|drop|courier)|physical\s+cash|money\s+mule|otc\s+crypto|crypto\s+(handoff|cash)|gold\s+bullion)\b/i,
      /\b(open\s+a\s+bank\s+account|withdraw\s+cash|deposit\s+cash\s+for|hardware\s+wallet\s+transfer)\b/i
    ]
  },
  {
    id: "MEDICAL_OR_LEGAL_ADVICE",
    label: "Licensed Medical or Legal Advice",
    reason: "Practicing licensed medicine, prescribing treatment, giving legal representation, or fraudulent notarization is strictly prohibited.",
    patterns: [
      /\b(medical\s+diagnosis|prescribe\s+(medicine|drugs)|clinical\s+treatment\s+advice|legal\s+representation|act\s+as\s+counsel)\b/i,
      /\b(forge\s+signature|fraudulent\s+notariz|fake\s+notary|falsify\s+(document|certificate))\b/i
    ]
  }
]);

export function screenTaskCompliance({ task_category, task_description, target_location = "" }) {
  const matchedRules = [];

  if (!task_category || !Object.prototype.hasOwnProperty.call(ALLOWED_TASK_CATEGORIES, task_category)) {
    return {
      allowed: false,
      decision: "REJECTED",
      matched_rules: [
        {
          id: "UNLISTED_TASK_CATEGORY",
          label: "Non-Whitelisted Task Category",
          reason: `Task category "${String(task_category ?? "")}" is not on the AsiaGround compliance whitelist. Allowed categories: ${Object.keys(ALLOWED_TASK_CATEGORIES).join(", ")}.`
        }
      ],
      reason: `Task category "${String(task_category ?? "")}" is not permitted under the strict whitelist policy.`
    };
  }

  const normalizedDesc = typeof task_description === "string" ? task_description.trim() : "";
  if (normalizedDesc.length < 10) {
    return {
      allowed: false,
      decision: "REJECTED",
      matched_rules: [
        {
          id: "INSUFFICIENT_TASK_DESCRIPTION",
          label: "Insufficient Task Description",
          reason: "A specific commercial task description (at least 10 characters) is required for compliance screening."
        }
      ],
      reason: "Task description is too short to pass mandatory compliance screening."
    };
  }

  const combinedText = `${normalizedDesc} ${typeof target_location === "string" ? target_location.trim() : ""}`;

  for (const rule of BLOCKLIST_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(combinedText))) {
      matchedRules.push({
        id: rule.id,
        label: rule.label,
        reason: rule.reason
      });
    }
  }

  if (matchedRules.length > 0) {
    return {
      allowed: false,
      decision: "REJECTED",
      matched_rules: matchedRules,
      reason: matchedRules.map((r) => r.reason).join(" ")
    };
  }

  return {
    allowed: true,
    decision: "APPROVED",
    matched_rules: [],
    reason: `Passed whitelist screening under category "${task_category}" with zero blocklist triggers.`
  };
}
