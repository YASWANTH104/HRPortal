import { NavLink, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Building2, Clock, CalendarDays, 
  HelpCircle, Settings, ChevronLeft, LogOut, UserCircle,
  Briefcase, Bell
} from 'lucide-react';
import useAuthStore from '../../store/authStore';
import useUIStore from '../../store/uiStore';
import clsx from 'clsx';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Employees', href: '/employees', icon: Users, roles: ['super_admin', 'hr_admin', 'manager'] },
  { name: 'Departments', href: '/departments', icon: Building2, roles: ['super_admin', 'hr_admin'] },
  { name: 'Attendance', href: '/attendance', icon: Clock },
  { name: 'Leaves', href: '/leaves', icon: CalendarDays },
  { name: 'Helpdesk', href: '/helpdesk', icon: HelpCircle },
  { name: 'My Profile', href: '/profile', icon: UserCircle },
  { name: 'Settings', href: '/settings', icon: Settings, roles: ['super_admin', 'hr_admin'] },
];

export default function Sidebar() {
  const { user, logout } = useAuthStore();
  const { sidebarOpen, toggleSidebar } = useUIStore();

  const filteredNav = navigation.filter(
    (item) => !item.roles || item.roles.includes(user?.role)
  );

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-30"
          onClick={toggleSidebar}
        />
      )}

      <aside className={clsx(
        'sidebar',
        !sidebarOpen && '-translate-x-full lg:translate-x-0 lg:w-20'
      )}>
        {/* Logo area */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <div className={clsx('flex items-center gap-3', !sidebarOpen && 'lg:justify-center')}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-400 to-accent-500 flex items-center justify-center text-white font-bold text-sm shadow-lg">
              N
            </div>
            {sidebarOpen && (
              <div className="animate-fade-in">
                <h1 className="font-bold text-base text-white tracking-tight">Nablon AI</h1>
                <p className="text-[10px] text-surface-400 font-medium tracking-widest uppercase">HR Portal</p>
              </div>
            )}
          </div>
          <button 
            onClick={toggleSidebar}
            className="hidden lg:flex p-1.5 rounded-lg hover:bg-white/10 text-surface-400 hover:text-white transition-colors"
          >
            <ChevronLeft className={clsx('w-4 h-4 transition-transform', !sidebarOpen && 'rotate-180')} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 space-y-1">
          {filteredNav.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              className={({ isActive }) => clsx(
                'sidebar-link',
                isActive && 'active',
                !sidebarOpen && 'lg:justify-center lg:mx-3 lg:px-3'
              )}
              end={item.href === '/'}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              {sidebarOpen && <span>{item.name}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div className="border-t border-white/10 p-4">
          <div className={clsx(
            'flex items-center gap-3',
            !sidebarOpen && 'lg:justify-center'
          )}>
            <div className="avatar w-9 h-9 flex-shrink-0">
              {user?.employee_name?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            {sidebarOpen && (
              <div className="flex-1 min-w-0 animate-fade-in">
                <p className="text-sm font-medium text-white truncate">
                  {user?.employee_name || user?.email}
                </p>
                <p className="text-xs text-surface-400 capitalize">
                  {user?.role?.replace('_', ' ')}
                </p>
              </div>
            )}
            {sidebarOpen && (
              <button 
                onClick={logout}
                className="p-1.5 rounded-lg hover:bg-white/10 text-surface-400 hover:text-red-400 transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
