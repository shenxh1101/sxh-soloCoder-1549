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
} from 'lucide-react';
import { api } from '@/lib/api';
import {
  ID_PHOTO_LABELS,
  BACKGROUND_LABELS,
  PRINT_SIZE_LABELS,
  STATUS_LABELS,
  formatCurrency,
  formatDate,
  formatDateTime,
} from '@/lib/pricing';

export default function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'id_photo' | 'printing'>('id_photo');
  const [expandedIdPhoto, setExpandedIdPhoto] = useState<number | null>(null);
  const [expandedPrinting, setExpandedPrinting] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;
    api.getCustomer(Number(id))
      .then(setCustomer)
      .catch(() => setCustomer(null))
      .finally(() => setLoading(false));
  }, [id]);

  const idPhotoOrders = customer?.id_photo_orders || [];
  const printingOrders = customer?.printing_orders || [];

  const totalSpent = [...idPhotoOrders, ...printingOrders].reduce(
    (sum, order) => sum + (order.price || 0),
    0
  );

  const lastOrderDate = (() => {
    const allDates = [...idPhotoOrders, ...printingOrders]
      .map((o) => o.created_at)
      .filter(Boolean);
    if (allDates.length === 0) return null;
    return allDates.reduce((latest, date) =>
      new Date(date) > new Date(latest) ? date : latest
    );
  })();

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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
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

          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-2 text-gray-600 text-sm font-medium">
              <Clock className="w-4 h-4" />
              最近消费
            </div>
            <div className="mt-2 text-lg font-bold text-gray-700">
              {lastOrderDate ? formatDate(lastOrderDate) : '-'}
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
      </div>

      <div>
        {activeTab === 'id_photo' ? (
          <div className="space-y-3">
            {idPhotoOrders.length > 0 ? (
              idPhotoOrders.map((order: any) => {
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
                        <div className="flex items-center gap-2">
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
        ) : (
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
        )}
      </div>
    </div>
  );
}
