import { useState, useEffect } from 'react';
import { api } from '@/lib/api';
import { PRINT_SIZE_LABELS } from '@/lib/pricing';
import { cn } from '@/lib/utils';
import { Package, Plus, X, AlertTriangle, CheckCircle } from 'lucide-react';

const SIZE_KEYS = Object.keys(PRINT_SIZE_LABELS);

interface InventoryItem {
  id: number;
  size: string;
  quantity: number;
  alert_threshold: number;
}

export default function Inventory() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [restockSize, setRestockSize] = useState('5inch');
  const [restockQty, setRestockQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    fetchInventory();
  }, []);

  async function fetchInventory() {
    setLoading(true);
    try {
      const data = await api.getInventory();
      setItems(data);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  function getInventoryForSize(size: string): InventoryItem | undefined {
    return items.find((i) => i.size === size);
  }

  function getProgressColor(quantity: number, threshold: number): string {
    if (quantity <= threshold) return 'bg-red-500';
    if (quantity <= threshold * 2) return 'bg-yellow-500';
    return 'bg-green-500';
  }

  function getProgressPercent(quantity: number, threshold: number): number {
    const max = Math.max(threshold * 4, quantity, 1);
    return Math.min(100, (quantity / max) * 100);
  }

  function resetModal() {
    setRestockSize('5inch');
    setRestockQty(1);
    setSubmitError('');
  }

  async function handleRestock() {
    if (submitting) return;
    setSubmitError('');

    if (restockQty < 1) {
      setSubmitError('入库数量至少为1');
      return;
    }

    setSubmitting(true);
    try {
      await api.restockInventory({ size: restockSize, quantity: restockQty });
      setShowModal(false);
      fetchInventory();
    } catch (err: any) {
      setSubmitError(err?.message || '入库失败');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">库存管理</h1>
        <button
          onClick={() => {
            resetModal();
            setShowModal(true);
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          入库
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">加载中...</div>
      ) : (
        <div className="grid grid-cols-3 gap-6">
          {SIZE_KEYS.map((size) => {
            const item = getInventoryForSize(size);
            const qty = item?.quantity ?? 0;
            const threshold = item?.alert_threshold ?? 50;
            const isLow = qty <= threshold;
            const progressPercent = getProgressPercent(qty, threshold);
            const progressColor = getProgressColor(qty, threshold);

            return (
              <div
                key={size}
                className={cn(
                  'card p-6 relative overflow-hidden',
                  isLow && 'border-red-200'
                )}
              >
                <div className="absolute top-0 right-0 w-24 h-24 opacity-5">
                  <Package className="w-full h-full text-forest-600" />
                </div>

                <div className="flex items-center justify-between mb-4">
                  <span className="text-lg font-serif font-semibold text-forest-700">
                    {PRINT_SIZE_LABELS[size]}
                  </span>
                  {isLow ? (
                    <span className="flex items-center gap-1.5 text-red-500 text-xs font-medium">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                      </span>
                      库存不足
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-green-600 text-xs font-medium">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
                      </span>
                      库存充足
                    </span>
                  )}
                </div>

                <div className="text-center my-6">
                  <span className="text-5xl font-bold text-forest-600">{qty}</span>
                  <span className="text-lg text-gray-400 ml-2">张</span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>预警阈值: {threshold} 张</span>
                    <span>{Math.round(progressPercent)}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all duration-500', progressColor)}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>

                {isLow && (
                  <div className="mt-4 flex items-center gap-2 text-red-600 bg-red-50 px-3 py-2 rounded-lg text-xs">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>库存低于预警阈值，请及时补充</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="card p-6">
        <h2 className="section-title mb-4">库存概览</h2>
        <div className="grid grid-cols-3 gap-4">
          {SIZE_KEYS.map((size) => {
            const item = getInventoryForSize(size);
            const qty = item?.quantity ?? 0;
            const threshold = item?.alert_threshold ?? 50;
            const isLow = qty <= threshold;
            return (
              <div key={size} className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                {isLow ? (
                  <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0" />
                ) : (
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                )}
                <div>
                  <p className="text-sm font-medium text-gray-700">{PRINT_SIZE_LABELS[size]}相纸</p>
                  <p className="text-xs text-gray-400">
                    当前 {qty} 张 / 预警 {threshold} 张
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="section-title">入库</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">尺寸</label>
                <select
                  className="select-field"
                  value={restockSize}
                  onChange={(e) => setRestockSize(e.target.value)}
                >
                  {SIZE_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {PRINT_SIZE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">入库数量</label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setRestockQty(Math.max(1, restockQty - 1))}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    className="input-field w-24 text-center"
                    value={restockQty}
                    min={1}
                    onChange={(e) => {
                      const v = parseInt(e.target.value);
                      if (!isNaN(v)) setRestockQty(Math.max(1, v));
                    }}
                  />
                  <button
                    onClick={() => setRestockQty(restockQty + 1)}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="card p-4 bg-forest-50 border-forest-100">
                <div className="flex items-center gap-3">
                  <Package className="w-5 h-5 text-forest-600" />
                  <div>
                    <p className="text-sm font-medium text-forest-700">
                      {PRINT_SIZE_LABELS[restockSize]}相纸
                    </p>
                    <p className="text-xs text-forest-500">
                      将入库 {restockQty} 张
                    </p>
                  </div>
                </div>
              </div>

              {submitError && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-2 rounded-lg text-sm">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
              <button onClick={() => setShowModal(false)} className="btn-secondary">
                取消
              </button>
              <button
                onClick={handleRestock}
                disabled={submitting}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                {submitting ? '提交中...' : '确认入库'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
