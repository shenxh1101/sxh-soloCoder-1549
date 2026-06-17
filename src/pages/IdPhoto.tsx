import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, X, Image, Upload } from 'lucide-react';
import { api } from '@/lib/api';
import {
  ID_PHOTO_LABELS,
  BACKGROUND_LABELS,
  STATUS_LABELS,
  PHOTO_STATUS_LABELS,
  PHOTO_STATUS_OPTIONS,
  PHOTO_STATUS_COLORS,
  calcIdPhotoPrice,
  formatCurrency,
  formatDateTime,
} from '@/lib/pricing';

const SIZES = ['one_inch', 'two_inch', 'passport'] as const;
const BACKGROUNDS = ['red', 'white', 'blue'] as const;

const BG_COLORS: Record<string, string> = {
  red: '#EF4444',
  white: '#F3F4F6',
  blue: '#3B82F6',
};

export default function IdPhoto() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [photoFilter, setPhotoFilter] = useState<'all' | 'has' | 'none'>('all');
  const [photoStatusFilter, setPhotoStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerResults, setCustomerResults] = useState<any[]>([]);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [selectedSize, setSelectedSize] = useState<string>('one_inch');
  const [selectedBackground, setSelectedBackground] = useState<string>('white');
  const [note, setNote] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const price = calcIdPhotoPrice(selectedSize);

  const fetchOrders = useCallback(async () => {
    try {
      const filters: { status?: string; date?: string; has_photo?: boolean; photo_status?: string } = {};
      if (statusFilter) filters.status = statusFilter;
      if (dateFilter) filters.date = dateFilter;
      if (photoFilter === 'has') filters.has_photo = true;
      if (photoFilter === 'none') filters.has_photo = false;
      if (photoStatusFilter) filters.photo_status = photoStatusFilter;
      const data = await api.getIdPhotos(Object.keys(filters).length > 0 ? filters : undefined);
      setOrders(data);
    } catch (err) {
      console.error('Failed to fetch id photos:', err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dateFilter, photoFilter, photoStatusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (searchParams.get('modal') === 'true') {
      setShowModal(true);
      navigate('/id-photo', { replace: true });
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!customerSearch.trim()) {
      setCustomerResults([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await api.getCustomers(customerSearch);
        setCustomerResults(results);
        setShowCustomerDropdown(true);
      } catch {
        setCustomerResults([]);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [customerSearch]);

  const handleSelectCustomer = (customer: any) => {
    setSelectedCustomerId(customer.id);
    setCustomerSearch(customer.name);
    setShowCustomerDropdown(false);
    setIsNewCustomer(false);
  };

  const handleNewCustomer = () => {
    setIsNewCustomer(true);
    setSelectedCustomerId(null);
    setShowCustomerDropdown(false);
  };

  const handleSubmit = async () => {
    if (submitting) return;
    let customerId = selectedCustomerId;

    if (isNewCustomer) {
      if (!newName.trim() || !newPhone.trim()) return;
      try {
        const customer = await api.createCustomer({ name: newName.trim(), phone: newPhone.trim() });
        customerId = customer.id;
      } catch (err) {
        console.error('Failed to create customer:', err);
        return;
      }
    }

    if (!customerId) return;

    setSubmitting(true);
    try {
      await api.createIdPhoto({
        customer_id: customerId,
        size: selectedSize,
        background: selectedBackground,
        note: note.trim() || undefined,
        photo_url: photoUrl || undefined,
      });
      setShowModal(false);
      resetForm();
      setLoading(true);
      await fetchOrders();
    } catch (err) {
      console.error('Failed to create id photo order:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async (id: number) => {
    try {
      await api.updateIdPhoto(id, { status: 'completed' });
      await fetchOrders();
    } catch (err) {
      console.error('Failed to complete order:', err);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setPhotoUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setPhotoUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const resetForm = () => {
    setSelectedCustomerId(null);
    setCustomerSearch('');
    setCustomerResults([]);
    setShowCustomerDropdown(false);
    setIsNewCustomer(false);
    setNewName('');
    setNewPhone('');
    setSelectedSize('one_inch');
    setSelectedBackground('white');
    setNote('');
    setPhotoUrl('');
  };

  const closeModal = () => {
    setShowModal(false);
    resetForm();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-forest-400">加载中...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">证件照订单</h1>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />
          新建订单
        </button>
      </div>

      <div className="card p-4 flex items-center gap-4 flex-wrap">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="select-field w-auto"
        >
          <option value="">全部状态</option>
          <option value="pending">待完成</option>
          <option value="completed">已完成</option>
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="input-field w-auto"
        />
        <div className="flex gap-1 p-1 bg-gray-100 rounded-lg">
          <button
            onClick={() => setPhotoFilter('all')}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              photoFilter === 'all'
                ? 'bg-white text-forest-600 font-medium shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            全部
          </button>
          <button
            onClick={() => setPhotoFilter('has')}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              photoFilter === 'has'
                ? 'bg-white text-forest-600 font-medium shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            有成片
          </button>
          <button
            onClick={() => setPhotoFilter('none')}
            className={`px-3 py-1.5 text-sm rounded-md transition-colors ${
              photoFilter === 'none'
                ? 'bg-white text-forest-600 font-medium shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            无成片
          </button>
        </div>
        <select
          value={photoStatusFilter}
          onChange={(e) => setPhotoStatusFilter(e.target.value)}
          className="select-field w-auto"
        >
          {PHOTO_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-gray-500 bg-gray-50/50">
              <th className="px-5 py-3 font-medium">订单号</th>
              <th className="px-5 py-3 font-medium">客户姓名</th>
              <th className="px-5 py-3 font-medium">规格</th>
              <th className="px-5 py-3 font-medium">背景色</th>
              <th className="px-5 py-3 font-medium">照片</th>
              <th className="px-5 py-3 font-medium">照片状态</th>
              <th className="px-5 py-3 font-medium">金额</th>
              <th className="px-5 py-3 font-medium">状态</th>
              <th className="px-5 py-3 font-medium">时间</th>
              <th className="px-5 py-3 font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-12 text-center text-gray-400">暂无订单</td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                  <td className="px-5 py-3 text-gray-500 font-mono">#{order.id}</td>
                  <td className="px-5 py-3">{order.customer_name}</td>
                  <td className="px-5 py-3">{ID_PHOTO_LABELS[order.size] || order.size}</td>
                  <td className="px-5 py-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-3 h-3 rounded-full border border-gray-200 inline-block"
                        style={{ backgroundColor: BG_COLORS[order.background] || '#ccc' }}
                      />
                      {BACKGROUND_LABELS[order.background] || order.background}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    {order.photo_url ? (
                      <button
                        onClick={() => setPreviewPhotoUrl(order.photo_url)}
                        className="block"
                      >
                        <img
                          src={order.photo_url}
                          alt="证件照"
                          className="w-10 h-12 object-cover rounded border border-gray-200"
                        />
                      </button>
                    ) : (
                      <div className="w-10 h-12 flex items-center justify-center rounded border border-dashed border-gray-200 bg-gray-50">
                        <Image className="w-4 h-4 text-gray-300" />
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${PHOTO_STATUS_COLORS[order.photo_status || ''] || 'bg-gray-100 text-gray-600'}`}>
                      {PHOTO_STATUS_LABELS[order.photo_status || ''] || '未设置'}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-medium">{formatCurrency(order.price)}</td>
                  <td className="px-5 py-3">
                    <span className={order.status === 'completed' ? 'badge-completed' : 'badge-pending'}>
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500">{formatDateTime(order.created_at)}</td>
                  <td className="px-5 py-3">
                    {order.status === 'pending' ? (
                      <button
                        onClick={() => handleComplete(order.id)}
                        className="text-forest-600 hover:text-forest-700 font-medium"
                      >
                        完成
                      </button>
                    ) : (
                      <span className="text-gray-400">已完成</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {previewPhotoUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setPreviewPhotoUrl(null)}
          />
          <div className="relative max-w-3xl max-h-[90vh] mx-4">
            <button
              onClick={() => setPreviewPhotoUrl(null)}
              className="absolute -top-10 right-0 p-2 text-white hover:text-gray-200"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={previewPhotoUrl}
              alt="照片预览"
              className="max-w-full max-h-[85vh] rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={closeModal} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-serif font-semibold text-forest-700">新建证件照订单</h2>
              <button onClick={closeModal} className="p-1 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="relative">
                <label className="block text-sm font-medium text-gray-700 mb-1.5">客户</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      if (isNewCustomer) setIsNewCustomer(false);
                      if (!e.target.value) {
                        setSelectedCustomerId(null);
                        setShowCustomerDropdown(false);
                      }
                    }}
                    onFocus={() => {
                      if (customerResults.length > 0) setShowCustomerDropdown(true);
                    }}
                    placeholder="搜索客户姓名或手机号"
                    className="input-field pl-9"
                  />
                </div>
                {showCustomerDropdown && customerResults.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                    {customerResults.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => handleSelectCustomer(c)}
                        className="w-full text-left px-4 py-2.5 hover:bg-forest-50 text-sm flex justify-between items-center"
                      >
                        <span>{c.name}</span>
                        <span className="text-gray-400 text-xs">{c.phone}</span>
                      </button>
                    ))}
                    <button
                      onClick={handleNewCustomer}
                      className="w-full text-left px-4 py-2.5 hover:bg-gold-50 text-sm text-gold-600 font-medium border-t border-gray-100"
                    >
                      + 新建客户
                    </button>
                  </div>
                )}
                {showCustomerDropdown && customerResults.length === 0 && customerSearch.trim() && (
                  <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg">
                    <button
                      onClick={handleNewCustomer}
                      className="w-full text-left px-4 py-2.5 hover:bg-gold-50 text-sm text-gold-600 font-medium"
                    >
                      + 新建客户 "{customerSearch}"
                    </button>
                  </div>
                )}
              </div>

              {isNewCustomer && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">姓名</label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      className="input-field"
                      placeholder="客户姓名"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">手机号</label>
                    <input
                      type="text"
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="input-field"
                      placeholder="手机号码"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">规格</label>
                <div className="grid grid-cols-3 gap-3">
                  {SIZES.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`p-3 rounded-lg border-2 text-center transition-colors ${
                        selectedSize === size
                          ? 'border-forest-600 bg-forest-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className={`text-sm font-medium ${selectedSize === size ? 'text-forest-600' : 'text-gray-700'}`}>
                        {ID_PHOTO_LABELS[size]}
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">{formatCurrency(calcIdPhotoPrice(size))}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">背景色</label>
                <div className="flex gap-4">
                  {BACKGROUNDS.map((bg) => (
                    <button
                      key={bg}
                      onClick={() => setSelectedBackground(bg)}
                      className="flex flex-col items-center gap-1.5"
                    >
                      <span
                        className={`w-10 h-10 rounded-full inline-block ${
                          bg === 'white' ? 'border border-gray-300' : ''
                        } ${selectedBackground === bg ? 'ring-2 ring-gold-400 ring-offset-2' : ''}`}
                        style={{ backgroundColor: BG_COLORS[bg] }}
                      />
                      <span className="text-xs text-gray-600">{BACKGROUND_LABELS[bg]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">成片照片</label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept="image/*"
                  className="hidden"
                />
                {photoUrl ? (
                  <div className="space-y-3">
                    <img
                      src={photoUrl}
                      alt="照片预览"
                      className="max-h-48 mx-auto rounded-lg object-contain"
                    />
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={handleUploadClick}
                        className="btn-secondary text-sm flex items-center gap-1.5"
                      >
                        <Upload className="w-4 h-4" />
                        更换
                      </button>
                      <button
                        onClick={handleRemovePhoto}
                        className="btn-secondary text-sm flex items-center gap-1.5 text-red-500 hover:text-red-600"
                      >
                        <X className="w-4 h-4" />
                        移除
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={handleUploadClick}
                    className="w-full border-2 border-dashed border-gray-200 rounded-lg p-6 flex flex-col items-center justify-center gap-2 hover:border-forest-300 hover:bg-forest-50/50 transition-colors"
                  >
                    <Upload className="w-8 h-8 text-gray-400" />
                    <span className="text-sm text-gray-500">点击上传照片</span>
                  </button>
                )}
              </div>

              <div className="bg-cream rounded-lg p-4 text-center">
                <span className="text-sm text-gray-500">订单金额</span>
                <p className="text-3xl font-bold text-gold-500 mt-1">{formatCurrency(price)}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">备注</label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  className="input-field resize-none"
                  placeholder="可选备注"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-5 border-t border-gray-100">
              <button onClick={closeModal} className="btn-secondary">取消</button>
              <button
                onClick={handleSubmit}
                disabled={submitting || (!selectedCustomerId && !isNewCustomer)}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? '提交中...' : '确认下单'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
