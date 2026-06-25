import type { ProjectElementType, SubscriptionTier } from "@/server/modules/common/enums";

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
  backgroundColor: string;
  createdAt: Date;
  description: null | string;
  guestTokenExpiresAt: Date | null;
  guestTokenHash: null | string;
  id: string;
  name: string;
  ownerId: null | string;
  posterBackgroundImageVisible: boolean;
  posterBackgroundObjectFit: string;
  posterBackgroundObjectPosition: string;
  posterBackgroundUserImageId: null | string;
  posterHeight: number;
  posterWidth: number;
  updatedAt: Date;
}

export interface ProjectElementRow {
  config: Record<string, unknown>;
  height: number;
  id: string;
  layerOrder: number;
  locked: boolean;
  name: string;
  projectId: string;
  rotation: number;
  type: ProjectElementType;
  visible: boolean;
  width: number;
  x: number;
  y: number;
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
  createdAt: Date;
  errorMessage: null | string;
  fileName: null | string;
  format: string;
  id: string;
  mimeType: null | string;
  payloadBase64: null | string;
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

export type ProjectWithElements = ProjectRow & { elements: ProjectElementRow[] };
