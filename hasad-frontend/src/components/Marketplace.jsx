import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  Calendar,
  CircleCheck,
  Clock,
  Flame,
  Info,
  LoaderCircle,
  MapPin,
  Package,
  Phone,
  Plus,
  SlidersHorizontal,
  TriangleExclamationPoint,
  Truck,
  User,
  X,
} from 'lucide-react'
import {
  CROP_UNITS,
  CURRENCY_LABEL,
  DEMO_DATE,
  QUALITY_GRADE_LABELS,
  formatQualityGrade,
  getCropImage,
} from '../data/mockData'

const ICON_PROPS = { size: 16, strokeWidth: 1.75 }
const CROP_NAMES = Object.keys(CROP_UNITS)
const QUALITY_GRADES = ['A', 'B', 'C']
const STATE_LABELS = { gedaref: 'ولاية القضارف', gezira: 'ولاية الجزيرة' }

const FALLBACK_LISTING_META = {
  'lst-001': { qualityGrade: 'A', farmerPhone: '+249912340101' },
  'lst-002': { qualityGrade: 'A', farmerPhone: '+249912340102' },
  'lst-003': { qualityGrade: 'A', farmerPhone: '+249912340103' },
  'lst-004': { qualityGrade: 'B', farmerPhone: '+249912340104' },
  'lst-005': { qualityGrade: 'B', farmerPhone: '+249912340105' },
}

function formatNumber(value) {
  return Number(value ?? 0).toLocaleString('en-US')
}

function findReferencePrice(prices = [], stateCode, cropName) {
  return prices.find((p) => p.stateCode === stateCode && p.cropName === cropName) ?? null
}

function evaluateFairPrice(enteredPrice, referencePrice) {
  const numeric = Number(enteredPrice)
  if (!referencePrice || !Number.isFinite(numeric) || numeric <= 0 || !referencePrice.avgPrice) {
    return null
  }
  const ratio = numeric / referencePrice.avgPrice
  const diffPercent = Math.round(Math.abs(ratio - 1) * 100)

  if (ratio < 0.85) {
    return {
      status: 'underpriced',
      diffPercent,
      Icon: TriangleExclamationPoint,
      className: 'border-[#EBD5B8] bg-[#FBF3E8] text-[#8A4207]',
      message: `انتبه يا مزارع: سعرك دا أقل من متوسط السوق بـ ${diffPercent}% — راجع سعر اليوم عشان ما تخسر في تعبك`,
    }
  }
  if (ratio <= 1.15) {
    return {
      status: 'fair',
      diffPercent,
      Icon: CircleCheck,
      className: 'border-[#C9D8D2] bg-[#E8EFEC] text-[#1A3C34]',
      message: 'سعرك ممتاز وماشي عديل مع سعر السوق اليوم',
    }
  }
  return {
    status: 'overpriced',
    diffPercent,
    Icon: Info,
    className: 'border-[#DCD7CC] bg-[#F3F1EC] text-[#57534E]',
    message: `سعرك أعلى من متوسط السوق بـ ${diffPercent}% — ممكن يأخّر ليك البيعة شوية`,
  }
}

