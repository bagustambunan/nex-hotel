import type { Timestamp } from "firebase/firestore";

export type Status = "pending" | "approved" | "rejected" | "paid";

export type Campaign = {
  id: string;
  title: string;
  status: string;
  ratePerVideoTHB: number;
};

export type Submission = {
  id: string;
  campaignId: string;
  creatorId: string;
  tiktokUrl: string;
  status: Status;
  reason?: string;
  createdAt: Timestamp | null;
};

// tab ids double as i18n prefixes: "ops.heading", "export.heading", "import.heading"
export const OPS_TABS = ["ops", "export", "import"] as const;
export type OpsTab = (typeof OPS_TABS)[number];
