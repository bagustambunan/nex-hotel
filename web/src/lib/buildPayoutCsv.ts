import type { Campaign, Submission } from "../types";

const GMT7_MS = 7 * 60 * 60 * 1000;
const HEADER = ["submissionId", "campaignId", "campaignTitle", "creatorId", "tiktokUrl", "amountTHB", "createdAt"];

// payout months follow Thai time (GMT+7), not UTC
const localIso = (s: Submission) => new Date(s.createdAt!.toMillis() + GMT7_MS).toISOString();

const approved = (submissions: Submission[]) => submissions.filter((s) => s.status === "approved" && s.createdAt);

// Excel: quote fields with separators, double the quotes, and stop formulas from running.
function cell(value: string | number) {
  let text = String(value);
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

// default for the month picker, so the first click on Export is not empty
export function latestApprovedMonth(submissions: Submission[]) {
  const months = approved(submissions).map((s) => localIso(s).slice(0, 7));
  return months.sort().at(-1) ?? "";
}

// shortcut: month uses createdAt, not approval time, because the seed has no approvedAt
export function buildPayoutCsv(submissions: Submission[], campaigns: Campaign[], month: string) {
  const rows = approved(submissions)
    .map((s) => ({ s, local: localIso(s) }))
    .filter(({ local }) => local.startsWith(month));

  const lines = rows.map(({ s, local }) => {
    // shortcut: a campaign missing from the list gives an empty title and amount, not an error
    const campaign = campaigns.find((c) => c.id === s.campaignId);
    return [
      s.id,
      s.campaignId,
      campaign?.title ?? "",
      s.creatorId,
      s.tiktokUrl,
      campaign?.ratePerVideoTHB ?? "",
      `${local.slice(0, 10)} ${local.slice(11, 16)}`,
    ];
  });

  // BOM so Excel reads UTF-8 (Thai titles), CRLF line endings
  const body = [HEADER, ...lines].map((cells) => cells.map(cell).join(",") + "\r\n").join("");
  return { csv: "\uFEFF" + body, count: rows.length };
}
