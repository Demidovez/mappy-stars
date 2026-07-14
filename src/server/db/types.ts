import type { ProjectConfig } from "@/entities/project/types";
import type { SubscriptionTier } from "@/server/modules/common/enums";

export interface UserRow {
  avatarColor: null | string;
  avatarUrl: null | string;
  createdAt: Date;
  credits: number;
  displayName: null | string;
  email: string;
  id: string;
  promoCodeActivatedAt: Date | null;
  subscriptionTier: SubscriptionTier;
  updatedAt: Date;
}

export interface ProjectRow {
  config: ProjectConfig;
  createdAt: Date;
  guestTokenExpiresAt: Date | null;
  guestTokenHash: null | string;
  id: string;
  lastSavedAt: Date | null;
  name: string;
  ownerId: null | string;
  thumbContentSignature: null | string;
  thumbStorageFileId: null | string;
  updatedAt: Date;
}

export interface ProjectTemplateRow {
  config: ProjectConfig;
  createdAt: Date;
  description: string;
  disabled: boolean;
  id: string;
  name: string;
  previewStorageFileId: null | string;
  sortOrder: number;
  sourceProjectId: string;
  thumbStorageFileId: null | string;
  updatedAt: Date;
}

export interface UserImageRow {
  createdAt: Date;
  displayName: string;
  heightPx: null | number;
  id: string;
  mimeType: string;
  sizeBytes: number;
  storageFileId: string;
  thumbStorageFileId: null | string;
  updatedAt: Date;
  userId: string;
  widthPx: null | number;
}

export interface ExportJobRow {
  /**
   * Fingerprint of the project state this artifact was rendered from
   * ({@link computeProjectContentSignature}). The export cache reuses a completed
   * job whose signature matches the current project, so a non-visual save no
   * longer forces a paid re-export. Null on jobs created before this field existed.
   */
  contentSignature: null | string;
  createdAt: Date;
  errorMessage: null | string;
  fileName: null | string;
  format: string;
  id: string;
  mimeType: null | string;
  projectId: string;
  status: string;
  storageFileId: null | string;
  updatedAt: Date;
  userId: string;
}

export interface SubscriptionRow {
  createdAt: Date;
  endedAt: Date | null;
  id: string;
  promoCode: null | string;
  source: string;
  startedAt: Date;
  status: string;
  tier: SubscriptionTier;
  userId: string;
}

export interface CreditTransactionRow {
  amount: number;
  balanceAfter: number;
  createdAt: Date;
  id: string;
  metadata: Record<string, unknown>;
  reason: string;
  userId: string;
}

export interface PaymentRow {
  amountUsdCents: number;
  createdAt: Date;
  creditsGranted: number;
  id: string;
  kind: string;
  provider: string;
  providerRef: null | string;
  quantity: number;
  status: string;
  userId: string;
}
