import { useEffect, useMemo, useRef, useState } from 'react'
import { CircleCheck, RefreshCw, TriangleExclamationPoint, X } from 'lucide-react'
import {
  createListing,
  createOffer,
  fetchCurrentUser,
  getGuides,
  getListings,
  getOffers,
  getPrices,
  getStates,
  loginAccount,
  logoutAccount,
  registerAccount,
  updateOfferStatus,
} from './api'
import AuthModal from './components/AuthModal'
import MapPrices from './components/MapPrices'
import Marketplace from './components/Marketplace'
import Navbar from './components/Navbar'
import OffersPanel from './components/OffersPanel'
import SeasonalGuide from './components/SeasonalGuide'

export default function App() {
  const [activeTab, setActiveTab] = useState('map')
  const [role, setRole] = useState('farmer')
  const [selectedState, setSelectedState] = useState('gedaref')

  const [currentUser, setCurrentUser] = useState(null)
  const [isAuthOpen, setIsAuthOpen] = useState(false)

  const [states, setStates] = useState([])
  const [prices, setPrices] = useState([])
  const [listings, setListings] = useState([])
  const [offers, setOffers] = useState([])
  const [guides, setGuides] = useState([])

  const [isLiveApi, setIsLiveApi] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [toastMessage, setToastMessage] = useState(null)

  const toastTimerRef = useRef(null)

  const showToast = (message) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToastMessage(message)
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null)
      toastTimerRef.current = null
    }, 4500)
  }

  const applyAuthenticatedUser = (user) => {
    setCurrentUser(user)
    if (!user) return
    if (user.role === 'FARMER') setRole('farmer')
    else if (user.role === 'TRADER' || user.role === 'BUYER') setRole('trader')
    if (user.stateCode) setSelectedState(user.stateCode)
  }

  const reloadAllData = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const results = await Promise.all([
        getStates(),
        getPrices(),
        getListings(),
        getOffers(),
        getGuides(),
      ])
      setStates(results[0].data ?? [])
      setPrices(results[1].data ?? [])
      setListings(results[2].data ?? [])
      setOffers(results[3].data ?? [])
      setGuides(results[4].data ?? [])
      setIsLiveApi(results.every((res) => res.isLiveApi))
    } catch (err) {
      setError(err.message || 'ما قدرنا نحمّل بيانات المنصة هسي.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([
      getStates(),
      getPrices(),
      getListings(),
      getOffers(),
      getGuides(),
      fetchCurrentUser(),
    ])
      .then((results) => {
        if (!active) return
        setStates(results[0].data ?? [])
        setPrices(results[1].data ?? [])
        setListings(results[2].data ?? [])
        setOffers(results[3].data ?? [])
        setGuides(results[4].data ?? [])
        setIsLiveApi(results.slice(0, 5).every((res) => res.isLiveApi))
        if (results[5]) {
          applyAuthenticatedUser(results[5])
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'ما قدرنا نحمّل بيانات المنصة هسي.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  const pendingOffersCount = useMemo(
    () => offers.filter((offer) => offer.status === 'PENDING').length,
    [offers],
  )

  const handleLogin = async (credentials) => {
    const result = await loginAccount(credentials)
    applyAuthenticatedUser(result.user)
    showToast(`حبابك عشرة يا ${result.user.name}`)
  }

  const handleRegister = async (payload) => {
    const result = await registerAccount(payload)
    applyAuthenticatedUser(result.user)
    showToast(`اتفتح حسابك بنجاح، حبابك يا ${result.user.name}`)
  }

  const handleLogout = async () => {
    await logoutAccount()
    setCurrentUser(null)
    showToast('طلعت من الحساب بنجاح.')
  }

  const handleCreateListing = async (payload) => {
    setError(null)
    try {
      const created = await createListing(payload)
      const latestListings = await getListings()
      setListings(latestListings.data ?? [])
      setIsLiveApi(created.isLiveApi && latestListings.isLiveApi)
      showToast('نزل محصولك في السوق المباشر بنجاح.')
    } catch (err) {
      setError(err.message || 'ما قدرنا ننزّل عرض المحصول.')
      throw err
    }
  }

  const handleCreateOffer = async (listingId, payload) => {
    setError(null)
    try {
      const created = await createOffer(listingId, payload)
      const latestOffers = await getOffers()
      setOffers(latestOffers.data ?? [])
      setIsLiveApi(created.isLiveApi && latestOffers.isLiveApi)
      showToast('وصل عرض الشرا للمزارع بنجاح.')
    } catch (err) {
      setError(err.message || 'ما قدرنا نرسّل عرض الشرا.')
      throw err
    }
  }

  const handleUpdateOfferStatus = async (offerId, status) => {
    setError(null)
    try {
      const updated = await updateOfferStatus(offerId, status)
      const [latestListings, latestOffers] = await Promise.all([getListings(), getOffers()])
      setListings(latestListings.data ?? [])
      setOffers(latestOffers.data ?? [])
      setIsLiveApi(updated.isLiveApi && latestListings.isLiveApi && latestOffers.isLiveApi)
      showToast(
        status === 'ACCEPTED'
          ? 'مبروك! قبلت العرض والمحصول بقى «اتباع خلاص».'
          : 'تم رفض عرض الشرا.',
      )
    } catch (err) {
      setError(err.message || 'ما قدرنا نحدّث حالة العرض.')
      throw err
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#1C1917]">
      <Navbar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        role={role}
        onRoleChange={setRole}
        pendingOffersCount={pendingOffersCount}
        isLiveApi={isLiveApi}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8">
        {error && (
          <div
            role="alert"
            className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#EBD5B8] bg-[#FBF3E8] px-4 py-3 text-xs text-[#8A4207]"
          >
            <div className="flex items-center gap-2">
              <TriangleExclamationPoint size={16} strokeWidth={1.75} className="shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={reloadAllData}
                className="inline-flex items-center gap-1 rounded border border-[#EBD5B8] bg-white px-2.5 py-1 font-medium text-[#8A4207] hover:border-[#B45309]"
              >
                <RefreshCw size={13} strokeWidth={1.75} />
                <span>جرّب تاني</span>
              </button>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="إغلاق التنبيه"
                className="rounded p-1 text-[#8A4207] hover:bg-[#EBD5B8]/40"
              >
                <X size={14} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'map' && (
          <MapPrices
            selectedState={selectedState}
            onStateChange={setSelectedState}
            guides={guides}
            onOpenGuidesTab={() => setActiveTab('guides')}
          />
        )}

        {activeTab === 'marketplace' && (
          <Marketplace
            listings={listings}
            prices={prices}
            states={states}
            role={role}
            selectedState={selectedState}
            currentUser={currentUser}
            isLoading={isLoading}
            onCreateListing={handleCreateListing}
            onCreateOffer={handleCreateOffer}
          />
        )}

        {activeTab === 'guides' && <SeasonalGuide guides={guides} isLoading={isLoading} />}

        {activeTab === 'offers' && (
          <OffersPanel
            offers={offers}
            listings={listings}
            role={role}
            isLoading={isLoading}
            onUpdateOfferStatus={handleUpdateOfferStatus}
          />
        )}
      </main>

      {isAuthOpen && (
        <AuthModal
          defaultRole={role}
          onClose={() => setIsAuthOpen(false)}
          onLogin={handleLogin}
          onRegister={handleRegister}
        />
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-4 left-4 z-50 flex items-center justify-between gap-2.5 rounded-lg border border-[#B45309] bg-[#1A3C34] px-4 py-3 text-xs font-medium text-white sm:right-auto sm:bottom-5 sm:left-5 sm:max-w-md"
        >
          <CircleCheck size={16} strokeWidth={1.75} className="shrink-0 text-[#FBF3E8]" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="إغلاق الإشعار"
            className="mr-1 rounded p-0.5 text-white/80 hover:text-white"
          >
            <X size={14} strokeWidth={1.75} />
          </button>
        </div>
      )}

      <footer className="border-t border-[#DCD7CC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[#57534E]">
          <p className="font-medium text-[#1C1917]">ACS - TEAM 01 | منصة حَصاد لأهل الزراعة في السودان</p>
          <p>سوق المحاصيل المباشر والمرشد الزراعي — ولايتا القضارف والجزيرة</p>
        </div>
      </footer>
    </div>
  )
}
