export const queryKeys = {
  billingState: ["billing", "me"] as const,
  editorState: (projectId: string, scopeKey: string) => ["editor-state", projectId, scopeKey] as const,
  guestProjectList: (projectId: string) => ["guest-project-list", projectId] as const,
  exportJob: (jobId: string) => ["export-job", jobId] as const,
  projects: (userId: string) => ["projects", userId] as const,
  projectTemplates: ["project-templates"] as const,
  adminProjectTemplates: ["admin-project-templates"] as const,
  publicPricing: ["billing", "public-pricing"] as const,
  userImages: ["user-images"] as const,
};
