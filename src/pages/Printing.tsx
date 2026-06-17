import { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { PRINT_SIZE_LABELS, PRINT_PRICES, formatCurrency, formatDateTime } from '@/lib/pricing';
import { cn } from '@/lib/utils';
import { Plus, Search, Check, Printer, AlertTriangle, X, Package, Minus, CheckCircle } from 'lucide-react';

const SIZE_KEYS = Object.keys(PRINT_SIZE_LABELS);

interface PrintingOrder {
  id: number;
  customer_name: string;
  size: string;
  quantity: number;
  price: number;
  status: string;
  created_at: string;
}

interface Customer {
  id: number;
  name: string;
  phone: string;
}

interface InventoryItem {
  size: string;
  quantity: number;
  alert_threshold: number;
}

export default function Printing() {
  const [orders, setOrders] = useState<PrintingOrder[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [selectedSize, setSelectedSize] = useState('5inch');
  const [quantity, setQuantity] = useState(1);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchOrders();
    fetchInventory();
  }, [statusFilter, dateFilter]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowCustomerDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (customerSearch.trim() && showCustomerDropdown) {
      api.getCustomers(customerSearch.trim()).then(setCustomers).catch(() => {});
    } else if (showCustomerDropdown) {
      api.getCustomers().then(setCustomers).catch(() => {});
    }
  }, [customerSearch, showCustomerDropdown]);

  useEffect(() => {
    if (successMsg) {
      const timer = setTimeout(() => setSuccessMsg(''), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMsg]);

  async function fetchOrders() {
    setLoading(true);
    try {
      const filters: { status?: string; date?: string } = {};
      if (statusFilter) filters.status = statusFilter;
      if (dateFilter) filters.date = dateFilter;
      const data = await api.getPrintings(filters);
      setOrders(data);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }

  async function fetchInventory() {
    try {
      const data = await api.getInventory();
      setInventory(data);
    } catch {
      setInventory([]);
    }
  }

  function getInventoryQty(size: string): number {
    const item = inventory.find((i) => i.size === size);
    return item ? item.quantity : 0;
  }

  function getInventoryThreshold(size: string): number {
    const item = inventory.find((i) => i.size === size);
    return item ? item.alert_threshold : 0;
  }

  const totalPrice = (PRINT_PRICES[selectedSize] || 0) * quantity;
  const stockQty = getInventoryQty(selectedSize);
  const stockThreshold = getInventoryThreshold(selectedSize);
  const isInsufficient = stockQty < quantity;
  const isLowStock = stockQty > 0 && stockQty <= stockThreshold;
  const isHealthyStock = stockQty > stockThreshold;
  const deficit = quantity - stockQty;

  function resetModal() {
    setCustomerSearch('');
    setSelectedCustomer(null);
    setIsNewCustomer(false);
    setNewName('');
    setNewPhone('');
    setSelectedSize('5inch');
    setQuantity(1);
    setSubmitError('');
    setShowCustomerDropdown(false);
  }

  function openModal() {
    resetModal();
    setShowModal(true);
  }

  async function handleSubmit() {
    if (submitting) return;
    setSubmitError('');

    if (!isNewCustomer && !selectedCustomer) {
      setSubmitError('请选择客户');
      return;
    }
    if (isNewCustomer && !newName.trim()) {
      setSubmitError('请输入客户姓名');
      return;
    }

    setSubmitting(true);
    try {
      let customerId: number;
      if (isNewCustomer) {
        const created = await api.createCustomer({ name: newName.trim(), phone: newPhone.trim() });
        customerId = created.id;
      } else {
        customerId = selectedCustomer!.id;
      }
      const result = await api.createPrinting({ customer_id: customerId, size: selectedSize, quantity });
      setShowModal(false);
      setSuccessMsg(`打印下单成功！扣减 ${quantity} 张，剩余 ${result.inventory.quantity} 张`);
      fetchOrders();
      fetchInventory();
    } catch (err: any) {
      if (err?.data?.deficit !== undefined) {
        setSubmitError(`库存不足，还差 ${err.data.deficit} 张（需要 ${err.data.needed} 张，库存 ${err.data.available} 张）`);
      } else {
        const msg = err?.message || '创建失败';
        if (msg.includes('库存不足') || msg.includes('insufficient')) {
          setSubmitError('库存不足，无法完成打印订单');
        } else {
          setSubmitError(msg);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleComplete(order: PrintingOrder) {
    try {
      await api.updatePrinting(order.id, { status: 'completed' });
      fetchOrders();
      fetchInventory();
    } catch {}
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">照片打印</h1>
        <button onClick={openModal} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          新建打印
        </button>
      </div>

      {successMsg && (
        <div className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      <div className="card p-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">状态</span>
            <select
              className="select-field w-32"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">全部</option>
              <option value="pending">待完成</option>
              <option value="completed">已完成</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">日期</span>
            <input
              type="date"
              className="input-field w-40"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50/50">
              <th className="text-left px-4 py-3 font-medium text-gray-500">订单号</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">客户姓名</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">尺寸</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">数量</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">金额</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">状态</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">时间</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-gray-400">
                  加载中...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-12 text-gray-400">
                  暂无打印订单
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3 font-mono text-xs">#{order.id}</td>
                  <td className="px-4 py-3">{order.customer_name}</td>
                  <td className="px-4 py-3">{PRINT_SIZE_LABELS[order.size] || order.size}</td>
                  <td className="px-4 py-3">{order.quantity}</td>
                  <td className="px-4 py-3 text-gold-600 font-medium">{formatCurrency(order.price)}</td>
                  <td className="px-4 py-3">
                    <span className={order.status === 'completed' ? 'badge-completed' : 'badge-pending'}>
                      {order.status === 'completed' ? '已完成' : '待完成'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{formatDateTime(order.created_at)}</td>
                  <td className="px-4 py-3">
                    {order.status === 'pending' ? (
                      <button
                        onClick={() => handleComplete(order)}
                        className="text-forest-600 hover:text-forest-700 font-medium text-xs flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        完成
                      </button>
                    ) : (
                      <span className="text-gray-400 text-xs">已完成</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="section-title">新建打印订单</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div ref={dropdownRef} className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">客户</label>
                {isNewCustomer ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      className="input-field"
                      placeholder="客户姓名"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder="手机号（选填）"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewCustomer(false);
                        setNewName('');
                        setNewPhone('');
                      }}
                      className="text-xs text-forest-600 hover:underline"
                    >
                      ← 返回选择已有客户
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        className="input-field pl-9"
                        placeholder="搜索客户姓名或手机号"
                        value={selectedCustomer ? selectedCustomer.name : customerSearch}
                        onChange={(e) => {
                          setSelectedCustomer(null);
                          setCustomerSearch(e.target.value);
                          setShowCustomerDropdown(true);
                        }}
                        onFocus={() => setShowCustomerDropdown(true)}
                      />
                    </div>
                    {selectedCustomer && (
                      <p className="mt-1 text-xs text-gray-500">
                        {selectedCustomer.phone || '未填写手机号'}
                      </p>
                    )}
                    {showCustomerDropdown && !selectedCustomer && (
                      <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto scrollbar-thin">
                        <button
                          className="w-full text-left px-3 py-2.5 text-sm text-forest-600 hover:bg-forest-50 font-medium border-b border-gray-100"
                          onClick={() => {
                            setIsNewCustomer(true);
                            setShowCustomerDropdown(false);
                            setCustomerSearch('');
                          }}
                        >
                          + 新建客户
                        </button>
                        {customers.map((c) => (
                          <button
                            key={c.id}
                            className="w-full text-left px-3 py-2.5 text-sm hover:bg-gray-50"
                            onClick={() => {
                              setSelectedCustomer(c);
                              setShowCustomerDropdown(false);
                              setCustomerSearch('');
                            }}
                          >
                            <span className="font-medium">{c.name}</span>
                            {c.phone && (
                              <span className="ml-2 text-gray-400 text-xs">{c.phone}</span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">尺寸</label>
                <div className="grid grid-cols-3 gap-3">
                  {SIZE_KEYS.map((key) => {
                    const qty = getInventoryQty(key);
                    return (
                      <button
                        key={key}
                        onClick={() => setSelectedSize(key)}
                        className={cn(
                          'card p-3 text-center rounded-lg transition-all',
                          selectedSize === key
                            ? 'border-2 border-forest-600 bg-forest-50'
                            : 'border border-gray-200 hover:border-gray-300'
                        )}
                      >
                        <Printer className={cn(
                          'w-5 h-5 mx-auto mb-1',
                          selectedSize === key ? 'text-forest-600' : 'text-gray-400'
                        )} />
                        <span className={cn(
                          'text-sm font-medium',
                          selectedSize === key ? 'text-forest-700' : 'text-gray-600'
                        )}>
                          {PRINT_SIZE_LABELS[key]}
                        </span>
                        <span className="block text-xs text-gray-400 mt-0.5">
                          {formatCurrency(PRINT_PRICES[key])}/张
                        </span>
                        <span className="block text-xs mt-1 flex items-center justify-center gap-1">
                          <Package className="w-3 h-3" />
                          <span className={qty <= getInventoryThreshold(key) ? 'text-amber-500' : 'text-gray-400'}>
                            库存: {qty}张
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">数量</label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    className="input-field w-20 text-center"
                    value={quantity}
                    min={1}
                    max={100}
                    onChange={(e) => {
                      const v = parseInt(e.target.value);
                      if (!isNaN(v)) setQuantity(Math.min(100, Math.max(1, v)));
                    }}
                  />
                  <button
                    onClick={() => setQuantity(Math.min(100, quantity + 1))}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">库存状态</label>
                {isInsufficient ? (
                  <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 px-4 py-3 rounded-xl text-sm">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">库存不足</p>
                      <p className="text-xs mt-0.5">还差 {deficit} 张（需要 {quantity} 张，库存 {stockQty} 张）</p>
                    </div>
                  </div>
                ) : isLowStock ? (
                  <div className="flex items-center gap-2 text-amber-700 bg-amber-50 border border-amber-200 px-4 py-3 rounded-xl text-sm">
                    <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">库存紧张</p>
                      <p className="text-xs mt-0.5">仅剩 {stockQty} 张</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-green-600 bg-green-50 border border-green-200 px-4 py-3 rounded-xl text-sm">
                    <CheckCircle className="w-5 h-5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">库存充足</p>
                      <p className="text-xs mt-0.5">当前库存 {stockQty} 张</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="card p-4 bg-gold-50 border-gold-100">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">金额</span>
                  <span className="text-xl font-bold text-gold-600">{formatCurrency(totalPrice)}</span>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {PRINT_SIZE_LABELS[selectedSize]} × {quantity}张
                </p>
              </div>

              {submitError && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg text-sm">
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
                onClick={handleSubmit}
                disabled={submitting || isInsufficient}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                {submitting ? '提交中...' : '确认打印'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
