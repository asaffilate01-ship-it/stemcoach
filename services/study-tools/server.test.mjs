import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
test("read-only stdio activities and scoped lesson plans", async () => {
  const client = new Client({ name: "synthetic", version: "1" });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL("./server.mjs", import.meta.url))],
    }),
  );
  try {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 2);
    assert(tools.every((t) => t.annotations.readOnlyHint));
    const call = async (name, args) =>
      JSON.parse(
        (await client.callTool({ name, arguments: args })).content[0].text,
      );
    for (const topic of ["geography", "cloud", "Urdu", "gradient"]) {
      const rows = await call("find_study_activity", { topic });
      assert(rows.length > 0 && rows.length <= 6);
      assert(rows.every((r) => r.path.startsWith("/") && !("answer" in r)));
    }
    const plan = await call("plan_revision", {
      lesson: "gradient-and-rate",
      minutes: 12,
    });
    assert.equal(
      plan.steps.reduce((s, row) => s + row.minutes, 0),
      12,
    );
    assert.equal(
      (await call("plan_revision", { lesson: "unknown", minutes: 5 }))
        .available,
      false,
    );
    assert.equal(
      (
        await client.callTool({
          name: "find_study_activity",
          arguments: { topic: "https://example.org/" },
        })
      ).isError,
      true,
    );
  } finally {
    await client.close();
  }
});
