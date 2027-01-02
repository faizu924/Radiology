import React, { useEffect, useState } from 'react';
import { Bell, CalendarClock, CheckCheck, FileText, Image as ImageIcon, LayoutDashboard, LogOut, Menu, ShieldCheck, Users, X, } from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { DEMO_USERS } from '../data/seedData';
const NAV_ITEMS = [
    { key: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4"/> },
    { key: 'patients', label: 'Patients', icon: <Users className="w-4 h-4"/> },
    { key: 'scheduling', label: 'Scan Scheduling', icon: <CalendarClock className="w-4 h-4"/> },
    { key: 'imaging', label: 'Image Management', icon: <ImageIcon className="w-4 h-4"/> },
    { key: 'reports', label: 'Reports', icon: <FileText className="w-4 h-4"/> },
];
const NOTIFICATION_CATEGORIES = [
    'All',
    'Urgent examination',
    'New doctor referral',
    'New radiology request',
    'New laboratory request',
    'Appointment scheduled',
    'Patient arrived',
    'Scan completed',
    'Test result ready',
    'Report verified',
];
export const Navbar = () => {
    const { currentUser, setCurrentUser, activeModule, setActiveModule, notifications, markNotificationRead, markAllNotificationsRead, resetDemoData, } = useHospital();
    const [notifOpen, setNotifOpen] = useState(false);
    const [notifFilter, setNotifFilter] = useState('All');
    const [profileOpen, setProfileOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [scrolledDown, setScrolledDown] = useState(false);
    useEffect(() => {
        let lastY = window.scrollY;
        const onScroll = () => {
            const y = window.scrollY;
            if (y <= 40) {
                setScrolledDown(false);
            }
            else if (y > lastY) {
                setScrolledDown(true);
            }
            else if (y < lastY) {
                setScrolledDown(false);
            }
            lastY = y;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);
    const unreadCount = notifications.filter((n) => !n.read).length;
    const filteredNotifications = notifFilter === 'All'
        ? notifications
        : notifications.filter((n) => n.category === notifFilter);
    return (<>
      {/* Mobile-only Logo & Three-Line Hamburger Button (top and bottom headers hidden on mobile) */}
      <div className="md:hidden fixed top-3 left-3 right-3 z-50 flex items-center justify-between pointer-events-none" style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}>
        <div onClick={() => setActiveModule('dashboard')} className="pointer-events-auto flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl border border-slate-200/90 bg-white/95 backdrop-blur shadow-md cursor-pointer">
          <img src="/bloomlife-logo.png" alt="BloomLife Hospital" className="h-7 object-contain"/>
          <span className="mt-0.5 whitespace-nowrap text-[9px] font-bold uppercase leading-none tracking-[0.16em] text-slate-600">
            Radiology Portal
          </span>
        </div>
        <button onClick={() => setMobileMenuOpen((o) => !o)} className="pointer-events-auto p-2.5 rounded-xl border border-slate-200 bg-white/95 backdrop-blur shadow-md text-slate-700 hover:text-slate-900 cursor-pointer" aria-label="Toggle Menu">
          {mobileMenuOpen ? <X className="w-5 h-5"/> : <Menu className="w-5 h-5"/>}
        </button>
      </div>

      {mobileMenuOpen && (<div className="md:hidden fixed inset-0 z-40 bg-slate-900/25 backdrop-blur-[1px]" onClick={() => setMobileMenuOpen(false)}>
          <div className="absolute right-3 left-3 top-16 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 space-y-3 max-h-[82vh] overflow-y-auto" style={{ top: 'calc(max(0.75rem, env(safe-area-inset-top)) + 3rem)' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-2 pb-2 border-b border-slate-100">
              <div onClick={() => {
                setActiveModule('dashboard');
                setMobileMenuOpen(false);
            }} className="flex items-center gap-2 cursor-pointer">
                <img src="/bloomlife-logo.png" alt="BloomLife Hospital" className="h-7 object-contain"/>
              </div>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200/70">
                {currentUser.role}
              </span>
            </div>

            <nav className="grid grid-cols-1 gap-1">
              {NAV_ITEMS.map((item) => {
                const active = activeModule === item.key;
                return (<button key={item.key} onClick={() => {
                        setActiveModule(item.key);
                        setMobileMenuOpen(false);
                    }} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${active ? 'bg-sky-100 text-sky-800' : 'text-slate-700 hover:bg-slate-50'}`}>
                    {item.icon}
                    <span>{item.label}</span>
                  </button>);
            })}
            </nav>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 px-1">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-900">{currentUser.name}</span>
                {unreadCount > 0 && <span className="ml-2 text-rose-600 font-semibold">({unreadCount} alerts)</span>}
              </div>
              <button onClick={() => {
                resetDemoData();
                setMobileMenuOpen(false);
            }} className="text-xs text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg font-medium cursor-pointer">
                Reset Demo
              </button>
            </div>
          </div>
        </div>)}

      <header className={`hidden md:block sticky top-3 z-40 mx-auto max-w-[1440px] px-4 sm:px-6 transition-all duration-200 ${scrolledDown ? '-translate-y-24 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}>
      <div className="bg-white/95 backdrop-blur border border-slate-200/90 rounded-2xl shadow-sm px-4 py-2 flex items-center justify-between gap-3">
        {/* Left: Hospital Logo & Name */}
        <div onClick={() => setActiveModule('dashboard')} className="flex h-12 w-[165px] flex-col items-center justify-center shrink-0 cursor-pointer sm:w-[180px]">
          <img src="/bloomlife-logo.png" alt="BloomLife Hospital" className="h-9 w-full object-contain"/>
          <span className="mt-0.5 translate-x-2 whitespace-nowrap text-[11px] font-bold uppercase leading-none tracking-[0.18em] text-slate-600">
            Radiology Portal
          </span>
        </div>

        {/* Center: Floating Pill Navigation */}
        <nav className="hidden xl:flex items-center gap-1 bg-slate-50/80 border border-slate-200/80 rounded-xl p-1">
          {NAV_ITEMS.map((item) => {
            const active = activeModule === item.key;
            return (<button key={item.key} onClick={() => setActiveModule(item.key)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${active
                    ? 'bg-sky-100/90 text-sky-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white'}`}>
                {item.icon}
                <span>{item.label}</span>
              </button>);
        })}
        </nav>

        {/* Right: Notifications, Role/Profile, Logout */}
        <div className="flex items-center gap-2 relative">
          {/* Notification Bell */}
          <div className="relative">
            <button onClick={() => {
            setNotifOpen((o) => !o);
            setProfileOpen(false);
        }} className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer" aria-label="Notifications">
              <Bell className="w-4 h-4"/>
              {unreadCount > 0 && (<span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>)}
            </button>

            {notifOpen && (<div className="absolute right-0 mt-2 w-96 max-w-[92vw] bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Notifications</h3>
                    <p className="text-xs text-slate-500">{unreadCount} unread alerts</p>
                  </div>
                  <button onClick={markAllNotificationsRead} className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-700 cursor-pointer">
                    <CheckCheck className="w-3.5 h-3.5"/>
                    Mark all read
                  </button>
                </div>

                <div className="px-3 py-2 border-b border-slate-100 bg-slate-50/70">
                  <select value={notifFilter} onChange={(e) => setNotifFilter(e.target.value)} className="w-full text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/20">
                    {NOTIFICATION_CATEGORIES.map((cat) => (<option key={cat} value={cat}>
                        {cat === 'All' ? 'All Categories' : cat}
                      </option>))}
                  </select>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {filteredNotifications.length === 0 ? (<div className="p-6 text-center text-xs text-slate-500">
                      No notifications in this category.
                    </div>) : (filteredNotifications.map((n) => (<div key={n.id} onClick={() => {
                    markNotificationRead(n.id);
                    setActiveModule(n.targetModule);
                    setNotifOpen(false);
                }} className={`p-3.5 hover:bg-slate-50 cursor-pointer transition-colors ${!n.read ? 'bg-sky-50/40' : ''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${n.urgent
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-sky-100 text-sky-700'}`}>
                            {n.category}
                          </span>
                          <span className="text-[11px] text-slate-400">{n.timestamp}</span>
                        </div>
                        <p className="text-xs font-semibold text-slate-900 mt-1.5">{n.title}</p>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                        {n.patientNotificationText && (<div className="mt-2 p-2 rounded-lg bg-emerald-50/70 border border-emerald-200/70 text-[11px] text-emerald-800">
                            <span className="font-semibold">Patient SMS/App Ready: </span>
                            {n.patientNotificationText}
                          </div>)}
                      </div>)))}
                </div>
              </div>)}
          </div>

          {/* User Profile & Role Switcher */}
          <div className="relative">
            <button onClick={() => {
            setProfileOpen((o) => !o);
            setNotifOpen(false);
        }} className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer">
              <div className="w-7 h-7 rounded-lg bg-sky-100 text-sky-700 text-xs font-bold flex items-center justify-center">
                {currentUser.avatarInitials}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <div className="text-xs font-semibold text-slate-900">{currentUser.name}</div>
                <div className="text-[10px] font-medium text-sky-600">{currentUser.role}</div>
              </div>
            </button>

            {profileOpen && (<div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-lg p-3 z-50">
                <div className="px-2 py-1.5 border-b border-slate-100 mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <ShieldCheck className="w-4 h-4 text-sky-600"/>
                    Switch Active Role (RBAC Demo)
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Test permissions across hospital roles
                  </p>
                </div>
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  {DEMO_USERS.map((u) => (<button key={u.id} onClick={() => {
                    setCurrentUser(u);
                    setProfileOpen(false);
                }} className={`w-full text-left px-2.5 py-2 rounded-xl text-xs flex items-center justify-between cursor-pointer ${currentUser.id === u.id
                    ? 'bg-sky-50 text-sky-800 font-semibold'
                    : 'hover:bg-slate-50 text-slate-700'}`}>
                      <span>{u.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200">
                        {u.role}
                      </span>
                    </button>))}
                </div>
                <div className="pt-2 mt-2 border-t border-slate-100">
                  <button onClick={() => {
                resetDemoData();
                setProfileOpen(false);
            }} className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-rose-600 hover:bg-rose-50 font-medium cursor-pointer">
                    Reset Demo Data
                  </button>
                </div>
              </div>)}
          </div>

          <button onClick={() => alert(`Signed out ${currentUser.name} (${currentUser.role}).`)} className="hidden sm:flex p-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-500 transition-colors cursor-pointer" title="Sign Out">
            <LogOut className="w-4 h-4"/>
          </button>

          {/* Mobile Menu Toggle */}
          <button onClick={() => setMobileMenuOpen((o) => !o)} className="xl:hidden p-2 rounded-xl border border-slate-200 bg-white text-slate-600 cursor-pointer">
            {mobileMenuOpen ? <X className="w-4 h-4"/> : <Menu className="w-4 h-4"/>}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (<div className="xl:hidden mt-2 bg-white border border-slate-200 rounded-2xl shadow-md p-2 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {NAV_ITEMS.map((item) => {
                const active = activeModule === item.key;
                return (<button key={item.key} onClick={() => {
                        setActiveModule(item.key);
                        setMobileMenuOpen(false);
                    }} className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium cursor-pointer ${active ? 'bg-sky-100 text-sky-800' : 'text-slate-600 hover:bg-slate-50'}`}>
                {item.icon}
                <span>{item.label}</span>
              </button>);
            })}
        </div>)}
      </header>

      {/* Bottom Floating Navigation Bar (tablet/desktop only; hidden on mobile) */}
      <div className={`hidden md:block fixed bottom-4 left-1/2 -translate-x-1/2 z-40 transition-all duration-200 ${scrolledDown ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'}`}>
        <nav className="flex items-center gap-1 bg-white/95 backdrop-blur border border-slate-200 rounded-2xl shadow-lg p-1.5">
          {NAV_ITEMS.map((item) => {
            const active = activeModule === item.key;
            return (<button key={item.key} onClick={() => setActiveModule(item.key)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${active
                    ? 'bg-sky-100 text-sky-800 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'}`}>
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
              </button>);
        })}
        </nav>
      </div>
    </>);
};
