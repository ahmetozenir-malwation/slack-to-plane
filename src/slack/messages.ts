// Escape characters that are special inside Slack mrkdwn link text (`<url|text>`)
// so a title containing them can't corrupt the link markup.
const escapeSlackText = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Display values of everything the user filled in the create-issue modal.
// Every field is optional; empty ones are left out of the success message.
export type IssueDetails = {
  project?: string;
  state?: string;
  /** Raw Plane priority value ("none" | "urgent" | ...) — "none" is hidden. */
  priority?: string;
  /** Display label for the priority (e.g. "🟠 High"); falls back to `priority`. */
  priorityLabel?: string;
  assignees?: string[];
  labels?: string[];
  startDate?: string;
  targetDate?: string;
  cycle?: string;
  modules?: string[];
  description?: string;
};

const filled = (s: string | undefined): s is string => s !== undefined && s.trim().length > 0;

const joinNames = (names: string[] | undefined): string | undefined => {
  const kept = (names ?? []).filter(filled).map(escapeSlackText);
  return kept.length > 0 ? kept.join(", ") : undefined;
};

function issueDetailLines(d: IssueDetails): string[] {
  const lines: string[] = [];
  const add = (label: string, value: string | undefined) => {
    if (filled(value)) lines.push(`*${label}:* ${value}`);
  };
  add("Project", filled(d.project) ? escapeSlackText(d.project) : undefined);
  add("State", filled(d.state) ? escapeSlackText(d.state) : undefined);
  if (filled(d.priority) && d.priority !== "none") {
    add("Priority", escapeSlackText(filled(d.priorityLabel) ? d.priorityLabel : d.priority));
  }
  add("Assignees", joinNames(d.assignees));
  add("Labels", joinNames(d.labels));
  const dates = [
    filled(d.startDate) ? `*Start:* ${escapeSlackText(d.startDate)}` : undefined,
    filled(d.targetDate) ? `*Due:* ${escapeSlackText(d.targetDate)}` : undefined,
  ].filter(filled);
  if (dates.length > 0) lines.push(dates.join("  ·  "));
  add("Cycle", filled(d.cycle) ? escapeSlackText(d.cycle) : undefined);
  add("Modules", joinNames(d.modules));
  if (filled(d.description)) {
    const quoted = escapeSlackText(d.description.trim())
      .split("\n")
      .map((l) => `> ${l}`)
      .join("\n");
    lines.push(`*Description:*\n${quoted}`);
  }
  return lines;
}

export const MESSAGES = {
  planeTokenSavedSuccess: "✅ Plane token saved. You can now create issues with `/plane`.",
  planeTokenInvalid:
    "❌ Token looks invalid. Generate a new one at Plane > Profile > API Tokens and try again with `/plane setup`.",
  planeTokenReset: "✅ Token deleted. Add a new one with `/plane setup` when you need it again.",
  planeTokenResetNoToken: "ℹ️ No token saved — nothing to delete.",
  planeTokenResetConfirmPrompt: "Are you sure you want to delete your Plane token?",
  planeUnavailable: "⚠️ Plane is not responding right now. Please try again in a few seconds.",
  networkError: "⚠️ Can't reach Plane. Possible network/tunnel issue.",
  unknownError: "⚠️ Unexpected error occurred; it has been written to the audit log.",
  rateLimited: "⚠️ Too many requests — try again in a minute.",
  dateRangeInvalid: "Start date must be on or before the due date.",
  issueSuccess: (sequenceId: number, name: string, url: string, details?: IssueDetails) =>
    [
      `✅ Issue created: *<${url}|${escapeSlackText(name)} — #${sequenceId}>*`,
      ...(details ? issueDetailLines(details) : []),
    ].join("\n"),
  helpText: [
    "*Slack → Plane Bridge*",
    "• `/plane` — create a new issue; the issue summary + link is posted to this channel/DM (opens the setup modal if no token is saved)",
    "• `/plane setup` — add or change your Plane Personal Access Token",
    "• `/plane reset` — delete the saved token",
    "• `/plane help` — this help message",
  ].join("\n"),
  loadingProjectFields: "Select a project first...",
  projectFieldsFailed: "⚠️ Could not load states/members/labels; you may leave them empty.",
  planeTokenSetupModalIntro: (planeWebBase: string, workspaceSlug: string) =>
    `A Personal Access Token is required to create issues in Plane. <${planeWebBase}/${workspaceSlug}/settings/api-tokens/|Create one in Plane> and paste it below.`,
} as const;
