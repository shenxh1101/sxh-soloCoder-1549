import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/pricing';

export default function Customers() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchCustomers = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const data = await api.getCustomers(q || undefined);
      setCustomers(data);
    } catch {
      setCustomers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, fetchCustomers]);

  return (
    <div>
      <h1 className="page-title">客户管理</h1>

      <div className="mt-6 relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="搜索客户姓名或手机号..."
          className="w-full pl-12 pr-4 py-3 text-base border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-forest-400 focus:border-transparent bg-white shadow-sm"
        />
      </div>

      {loading ? (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-5 bg-gray-200 rounded w-20 mb-3" />
              <div className="h-4 bg-gray-100 rounded w-32 mb-2" />
              <div className="h-4 bg-gray-100 rounded w-24 mb-2" />
              <div className="h-4 bg-gray-100 rounded w-16" />
            </div>
          ))}
        </div>
      ) : customers.length === 0 ? (
        <div className="mt-20 text-center text-gray-400">
          <p className="text-lg">暂无客户记录</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {customers.map((c) => (
            <div
              key={c.id}
              onClick={() => navigate(`/customers/${c.id}`)}
              className="card p-5 cursor-pointer hover:shadow-md transition-shadow"
            >
              <p className="font-serif font-bold text-forest-700 text-lg">{c.name}</p>
              <p className="text-sm text-gray-500 mt-1">{c.phone}</p>
              <p className="text-sm text-gray-400 mt-1">
                最近下单：{c.last_order_date ? formatDate(c.last_order_date) : '暂无'}
              </p>
              <p className="text-sm text-gray-400 mt-1">共 {c.order_count ?? 0} 单</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
