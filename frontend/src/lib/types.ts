export type ItemStatus = 'in-use' | 'running-low' | 'finished' | 'restocked';

export type Category =
  | 'Grains'
  | 'Dairy'
  | 'Produce'
  | 'Proteins'
  | 'Spices & Condiments'
  | 'Beverages'
  | 'Snacks'
  | 'Frozen'
  | 'Household'
  | 'Other';

export interface User {
  id: string;
  name: string;
  phone: string;
  onboardingComplete: boolean;
}

export interface PantryItem {
  id: string;
  userId: string;
  name: string;
  category: Category;
  quantity: number;
  unit: string;
  status: ItemStatus;
  /** Items with quantity at or below this value auto-transition to 'running-low'. Null = use system default. */
  lowStockThreshold: number | null;
  updatedAt: string;
}

export interface ApiError {
  error: string;
}