function CreateListingModal({ states, prices, initialState, currentUser, onClose, onSubmit }) {
  const [form, setForm] = useState({
    stateCode: currentUser?.stateCode || initialState || 'gedaref',
    locality: currentUser?.locality || '',
    cropName: CROP_NAMES[0],
    qualityGrade: 'A',
    quantity: '',
    pricePerUnit: '',
    farmerName: currentUser?.name || '',
    farmerPhone: currentUser?.phone || '',
    harvestDate: DEMO_DATE,
    isPerishableUrgent: false,
    notes: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  const autoUnit = CROP_UNITS[form.cropName] || ''
  const referencePrice = findReferencePrice(prices, form.stateCode, form.cropName)
  const fairPriceAssessment = evaluateFairPrice(form.pricePerUnit, referencePrice)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (formError) setFormError(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError(null)
    setSubmitting(true)
    try {
      await onSubmit({
        stateCode: form.stateCode,
        locality: form.locality,
        cropName: form.cropName,
        unit: autoUnit,
        qualityGrade: form.qualityGrade,
        quantity: Number(form.quantity),
        pricePerUnit: Number(form.pricePerUnit),
        farmerName: form.farmerName,
        farmerPhone: form.farmerPhone.trim(),
        harvestDate: form.harvestDate,
        isPerishableUrgent: form.isPerishableUrgent,
        notes: form.notes.trim(),
      })
      onClose()
    } catch (error) {
      setFormError(error.message || 'ما قدرنا نحفظ عرض المحصول هسي، جرّب تاني.')
    } finally {
      setSubmitting(false)
    }
  }

  const stateOptions = states.length
    ? states
    : Object.entries(STATE_LABELS).map(([code, nameAr]) => ({ code, nameAr }))

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-listing-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[#DCD7CC] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCD7CC] px-5 py-4">
          <div className="flex items-center gap-3">
            <img
              src={getCropImage(form.cropName)}
              alt={form.cropName}
              className="h-12 w-12 rounded-lg border border-[#EFECE5] bg-[#FAF9F6] p-1.5 object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-[#B45309]">من الحواشة للسوق</p>
              <h3 id="create-listing-title" className="text-lg font-semibold text-[#1C1917]">
                ضيف محصولك للبيع المباشر
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="إغلاق النافذة"
            className="rounded-md border border-[#DCD7CC] p-1.5 text-[#57534E] hover:text-[#1C1917]"
          >
            <X {...ICON_PROPS} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {formError && (
            <div className="flex items-start gap-2 rounded-md border border-[#EBD5B8] bg-[#FBF3E8] px-3 py-2.5 text-xs text-[#8A4207]">
              <TriangleExclamationPoint size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lst-state" className="mb-1 block text-xs font-medium text-[#1C1917]">
                الولاية
              </label>
              <select
                id="lst-state"
                value={form.stateCode}
                onChange={(e) => handleChange('stateCode', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              >
                {stateOptions.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lst-locality" className="mb-1 block text-xs font-medium text-[#1C1917]">
                المحلية / المنطقة
              </label>
              <input
                id="lst-locality"
                type="text"
                required
                placeholder="مثلاً: الفاو، الفشقة، الحصاحيصا، المناقل"
                value={form.locality}
                onChange={(e) => handleChange('locality', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lst-crop" className="mb-1 block text-xs font-medium text-[#1C1917]">
                المحصول
              </label>
              <select
                id="lst-crop"
                value={form.cropName}
                onChange={(e) => handleChange('cropName', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              >
                {CROP_NAMES.map((crop) => (
                  <option key={crop} value={crop}>
                    {crop}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lst-unit" className="mb-1 block text-xs font-medium text-[#1C1917]">
                وحدة الكيل / العبوة المعتمدة
              </label>
              <input
                id="lst-unit"
                type="text"
                readOnly
                value={autoUnit}
                className="w-full cursor-not-allowed rounded-md border border-[#DCD7CC] bg-[#F7F5F0] px-3 py-2 text-sm font-medium text-[#1A3C34]"
              />
            </div>

            <div>
              <label htmlFor="lst-quality" className="mb-1 block text-xs font-medium text-[#1C1917]">
                نقاوة ودرجة المحصول
              </label>
              <select
                id="lst-quality"
                value={form.qualityGrade}
                onChange={(e) => handleChange('qualityGrade', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              >
                {QUALITY_GRADES.map((grade) => (
                  <option key={grade} value={grade}>
                    {QUALITY_GRADE_LABELS[grade]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="lst-qty" className="mb-1 block text-xs font-medium text-[#1C1917]">
                الكمية الموجودة ({autoUnit})
              </label>
              <input
                id="lst-qty"
                type="number"
                min="1"
                step="1"
                required
                dir="ltr"
                placeholder="100"
                value={form.quantity}
                onChange={(e) => handleChange('quantity', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-left font-mono text-sm tabular-nums text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-md border border-[#DCD7CC] bg-[#FAF9F6] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="lst-price" className="text-xs font-semibold text-[#1C1917]">
                السعر الدايرو للوحدة ({CURRENCY_LABEL})
              </label>
              {referencePrice ? (
                <span className="text-xs text-[#57534E]">
                  متوسط سعر السوق ({referencePrice.marketName}):{' '}
                  <strong className="font-mono tabular-nums text-[#1A3C34]">
                    {formatNumber(referencePrice.avgPrice)}
                  </strong>{' '}
                  / {referencePrice.unit}
                </span>
              ) : (
                <span className="text-xs text-[#57534E]">
                  مافي سعر مرجعي مسجل للمحصول دا في الولاية دي حالياً.
                </span>
              )}
            </div>

            <input
              id="lst-price"
              type="number"
              min="1"
              step="1"
              required
              dir="ltr"
              placeholder={referencePrice ? String(referencePrice.avgPrice) : '50000'}
              value={form.pricePerUnit}
              onChange={(e) => handleChange('pricePerUnit', e.target.value)}
              className="mt-2 w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-left font-mono text-sm tabular-nums text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
            />

            {fairPriceAssessment && (
              <div
                role="status"
                className={`mt-2.5 flex items-start gap-2 rounded-md border px-3 py-2 text-xs font-medium ${fairPriceAssessment.className}`}
              >
                <fairPriceAssessment.Icon size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
                <span>{fairPriceAssessment.message}</span>
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="lst-farmer" className="mb-1 block text-xs font-medium text-[#1C1917]">
                اسم المزارع
              </label>
              <input
                id="lst-farmer"
                type="text"
                required
                placeholder="اسمك بالكامل"
                value={form.farmerName}
                onChange={(e) => handleChange('farmerName', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lst-phone" className="mb-1 block text-xs font-medium text-[#1C1917]">
                رقم التلفون للتواصل
              </label>
              <input
                id="lst-phone"
                type="tel"
                required
                dir="ltr"
                placeholder="0912345678"
                value={form.farmerPhone}
                onChange={(e) => handleChange('farmerPhone', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-left font-mono text-sm tabular-nums text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="lst-date" className="mb-1 block text-xs font-medium text-[#1C1917]">
                تاريخ الحصاد / اللقيط
              </label>
              <input
                id="lst-date"
                type="date"
                value={form.harvestDate}
                onChange={(e) => handleChange('harvestDate', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-[#EBD5B8] bg-[#FBF3E8] px-3 py-2.5 text-xs font-medium text-[#8A4207]">
            <input
              type="checkbox"
              checked={form.isPerishableUrgent}
              onChange={(e) => handleChange('isPerishableUrgent', e.target.checked)}
              className="h-4 w-4 accent-[#B45309]"
            />
            <Flame size={15} strokeWidth={1.75} className="shrink-0" />
            <span>محصول طازج مستعجل قبل التلف (محتاج شيل وترحيل سريع)</span>
          </label>

          <div>
            <label htmlFor="lst-notes" className="mb-1 block text-xs font-medium text-[#1C1917]">
              وصف المحصول ومكان التحميل (اختياري)
            </label>
            <textarea
              id="lst-notes"
              rows={2}
              placeholder="مثلاً: مغربل ونضيف، معبّا في جوالات جديدة، جاهز للشيل من الحواشة..."
              value={form.notes}
              onChange={(e) => handleChange('notes', e.target.value)}
              className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#DCD7CC] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md border border-[#DCD7CC] bg-white px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              الغي
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-[#1A3C34] px-5 py-2 text-sm font-medium text-white hover:bg-[#132E28] disabled:opacity-60"
            >
              {submitting && <LoaderCircle size={15} strokeWidth={1.75} className="animate-spin" />}
              <span>نزّل العرض في السوق</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function CreateOfferModal({ listing, currentUser, onClose, onSubmit }) {
  const [form, setForm] = useState({
    buyerName: currentUser?.name || '',
    buyerPhone: currentUser?.phone || '',
    offeredPrice: String(listing.pricePerUnit || ''),
    quantity: String(listing.quantity || ''),
    includesTransport: false,
    message: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)

  const totalValue = Number(form.offeredPrice || 0) * Number(form.quantity || 0)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, submitting])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (formError) setFormError(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError(null)
    setSubmitting(true)
    try {
      await onSubmit(listing.id, {
        buyerName: form.buyerName,
        buyerPhone: form.buyerPhone.trim(),
        offeredPrice: Number(form.offeredPrice),
        quantity: Number(form.quantity),
        includesTransport: form.includesTransport,
        message: form.message.trim(),
      })
      onClose()
    } catch (error) {
      setFormError(error.message || 'ما قدرنا نرسّل عرض الشرا هسي.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-offer-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-[#DCD7CC] bg-white">
        <div className="flex items-center justify-between border-b border-[#DCD7CC] px-5 py-4">
          <div className="flex items-center gap-3">
            <img
              src={getCropImage(listing.cropName)}
              alt={listing.cropName}
              className="h-12 w-12 rounded-lg border border-[#EFECE5] bg-[#FAF9F6] p-1.5 object-contain"
            />
            <div>
              <p className="text-xs font-semibold text-[#B45309]">عرض شرا مباشر للمزارع</p>
              <h3 id="create-offer-title" className="text-lg font-semibold text-[#1C1917]">
                تقديم عرض على {listing.cropName}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="إغلاق النافذة"
            className="rounded-md border border-[#DCD7CC] p-1.5 text-[#57534E] hover:text-[#1C1917]"
          >
            <X {...ICON_PROPS} />
          </button>
        </div>

        <div className="border-b border-[#DCD7CC] bg-[#F7F5F0] px-5 py-3 text-xs text-[#57534E]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              المزارع: <strong className="text-[#1C1917]">{listing.farmerName}</strong> ({listing.locality})
            </span>
            <span>
              الموجود:{' '}
              <strong className="font-mono tabular-nums text-[#1C1917]">{formatNumber(listing.quantity)}</strong>{' '}
              {listing.unit}
            </span>
          </div>
          <p className="mt-1">
            السعر المطلوب:{' '}
            <strong className="font-mono tabular-nums text-[#1A3C34]">
              {formatNumber(listing.pricePerUnit)}
            </strong>{' '}
            {CURRENCY_LABEL} / {listing.unit} ({formatQualityGrade(listing.qualityGrade)})
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {formError && (
            <div className="flex items-start gap-2 rounded-md border border-[#EBD5B8] bg-[#FBF3E8] px-3 py-2.5 text-xs text-[#8A4207]">
              <TriangleExclamationPoint size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="off-buyer" className="mb-1 block text-xs font-medium text-[#1C1917]">
                اسم التاجر أو المغلق / الشركة
              </label>
              <input
                id="off-buyer"
                type="text"
                required
                placeholder="مثلاً: مغلق ود مدني للحبوب"
                value={form.buyerName}
                onChange={(e) => handleChange('buyerName', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="off-phone" className="mb-1 block text-xs font-medium text-[#1C1917]">
                تلفون التاجر
              </label>
              <input
                id="off-phone"
                type="tel"
                required
                dir="ltr"
                placeholder="0912345678"
                value={form.buyerPhone}
                onChange={(e) => handleChange('buyerPhone', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-left font-mono text-sm tabular-nums text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="off-price" className="mb-1 block text-xs font-medium text-[#1C1917]">
                سعرك المعروض للوحدة ({CURRENCY_LABEL})
              </label>
              <input
                id="off-price"
                type="number"
                min="1"
                step="1"
                required
                dir="ltr"
                value={form.offeredPrice}
                onChange={(e) => handleChange('offeredPrice', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-left font-mono text-sm tabular-nums text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="off-qty" className="mb-1 block text-xs font-medium text-[#1C1917]">
                الكمية الداير تشيلها ({listing.unit})
              </label>
              <input
                id="off-qty"
                type="number"
                min="1"
                max={listing.quantity}
                step="1"
                required
                dir="ltr"
                value={form.quantity}
                onChange={(e) => handleChange('quantity', e.target.value)}
                className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-left font-mono text-sm tabular-nums text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
              />
            </div>
          </div>

          {totalValue > 0 && (
            <div className="flex items-center justify-between rounded-md border border-[#DCD7CC] bg-[#FAF9F6] px-3.5 py-2.5 text-xs">
              <span className="text-[#57534E]">جملة المبلغ التقريبي:</span>
              <span className="font-mono text-sm font-semibold tabular-nums text-[#1A3C34]">
                {formatNumber(totalValue)} {CURRENCY_LABEL}
              </span>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-[#C9D8D2] bg-[#E8EFEC] px-3.5 py-2.5 text-xs font-medium text-[#1A3C34]">
            <input
              type="checkbox"
              checked={form.includesTransport}
              onChange={(e) => handleChange('includesTransport', e.target.checked)}
              className="h-4 w-4 accent-[#1A3C34]"
            />
            <Truck size={15} strokeWidth={1.75} className="shrink-0" />
            <span>عندي ترحيل (العربية بتجي تشيل من الحواشة / المشروع)</span>
          </label>

          <div>
            <label htmlFor="off-msg" className="mb-1 block text-xs font-medium text-[#1C1917]">
              كلمة للمزارع (اختياري)
            </label>
            <textarea
              id="off-msg"
              rows={2}
              placeholder="مثلاً: بنشيل بكرة الصباح، الدفع بنكك أو كاش وقت التحميل..."
              value={form.message}
              onChange={(e) => handleChange('message', e.target.value)}
              className="w-full rounded-md border border-[#DCD7CC] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#DCD7CC] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md border border-[#DCD7CC] bg-white px-4 py-2 text-sm font-medium text-[#57534E] hover:text-[#1C1917]"
            >
              تراجع
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-[#1A3C34] px-5 py-2 text-sm font-medium text-white hover:bg-[#132E28] disabled:opacity-60"
            >
              {submitting && <LoaderCircle size={15} strokeWidth={1.75} className="animate-spin" />}
              <span>رسّل عرض الشرا</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Marketplace({
  listings = [],
  prices = [],
  states = [],
  role = 'farmer',
  selectedState = 'gedaref',
  currentUser = null,
  isLoading = false,
  onCreateListing,
  onCreateOffer,
}) {
  const [stateFilter, setStateFilter] = useState('')
  const [cropFilter, setCropFilter] = useState('')
  const [urgentOnly, setUrgentOnly] = useState(false)
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [offerTargetListing, setOfferTargetListing] = useState(null)

  const urgentCount = useMemo(
    () => listings.filter((item) => item.isPerishableUrgent && item.status === 'AVAILABLE').length,
    [listings],
  )

  const filteredListings = useMemo(() => {
    return listings
      .filter((item) => !stateFilter || item.stateCode === stateFilter)
      .filter((item) => !cropFilter || item.cropName === cropFilter)
      .filter((item) => !urgentOnly || item.isPerishableUrgent)
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'AVAILABLE' ? -1 : 1
        if (a.isPerishableUrgent !== b.isPerishableUrgent) return a.isPerishableUrgent ? -1 : 1
        return new Date(b.createdAt) - new Date(a.createdAt)
      })
  }, [listings, stateFilter, cropFilter, urgentOnly])

  const hasActiveFilters = Boolean(stateFilter || cropFilter || urgentOnly)

  const resetFilters = () => {
    setStateFilter('')
    setCropFilter('')
    setUrgentOnly(false)
  }

  return (
    <section aria-labelledby="marketplace-title" className="w-full">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-[#DCD7CC] pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#B45309]">
            <span className="font-mono tabular-nums">02</span> — بيع وشرا مباشر بدون سماسرة
          </p>
          <h2 id="marketplace-title" className="mt-1 text-2xl font-semibold text-[#1C1917]">
            سوق المحاصيل المباشر
          </h2>
          <p className="mt-1 text-sm text-[#57534E]">
            {role === 'farmer'
              ? 'نزّل محصولك عديل بالسعر الدايرو وقارنو بمتوسط سعر السوق قدامك.'
              : 'عاين المحاصيل الموجودة من المزارعين طوالي — اتصل بصاحب المحصول أو قدّم ليهو عرض شرا.'}
          </p>
        </div>

        {role === 'farmer' && (
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-[#1A3C34] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#132E28]"
          >
            <Plus {...ICON_PROPS} />
            <span>نزّل محصول للبيع</span>
          </button>
        )}
      </header>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DCD7CC] bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E]">
            <SlidersHorizontal size={14} strokeWidth={1.75} />
            <span>فرز حسب:</span>
          </span>

          <div
            role="group"
            aria-label="تصفية حسب الولاية"
            className="inline-flex flex-wrap rounded-md border border-[#DCD7CC] bg-[#F7F5F0] p-0.5"
          >
            {[
              { code: '', label: 'كل الولايات' },
              { code: 'gedaref', label: 'القضارف' },
              { code: 'gezira', label: 'الجزيرة' },
            ].map((tab) => {
              const isActive = stateFilter === tab.code
              return (
                <button
                  key={tab.code || 'all'}
                  type="button"
                  onClick={() => setStateFilter(tab.code)}
                  className={`rounded px-3 py-1 text-xs font-medium transition-colors ${isActive ? 'bg-[#1A3C34] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <select
            aria-label="تصفية حسب المحصول"
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="rounded-md border border-[#DCD7CC] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
          >
            <option value="">كل المحاصيل</option>
            {CROP_NAMES.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setUrgentOnly((prev) => !prev)}
            aria-pressed={urgentOnly}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${urgentOnly
              ? 'border-[#B45309] bg-[#B45309] text-white'
              : 'border-[#EBD5B8] bg-[#FBF3E8] text-[#8A4207] hover:border-[#B45309]'
              }`}
          >
            <Flame size={14} strokeWidth={1.75} />
            <span>مستعجل قبل التلف</span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums leading-none ${urgentOnly ? 'bg-white/20 text-white' : 'bg-[#EBD5B8] text-[#8A4207]'
                }`}
            >
              {urgentCount}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#57534E]">
          <span>
            المعروض:{' '}
            <strong className="font-mono tabular-nums text-[#1C1917]">{filteredListings.length}</strong>
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="rounded border border-[#DCD7CC] px-2.5 py-1 text-xs font-medium text-[#1C1917] hover:bg-[#F7F5F0]"
            >
              أظهر الكل
            </button>
          )}
        </div>
      </div>

      {isLoading && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="rounded-lg border border-[#DCD7CC] bg-white p-5">
              <div className="h-28 w-full rounded bg-[#F3F1EC]" />
              <div className="mt-4 h-5 w-1/2 rounded bg-[#F3F1EC]" />
              <div className="mt-3 h-16 w-full rounded bg-[#F3F1EC]" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && filteredListings.length === 0 && (
        <div className="rounded-lg border border-[#DCD7CC] bg-white px-6 py-12 text-center">
          <Package size={28} strokeWidth={1.75} className="mx-auto text-[#57534E]" />
          <h3 className="mt-3 text-base font-semibold text-[#1C1917]">مافي محاصيل مطابقة للفرز الحالي</h3>
          <p className="mt-1 text-sm text-[#57534E]">
            جرّب تغيّر الولاية أو المحصول، أو نزّل محصول جديد لو أنت في وضع المزارع.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-md border border-[#DCD7CC] bg-[#F7F5F0] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFECE5]"
            >
              أظهر كل المحاصيل
            </button>
          )}
        </div>
      )}

      {!isLoading && filteredListings.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredListings.map((listing) => {
            const meta = FALLBACK_LISTING_META[listing.id] || {}
            const qualityGrade = listing.qualityGrade || meta.qualityGrade || 'A'
            const farmerPhone = listing.farmerPhone || meta.farmerPhone || ''
            const isAvailable = listing.status === 'AVAILABLE'
            const referencePrice = findReferencePrice(prices, listing.stateCode, listing.cropName)
            const diffPercent = referencePrice?.avgPrice
              ? Math.round(((listing.pricePerUnit - referencePrice.avgPrice) / referencePrice.avgPrice) * 100)
              : null

            return (
              <article
                key={listing.id}
                className={`flex flex-col justify-between overflow-hidden rounded-lg border bg-white ${listing.isPerishableUrgent && isAvailable ? 'border-[#B45309]' : 'border-[#DCD7CC]'
                  }`}
              >
                <div>
                  <div className="relative flex h-32 items-center justify-center border-b border-[#EFECE5] bg-[#FAF9F6] px-4 py-3">
                    <img
                      src={getCropImage(listing.cropName)}
                      alt={listing.cropName}
                      loading="lazy"
                      className="h-24 w-auto max-w-[160px] object-contain drop-shadow-xs"
                    />
                    <span
                      className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${isAvailable
                        ? 'border-[#C9D8D2] bg-[#E8EFEC] text-[#1A3C34]'
                        : 'border-[#DCD7CC] bg-[#F3F1EC] text-[#57534E]'
                        }`}
                    >
                      {isAvailable ? 'موجود للبيع' : 'اتباع خلاص'}
                    </span>

                    <div className="absolute top-2.5 left-2.5 flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#DCD7CC] bg-white px-2 py-0.5 text-xs font-semibold text-[#1C1917]">
                        <Award size={12} strokeWidth={1.75} className="text-[#B45309]" />
                        <span>{formatQualityGrade(qualityGrade)}</span>
                      </span>
                      {listing.isPerishableUrgent && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#EBD5B8] bg-[#FBF3E8] px-2 py-0.5 text-[11px] font-semibold text-[#B45309]">
                          <Clock size={12} strokeWidth={1.75} />
                          <span>مستعجل قبل التلف</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="border-b border-[#DCD7CC] px-4 py-3">
                    <h3 className="text-lg font-semibold text-[#1C1917]">{listing.cropName}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#57534E]">
                      <MapPin size={14} strokeWidth={1.75} className="shrink-0 text-[#1A3C34]" />
                      <span>
                        {STATE_LABELS[listing.stateCode] || listing.stateCode} — {listing.locality}
                      </span>
                    </p>
                  </div>

                  <div className="space-y-3 px-4 py-3.5">
                    <dl className="grid grid-cols-2 gap-3 rounded-md border border-[#EFECE5] bg-[#FAF9F6] p-3 text-xs">
                      <div>
                        <dt className="text-[#57534E]">الكمية الموجودة</dt>
                        <dd className="mt-1 font-semibold text-[#1C1917]">
                          <span className="font-mono text-sm tabular-nums">{formatNumber(listing.quantity)}</span>{' '}
                          <span className="font-normal text-[#57534E]">{listing.unit}</span>
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#57534E]">سعر الوحدة</dt>
                        <dd className="mt-1 font-semibold text-[#1A3C34]">
                          <span className="font-mono text-sm tabular-nums">
                            {formatNumber(listing.pricePerUnit)}
                          </span>{' '}
                          <span className="text-[11px] font-normal text-[#57534E]">ج.س</span>
                        </dd>
                      </div>
                    </dl>

                    {referencePrice && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#EFECE5] px-3 py-2 text-xs">
                        <span className="text-[#57534E]">
                          متوسط السوق:{' '}
                          <span className="font-mono tabular-nums text-[#1C1917]">
                            {formatNumber(referencePrice.avgPrice)}
                          </span>
                        </span>
                        {diffPercent !== null && (
                          <span
                            className={`font-mono font-medium tabular-nums ${diffPercent < -15
                              ? 'text-[#B45309]'
                              : diffPercent <= 15
                                ? 'text-[#1A3C34]'
                                : 'text-[#57534E]'
                              }`}
                          >
                            {diffPercent === 0
                              ? 'نفس سعر السوق'
                              : diffPercent > 0
                                ? `+${diffPercent}% فوق المتوسط`
                                : `${diffPercent}% تحت المتوسط`}
                          </span>
                        )}
                      </div>
                    )}

                    {listing.harvestDate && (
                      <p className="flex items-center gap-1.5 text-xs text-[#57534E]">
                        <Calendar size={13} strokeWidth={1.75} />
                        <span>تاريخ الحصاد:</span>
                        <span className="font-mono tabular-nums text-[#1C1917]">{listing.harvestDate}</span>
                      </p>
                    )}

                    {listing.notes && <p className="text-xs leading-5 text-[#57534E]">{listing.notes}</p>}
                  </div>
                </div>

                <div className="border-t border-[#DCD7CC] bg-[#FAF9F6] px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1917]">
                      <User size={14} strokeWidth={1.75} className="text-[#57534E]" />
                      <span>{listing.farmerName}</span>
                    </span>

                    {farmerPhone && (
                      <a
                        href={`tel:${farmerPhone}`}
                        className="inline-flex items-center gap-1.5 rounded border border-[#DCD7CC] bg-white px-2.5 py-1 font-mono text-[11px] tabular-nums text-[#1A3C34] hover:border-[#1A3C34]"
                      >
                        <Phone size={12} strokeWidth={1.75} />
                        <span dir="ltr">{farmerPhone}</span>
                      </a>
                    )}
                  </div>

                  {role === 'trader' && (
                    <button
                      type="button"
                      disabled={!isAvailable}
                      onClick={() => setOfferTargetListing(listing)}
                      className={`mt-3 w-full rounded-md px-3 py-2 text-xs font-semibold transition-colors ${isAvailable
                        ? 'bg-[#1A3C34] text-white hover:bg-[#132E28]'
                        : 'cursor-not-allowed border border-[#DCD7CC] bg-[#F3F1EC] text-[#57534E]'
                        }`}
                    >
                      {isAvailable ? 'قدّم عرض شرا للمزارع' : 'المحصول دا اتباع خلاص'}
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {isCreateOpen && (
        <CreateListingModal
          states={states}
          prices={prices}
          initialState={stateFilter || selectedState}
          currentUser={currentUser}
          onClose={() => setIsCreateOpen(false)}
          onSubmit={onCreateListing}
        />
      )}

      {offerTargetListing && (
        <CreateOfferModal
          listing={offerTargetListing}
          currentUser={currentUser}
          onClose={() => setOfferTargetListing(null)}
          onSubmit={onCreateOffer}
        />
      )}
    </section>
  )
}
