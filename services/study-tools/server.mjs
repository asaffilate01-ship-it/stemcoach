// Local stdio only. Public catalogue projections, no service credentials or learner records.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { fileURLToPath } from "node:url";
import { register } from "tsx/esm/api";
register({
  tsconfig: fileURLToPath(new URL("../../tsconfig.app.json", import.meta.url)),
});
const { tutorials } = await import("../../src/data/tutorials.ts");
const { isLaunchSubject } = await import("../../src/lib/launchDiscovery.ts");
const { LAB_CATALOGUE } = await import("../../src/lib/labCatalogue.ts");
const { listeningTracks } = await import("../../src/lib/listeningLab.ts");
const lessons = tutorials.filter((t) => isLaunchSubject(t.subject));
const app = new McpServer({ name: "stemcoach-study-tools", version: "1.0.0" });
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  openWorldHint: false,
  idempotentHint: true,
};
const response = (data) => ({
  content: [{ type: "text", text: JSON.stringify(data) }],
});
app.registerTool(
  "find_study_activity",
  {
    description:
      "Find up to six public STEMCoach learning activities for a topic. Use keywords only. Never send personal information.",
    annotations,
    inputSchema: {
      topic: z
        .string()
        .trim()
        .min(2)
        .max(70)
        .regex(/^[\p{L}\p{N} -]+$/u),
    },
  },
  ({ topic }) => {
    const terms = topic.toLowerCase().split(/[ -]+/).filter(Boolean);
    const matches = (s) =>
      terms.length && terms.every((t) => s.toLowerCase().includes(t));
    const labs = LAB_CATALOGUE.filter((l) =>
      matches(l.subject + " " + l.keywords),
    )
      .slice(0, 2)
      .map((l) => ({
        kind: "simulation",
        title: l.id,
        path: "/virtual-labs?lab=" + l.id,
      }));
    const listening = listeningTracks
      .filter((l) => matches(l.name + " " + l.native))
      .slice(0, 1)
      .map((l) => ({
        kind: "listening",
        title: l.name,
        path: "/language-labs",
      }));
    const results = lessons
      .filter((l) => matches(l.subject + " " + l.title + " " + l.summary))
      .slice(0, 6)
      .map((l) => ({
        kind: "lesson",
        title: l.title,
        minutes: l.minutes,
        path: "/tutorials?tutorial=" + encodeURIComponent(l.id),
      }));
    return response([...labs, ...listening, ...results].slice(0, 6));
  },
);
app.registerTool(
  "plan_revision",
  {
    description:
      "Build a short self-check plan for a public lesson. Human review and exam marking stay separate.",
    annotations,
    inputSchema: {
      lesson: z.string().regex(/^[a-z0-9-]{1,80}$/),
      minutes: z.number().int().min(5).max(60),
    },
  },
  ({ lesson, minutes }) => {
    const item = lessons.find((l) => l.id === lesson);
    if (!item) return response({ available: false });
    const review = Math.min(item.minutes, Math.floor(minutes * 0.6));
    return response({
      available: true,
      steps: [
        {
          activity: "Review the method",
          minutes: review,
          path: "/tutorials?tutorial=" + item.id,
        },
        {
          activity: "Try a self-check and explain any correction",
          minutes: minutes - review,
          path: "/qa-clinic?topic=" + item.id,
        },
      ],
    });
  },
);
await app.connect(new StdioServerTransport());
