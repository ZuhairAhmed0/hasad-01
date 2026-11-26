import { useEffect, useMemo, useState } from 'react'
import {
  Ban,
  Check,
  CircleCheck,
  Clock,
  Inbox,
  LoaderCircle,
  MapPin,
  Phone,
  TriangleExclamationPoint,
  Truck,
  User,
  X,
} from 'lucide-react'
import { CURRENCY_LABEL, formatQualityGrade, getCropImage } from '../data/mockData'

const STATE_LABELS = { gedaref: 'القضارف', gezira: 'الجزيرة' }

const FALLBACK_OFFER_PHONES = {
  'off-001': '+249912340201',
  'off-002': '+249912340202',
}

const OFFER_STATUS_META = {
  PENDING: {
    label: 'منتظر الرد',
    Icon: Clock,
    className: 'border-[#EBD5B8] bg-[#FBF3E8] text-[#8A4207]',
  },
  ACCEPTED: {
    label: 'مقبول (تمت البيعة)',
    Icon: CircleCheck,
    className: 'border-[#C9D8D2] bg-[#E8EFEC] text-[#1A3C34]',
  },
  REJECTED: {
    label: 'مرفوض',
    Icon: Ban,
    className: 'border-[#DCD7CC] bg-[#F3F1EC] text-[#57534E]',
  },
}

function formatNumber(value) {
  return Number(value ?? 0).toLocaleString('en-US')
}

