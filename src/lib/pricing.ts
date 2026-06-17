export const ID_PHOTO_PRICES: Record<string, number> = {
  one_inch: 25,
  two_inch: 30,
  passport: 50,
};

export const PRINT_PRICES: Record<string, number> = {
  '5inch': 2,
  '6inch': 3,
  '7inch': 5,
};

export const ID_PHOTO_LABELS: Record<string, string> = {
  one_inch: '一寸',
  two_inch: '两寸',
  passport: '护照',
};

export const PRINT_SIZE_LABELS: Record<string, string> = {
  '5inch': '5寸',
  '6inch': '6寸',
  '7inch': '7寸',
};

export const BACKGROUND_LABELS: Record<string, string> = {
  red: '红色',
  white: '白色',
  blue: '蓝色',
};

export const STATUS_LABELS: Record<string, string> = {
  pending: '待完成',
  completed: '已完成',
};

export function calcIdPhotoPrice(size: string): number {
  return ID_PHOTO_PRICES[size] || 0;
}

export function calcPrintPrice(size: string, quantity: number): number {
  return (PRINT_PRICES[size] || 0) * quantity;
}

export function formatCurrency(amount: number): string {
  return `¥${amount.toFixed(2)}`;
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('zh-CN');
}

export function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('zh-CN');
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}
