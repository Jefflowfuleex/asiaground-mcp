import {
  REGION_CODES,
  EXECUTION_MODES,
  TASK_CATEGORY_IDS
} from "./catalog.js";
import { AsiaGroundEngine, AsiaGroundError } from "./engine.js";

export const SERVER_INFO = Object.freeze({
  name: "asiaground-mcp",
  version: "0.1.0"
});

export const PROTOCOL_VERSION = "2024-11-05";

export const TOOLS = Object.freeze([
  {
    name: "list_regions",
    description: "List covered APAC regions (SG, CN, SEA, IN), core cities, hourly USD rates, minimum billable hours, SLAs, and whitelisted task categories.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        region: {
          type: "string",
          enum: REGION_CODES,
          description: "Optional region filter (SG, CN, SEA, IN)."
        },
        mode: {
          type: "string",
          enum: EXECUTION_MODES,
          description: "Optional execution mode filter (on_site or remote)."
        }
      }
    }
  },
  {
    name: "quote_task",
    description: "Run mandatory whitelist/blocklist compliance screening and return a deterministic itemized USD quote, minimum billable hours, SLA window, and required evidence.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["region", "task_category", "task_description"],
      properties: {
        region: {
          type: "string",
          enum: REGION_CODES,
          description: "Target region code: SG, CN, SEA, or IN."
        },
        city: {
          type: "string",
          description: "Target city within the region (defaults to primary hub if omitted)."
        },
        mode: {
          type: "string",
          enum: EXECUTION_MODES,
          description: "Execution mode: on_site or remote."
        },
        task_category: {
          type: "string",
          enum: TASK_CATEGORY_IDS,
          description: "Whitelisted commercial task category."
        },
        task_description: {
          type: "string",
          minLength: 10,
          description: "Specific commercial task instructions for compliance screening."
        },
        estimated_hours: {
          type: "number",
          minimum: 0.5,
          maximum: 40,
          description: "Estimated task duration in hours (minimum region hours still apply)."
        },
        target_location: {
          type: "string",
          description: "Optional commercial address, industrial park, or business name."
        }
      }
    }
  },
  {
    name: "create_order",
    description: "Create a compliance-screened ground-execution order in sandbox preview mode (payment_status: awaiting_invoice_approval) with a deterministic AG-YYYYMMDD order ID.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["region", "task_category", "task_description"],
      properties: {
        region: {
          type: "string",
          enum: REGION_CODES
        },
        city: {
          type: "string"
        },
        mode: {
          type: "string",
          enum: EXECUTION_MODES
        },
        task_category: {
          type: "string",
          enum: TASK_CATEGORY_IDS
        },
        task_description: {
          type: "string",
          minLength: 10
        },
        estimated_hours: {
          type: "number",
          minimum: 0.5,
          maximum: 40
        },
        target_location: {
          type: "string"
        },
        requester_reference: {
          type: "string",
          description: "Optional external agent/job reference ID."
        },
        idempotency_key: {
          type: "string",
          description: "Optional idempotency key for deterministic order creation."
        }
      }
    }
  },
  {
    name: "get_order_status",
    description: "Retrieve current status, payment approval state, timeline, and structured evidence schema for an AsiaGround order.",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["order_id"],
      properties: {
        order_id: {
          type: "string",
          description: "AsiaGround order ID (e.g., AG-20261218-A1B2C3)."
        }
      }
    }
  }
]);

export function createMcpHandler(engine = new AsiaGroundEngine()) {
  return async function handleMessage(message) {
    if (!message || typeof message !== "object" || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
      return {
        jsonrpc: "2.0",
        id: message?.id ?? null,
        error: {
          code: -32600,
          message: "Invalid Request: expected JSON-RPC 2.0 object with method."
        }
      };
    }

    const { id, method, params } = message;
    const isNotification = id === undefined;

    if (method === "notifications/initialized") {
      return null;
    }

    if (method === "initialize") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {
            tools: {}
          },
          serverInfo: SERVER_INFO
        }
      };
    }

    if (method === "ping") {
      return {
        jsonrpc: "2.0",
        id,
        result: {}
      };
    }

    if (method === "tools/list") {
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: TOOLS
        }
      };
    }

    if (method === "tools/call") {
      if (!params || typeof params !== "object" || typeof params.name !== "string") {
        return {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32602,
            message: "Invalid params: tools/call requires params.name."
          }
        };
      }

      const args = params.arguments && typeof params.arguments === "object" ? params.arguments : {};

      try {
        let data;
        switch (params.name) {
          case "list_regions":
            data = engine.listRegions(args);
            break;
          case "quote_task":
            data = engine.quoteTask(args);
            break;
          case "create_order":
            data = engine.createOrder(args);
            break;
          case "get_order_status":
            data = engine.getOrderStatus(args);
            break;
          default:
            return {
              jsonrpc: "2.0",
              id,
              error: {
                code: -32602,
                message: `Unknown tool: ${params.name}`
              }
            };
        }

        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: JSON.stringify(data, null, 2)
              }
            ],
            isError: false
          }
        };
      } catch (err) {
        if (err instanceof AsiaGroundError) {
          return {
            jsonrpc: "2.0",
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      error: {
                        code: err.code,
                        message: err.message,
                        details: err.details ?? null
                      }
                    },
                    null,
                    2
                  )
                }
              ],
              isError: true
            }
          };
        }

        return {
          jsonrpc: "2.0",
          id,
          error: {
            code: -32603,
            message: err instanceof Error ? err.message : "Internal server error"
          }
        };
      }
    }

    if (isNotification) {
      return null;
    }

    return {
      jsonrpc: "2.0",
      id,
      error: {
        code: -32601,
        message: `Method not found: ${method}`
      }
    };
  };
}

export function startStdioServer({ input = process.stdin, output = process.stdout, engine = new AsiaGroundEngine() } = {}) {
  const handleMessage = createMcpHandler(engine);
  let buffer = "";

  const send = (payload) => {
    if (payload !== null && payload !== undefined) {
      output.write(`${JSON.stringify(payload)}\n`);
    }
  };

  input.setEncoding("utf8");
  input.on("data", async (chunk) => {
    buffer += chunk;
    let newlineIdx;
    while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newlineIdx).trim();
      buffer = buffer.slice(newlineIdx + 1);
      if (!line) continue;

      let parsed;
      try {
        parsed = JSON.parse(line);
      } catch {
        send({
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32700,
            message: "Parse error: invalid JSON payload."
          }
        });
        continue;
      }

      const response = await handleMessage(parsed);
      send(response);
    }
  });

  return { handleMessage };
}
