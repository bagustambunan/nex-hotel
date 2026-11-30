import { describe, expect, it } from "vitest";
import { Timestamp } from "firebase/firestore";
import { buildPayoutCsv, latestApprovedMonth } from "../src/lib/buildPayoutCsv";
import type { Campaign, Submission } from "../src/types";

// same rows as data/seed.json
const campaigns: Campaign[] = [
  { id: "camp-bkk", title: "Bangkok Riverside Hotel", status: "open", ratePerVideoTHB: 500 },
  { id: "camp-pkt", title: "Phuket Beach Resort", status: "open", ratePerVideoTHB: 800 },
];

const sub = (id: string, createdAt: string, overrides: Partial<Submission> = {}): Submission => ({
  id,
  campaignId: "camp-pkt",
  creatorId: "creator-a",
  tiktokUrl: `https://www.tiktok.com/@a/video/${id}`,
  status: "approved",
  createdAt: Timestamp.fromDate(new Date(createdAt)),
  ...overrides,
});

const seed = [
  sub("s1", "2026-09-10T08:00:00Z", { campaignId: "camp-bkk", status: "pending" }),
  sub("s2", "2026-09-12T10:30:00Z", { campaignId: "camp-bkk", creatorId: "creator-b", status: "pending" }),
  sub("s3", "2026-09-15T04:00:00Z", { tiktokUrl: "https://vm.tiktok.com/ZSabc123/" }),
  sub("s4", "2026-09-30T18:30:00Z", { creatorId: "creator-b" }),
  sub("s5", "2026-09-20T09:00:00Z", { campaignId: "camp-bkk", status: "rejected" }),
  sub("s6", "2026-08-28T09:00:00Z", { status: "paid" }),
];

const HEADER = "submissionId,campaignId,campaignTitle,creatorId,tiktokUrl,amountTHB,createdAt";

describe("buildPayoutCsv", () => {
  it("writes BOM, header and CRLF, and only approved rows of the month", () => {
    const { csv, count } = buildPayoutCsv(seed, campaigns, "2026-09");

    expect(count).toBe(1);
    expect(csv).toBe(
      `\uFEFF${HEADER}\r\n` +
        "s3,camp-pkt,Phuket Beach Resort,creator-a,https://vm.tiktok.com/ZSabc123/,800,2026-09-15 11:00\r\n",
    );
  });

  it("puts 2026-09-30 18:30 UTC in October, because GMT+7 is 2026-10-01 01:30", () => {
    const { csv, count } = buildPayoutCsv(seed, campaigns, "2026-10");

    expect(count).toBe(1);
    expect(csv).toContain("s4,camp-pkt,Phuket Beach Resort,creator-b,");
    expect(csv).toContain(",800,2026-10-01 01:30\r\n");
    expect(csv).not.toContain("s3,");
  });

  it("cuts the month at midnight GMT+7, not UTC", () => {
    const subs = [
      sub("late-aug", "2026-08-31T16:59:59Z"), // 23:59:59 in GMT+7 on 31 Aug
      sub("early-sep", "2026-08-31T17:00:00Z"), // 00:00 in GMT+7 on 1 Sep
    ];

    expect(buildPayoutCsv(subs, campaigns, "2026-08").csv).toContain("late-aug");
    expect(buildPayoutCsv(subs, campaigns, "2026-08").csv).not.toContain("early-sep");
    expect(buildPayoutCsv(subs, campaigns, "2026-09").csv).toContain("early-sep");
  });

  it("takes the amount from the campaign rate", () => {
    const subs = [sub("bkk", "2026-09-12T10:30:00Z", { campaignId: "camp-bkk" })];

    expect(buildPayoutCsv(subs, campaigns, "2026-09").csv).toContain(",Bangkok Riverside Hotel,creator-a,https://www.tiktok.com/@a/video/bkk,500,");
  });

  it("quotes commas and quotes, and prefixes formulas with an apostrophe", () => {
    const odd = [
      { ...campaigns[0], title: 'Hotel, "Sea" view' },
      { ...campaigns[1], id: "camp-eq", title: '=HYPERLINK("http://evil.example")' },
    ];
    const subs = [
      sub("a", "2026-09-12T10:30:00Z", { campaignId: "camp-bkk" }),
      sub("b", "2026-09-12T10:30:00Z", { campaignId: "camp-eq" }),
    ];

    const { csv } = buildPayoutCsv(subs, odd, "2026-09");

    expect(csv).toContain('"Hotel, ""Sea"" view"');
    expect(csv).toContain('"\'=HYPERLINK(""http://evil.example"")"');
  });

  it("keeps Thai text as is", () => {
    const thai = [{ ...campaigns[1], title: "โรงแรมริมแม่น้ำ" }];

    expect(buildPayoutCsv(seed, thai, "2026-09").csv).toContain(",โรงแรมริมแม่น้ำ,");
  });

  it("returns count 0 and only a header when nothing matches", () => {
    const { csv, count } = buildPayoutCsv(seed, campaigns, "2025-01");

    expect(count).toBe(0);
    expect(csv).toBe(`\uFEFF${HEADER}\r\n`);
  });
});

describe("latestApprovedMonth", () => {
  it("returns the newest month with an approved submission, in GMT+7", () => {
    expect(latestApprovedMonth(seed)).toBe("2026-10");
  });

  it("returns an empty string when nothing is approved", () => {
    expect(latestApprovedMonth(seed.filter((s) => s.status !== "approved"))).toBe("");
  });
});
