import { useState } from 'react'
import {
  BookOpen,
  Briefcase,
  FileCheck,
  LogIn,
  LogOut,
  Map,
  Menu,
  Store,
  Tractor,
  User,
  Wheat,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'

const ICON_PROPS = { size: 16, strokeWidth: 1.75 }

const NAV_ITEMS = [
  { id: 'map', label: 'الخريطة وأسعار السوق', Icon: Map },
  { id: 'marketplace', label: 'سوق المحاصيل', Icon: Store },
  { id: 'guides', label: 'المرشد الزراعي', Icon: BookOpen },
  { id: 'offers', label: 'عروض الشرا', Icon: FileCheck },
]

export default function Navbar({
  activeTab,
  onTabChange,
  role,
  onRoleChange,
  pendingOffersCount = 0,
  isLiveApi = null,
  currentUser = null,
  onOpenAuth,
  onLogout,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleSelectTab = (tabId) => {
    onTabChange(tabId)
    setMobileOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b-2 border-[#B45309] bg-[#1A3C34] text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => handleSelectTab('map')}
          className="flex items-center gap-3 text-right focus:outline-none"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/25 bg-[#132E28] text-white">
            <Wheat size={18} strokeWidth={1.75} />
          </span>
          <span>
            <span className="flex items-baseline gap-1.5 text-base font-bold leading-5">
              <span>حَصاد</span>
              <span className="text-white/40">|</span>
              <span className="font-mono text-xs font-medium tracking-wider text-white/85">Hasad</span>
            </span>
            <span className="mt-0.5 block text-[11px] text-white/75">أهل الزراعة — القضارف والجزيرة</span>
          </span>
        </button>

        <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-1 lg:flex">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${isActive
                  ? 'border-[#B45309] bg-[#132E28] text-white'
                  : 'border-transparent text-white/80 hover:border-white/20 hover:bg-[#132E28]/60 hover:text-white'
                  }`}
              >
                <Icon {...ICON_PROPS} />
                <span>{label}</span>
                {id === 'offers' && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums leading-none ${pendingOffersCount > 0
                      ? 'bg-[#B45309] text-white'
                      : 'border border-white/20 bg-white/10 text-white/80'
                      }`}
                  >
                    {pendingOffersCount}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <div
            role="group"
            aria-label="تبديل الدور"
            className="inline-flex rounded-md border border-white/25 bg-[#132E28] p-0.5"
          >
            <button
              type="button"
              onClick={() => onRoleChange('farmer')}
              aria-pressed={role === 'farmer'}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs transition-colors ${role === 'farmer'
                ? 'bg-[#B45309] font-semibold text-white'
                : 'text-white/75 hover:text-white'
                }`}
            >
              <Tractor size={14} strokeWidth={1.75} />
              <span>أنا مزارع</span>
            </button>
            <button
              type="button"
              onClick={() => onRoleChange('trader')}
              aria-pressed={role === 'trader'}
              className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs transition-colors ${role === 'trader'
                ? 'bg-[#B45309] font-semibold text-white'
                : 'text-white/75 hover:text-white'
                }`}
            >
              <Briefcase size={14} strokeWidth={1.75} />
              <span>أنا تاجر</span>
            </button>
          </div>

          {isLiveApi !== null && (
            <span
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                isLiveApi
                  ? 'border-emerald-500/40 bg-emerald-950/60 text-emerald-300'
                  : 'border-amber-500/40 bg-amber-950/60 text-amber-300'
              }`}
              title={isLiveApi ? 'متصل بالسيرفر المباشر' : 'يعمل بالبيانات المحلية الاحتياطية'}
            >
              {isLiveApi ? <Wifi size={12} strokeWidth={2} /> : <WifiOff size={12} strokeWidth={2} />}
              <span className="hidden xl:inline">{isLiveApi ? 'سيرفر متصل' : 'بيانات تجريبية'}</span>
            </span>
          )}

          {currentUser ? (
            <div className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-[#132E28] px-2.5 py-1 text-xs">
              <User size={13} strokeWidth={1.75} className="text-[#FBF3E8]" />
              <span className="max-w-[110px] truncate font-medium text-white">{currentUser.name}</span>
              <button
                type="button"
                onClick={onLogout}
                title="تسجيل الخروج"
                className="mr-1 inline-flex items-center gap-1 rounded border border-white/20 px-1.5 py-0.5 text-[11px] text-white/80 hover:border-[#B45309] hover:text-white"
              >
                <LogOut size={12} strokeWidth={1.75} />
                <span>خروج</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-[#132E28] px-2.5 py-1.5 text-xs font-medium text-white hover:border-[#B45309]"
            >
              <LogIn size={14} strokeWidth={1.75} />
              <span>دخول / حساب</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="قائمة التنقل"
          className="inline-flex items-center gap-1.5 rounded-md border border-white/25 bg-[#132E28] px-2.5 py-1.5 text-xs text-white lg:hidden"
        >
          {pendingOffersCount > 0 && !mobileOpen && (
            <span className="rounded bg-[#B45309] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums leading-none text-white">
              {pendingOffersCount}
            </span>
          )}
          {mobileOpen ? <X size={18} strokeWidth={1.75} /> : <Menu size={18} strokeWidth={1.75} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/15 bg-[#132E28] px-4 py-3 lg:hidden">
          <nav aria-label="تنقل الهاتف" className="grid gap-1">
            {NAV_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeTab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm font-medium ${isActive
                    ? 'border-[#B45309] bg-[#1A3C34] text-white'
                    : 'border-transparent text-white/80 hover:bg-[#1A3C34]/60 hover:text-white'
                    }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon {...ICON_PROPS} />
                    <span>{label}</span>
                  </span>
                  {id === 'offers' && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums leading-none ${pendingOffersCount > 0 ? 'bg-[#B45309] text-white' : 'bg-white/10 text-white/80'
                        }`}
                    >
                      {pendingOffersCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
            <div
              role="group"
              aria-label="تبديل الدور"
              className="inline-flex rounded-md border border-white/25 bg-[#1A3C34] p-0.5"
            >
              <button
                type="button"
                onClick={() => onRoleChange('farmer')}
                aria-pressed={role === 'farmer'}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs ${role === 'farmer' ? 'bg-[#B45309] font-semibold text-white' : 'text-white/75'
                  }`}
              >
                <Tractor size={14} strokeWidth={1.75} />
                <span>أنا مزارع</span>
              </button>
              <button
                type="button"
                onClick={() => onRoleChange('trader')}
                aria-pressed={role === 'trader'}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs ${role === 'trader' ? 'bg-[#B45309] font-semibold text-white' : 'text-white/75'
                  }`}
              >
                <Briefcase size={14} strokeWidth={1.75} />
                <span>أنا تاجر</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onLogout?.()
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-[#1A3C34] px-2.5 py-1 text-xs text-white"
                >
                  <LogOut size={13} strokeWidth={1.75} />
                  <span>خروج ({currentUser.name})</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenAuth?.()
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-[#1A3C34] px-2.5 py-1 text-xs text-white"
                >
                  <LogIn size={13} strokeWidth={1.75} />
                  <span>دخول</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
