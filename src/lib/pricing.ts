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

export const PHOTO_STATUS_LABELS: Record<string, string> = {
  '': '未设置',
  'email_sent': '电子版已发',
  'retake_needed': '待重拍',
  'picked_up': '客户已取',
  'printed': '已打印',
};

export const PHOTO_STATUS_OPTIONS = [
  { value: '', label: '全部状态' },
  { value: 'email_sent', label: '电子版已发' },
  { value: 'retake_needed', label: '待重拍' },
  { value: 'picked_up', label: '客户已取' },
  { value: 'printed', label: '已打印' },
];

export const PHOTO_STATUS_COLORS: Record<string, string> = {
  '': 'bg-gray-100 text-gray-600',
  'email_sent': 'bg-blue-100 text-blue-700',
  'retake_needed': 'bg-orange-100 text-orange-700',
  'picked_up': 'bg-green-100 text-green-700',
  'printed': 'bg-forest-100 text-forest-700',
};

export const FOLLOWUP_STATUS_LABELS: Record<string, string> = {
  pending: '待回访',
  completed: '已完成',
  cancelled: '已取消',
};

export const FOLLOWUP_STATUS_COLORS: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  completed: 'bg-green-100 text-green-700',
  cancelled: 'bg-gray-100 text-gray-600',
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
