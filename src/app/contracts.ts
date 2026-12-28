export const categories = [
  'FOOD',
  'TRIP',
  'BILLS',
  'OTHERS',
  'TRANSPORTATION',
  'RENT',
  'GROCERIES',
  'SNACKS',
  'ONLINE_PURCHASE',
  'SUBSCRIPTIONS',
  'MEDICINE',
  'HOSPITAL_BILLS',
  'SAVINGS',
  'LOAN_REPAYMENT',
  'PERSONAL_CARE',
  'MAINTENANCE',
  'ENTERTAINMENT',
  'SHOPPING',
  'INCOME',
] as const;
export type Category = (typeof categories)[number];
export type TransactionType = 'INCOME' | 'EXPENSE';
export interface UserRequestDto {
  email: string;
  password: string;
  currency?: 'INR';
}
export interface AccountRequestDto {
  name: string;
}
export interface AccountResponseDto extends AccountRequestDto {
  id: number;
  email: string;
  balance: number;
}
export interface TransactionRequestDto {
  transactionName: string;
  transactionType: TransactionType;
  transactionCategory: Category;
  amount: number;
}
export interface TransactionResponseDto {
  id: number;
  accountId: number;
  name: string;
  type: TransactionType;
  category: Category;
  amount: number;
  timestamp: string;
}
export type Breakdown = Partial<Record<Category, number>>;
export interface ResponseDto<T> {
  success: boolean;
  error?: string | null;
  data?: T | null;
}
export function unwrap<T>(response: ResponseDto<T>): T {
  if (!response.success || response.data == null) throw Error('Unexpected response');
  return response.data;
}

const expenseCategories = categories.filter((category) => category !== 'INCOME');
export function categoriesFor(type: TransactionType): readonly Category[] {
  return type === 'INCOME' ? ['INCOME'] : expenseCategories;
}

export interface Page<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
}
export const passwordPattern =
  /^(?=.*[0-9])(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!])(?=\S+$).{8,20}$/;
export const amountPattern = /^\d{1,10}(?:\.\d{1,2})?$/;
export function categoryLabel(category: Category) {
  return category[0] + category.slice(1).toLowerCase().replaceAll('_', ' ');
}
export function monthParams(value: string) {
  const [year, month] = value.split('-').map(Number);
  if (
    !Number.isInteger(year) ||
    year < 1 ||
    year > 3000 ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  )
    throw Error('Invalid month');
  return { year, month };
}
export function summarize(data: Breakdown) {
  const rows = categories
    .flatMap((category) => {
      const value = data[category];
      if (value === undefined || value === 0) return [];
      const paise = Math.round(value * 100);
      if (!Number.isSafeInteger(paise) || paise < 0) throw Error('Invalid expense');
      return [{ category, paise }];
    })
    .sort((a, b) => b.paise - a.paise);
  const total = rows.reduce((sum, r) => sum + r.paise, 0);
  if (!Number.isSafeInteger(total)) throw Error('Invalid total');
  return {
    total: total / 100,
    rows: rows.map((r) => ({ ...r, amount: r.paise / 100, percent: (r.paise * 100) / total })),
  };
}
