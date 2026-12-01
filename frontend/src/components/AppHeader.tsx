import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Brand } from './Brand';

interface NavItem {
  to: string;
  label: string;
}

export function AppHeader({ nav = [] }: { nav?: NavItem[] }) {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!session) return null;

  const initials = session.user.fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('');

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="app-header">
      <Link to="/" className="app-header-brand">
        <Brand compact />
      </Link>

      {nav.length > 0 && (
        <nav className="app-nav" aria-label="Secciones">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`app-nav-link${location.pathname === item.to ? ' is-active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}

      <div className="app-user">
        <span className={`role-chip role-chip--${session.user.role.toLowerCase()}`}>
          {session.user.role}
        </span>
        <span className="avatar" aria-hidden="true">
          {initials}
        </span>
        <span className="app-user-name">{session.user.fullName}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
          Salir
        </button>
      </div>
    </header>
  );
}
