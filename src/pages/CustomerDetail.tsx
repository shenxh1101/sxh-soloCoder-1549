import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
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

  useEffect(() => {
    if (!id) return;
    api.getCustomer(Number(id))
      .then(setCustomer)
      .catch(() => setCustomer(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="animate-pulse space-y-4 mt-6"><div className="h-8 bg-gray-200 rounded w-40" /><div className="h-32 bg-gray-100 rounded-xl" /></div>;
  }

  if (!customer) {
    return <div className="text-center text-gray-400 mt-20">客户不存在</div>;
  }

  return (
    <div>
      <button
        onClick={() => navigate('/customers')}
        className="inline-flex items-center gap-1 text-forest-600 hover:text-forest-700 text-sm font-medium"
      >
        <ArrowLeft className="w-4 h-4" />
        返回客户列表
      </button>

      <div className="card p-6 mt-4">
        <h2 className="font-serif font-bold text-xl text-forest-700">{customer.name}</h2>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-400">手机号</span>
            <p className="text-gray-700 mt-0.5">{customer.phone}</p>
          </div>
          <div>
            <span className="text-gray-400">注册日期</span>
            <p className="text-gray-700 mt-0.5">{customer.created_at ? formatDate(customer.created_at) : '-'}</p>
          </div>
          <div>
            <span className="text-gray-400">总订单数</span>
            <p className="text-gray-700 mt-0.5">{customer.total_orders ?? 0}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex gap-1 border-b border-gray-200">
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

      <div className="mt-4">
        {activeTab === 'id_photo' ? (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-forest-50 text-forest-700">
                  <th className="text-left px-4 py-3 font-medium">规格</th>
                  <th className="text-left px-4 py-3 font-medium">背景色</th>
                  <th className="text-left px-4 py-3 font-medium">金额</th>
                  <th className="text-left px-4 py-3 font-medium">状态</th>
                  <th className="text-left px-4 py-3 font-medium">时间</th>
                </tr>
              </thead>
              <tbody>
                {customer.id_photo_orders?.length > 0 ? (
                  customer.id_photo_orders.map((order: any) => (
                    <tr key={order.id} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3">{ID_PHOTO_LABELS[order.size] ?? order.size}</td>
                      <td className="px-4 py-3">{BACKGROUND_LABELS[order.background] ?? order.background}</td>
                      <td className="px-4 py-3">{formatCurrency(order.amount)}</td>
                      <td className="px-4 py-3">
                        <span className={order.status === 'completed' ? 'badge-completed' : 'badge-pending'}>
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{order.created_at ? formatDateTime(order.created_at) : '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-gray-400">暂无证件照记录</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-forest-50 text-forest-700">
                  <th className="text-left px-4 py-3 font-medium">尺寸</th>
                  <th className="text-left px-4 py-3 font-medium">数量</th>
                  <th className="text-left px-4 py-3 font-medium">金额</th>
                  <th className="text-left px-4 py-3 font-medium">状态</th>
                  <th className="text-left px-4 py-3 font-medium">时间</th>
                </tr>
              </thead>
              <tbody>
                {customer.printing_orders?.length > 0 ? (
                  customer.printing_orders.map((order: any) => (
                    <tr key={order.id} className="border-t border-gray-100 hover:bg-gray-50">
                      <td className="px-4 py-3">{PRINT_SIZE_LABELS[order.size] ?? order.size}</td>
                      <td className="px-4 py-3">{order.quantity}</td>
                      <td className="px-4 py-3">{formatCurrency(order.amount)}</td>
                      <td className="px-4 py-3">
                        <span className={order.status === 'completed' ? 'badge-completed' : 'badge-pending'}>
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-500">{order.created_at ? formatDateTime(order.created_at) : '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-gray-400">暂无打印记录</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
