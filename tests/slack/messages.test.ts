import { describe, expect, it } from "vitest";
import { MESSAGES } from "../../src/slack/messages.js";

describe("MESSAGES.issueSuccess", () => {
  const url = "https://plane.example.com/your-workspace/projects/p1/issues/i1/";

  it("wraps the entire title + number in a single Slack link", () => {
    const name = "HTTP - HTTPS Auto Redirect on OnPremise Deployment";
    const text = MESSAGES.issueSuccess(619, name, url);

    // Bold markup is outside the link label, so the whole label is one link.
    expect(text).toBe(`✅ Issue created: *<${url}|${name} — #619>*`);

    // The link label must not contain mrkdwn formatting that breaks the link.
    const label = text.slice(text.indexOf("|") + 1, text.indexOf(">"));
    expect(label).toBe(`${name} — #619`);
    expect(label).not.toContain("*");
  });

  it("escapes characters that would corrupt the link markup", () => {
    const name = "A & B <C> redirect";
    const text = MESSAGES.issueSuccess(1, name, url);

    expect(text).toBe(`✅ Issue created: *<${url}|A &amp; B &lt;C&gt; redirect — #1>*`);
  });
});

describe("MESSAGES.issueSuccess with details", () => {
  const url = "https://plane.example.com/your-workspace/projects/p1/issues/i1/";
  const firstLine = `✅ Issue created: *<${url}|Fix login — #7>*`;

  it("renders every filled field under the link line", () => {
    const text = MESSAGES.issueSuccess(7, "Fix login", url, {
      project: "TZ — Threat Zone",
      state: "🔄 In Progress",
      priority: "high",
      priorityLabel: "🟠 High",
      assignees: ["Ahmet", "Mehmet"],
      labels: ["bug", "backend"],
      startDate: "2026-12-14",
      targetDate: "2026-12-20",
      cycle: "Sprint 42",
      modules: ["Auth", "API"],
      description: "line 1\nline 2",
    });

    expect(text).toBe(
      [
        firstLine,
        "*Project:* TZ — Threat Zone",
        "*State:* 🔄 In Progress",
        "*Priority:* 🟠 High",
        "*Assignees:* Ahmet, Mehmet",
        "*Labels:* bug, backend",
        "*Start:* 2026-12-14  ·  *Due:* 2026-12-20",
        "*Cycle:* Sprint 42",
        "*Modules:* Auth, API",
        "*Description:*\n> line 1\n> line 2",
      ].join("\n"),
    );
  });

  it("returns only the link line when every field is empty", () => {
    const text = MESSAGES.issueSuccess(7, "Fix login", url, {
      project: undefined,
      state: "",
      priority: "none",
      priorityLabel: "⚪ None",
      assignees: [],
      labels: [],
      modules: [],
      description: "   \n  ",
    });
    expect(text).toBe(firstLine);
  });

  it("quotes every line of a multi-paragraph description", () => {
    const text = MESSAGES.issueSuccess(7, "Fix login", url, { description: "a\n\nb" });
    expect(text).toBe(`${firstLine}\n*Description:*\n> a\n> \n> b`);
  });

  it("shows a single date when only one is set", () => {
    const text = MESSAGES.issueSuccess(7, "Fix login", url, { targetDate: "2026-12-20" });
    expect(text).toBe(`${firstLine}\n*Due:* 2026-12-20`);
  });

  it("falls back to the raw priority when no label is given", () => {
    const text = MESSAGES.issueSuccess(7, "Fix login", url, { priority: "urgent" });
    expect(text).toBe(`${firstLine}\n*Priority:* urgent`);
  });

  it("escapes user- and Plane-sourced text so it cannot ping or break markup", () => {
    const text = MESSAGES.issueSuccess(7, "Fix login", url, {
      assignees: ["<@U123>"],
      labels: ["a & b"],
      description: "hey <!channel>",
    });
    expect(text).toContain("*Assignees:* &lt;@U123&gt;");
    expect(text).toContain("*Labels:* a &amp; b");
    expect(text).toContain("> hey &lt;!channel&gt;");
    expect(text).not.toContain("<!channel>");
  });
});
