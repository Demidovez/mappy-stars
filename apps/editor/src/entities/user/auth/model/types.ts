export interface ApiUser {
  id: string;
  email: string;
  displayName: string | null;
  subscriptionTier: "FREE" | "PLUS" | "PRO";
  promoCodeActivatedAt: string | null;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: ApiUser;
}