function ConfirmAcceptModal({ offer, listing, siblingPendingCount, onClose, onConfirm }) {
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState(null)

  const totalDealValue = Number(offer.offeredPrice || 0) * Number(offer.quantity || 0)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting])

  const handleConfirm = async () => {
    setModalError(null)
    setSubmitting(true)
    try {
      await onConfirm(offer.id)
      onClose()
    } catch (error) {
      setModalError(error.message || 'ما قدرنا نتمّم قبول العرض هسي.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-accept-title"
    >
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg border border-[#DCD7CC] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCD7CC] px-5 py-4">
          <div className="flex items-center gap-3">
            {listing?.cropName && (
              <img
                src={getCropImage(listing.cropName)}
                alt={listing.cropName}
                className="h-11 w-11 rounded-md border border-[#EFECE5] bg-[#FAF9F6] p-1 object-contain"
              />
            )}
            <div>
              <p className="text-xs font-semibold text-[#B45309]">تأكيد البيعة</p>
              <h3 id="confirm-accept-title" className="text-base font-semibold text-[#1C1917]">
                تأكيد قبول عرض الشرا
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="إغلاق"
            className="rounded-md border border-[#DCD7CC] p-1.5 text-[#57534E] hover:text-[#1C1917]"
          >
            <X size={16} strokeWidth={1.75} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-md border border-[#DCD7CC] bg-[#FAF9F6] p-3.5 text-xs">
            <p className="font-semibold text-[#1C1917]">
              {listing?.cropName || 'محصول زراعي'} — {offer.buyerName}
            </p>
            <dl className="mt-2.5 grid grid-cols-2 gap-2 text-[#57534E]">
              <div>
                <dt>السعر المعروض</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#1A3C34]">
                  {formatNumber(offer.offeredPrice)} {CURRENCY_LABEL}
                </dd>
              </div>
              <div>
                <dt>الكمية</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1917]">
                  {formatNumber(offer.quantity)} {listing?.unit || ''}
                </dd>
              </div>
              <div>
                <dt>جملة المبلغ</dt>
                <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1917]">
                  {formatNumber(totalDealValue)} {CURRENCY_LABEL}
                </dd>
              </div>
              <div>
                <dt>الترحيل</dt>
                <dd className="mt-0.5 font-medium text-[#1C1917]">
                  {offer.includesTransport ? 'شامل ترحيل العربية' : 'ما شامل الترحيل'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex items-start gap-2.5 rounded-md border border-[#EBD5B8] bg-[#FBF3E8] p-3 text-xs leading-5 text-[#8A4207]">
            <TriangleExclamationPoint size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
            <p>
              لما تقبل العرض دا، المحصول حيتحوّل طوالي لـ <strong className="font-semibold">«اتباع خلاص»</strong>{' '}
              وباقي العروض المنتظرة على نفس المحصول حتترفض تلقائياً
              {siblingPendingCount > 0 ? (
                <span>
                  {' '}
                  (عدد العروض التانية الحتترفض:{' '}
                  <strong className="font-mono tabular-nums">{siblingPendingCount}</strong>).
                </span>
              ) : (
                '.'
              )}
            </p>
          </div>

          {modalError && (
            <div className="rounded-md border border-[#EBD5B8] bg-[#FBF3E8] px-3 py-2 text-xs text-[#8A4207]">
              {modalError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#DCD7CC] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md border border-[#DCD7CC] bg-white px-4 py-2 text-xs font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              تراجع
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-[#1A3C34] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E28] disabled:opacity-60"
            >
              {submitting && <LoaderCircle size={14} strokeWidth={1.75} className="animate-spin" />}
              <span>أيوة، اقبل وتمّم البيعة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function OffersPanel({
  offers = [],
  listings = [],
  role = 'farmer',
  isLoading = false,
  onUpdateOfferStatus,
}) {
  const [statusFilter, setStatusFilter] = useState('')
  const [busyOfferId, setBusyOfferId] = useState(null)
  const [confirmTargetOffer, setConfirmTargetOffer] = useState(null)

  const listingsById = useMemo(() => {
    return Object.fromEntries(listings.map((item) => [item.id, item]))
  }, [listings])

  const counts = useMemo(() => {
    return offers.reduce(
      (acc, offer) => {
        acc.all += 1
        if (offer.status === 'PENDING') acc.PENDING += 1
        else if (offer.status === 'ACCEPTED') acc.ACCEPTED += 1
        else if (offer.status === 'REJECTED') acc.REJECTED += 1
        return acc
      },
      { all: 0, PENDING: 0, ACCEPTED: 0, REJECTED: 0 },
    )
  }, [offers])

  const filteredOffers = useMemo(() => {
    return offers.filter((offer) => !statusFilter || offer.status === statusFilter)
  }, [offers, statusFilter])

  const siblingPendingCount = useMemo(() => {
    if (!confirmTargetOffer) return 0
    return offers.filter(
      (o) =>
        o.listingId === confirmTargetOffer.listingId &&
        o.id !== confirmTargetOffer.id &&
        o.status === 'PENDING',
    ).length
  }, [offers, confirmTargetOffer])

  const handleReject = async (offerId) => {
    setBusyOfferId(offerId)
    try {
      await onUpdateOfferStatus(offerId, 'REJECTED')
    } catch {
      setBusyOfferId(null)
    } finally {
      setBusyOfferId(null)
    }
  }

  return (
    <section aria-labelledby="offers-panel-title" className="w-full">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#DCD7CC] pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#B45309]">
            <span className="font-mono tabular-nums">04</span> — البيعات وعروض التجار
          </p>
          <h2 id="offers-panel-title" className="mt-1 text-2xl font-semibold text-[#1C1917]">
            متابعة عروض الشرا
          </h2>
          <p className="mt-1 text-sm text-[#57534E]">
            {role === 'farmer'
              ? 'عاين عروض التجار الجاتك على محاصيلك — اقبل العرض البيناسبك أو اعتذر عنو.'
              : 'أنت هسي في وضع التاجر — لو داير تقبل أو ترفض عروض، اقلب لوضع «أنا مزارع» من الشريط فوق.'}
          </p>
        </div>

        <div
          role="group"
          aria-label="تصفية العروض حسب الحالة"
          className="inline-flex flex-wrap rounded-md border border-[#DCD7CC] bg-white p-0.5"
        >
          {[
            { key: '', label: 'الكل', count: counts.all },
            { key: 'PENDING', label: 'منتظر الرد', count: counts.PENDING },
            { key: 'ACCEPTED', label: 'مقبول', count: counts.ACCEPTED },
            { key: 'REJECTED', label: 'مرفوض', count: counts.REJECTED },
          ].map((tab) => {
            const isActive = statusFilter === tab.key
            return (
              <button
                key={tab.key || 'all'}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors ${isActive ? 'bg-[#1A3C34] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums leading-none ${isActive ? 'bg-white/20 text-white' : 'bg-[#F3F1EC] text-[#1C1917]'
                    }`}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>
      </header>

      {isLoading && (
        <div className="space-y-4">
          {[0, 1].map((index) => (
            <div key={index} className="rounded-lg border border-[#DCD7CC] bg-white p-5">
              <div className="h-5 w-1/3 rounded bg-[#F3F1EC]" />
              <div className="mt-3 h-14 w-full rounded bg-[#F3F1EC]" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && filteredOffers.length === 0 && (
        <div className="rounded-lg border border-[#DCD7CC] bg-white px-6 py-12 text-center">
          <Inbox size={28} strokeWidth={1.75} className="mx-auto text-[#57534E]" />
          <h3 className="mt-3 text-base font-semibold text-[#1C1917]">مافي عروض شرا في القسم دا حالياً</h3>
          <p className="mt-1 text-sm text-[#57534E]">
            أول ما التجار يرسلوا عروض شرا في السوق المباشر حتلقاها نازلة هنا طوالي.
          </p>
        </div>
      )}

      {!isLoading && filteredOffers.length > 0 && (
        <div className="space-y-4">
          {filteredOffers.map((offer) => {
            const listing = listingsById[offer.listingId] || offer.listing
            const statusMeta = OFFER_STATUS_META[offer.status] || OFFER_STATUS_META.PENDING
            const StatusIcon = statusMeta.Icon
            const buyerPhone = offer.buyerPhone || FALLBACK_OFFER_PHONES[offer.id] || ''
            const totalValue = Number(offer.offeredPrice || 0) * Number(offer.quantity || 0)
            const canAct = role === 'farmer' && offer.status === 'PENDING' && listing?.status === 'AVAILABLE'
            const isBusy = busyOfferId === offer.id

            return (
              <article key={offer.id} className="overflow-hidden rounded-lg border border-[#DCD7CC] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCD7CC] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium ${statusMeta.className}`}
                    >
                      <StatusIcon size={14} strokeWidth={1.75} />
                      <span>{statusMeta.label}</span>
                    </span>

                    {offer.includesTransport ? (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C9D8D2] bg-[#E8EFEC] px-2.5 py-1 text-xs font-semibold text-[#1A3C34]">
                        <Truck size={14} strokeWidth={1.75} />
                        <span>شامل ترحيل العربية من الحواشة</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD7CC] bg-[#FAF9F6] px-2.5 py-1 text-xs text-[#57534E]">
                        <Truck size={14} strokeWidth={1.75} />
                        <span>ما شامل الترحيل</span>
                      </span>
                    )}
                  </div>

                  <span className="font-mono text-xs tabular-nums text-[#57534E]">
                    {offer.createdAt?.slice(0, 10)}
                  </span>
                </div>

                <div className="grid gap-5 p-5 lg:grid-cols-12">
                  <div className="flex items-start gap-3.5 lg:col-span-5">
                    {listing?.cropName && (
                      <img
                        src={getCropImage(listing.cropName)}
                        alt={listing.cropName}
                        loading="lazy"
                        className="h-14 w-14 shrink-0 rounded-lg border border-[#EFECE5] bg-[#FAF9F6] p-1.5 object-contain"
                      />
                    )}
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-[#57534E]">المحصول المعروض</p>
                      <h3 className="text-base font-semibold text-[#1C1917]">
                        {listing ? listing.cropName : `محصول (${offer.listingId})`}
                      </h3>
                      {listing && (
                        <div className="space-y-1 text-xs text-[#57534E]">
                          <p className="flex items-center gap-1.5">
                            <User size={13} strokeWidth={1.75} />
                            <span>
                              المزارع: {listing.farmerName} ({formatQualityGrade(listing.qualityGrade)})
                            </span>
                          </p>
                          <p className="flex items-center gap-1.5">
                            <MapPin size={13} strokeWidth={1.75} />
                            <span>
                              {STATE_LABELS[listing.stateCode] || listing.stateCode} — {listing.locality}
                            </span>
                          </p>
                          <p>
                            سعر المزارع:{' '}
                            <strong className="font-mono tabular-nums text-[#1C1917]">
                              {formatNumber(listing.pricePerUnit)}
                            </strong>{' '}
                            {CURRENCY_LABEL} / {listing.unit}
                            {listing.status === 'SOLD' && (
                              <span className="mr-2 rounded border border-[#DCD7CC] bg-[#F3F1EC] px-1.5 py-0.5 text-[11px] text-[#57534E]">
                                اتباع خلاص
                              </span>
                            )}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#EFECE5] pt-4 lg:col-span-4 lg:border-t-0 lg:border-r lg:pt-0 lg:pr-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#1C1917]">{offer.buyerName}</p>
                      {buyerPhone && (
                        <a
                          href={`tel:${buyerPhone}`}
                          className="inline-flex items-center gap-1 rounded border border-[#DCD7CC] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#1A3C34] hover:border-[#1A3C34]"
                        >
                          <Phone size={11} strokeWidth={1.75} />
                          <span dir="ltr">{buyerPhone}</span>
                        </a>
                      )}
                    </div>

                    <dl className="grid grid-cols-2 gap-2 rounded-md border border-[#EFECE5] bg-[#FAF9F6] p-2.5 text-xs sm:grid-cols-3">
                      <div>
                        <dt className="text-[#57534E]">السعر المعروض</dt>
                        <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#1A3C34]">
                          {formatNumber(offer.offeredPrice)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#57534E]">الكمية</dt>
                        <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1917]">
                          {formatNumber(offer.quantity)}
                        </dd>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <dt className="text-[#57534E]">الجملة</dt>
                        <dd className="mt-0.5 font-mono font-semibold tabular-nums text-[#1C1917]">
                          {formatNumber(totalValue)}
                        </dd>
                      </div>
                    </dl>

                    {offer.message && <p className="text-xs leading-5 text-[#57534E]">{offer.message}</p>}
                  </div>

                  <div className="flex flex-col justify-center gap-2 border-t border-[#EFECE5] pt-4 lg:col-span-3 lg:border-t-0 lg:border-r lg:pt-0 lg:pr-5">
                    {canAct ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmTargetOffer(offer)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#1A3C34] px-3 py-2 text-xs font-semibold text-white hover:bg-[#132E28] disabled:opacity-60"
                        >
                          <Check size={14} strokeWidth={1.75} />
                          <span>اقبل العرض</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReject(offer.id)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-xs font-medium text-[#57534E] hover:border-[#B45309] hover:text-[#8A4207] disabled:opacity-60"
                        >
                          {isBusy ? (
                            <LoaderCircle size={14} strokeWidth={1.75} className="animate-spin" />
                          ) : (
                            <X size={14} strokeWidth={1.75} />
                          )}
                          <span>اعتذر / ارفض</span>
                        </button>
                      </>
                    ) : (
                      <p className="text-center text-xs text-[#57534E]">
                        {offer.status !== 'PENDING'
                          ? 'العرض دا اترد عليهو خلاص.'
                          : role !== 'farmer'
                            ? 'القبول والرفض متاح في وضع المزارع.'
                            : 'المحصول المرتبط بالعرض اتباع خلاص.'}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {confirmTargetOffer && (
        <ConfirmAcceptModal
          offer={confirmTargetOffer}
          listing={listingsById[confirmTargetOffer.listingId] || confirmTargetOffer.listing}
          siblingPendingCount={siblingPendingCount}
          onClose={() => setConfirmTargetOffer(null)}
          onConfirm={(offerId) => onUpdateOfferStatus(offerId, 'ACCEPTED')}
        />
      )}
    </section>
  )
}
