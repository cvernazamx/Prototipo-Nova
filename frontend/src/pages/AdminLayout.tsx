import { Outlet } from 'react-router-dom';
import { AppHeader } from '../components/AppHeader';

const NAV = [
  { to: '/admin/productos', label: 'Catálogo' },
  { to: '/pos', label: 'Mostrador' },
  { to: '/admin/ventas', label: 'Ventas' },
];

export function AdminLayout() {
  return (
    <div className="app-shell">
      <AppHeader nav={NAV} />
      <Outlet />
    </div>
  );
}
