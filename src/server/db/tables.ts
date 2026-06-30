export const TableId = {
  users: "users",
  projects: "projects",
  userImages: "user_images",
  exportJobs: "export_jobs",
  subscriptions: "subscriptions",
  creditTransactions: "credit_transactions",
  payments: "payments",
} as const;

export type TableId = (typeof TableId)[keyof typeof TableId];
