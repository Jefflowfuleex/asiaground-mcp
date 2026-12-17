import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BIN_PATH = path.resolve(__dirname, "../bin/asiaground-mcp.js");

function runMcpSession(requests) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [BIN_PATH], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);

    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`MCP server exited with code ${code}: ${stderr}`));
        return;
      }
      const responses = stdout
        .trim()
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line));
      resolve(responses);
    });

    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
    child.stdin.end();
  });
}

test("MCP stdio JSON-RPC 2.0 round-trip: initialize, tools/list, tools/call", async () => {
  const responses = await runMcpSession([
    { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "test-client", version: "1.0.0" } } },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
    { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "list_regions", arguments: { region: "SG" } } },
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: {
          region: "IN",
          city: "Mumbai",
          mode: "on_site",
          task_category: "storefront_photo_check",
          task_description: "Photograph BKC commercial showroom exterior signage and operating hours.",
          estimated_hours: 2,
          idempotency_key: "mcp-test-001"
        }
      }
    }
  ]);

  assert.equal(responses.length, 4);

  const initRes = responses.find((r) => r.id === 1);
  assert.equal(initRes.result.serverInfo.name, "asiaground-mcp");
  assert.equal(initRes.result.protocolVersion, "2024-11-05");

  const listRes = responses.find((r) => r.id === 2);
  const toolNames = listRes.result.tools.map((t) => t.name);
  assert.deepEqual(toolNames, ["list_regions", "quote_task", "create_order", "get_order_status"]);

  const regionsRes = responses.find((r) => r.id === 3);
  assert.equal(regionsRes.result.isError, false);
  const regionsPayload = JSON.parse(regionsRes.result.content[0].text);
  assert.equal(regionsPayload.regions[0].code, "SG");

  const orderRes = responses.find((r) => r.id === 4);
  assert.equal(orderRes.result.isError, false);
  const orderPayload = JSON.parse(orderRes.result.content[0].text);
  assert.equal(orderPayload.payment_status, "awaiting_invoice_approval");
  assert.equal(orderPayload.pricing.subtotal_usd, 60);
});

test("MCP stdio server returns structured JSON-RPC errors for unknown method and compliance rejection", async () => {
  const responses = await runMcpSession([
    { jsonrpc: "2.0", id: 10, method: "unknown/method", params: {} },
    {
      jsonrpc: "2.0",
      id: 11,
      method: "tools/call",
      params: {
        name: "create_order",
        arguments: {
          region: "CN",
          task_category: "lawful_business_errand",
          task_description: "Follow a person to their private residence for covert surveillance."
        }
      }
    }
  ]);

  const unknownRes = responses.find((r) => r.id === 10);
  assert.equal(unknownRes.error.code, -32601);

  const rejectedRes = responses.find((r) => r.id === 11);
  assert.equal(rejectedRes.result.isError, true);
  const errPayload = JSON.parse(rejectedRes.result.content[0].text);
  assert.equal(errPayload.error.code, "COMPLIANCE_REJECTED");
});
