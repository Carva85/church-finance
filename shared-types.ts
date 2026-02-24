export type Direction = "income" | "expense" | "transfer";

export interface AccountDTO {
  id: number;
  name: string;
  type: string;
  currency: string;
  isActive: boolean;
}

export interface CategoryDTO {
  id: number;
  name: string;
  type: string;
  parentCategoryId?: number | null;
  isActive: boolean;
}

export interface FundDTO {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  isActive: boolean;
}

export interface TransactionDTO {
  id: number;
  accountId: number;
  date: string;
  amount: string;
  direction: Direction;
  description: string;
  externalReference?: string | null;
  status: string;
}
