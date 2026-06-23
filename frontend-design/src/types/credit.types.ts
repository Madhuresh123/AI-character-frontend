export interface CreditInfo {
  tier: 'guest' | 'free';
  dailyLimit: number;
  creditExhausted: boolean;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total: number;
  pages: number;
}
