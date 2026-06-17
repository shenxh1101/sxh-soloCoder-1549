import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, Printer, TrendingUp, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import { formatCurrency, formatDateTime, STATUS_LABELS } from '@/lib/pricing';

interface Order {
  id: number;
  customer_name: string;
  type: 'id_photo' | 'printing';
  price: number;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [todayIdPhotos, setTodayIdPhotos] = useState<any[]>([]);
  const [todayPrintings, setTodayPrintings] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [recentIdPhotos, setRecentIdPhotos] = useState<any[]>([]);
  const [recentPrintings, setRecentPrintings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    async function fetchData() {
      try {
        const [idPhotos, printings, inventoryAlerts, recentPhotos, recentPrints] = await Promise.all([
          api.getIdPhotos({ date: today }),
          api.getPrintings({ date: today }),
          api.getInventoryAlerts(),
          api.getIdPhotos(),
          api.getPrintings(),
        ]);
        setTodayIdPhotos(idPhotos);
        setTodayPrintings(printings);
        setAlerts(inventoryAlerts);
        setRecentIdPhotos(recentPhotos);
        setRecentPrintings(recentPrints);
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const todayRevenue =
    todayIdPhotos.reduce((sum, o) => sum + (o.price || 0), 0) +
    todayPrintings.reduce((sum, o) => sum + (o.price || 0), 0);

  const alertCount = alerts.length;

  const recentOrders: Order[] = [
    ...recentIdPhotos.slice(0, 5).map((o) => ({
      id: o.id,
      customer_name: o.customer_name,
      type: 'id_photo' as const,
      price: o.price,
      status: o.status,
      created_at: o.created_at,
    })),
    ...recentPrintings.slice(0, 5).map((o) => ({
      id: o.id,
      customer_name: o.customer_name,
      type: 'printing' as const,
      price: o.price,
      status: o.status,
      created_at: o.created_at,
    })),
  ]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  const statCards = [
    {
      label: '今日证件照',
      value: todayIdPhotos.length,
      icon: Camera,
      bg: 'bg-gradient-to-br from-forest-600 to-forest-500',
      text: 'text-white',
    },
    {
      label: '今日打印',
      value: todayPrintings.length,
      icon: Printer,
      bg: 'bg-gradient-to-br from-gold-400 to-gold-300',
      text: 'text-forest-800',
    },
    {
      label: '今日收入',
      value: formatCurrency(todayRevenue),
      icon: TrendingUp,
      bg: 'bg-gradient-to-br from-forest-700 to-forest-600',
      text: 'text-white',
    },
    {
      label: '库存预警',
      value: alertCount,
      icon: AlertTriangle,
      bg: alertCount > 0 ? 'bg-gradient-to-br from-red-500 to-red-400' : 'bg-gradient-to-br from-green-500 to-green-400',
      text: 'text-white',
    },
  ];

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
        <h1 className="page-title">工作台</h1>
        <span className="text-sm text-gray-500">{new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}</span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className={`${card.bg} ${card.text} rounded-xl p-5 shadow-sm`}>
              <div className="flex items-center gap-4">
                <div className="p-3 bg-white/20 rounded-lg">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{card.value}</p>
                  <p className="text-sm opacity-80">{card.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-3">
        <button onClick={() => navigate('/id-photo?modal=true')} className="btn-primary flex items-center gap-2">
          <Camera className="w-4 h-4" />
          新建证件照订单
        </button>
        <button onClick={() => navigate('/printing')} className="btn-gold flex items-center gap-2">
          <Printer className="w-4 h-4" />
          新建打印任务
        </button>
        <button onClick={() => navigate('/inventory')} className="btn-secondary flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          库存入库
        </button>
      </div>

      <div className="card p-5">
        <h2 className="section-title mb-4">最近订单</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-gray-500">
              <th className="pb-3 font-medium">日期</th>
              <th className="pb-3 font-medium">客户</th>
              <th className="pb-3 font-medium">类型</th>
              <th className="pb-3 font-medium">金额</th>
              <th className="pb-3 font-medium">状态</th>
            </tr>
          </thead>
          <tbody>
            {recentOrders.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-gray-400">暂无订单</td>
              </tr>
            ) : (
              recentOrders.map((order) => (
                <tr key={`${order.type}-${order.id}`} className="border-b border-gray-50 last:border-0">
                  <td className="py-3 text-gray-600">{formatDateTime(order.created_at)}</td>
                  <td className="py-3">{order.customer_name}</td>
                  <td className="py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      order.type === 'id_photo' ? 'bg-forest-50 text-forest-600' : 'bg-gold-50 text-gold-700'
                    }`}>
                      {order.type === 'id_photo' ? '证件照' : '打印'}
                    </span>
                  </td>
                  <td className="py-3 font-medium">{formatCurrency(order.price)}</td>
                  <td className="py-3">
                    <span className={order.status === 'completed' ? 'badge-completed' : 'badge-pending'}>
                      {STATUS_LABELS[order.status] || order.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
