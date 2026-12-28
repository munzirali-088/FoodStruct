import React, { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import {
  BadgePercent,
  Bell,
  Bike,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileBarChart,
  Home as HomeIcon,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackageSearch,
  Settings as SettingsIcon,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  UserRound,
  Users,
  UtensilsCrossed,
  Wrench,
  X,
} from 'lucide-react';
import { AuthProvider, roleHome, roleLabel, useAuth } from './context/AuthContext.jsx';
import { CartProvider, useCart } from './context/CartContext.jsx';
import { toggleDsaMode, useDsaMode } from './settings.js';
import CartDrawer from './components/CartDrawer.jsx';
import { initialsOf } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Restaurants from './pages/Restaurants.jsx';
import Offers from './pages/Offers.jsx';
import TrackOrder from './pages/TrackOrder.jsx';
import MyOrders from './pages/MyOrders.jsx';
import Recommendations from './pages/Recommendations.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import Owner from './pages/Owner.jsx';
import Rider from './pages/Rider.jsx';
import AdminDashboard from './pages/Admin.jsx';
import AdminRestaurants from './pages/admin/AdminRestaurants.jsx';
import AdminCustomers from './pages/admin/AdminCustomers.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import AdminReports from './pages/admin/AdminReports.jsx';
import AdminRecommendations from './pages/admin/AdminRecommendations.jsx';
import EngineRoom from './pages/EngineRoom.jsx';

// FoodStruct shell: left sidebar (collapsible, mobile drawer) + slim topbar
// (DSA toggle, cart, notifications, user chip) + real routes.
// DSA Mode OFF ho to Engine Room nav/page aur DSA badges sab hide rehte hain,
// bilkul settings.js wale rule ke mutabiq.

function Logo({ collapsed = false, dark = false }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
        <UtensilsCrossed size={20} />
      </span>
      {!collapsed ? (
        <span className={`font-display text-2xl font-bold uppercase tracking-tight ${dark ? 'text-white' : 'text-neutral-900'}`}>
          Food<span className="text-brand">Struct</span>
        </span>
      ) : null}
    </span>
  );
}

