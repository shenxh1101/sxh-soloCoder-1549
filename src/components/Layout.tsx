import { Link, useLocation, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  Camera,
  Printer,
  Users,
  Package,
  BarChart3,
} from 'lucide-react';

const navItems = [
  { path: '/', label: '工作台', icon: LayoutDashboard },
  { path: '/id-photo', label: '证件照', icon: Camera },
  { path: '/printing', label: '照片打印', icon: Printer },
  { path: '/customers', label: '客户管理', icon: Users },
  { path: '/inventory', label: '库存管理', icon: Package },
  { path: '/statistics', label: '月度统计', icon: BarChart3 },
];

export default function Layout() {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex min-h-screen">
      <aside className="fixed left-0 top-0 bottom-0 w-60 bg-forest-600 text-white flex flex-col z-10">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-forest-500">
          <Camera className="w-7 h-7 text-gold-400" />
          <h1 className="text-lg font-serif font-bold">照相馆管理</h1>
        </div>
        <nav className="flex-1 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-6 py-3 text-sm transition-colors ${
                  active
                    ? 'bg-gold-400 text-forest-800 font-medium'
                    : 'text-forest-100 hover:bg-forest-500'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="ml-60 flex-1 bg-cream min-h-screen">
        <div className="max-w-6xl mx-auto px-8 py-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
