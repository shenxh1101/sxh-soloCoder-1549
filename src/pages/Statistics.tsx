import { useState, useEffect } from 'react';
import { Camera, Printer, TrendingUp, Layers } from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { api } from '@/lib/api';
import { formatCurrency, getCurrentMonth, PRINT_SIZE_LABELS } from '@/lib/pricing';

export default function Statistics() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [stats, setStats] = useState<any>(null);
  const [trend, setTrend] = useState<any[]>([]);
  const [ranking, setRanking] = useState<any[]>([]);

  useEffect(() => {
    api.getMonthlyStats(month)
      .then(setStats)
      .catch(() => setStats(null));
    api.getRanking(month)
      .then(setRanking)
      .catch(() => setRanking([]));
  }, [month]);

  useEffect(() => {
    api.getTrend()
      .then(setTrend)
      .catch(() => setTrend([]));
  }, []);

  const rankingData = ranking.map((r: any) => ({
    ...r,
    size: PRINT_SIZE_LABELS[r.size] || r.size,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="page-title">月度统计</h1>
        <input
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="input-field w-auto"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-forest-50 flex items-center justify-center">
            <Camera className="w-6 h-6 text-forest-600" />
          </div>
          <div>
            <p className="text-sm text-gray-400">证件照单数</p>
            <p className="text-2xl font-bold text-forest-700">{stats?.id_photo_count ?? 0}</p>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gold-50 flex items-center justify-center">
            <Printer className="w-6 h-6 text-gold-500" />
          </div>
          <div>
            <p className="text-sm text-gray-400">打印订单数</p>
            <p className="text-2xl font-bold text-forest-700">{stats?.printing_count ?? 0}</p>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
            <Layers className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-sm text-gray-400">打印总张数</p>
            <p className="text-2xl font-bold text-forest-700">{stats?.printing_sheets ?? 0}</p>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-forest-50 flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-forest-600" />
          </div>
          <div>
            <p className="text-sm text-gray-400">总收入</p>
            <p className="text-2xl font-bold text-forest-700">{formatCurrency(stats?.total_revenue ?? 0)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-50 flex items-center justify-center">
            <Camera className="w-6 h-6 text-rose-500" />
          </div>
          <div>
            <p className="text-sm text-gray-400">证件照收入</p>
            <p className="text-2xl font-bold text-forest-700">{formatCurrency(stats?.id_photo_revenue ?? 0)}</p>
          </div>
        </div>

        <div className="card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
            <Printer className="w-6 h-6 text-amber-500" />
          </div>
          <div>
            <p className="text-sm text-gray-400">打印收入</p>
            <p className="text-2xl font-bold text-forest-700">{formatCurrency(stats?.printing_revenue ?? 0)}</p>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="section-title">收入趋势</h2>
        <div className="mt-4 h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="id_photo_revenue" name="证件照收入" stroke="#4F8A6B" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="printing_revenue" name="打印收入" stroke="#D4A574" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="total_revenue" name="总收入" stroke="#163A2B" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="section-title">尺寸排行</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rankingData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="size" tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" />
              <Tooltip />
              <Bar dataKey="count" name="数量" fill="#1B4332" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
