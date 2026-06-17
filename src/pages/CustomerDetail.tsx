import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  Image,
  Camera,
  Printer,
  TrendingUp,
  Clock,
  Plus,
  X,
  Phone,
  Check,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import {
  ID_PHOTO_LABELS,
  BACKGROUND_LABELS,
  PRINT_SIZE_LABELS,
  STATUS_LABELS,
  PHOTO_STATUS_LABELS,
  PHOTO_STATUS_OPTIONS,
  PHOTO_STATUS_COLORS,
  FOLLOWUP_STATUS_LABELS,
  FOLLOWUP_STATUS_COLORS,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '@/lib/pricing';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'id_photo' | 'printing' | 'followup'>('id_photo');
  const [expandedIdPhoto, setExpandedIdPhoto] = useState<number | null>(null);
  const [expandedPrinting, setExpandedPrinting] = useState<number | null>(null);
  const [photoFilter, setPhotoFilter] = useState<'all' | 'has' | 'none'>('all');
  const [photoStatusFilter, setPhotoStatusFilter] = useState<string>('');
  const [followups, setFollowups] = useState<any[]>([]);
  const [showFollowupModal, setShowFollowupModal] = useState(false);
  const [followupDate, setFollowupDate] = useState(new Date().toISOString().split('T')[0]);
  const [followupContent, setFollowupContent] = useState('');
  const [followupStatus, setFollowupStatus] = useState('pending');
  const [submittingFollowup, setSubmittingFollowup] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.getCustomer(Number(id))
      .then(setCustomer)
      .catch(() => setCustomer(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!id) return;
    api.getFollowups({ customer_id: Number(id) })
      .then(setFollowups)
      .catch(() => setFollowups([]));
  }, [id]);

  const idPhotoOrders = customer?.id_photo_orders || [];
  const printingOrders = customer?.printing_orders || [];

  const filteredIdPhotoOrders = idPhotoOrders.filter((order: any) => {
    if (photoFilter === 'has' && !order.photo_url) return false;
    if (photoFilter === 'none' && order.photo_url) return false;
    if (photoStatusFilter && order.photo_status !== photoStatusFilter) return false;
    return true;
  });

  const totalSpent = [...idPhotoOrders, ...printingOrders].reduce(
    (sum, order) => sum + (order.price || 0),
    0
  );

  const handleCreateFollowup = async () => {
    if (submittingFollowup || !id) return;
    setSubmittingFollowup(true);
    try {
      const newFollowup = await api.createFollowup({
        customer_id: Number(id),
        followup_date: followupDate,
        content: followupContent.trim() || undefined,
        status: followupStatus,
      });
      setFollowups((prev) => [newFollowup, ...prev]);
      setShowFollowupModal(false);
      setFollowupDate(new Date().toISOString().split('T')[0]);
      setFollowupContent('');
      setFollowupStatus('pending');
    } catch (err) {
      console.error('Failed to create followup:', err);
    } finally {
      setSubmittingFollowup(false);
    }
  };

  const handleUpdateFollowupStatus = async (followupId: number, status: string) => {
    try {
      await api.updateFollowup(followupId, { status });
      setFollowups((prev) =>
        prev.map((f) => (f.id === followupId ? { ...f, status } : f))
      );
    } catch (err) {
      console.error('Failed to update followup:', err);
    }
  };

  const handleUpdatePhotoStatus = async (orderId: number, photoStatus: string) => {
    try {
      await api.updateIdPhoto(orderId, { photo_status: photoStatus });
      setCustomer((prev: any) => ({
        ...prev,
        id_photo_orders: prev.id_photo_orders.map((o: any) =>
          o.id === orderId ? { ...o, photo_status: photoStatus } : o
        ),
      }));
    } catch (err) {
      console.error('Failed to update photo status:', err);
    }
  };

  const backgroundColors: Record<string, string> = {
    red: 'bg-red-500',
    white: 'bg-white border border-gray-200',
    blue: 'bg-blue-500',
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-4 mt-6">
        <div className="h-8 bg-gray-200 rounded w-40" />
        <div className="h-32 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  if (!customer) {
    return <div className="text-center text-gray-400 mt-20">客户不存在</div>;
  }

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/customers')}
        className="inline-flex items-center gap-1 text-forest-600 hover:text-forest-700 text-sm font-medium"
      >
        <ArrowLeft className="w-4 h-4" />
        返回客户列表
      </button>

      <div className="card p-6">
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <h1 className="font-serif font-bold text-3xl text-forest-700">
              {customer.name}
            </h1>
            <p className="text-gray-500 mt-1">{customer.phone}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-6">
          <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-4 border border-amber-200">
            <div className="flex items-center gap-2 text-amber-600 text-sm font-medium">
              <TrendingUp className="w-4 h-4" />
              累计消费
            </div>
            <div className="mt-2 text-2xl font-bold text-amber-700">
              {formatCurrency(totalSpent)}
            </div>
          </div>

          <div className="bg-gradient-to-br from-forest-50 to-forest-100 rounded-xl p-4 border border-forest-200">
            <div className="flex items-center gap-2 text-forest-600 text-sm font-medium">
              <Camera className="w-4 h-4" />
              证件照单数
            </div>
            <div className="mt-2 text-2xl font-bold text-forest-700">
              {idPhotoOrders.length}
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
            <div className="flex items-center gap-2 text-blue-600 text-sm font-medium">
              <Printer className="w-4 h-4" />
              打印单数
            </div>
            <div className="mt-2 text-2xl font-bold text-blue-700">
              {printingOrders.length}
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border border-purple-200">
            <div className="flex items-center gap-2 text-purple-600 text-sm font-medium">
              <Camera className="w-4 h-4" />
              最近拍照
            </div>
            <div className="mt-2 text-lg font-bold text-purple-700">
              {customer?.last_id_photo_date ? formatDate(customer.last_id_photo_date) : '-'}
            </div>
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-2 text-gray-600 text-sm font-medium">
              <Clock className="w-4 h-4" />
              最近打印
            </div>
            <div className="mt-2 text-lg font-bold text-gray-700">
              {customer?.last_printing_date ? formatDate(customer.last_printing_date) : '-'}
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-1 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('id_photo')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'id_photo'
              ? 'border-forest-600 text-forest-600'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          证件照记录
        </button>
        <button
          onClick={() => setActiveTab('printing')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'printing'
              ? 'border-forest-600 text-forest-600'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          打印记录
        </button>
        <button
          onClick={() => setActiveTab('followup')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'followup'
              ? 'border-forest-600 text-forest-600'
              : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          回访记录
        </button>
      </div>

      <div>
        {activeTab === 'id_photo' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 flex-wrap">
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
            {filteredIdPhotoOrders.length > 0 ? (
              filteredIdPhotoOrders.map((order: any) => {
                const isExpanded = expandedIdPhoto === order.id;
                return (
                  <div
                    key={order.id}
                    className="card overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() =>
                      setExpandedIdPhoto(isExpanded ? null : order.id)
                    }
                  >
                    <div className="p-4 flex items-center gap-4">
                      {order.photo_url ? (
                        <img
                          src={order.photo_url}
                          alt="证件照"
                          className="w-[60px] h-[80px] object-cover rounded-lg flex-shrink-0"
                        />
                      ) : (
                        <div className="w-[60px] h-[80px] bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Image className="w-6 h-6 text-gray-400" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-gray-800">
                            {ID_PHOTO_LABELS[order.size] ?? order.size}
                          </span>
                          <span
                            className={`w-3 h-3 rounded-full ${
                              backgroundColors[order.background] ||
                              'bg-gray-300'
                            }`}
                            title={
                              BACKGROUND_LABELS[order.background] ??
                              order.background
                            }
                          />
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              PHOTO_STATUS_COLORS[order.photo_status || ''] ||
                              'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {PHOTO_STATUS_LABELS[order.photo_status || ''] ||
                              '未设置'}
                          </span>
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          {formatDate(order.created_at)}
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="font-semibold text-forest-600">
                          {formatCurrency(order.price)}
                        </div>
                        <span
                          className={
                            order.status === 'completed'
                              ? 'badge-completed text-xs'
                              : 'badge-pending text-xs'
                          }
                        >
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </div>

                      <ChevronDown
                        className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-0 border-t border-gray-100">
                        <div className="pt-4 flex gap-6">
                          {order.photo_url ? (
                            <img
                              src={order.photo_url}
                              alt="证件照"
                              className="w-[200px] object-cover rounded-lg shadow-sm"
                            />
                          ) : (
                            <div className="w-[200px] h-[267px] bg-gray-100 rounded-lg flex items-center justify-center">
                              <Image className="w-10 h-10 text-gray-400" />
                            </div>
                          )}

                          <div className="flex-1 space-y-3 text-sm">
                            <div>
                              <span className="text-gray-400">背景色：</span>
                              <span className="text-gray-700">
                                {BACKGROUND_LABELS[order.background] ??
                                  order.background}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400">下单时间：</span>
                              <span className="text-gray-700">
                                {order.created_at
                                  ? formatDateTime(order.created_at)
                                  : '-'}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400">照片状态：</span>
                              <select
                                value={order.photo_status || ''}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  handleUpdatePhotoStatus(order.id, e.target.value);
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="select-field w-auto inline-flex ml-1"
                              >
                                {PHOTO_STATUS_OPTIONS.filter(
                                  (opt) => opt.value !== ''
                                ).map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                                <option value="">未设置</option>
                              </select>
                            </div>
                            {order.note && (
                              <div>
                                <span className="text-gray-400">备注：</span>
                                <span className="text-gray-700">
                                  {order.note}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="card text-center py-12 text-gray-400">
                暂无证件照记录
              </div>
            )}
          </div>
        ) : activeTab === 'printing' ? (
          <div className="space-y-3">
            {printingOrders.length > 0 ? (
              printingOrders.map((order: any) => {
                const isExpanded = expandedPrinting === order.id;
                return (
                  <div
                    key={order.id}
                    className="card overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() =>
                      setExpandedPrinting(isExpanded ? null : order.id)
                    }
                  >
                    <div className="p-4 flex items-center gap-4">
                      <div className="w-[60px] h-[80px] bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Printer className="w-6 h-6 text-blue-500" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-800">
                          {PRINT_SIZE_LABELS[order.size] ?? order.size}
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          数量：{order.quantity} 张
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="font-semibold text-forest-600">
                          {formatCurrency(order.price)}
                        </div>
                        <span
                          className={
                            order.status === 'completed'
                              ? 'badge-completed text-xs'
                              : 'badge-pending text-xs'
                          }
                        >
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </div>

                      <ChevronDown
                        className={`w-5 h-5 text-gray-400 flex-shrink-0 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </div>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-0 border-t border-gray-100">
                        <div className="pt-4 space-y-3 text-sm">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <span className="text-gray-400">尺寸：</span>
                              <span className="text-gray-700">
                                {PRINT_SIZE_LABELS[order.size] ?? order.size}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400">数量：</span>
                              <span className="text-gray-700">
                                {order.quantity} 张
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400">单价：</span>
                              <span className="text-gray-700">
                                {formatCurrency(
                                  order.price / (order.quantity || 1)
                                )}
                              </span>
                            </div>
                            <div>
                              <span className="text-gray-400">总价：</span>
                              <span className="text-forest-600 font-semibold">
                                {formatCurrency(order.price)}
                              </span>
                            </div>
                          </div>
                          <div>
                            <span className="text-gray-400">状态：</span>
                            <span
                              className={
                                order.status === 'completed'
                                  ? 'badge-completed text-xs'
                                  : 'badge-pending text-xs'
                              }
                            >
                              {STATUS_LABELS[order.status] ?? order.status}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-400">下单时间：</span>
                            <span className="text-gray-700">
                              {order.created_at
                                ? formatDateTime(order.created_at)
                                : '-'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="card text-center py-12 text-gray-400">
                暂无打印记录
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                onClick={() => setShowFollowupModal(true)}
                className="btn-primary flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                新建回访
              </button>
            </div>
            {followups.length > 0 ? (
              followups.map((followup: any) => (
                <div
                  key={followup.id}
                  className="card p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-gold-100 flex items-center justify-center flex-shrink-0">
                        <Phone className="w-4 h-4 text-gold-600" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-gray-800">
                            {formatDate(followup.followup_date)}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                              FOLLOWUP_STATUS_COLORS[followup.status] ||
                              'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {FOLLOWUP_STATUS_LABELS[followup.status] ||
                              followup.status}
                          </span>
                        </div>
                        {followup.content && (
                          <div className="text-sm text-gray-600 mt-1 whitespace-pre-wrap">
                            {followup.content}
                          </div>
                        )}
                      </div>
                    </div>
                    {followup.status === 'pending' && (
                      <div className="flex gap-1.5 flex-shrink-0">
                        <button
                          onClick={() =>
                            handleUpdateFollowupStatus(followup.id, 'completed')
                          }
                          className="p-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100 transition-colors"
                          title="标记完成"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() =>
                            handleUpdateFollowupStatus(followup.id, 'cancelled')
                          }
                          className="p-1.5 rounded-lg bg-gray-50 text-gray-500 hover:bg-gray-100 transition-colors"
                          title="取消回访"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="card text-center py-12 text-gray-400">
                暂无回访记录
              </div>
            )}
          </div>
        )}
      </div>

      {showFollowupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowFollowupModal(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-lg font-serif font-semibold text-forest-700">
                新建回访
              </h2>
              <button
                onClick={() => setShowFollowupModal(false)}
                className="p-1 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  回访日期
                </label>
                <input
                  type="date"
                  value={followupDate}
                  onChange={(e) => setFollowupDate(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  回访内容
                </label>
                <textarea
                  value={followupContent}
                  onChange={(e) => setFollowupContent(e.target.value)}
                  rows={4}
                  className="input-field resize-none"
                  placeholder="记录回访内容..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  状态
                </label>
                <select
                  value={followupStatus}
                  onChange={(e) => setFollowupStatus(e.target.value)}
                  className="select-field w-full"
                >
                  <option value="pending">待回访</option>
                  <option value="completed">已完成</option>
                  <option value="cancelled">已取消</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-5 border-t border-gray-100">
              <button
                onClick={() => setShowFollowupModal(false)}
                className="btn-secondary"
              >
                取消
              </button>
              <button
                onClick={handleCreateFollowup}
                disabled={submittingFollowup}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submittingFollowup ? '提交中...' : '确认'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
