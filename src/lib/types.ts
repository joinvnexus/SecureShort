export type LinkRecord = {
  code: string;
  url: string;
  createdAt: string; // ISO
  disabledAt?: string; // ISO
  expiresAt?: string; // ISO
  maxClicks?: number;
};