// Role ke hisaab se sidebar items. dsa:true wale sirf DSA Mode ON par dikhte hain.
function navItemsForRole(role) {
  const engine = { label: 'DSA Engine Room', to: '/dsa-engine-room', icon: Wrench, dsa: true };
  const settings = { label: 'Settings', to: '/settings', icon: SettingsIcon };
  if (role === 'admin') {
    return [
      { label: 'Admin Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
      { label: 'Admin Profile', to: '/admin/profile', icon: UserRound },
      { label: 'Restaurant Management', to: '/admin/restaurants', icon: Store },
      { label: 'Customer Management', to: '/admin/customers', icon: Users },
      { label: 'Order Management', to: '/admin/orders', icon: ClipboardList },
      { label: 'Reports', to: '/admin/reports', icon: FileBarChart },
      { label: 'Recommendations Management', to: '/admin/recommendations', icon: Sparkles },
      engine,
      settings,
    ];
  }
  if (role === 'restaurant') {
    return [
      { label: 'Dashboard', to: '/owner/dashboard', icon: ChefHat },
      { label: 'Restaurants', to: '/restaurants', icon: Store },
      { label: 'Offers', to: '/offers', icon: BadgePercent },
      { label: 'Track Order', to: '/track-order', icon: PackageSearch },
      engine,
      settings,
      { label: 'Profile', to: '/profile', icon: UserRound },
    ];
  }
  if (role === 'rider') {
    return [
      { label: 'Deliveries', to: '/rider/deliveries', icon: Bike },
      { label: 'Track Order', to: '/track-order', icon: PackageSearch },
      { label: 'Restaurants', to: '/restaurants', icon: Store },
      engine,
      settings,
      { label: 'Profile', to: '/profile', icon: UserRound },
    ];
  }
  return [
    { label: 'Home', to: '/home', icon: HomeIcon },
    { label: 'Restaurants', to: '/restaurants', icon: Store },
    { label: 'Offers', to: '/offers', icon: BadgePercent },
    { label: 'Track Order', to: '/track-order', icon: PackageSearch },
    { label: 'My Orders', to: '/customer/orders', icon: ClipboardList },
    { label: 'Recommendations', to: '/recommendations', icon: Sparkles },
    engine,
    settings,
    { label: 'Profile', to: '/profile', icon: UserRound },
  ];
}

function SidebarContent({ collapsed, onNavigate }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const dsaMode = useDsaMode();
  const items = navItemsForRole(role).filter((item) => !item.dsa || dsaMode);

  return (
    <div className="flex h-full flex-col">
      <Link
        to={roleHome(user)}
        onClick={onNavigate}
        className={`flex items-center border-b border-white/10 px-4 py-4 ${collapsed ? 'justify-center px-2' : ''}`}
        aria-label="FoodStruct home"
      >
        <Logo collapsed={collapsed} dark />
      </Link>

      <nav className="sidebar-scroll flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                collapsed ? 'justify-center px-2' : ''
              } ${
                isActive
                  ? 'bg-brand text-white shadow-md shadow-brand/30'
                  : 'text-neutral-300 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <item.icon size={19} className="shrink-0" />
            {!collapsed ? <span className="truncate">{item.label}</span> : null}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        {!collapsed ? (
          <div className="mb-3 flex items-center gap-3 px-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
              {initialsOf(user?.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs text-red-300">{roleLabel(user?.role)}</p>
            </div>
          </div>
        ) : null}
        <button
          type="button"
          title={collapsed ? 'Logout' : undefined}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-neutral-300 transition hover:bg-white/10 hover:text-white ${collapsed ? 'justify-center px-2' : ''}`}
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          <LogOut size={19} className="shrink-0" />
          {!collapsed ? 'Logout' : null}
        </button>
      </div>
    </div>
  );
}

function Topbar({ onOpenMobileNav, collapsed, onToggleCollapsed }) {
  const { user, role, notifications } = useAuth();
  const { cartCount, setCartOpen } = useCart();
  const dsaMode = useDsaMode();
  const navigate = useNavigate();
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    setShowNotifications(false);
  }, [location.pathname]);

  return (
    <header className="no-print sticky top-0 z-30 border-b border-neutral-200 bg-white/95 shadow-sm backdrop-blur">
      <div className="bg-brand py-1.5 text-center text-xs font-bold uppercase tracking-widest text-white">
        Free delivery on your first FoodStruct order
      </div>
      <div className="flex items-center gap-2 px-4 py-2.5 sm:px-6">
        <button
          type="button"
          className="btn-ghost px-2.5 lg:hidden"
          aria-label="Menu kholo"
          onClick={onOpenMobileNav}
        >
          <Menu size={18} />
        </button>
        <button
          type="button"
          className="btn-ghost hidden px-2.5 lg:inline-flex"
          aria-label={collapsed ? 'Sidebar kholo' : 'Sidebar band karo'}
          title={collapsed ? 'Sidebar kholo' : 'Sidebar chhota karo'}
          onClick={onToggleCollapsed}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
        <Link to={roleHome(user)} className="lg:hidden" aria-label="FoodStruct home">
          <Logo />
        </Link>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            aria-pressed={dsaMode}
            title={dsaMode ? 'DSA Mode ON hai — OFF karne se DSA cheezein hide ho jayengi' : 'DSA Mode OFF hai — ON karne se DSA cheezein dikhengi'}
            className={`rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wide transition ${dsaMode ? 'bg-brand text-white' : 'bg-neutral-200 text-neutral-600'}`}
            onClick={toggleDsaMode}
          >
            DSA {dsaMode ? 'ON' : 'OFF'}
          </button>

          {role !== 'admin' ? (
            <button
              type="button"
              className="btn-ghost relative px-2.5"
              aria-label="Cart kholo"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingCart size={17} />
              {cartCount ? (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
                  {cartCount}
                </span>
              ) : null}
            </button>
          ) : null}

          <div className="relative">
            <button
              type="button"
              className="btn-ghost relative px-2.5"
              aria-label="Notifications"
              onClick={() => setShowNotifications((open) => !open)}
            >
              <Bell size={17} />
              {notifications.length ? (
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
                  {notifications.length}
                </span>
              ) : null}
            </button>
            {showNotifications ? (
              <div className="absolute right-0 top-12 z-50 w-80 space-y-2 rounded-2xl border border-neutral-200 bg-white p-3 shadow-2xl">
                <p className="font-bold text-neutral-900">Notifications</p>
                {notifications.length ? (
                  notifications.map((notification, index) => (
                    <div key={index} className="border-b border-neutral-100 pb-2 text-sm">
                      <p className="text-neutral-700">{notification.message}</p>
                      <p className="text-xs text-neutral-400">{notification.time}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-neutral-500">Abhi koi notification nahi hai.</p>
                )}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            className="flex items-center gap-2 rounded-full border border-neutral-200 bg-white py-1 pl-1 pr-3 transition hover:border-brand"
            onClick={() => navigate(role === 'admin' ? '/admin/profile' : '/profile')}
            aria-label="Profile kholo"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
              {initialsOf(user?.name)}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block max-w-32 truncate text-sm font-semibold leading-tight text-neutral-900">
                {user?.name}
              </span>
              <span className="block text-xs font-medium leading-tight text-brand">
                {roleLabel(user?.role)}
              </span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { role } = useAuth();
  const columns =
    role === 'admin'
      ? [
          {
            title: 'Admin',
            links: [
              ['Dashboard', '/admin/dashboard'],
              ['Reports', '/admin/reports'],
              ['Order Management', '/admin/orders'],
              ['Recommendations', '/admin/recommendations'],
            ],
          },
          {
            title: 'Management',
            links: [
              ['Restaurants', '/admin/restaurants'],
              ['Customers', '/admin/customers'],
              ['Admin Profile', '/admin/profile'],
              ['Settings', '/settings'],
            ],
          },
        ]
      : [
          {
            title: 'Hungry?',
            links: [
              ['Order Now', '/restaurants'],
              ['Offers & Deals', '/offers'],
              ['Recommendations', '/recommendations'],
              ['Track Order', '/track-order'],
            ],
          },
          {
            title: 'About FoodStruct',
            links: [
              ['Home', '/home'],
              ['My Orders', '/customer/orders'],
              ['Profile', '/profile'],
              ['Settings', '/settings'],
            ],
          },
        ];
  return (
    <footer className="no-print mt-16 bg-charcoal text-neutral-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo dark />
          <p className="mt-4 text-sm leading-relaxed text-neutral-400">
            Smart Food Ordering. Intelligent Delivery. Real-Time Control.
          </p>
          <p className="mt-3 flex items-center gap-1 text-sm text-neutral-400">
            <MapPin size={15} className="text-brand" /> Layyah, Punjab
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title}>
            <h4 className="font-display text-base font-bold uppercase tracking-wide text-white">
              {column.title}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              {column.links.map(([label, to]) => (
                <li key={label}>
                  <Link className="transition hover:text-white" to={to}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} FoodStruct. Rider locations demo mein simulated GPS hain.
      </div>
    </footer>
  );
}

function Toast() {
  const { toast, setCartOpen } = useCart();
  if (!toast) return null;
  return (
    <div className="no-print fixed bottom-5 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl bg-charcoal px-4 py-3 text-sm font-semibold text-white shadow-2xl">
      <span>{toast}</span>
      <button
        type="button"
        className="shrink-0 rounded-full bg-brand px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white transition hover:bg-brandDark"
        onClick={() => setCartOpen(true)}
      >
        Cart Dekho
      </button>
    </div>
  );
}

// Logged-in shell: sidebar + topbar + content + footer + cart drawer.
function Shell({ children }) {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('foodstruct-sidebar-collapsed') === 'true',
  );
  const [mobileNav, setMobileNav] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileNav(false);
  }, [location.pathname]);

  function toggleCollapsed() {
    setCollapsed((current) => {
      localStorage.setItem('foodstruct-sidebar-collapsed', String(!current));
      return !current;
    });
  }

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 hidden bg-charcoal shadow-xl transition-[width] duration-300 lg:block ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        <SidebarContent collapsed={collapsed} />
      </aside>

      {/* Mobile drawer */}
      {mobileNav ? (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Menu band karo"
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileNav(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-charcoal shadow-2xl transition-transform duration-300">
            <button
              type="button"
              aria-label="Menu band karo"
              className="absolute right-3 top-3 rounded-full p-1.5 text-neutral-300 transition hover:bg-white/10 hover:text-white"
              onClick={() => setMobileNav(false)}
            >
              <X size={18} />
            </button>
            <SidebarContent collapsed={false} onNavigate={() => setMobileNav(false)} />
          </aside>
        </div>
      ) : null}

      <div
        className={`flex min-h-screen min-w-0 flex-1 flex-col transition-[padding] duration-300 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-72'
        }`}
      >
        <Topbar
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          onOpenMobileNav={() => setMobileNav(true)}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
        <Footer />
      </div>

      <CartDrawer />
      <Toast />
    </div>
  );
}

function BlockedPage({ title, message, action }) {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-brand">
        <ShieldCheck size={30} />
      </span>
      <h2 className="section-title mt-5">{title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-neutral-500">{message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {action}
        <Link to={roleHome(user)} className="btn-primary">
          Apne Dashboard Par Jao
        </Link>
      </div>
    </div>
  );
}

// Route guard: login lazmi, role match lazmi (admin pages sirf admin ke liye),
// DSA page sirf DSA Mode ON par.
function GuardedPage({ children, roles, dsaOnly = false }) {
  const { user, role } = useAuth();
  const dsaMode = useDsaMode();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(role)) {
    return (
      <Shell>
        <BlockedPage
          title="Ye page tumhare liye nahi hai"
          message={
            roles.includes('admin')
              ? 'Ye Admin area hai. Sirf Super Admin account se khulta hai — customer, owner ya rider account se access nahi milta.'
              : 'Tumhare account role ko is page ki permission nahi hai.'
          }
        />
      </Shell>
    );
  }
  if (dsaOnly && !dsaMode) {
    return (
      <Shell>
        <BlockedPage
          title="DSA Mode OFF hai"
          message="DSA Engine Room sirf DSA Mode ON honay par khulta hai. Upar wale DSA button se ON kar lo, ya public website aise hi chalti rahegi."
          action={
            <button type="button" className="btn-ghost" onClick={toggleDsaMode}>
              DSA Mode ON Karo
            </button>
          }
        />
      </Shell>
    );
  }
  return <Shell>{children}</Shell>;
}

function LoginRoute() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  if (user) return <Navigate to={roleHome(user)} replace />;
  return (
    <Login
      onLogin={(loggedInUser) => {
        setUser(loggedInUser);
        navigate(location.state?.from || roleHome(loggedInUser), { replace: true });
      }}
      onOpenEngineRoom={() => navigate('/dsa-engine-room')}
    />
  );
}

// Engine Room login ke baghair bhi khulta hai (DSA ON ho to), jaise pehle tha.
function EngineRoomRoute() {
  const { user } = useAuth();
  const dsaMode = useDsaMode();
  const navigate = useNavigate();

  if (user) {
    return (
      <GuardedPage dsaOnly>
        <EngineRoom />
      </GuardedPage>
    );
  }
  if (!dsaMode) return <Navigate to="/login" replace />;
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Logo />
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={dsaMode}
              className="rounded-full bg-brand px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-white"
              onClick={() => {
                toggleDsaMode();
                navigate('/login');
              }}
            >
              DSA ON
            </button>
            <button type="button" className="btn-primary" onClick={() => navigate('/login')}>
              Login
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        <EngineRoom />
      </main>
      <footer className="bg-charcoal py-6 text-center text-xs text-neutral-400">
        FoodStruct — Smart Food Ordering. Intelligent Delivery. Real-Time Control.
      </footer>
    </div>
  );
}

function RootRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? roleHome(user) : '/login'} replace />;
}

function NotFound() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return (
    <Shell>
      <BlockedPage
        title="404 — Page nahi mila"
        message="Jo page tum dhoondh rahe ho wo FoodStruct mein hai hi nahi. Sidebar se sahi page choose karo."
      />
    </Shell>
  );
}

const ALL_ROLES = ['customer', 'restaurant', 'rider', 'admin'];

// Owner/Rider dashboards purane {user} prop ke saath chalte hain.
function OwnerRoute() {
  const { user } = useAuth();
  return <Owner user={user} />;
}

function RiderRoute() {
  const { user } = useAuth();
  return <Rider user={user} />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Routes>
            <Route path="/" element={<RootRedirect />} />
            <Route path="/login" element={<LoginRoute />} />
            <Route path="/dashboard" element={<RootRedirect />} />

            {/* Customer / storefront */}
            <Route path="/home" element={<GuardedPage roles={ALL_ROLES}><Home /></GuardedPage>} />
            <Route path="/restaurants" element={<GuardedPage roles={ALL_ROLES}><Restaurants /></GuardedPage>} />
            <Route path="/offers" element={<GuardedPage roles={ALL_ROLES}><Offers /></GuardedPage>} />
            <Route path="/track-order" element={<GuardedPage roles={ALL_ROLES}><TrackOrder /></GuardedPage>} />
            <Route path="/recommendations" element={<GuardedPage roles={ALL_ROLES}><Recommendations /></GuardedPage>} />
            <Route path="/customer/orders" element={<GuardedPage roles={['customer']}><MyOrders /></GuardedPage>} />
            <Route path="/orders" element={<Navigate to="/customer/orders" replace />} />
            <Route path="/profile" element={<GuardedPage roles={ALL_ROLES}><Profile /></GuardedPage>} />
            <Route path="/settings" element={<GuardedPage roles={ALL_ROLES}><Settings /></GuardedPage>} />

            {/* Owner / Rider dashboards */}
            <Route path="/owner/dashboard" element={<GuardedPage roles={['restaurant']}><OwnerRoute /></GuardedPage>} />
            <Route path="/rider/deliveries" element={<GuardedPage roles={['rider']}><RiderRoute /></GuardedPage>} />

            {/* Admin */}
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<GuardedPage roles={['admin']}><AdminDashboard /></GuardedPage>} />
            <Route path="/admin/profile" element={<GuardedPage roles={['admin']}><Profile title="Admin Profile" /></GuardedPage>} />
            <Route path="/admin/restaurants" element={<GuardedPage roles={['admin']}><AdminRestaurants /></GuardedPage>} />
            <Route path="/admin/customers" element={<GuardedPage roles={['admin']}><AdminCustomers /></GuardedPage>} />
            <Route path="/admin/orders" element={<GuardedPage roles={['admin']}><AdminOrders /></GuardedPage>} />
            <Route path="/admin/reports" element={<GuardedPage roles={['admin']}><AdminReports /></GuardedPage>} />
            <Route path="/admin/recommendations" element={<GuardedPage roles={['admin']}><AdminRecommendations /></GuardedPage>} />

            {/* DSA Engine Room (DSA engineer ka component, yahan sirf route hai) */}
            <Route path="/dsa-engine-room" element={<EngineRoomRoute />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
