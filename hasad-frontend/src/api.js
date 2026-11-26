import axios from 'axios'
import {
  CROP_UNITS,
  MOCK_GUIDES,
  MOCK_LISTINGS,
  MOCK_OFFERS,
  MOCK_PRICES,
  MOCK_STATES,
} from './data/mockData'

function resolveApiBaseUrl() {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim()
  if (
    envUrl === 'https://hasad-backend.onrender.com' ||
    envUrl === 'https://hasad-backend.onrender.com/api' ||
    envUrl === 'https://hasad-backend.onrender.com/'
  ) {
    return 'https://hasad-backend-6o1r.onrender.com/api'
  }
  if (envUrl) {
    return envUrl.endsWith('/') ? envUrl.slice(0, -1) : envUrl
  }
  if (typeof window !== 'undefined' && window.location.hostname.includes('onrender.com')) {
    return 'https://hasad-backend-6o1r.onrender.com/api'
  }
  return '/api'
}

export const apiClient = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 35000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

const clone = (value) => structuredClone(value)

const localStore = {
  states: clone(MOCK_STATES),
  prices: clone(MOCK_PRICES),
  listings: clone(MOCK_LISTINGS),
  offers: clone(MOCK_OFFERS),
  guides: clone(MOCK_GUIDES),
}

const VALID_STATE_CODES = MOCK_STATES.map((s) => s.code)
const OFFER_STATUSES = ['ACCEPTED', 'REJECTED']

const STATE_ENRICHMENT = {
  gedaref: {
    capital: 'القضارف',
    farmingSystemLabel: 'زراعة مطرية بالآليات',
    mainCrops: ['الذرة (فتريتة)', 'السمسم الأبيض', 'الفول السوداني'],
    center: [14.2103, 35.0267],
  },
  gezira: {
    capital: 'ود مدني',
    farmingSystemLabel: 'زراعة مروية في الحواشات',
    mainCrops: ['القمح', 'الفول المصري', 'الطماطم', 'البصل الأحمر'],
    center: [14.5116, 33.2835],
  },
}

const FARMING_SYSTEM_AR = {
  RAINFED: 'زراعة مطرية بالآليات',
  IRRIGATED: 'زراعة مروية في الحواشات',
}

function createLocalId(prefix) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function createValidationError(message, status = 422) {
  const error = new Error(message)
  error.status = status
  error.isValidationError = true
  return error
}

function shouldUseLocalFallback(error) {
  if (!axios.isAxiosError(error) || axios.isCancel(error)) return false
  if (!error.response) return true
  return error.response.status >= 500 && error.response.status !== 501
}

function toServerError(error) {
  if (!axios.isAxiosError(error) || !error.response) return error
  const { status, data } = error.response
  const serverMessage = data?.message || data?.error
  const finalError = new Error(
    serverMessage ? String(serverMessage) : `السيرفر رفض الطلب (رمز ${status})`,
  )
  finalError.status = status
  finalError.details = data
  finalError.isValidationError = status >= 400 && status < 500
  return finalError
}

function unwrapResponse(response) {
  const body = response.data
  if (body && typeof body === 'object' && !Array.isArray(body) && 'data' in body) return body.data
  return body
}

async function requestWithFallback(liveRequest, localHandler, transformLive = (d) => d) {
  try {
    const response = await liveRequest()
    const unwrapped = unwrapResponse(response)
    return { data: transformLive(unwrapped), isLiveApi: true }
  } catch (error) {
    if (!shouldUseLocalFallback(error)) throw toServerError(error)
    return { data: clone(localHandler()), isLiveApi: false }
  }
}

function cleanParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false),
  )
}

function normalizeState(raw = {}) {
  const extra = STATE_ENRICHMENT[raw.code] || {}
  const farmingLabel =
    FARMING_SYSTEM_AR[raw.farmingSystem] || raw.farmingSystem || extra.farmingSystemLabel || ''
  return {
    ...extra,
    ...raw,
    farmingSystemCode: raw.farmingSystem,
    farmingSystem: farmingLabel,
    capital: raw.capital || extra.capital || '',
    mainCrops: Array.isArray(raw.mainCrops) && raw.mainCrops.length ? raw.mainCrops : extra.mainCrops || [],
    center: raw.center || extra.center || [14.2, 34.3],
  }
}

function normalizePrice(raw = {}) {
  const updatedStr = typeof raw.updatedAt === 'string' ? raw.updatedAt.slice(0, 10) : ''
  return {
    ...raw,
    updatedAt: updatedStr || raw.updatedAt,
  }
}

function normalizeListing(raw = {}) {
  const pricePerUnit = Number(raw.pricePerUnit ?? raw.askingPrice ?? 0)
  return {
    ...raw,
    pricePerUnit,
    askingPrice: Number(raw.askingPrice ?? pricePerUnit),
    qualityGrade: raw.qualityGrade || 'A',
    offersCount: raw._count?.offers ?? raw.offersCount ?? 0,
  }
}

function normalizeOffer(raw = {}) {
  const quantity = Number(raw.quantity ?? raw.requestedQty ?? 0)
  return {
    ...raw,
    quantity,
    requestedQty: Number(raw.requestedQty ?? quantity),
    listing: raw.listing ? normalizeListing(raw.listing) : undefined,
  }
}

export function normalizeGuide(raw = {}) {
  const season = raw.season || raw.seasonType || ''
  const calendar =
    raw.calendar ||
    (raw.plantingWindow && raw.harvestWindow
      ? `الزراعة: ${raw.plantingWindow} ➔ الحصاد: ${raw.harvestWindow}`
      : '')
  const irrigation = raw.irrigation || raw.irrigationSchedule || ''
  const nutrition = raw.nutrition || raw.nutritionTips || ''
  const pests =
    raw.pests ||
    (raw.commonPests && raw.preventionSteps
      ? `${raw.commonPests} — الوقاية: ${raw.preventionSteps}`
      : raw.commonPests || raw.preventionSteps || '')
  const soilType = raw.soilType || ''
  const soil = raw.soil || raw.soilManagementTips || ''
  const title = raw.title || `دليل زراعة وحصاد ${raw.cropName || ''}`.trim()
  const summary =
    raw.summary ||
    (raw.plantingWindow && raw.harvestWindow
      ? `مواعيد الزراعة: ${raw.plantingWindow} | الحصاد: ${raw.harvestWindow}`
      : irrigation)
  const tips =
    Array.isArray(raw.tips) && raw.tips.length
      ? raw.tips
      : [
        raw.irrigationSchedule,
        raw.nutritionTips,
        raw.soilManagementTips,
        raw.commonPests,
        raw.preventionSteps,
      ].filter(Boolean)

  return {
    ...raw,
    season,
    title,
    summary,
    calendar,
    irrigation,
    nutrition,
    pests,
    soilType,
    soil,
    tips,
  }
}

function validateListingPayload(payload = {}) {
  const cropName = String(payload.cropName ?? '').trim()
  const unit = CROP_UNITS[cropName] || String(payload.unit ?? '').trim()
  if (!unit) throw createValidationError('المحصول دا ما موجود في قائمة المحاصيل المعتمدة.')
  if (!VALID_STATE_CODES.includes(payload.stateCode)) {
    throw createValidationError('اختار ولاية صحيحة (القضارف أو الجزيرة).')
  }
  const locality = String(payload.locality ?? '').trim()
  const farmerName = String(payload.farmerName ?? '').trim()
  const farmerPhone = String(payload.farmerPhone ?? '').trim()
  if (locality.length < 2) throw createValidationError('اكتب اسم المحلية (حرفين على الأقل).')
  if (farmerName.length < 3) throw createValidationError('اكتب اسم المزارع كامل.')
  if (farmerPhone.length < 9) throw createValidationError('اكتب رقم تلفون صحيح (9 أرقام على الأقل).')
  const quantity = Math.round(Number(payload.quantity))
  const pricePerUnit = Math.round(Number(payload.pricePerUnit ?? payload.askingPrice))
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createValidationError('الكمية لازم تكون رقم أكبر من صفر.')
  }
  if (!Number.isFinite(pricePerUnit) || pricePerUnit <= 0) {
    throw createValidationError('السعر لازم يكون رقم أكبر من صفر.')
  }
  const harvestDate = String(payload.harvestDate ?? '').trim()
  const notes = String(payload.notes ?? '').trim()
  return {
    stateCode: payload.stateCode,
    locality,
    farmerName,
    farmerPhone,
    cropName,
    unit,
    qualityGrade: payload.qualityGrade || 'A',
    quantity,
    pricePerUnit,
    askingPrice: pricePerUnit,
    harvestDate,
    isPerishableUrgent: Boolean(payload.isPerishableUrgent),
    ...(notes ? { notes } : {}),
  }
}

function validateOfferPayload(listingId, payload = {}) {
  if (!listingId) throw createValidationError('حدد المحصول أول عشان تقدّم عليهو عرض.')
  const buyerName = String(payload.buyerName ?? '').trim()
  const buyerPhone = String(payload.buyerPhone ?? '').trim()
  if (buyerName.length < 3) throw createValidationError('اكتب اسم التاجر أو المغلق (3 حروف على الأقل).')
  if (buyerPhone.length < 9) throw createValidationError('اكتب رقم تلفون صحيح للتاجر (9 أرقام على الأقل).')
  const offeredPrice = Math.round(Number(payload.offeredPrice))
  const quantity = Math.round(Number(payload.quantity ?? payload.requestedQty))
  if (!Number.isFinite(offeredPrice) || offeredPrice <= 0) {
    throw createValidationError('السعر المعروض لازم يكون رقم أكبر من صفر.')
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw createValidationError('الكمية المطلوبة لازم تكون أكبر من صفر.')
  }
  const message = String(payload.message ?? '').trim()
  return {
    buyerName,
    buyerPhone,
    offeredPrice,
    quantity,
    requestedQty: quantity,
    includesTransport: Boolean(payload.includesTransport),
    ...(message ? { message } : {}),
  }
}

export function getStates() {
  return requestWithFallback(
    () => apiClient.get('/states'),
    () => localStore.states.map(normalizeState),
    (rows) => (Array.isArray(rows) ? rows.map(normalizeState) : []),
  )
}

export function getPrices(stateCode) {
  return requestWithFallback(
    () => apiClient.get('/prices', { params: cleanParams({ state: stateCode }) }),
    () =>
      (stateCode ? localStore.prices.filter((p) => p.stateCode === stateCode) : localStore.prices).map(
        normalizePrice,
      ),
    (rows) => (Array.isArray(rows) ? rows.map(normalizePrice) : []),
  )
}

export function getListings(filters = {}) {
  const queryParams = cleanParams({
    state: filters.stateCode || filters.state,
    crop: filters.cropName || filters.crop,
    locality: filters.locality,
    urgent: filters.urgentOnly || filters.urgent,
    status: filters.status || 'ALL',
    limit: filters.limit || 100,
  })

  return requestWithFallback(
    () => apiClient.get('/listings', { params: queryParams }),
    () =>
      localStore.listings
        .filter((l) => !filters.stateCode || l.stateCode === filters.stateCode)
        .filter((l) => !filters.cropName || l.cropName === filters.cropName)
        .filter((l) => !filters.status || filters.status === 'ALL' || l.status === filters.status)
        .filter((l) => !filters.urgentOnly || l.isPerishableUrgent)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(normalizeListing),
    (raw) => {
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.listings) ? raw.listings : []
      return list.map(normalizeListing)
    },
  )
}

export async function createListing(payload) {
  const validPayload = validateListingPayload(payload)
  const serverBody = {
    stateCode: validPayload.stateCode,
    locality: validPayload.locality,
    farmerName: validPayload.farmerName,
    farmerPhone: validPayload.farmerPhone,
    cropName: validPayload.cropName,
    quantity: validPayload.quantity,
    unit: validPayload.unit,
    askingPrice: validPayload.askingPrice,
    qualityGrade: validPayload.qualityGrade,
    isPerishableUrgent: validPayload.isPerishableUrgent,
    harvestDate: validPayload.harvestDate,
    ...(validPayload.notes ? { notes: validPayload.notes } : {}),
  }

  return requestWithFallback(
    () => apiClient.post('/listings', serverBody),
    () => {
      const listing = normalizeListing({
        ...validPayload,
        id: createLocalId('lst'),
        status: 'AVAILABLE',
        createdAt: new Date().toISOString(),
        isDemoData: true,
      })
      localStore.listings.unshift(listing)
      return listing
    },
    normalizeListing,
  )
}

export async function createOffer(listingId, payload) {
  const validPayload = validateOfferPayload(listingId, payload)
  const serverBody = {
    buyerName: validPayload.buyerName,
    buyerPhone: validPayload.buyerPhone,
    offeredPrice: validPayload.offeredPrice,
    requestedQty: validPayload.requestedQty,
    includesTransport: validPayload.includesTransport,
  }

  return requestWithFallback(
    () => apiClient.post(`/listings/${encodeURIComponent(listingId)}/offers`, serverBody),
    () => {
      const listing = localStore.listings.find((l) => l.id === listingId)
      if (!listing) throw createValidationError('المحصول دا ما موجود.', 404)
      if (listing.status !== 'AVAILABLE') {
        throw createValidationError('المحصول دا اتباع خلاص وما بيستقبل عروض جديدة.', 409)
      }
      if (validPayload.quantity > listing.quantity) {
        throw createValidationError(
          `الكمية المطلوبة أكبر من الموجود (${listing.quantity} ${listing.unit}).`,
        )
      }
      const offer = normalizeOffer({
        ...validPayload,
        id: createLocalId('off'),
        listingId,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        isDemoData: true,
      })
      localStore.offers.unshift(offer)
      return offer
    },
    normalizeOffer,
  )
}

export function getOffers() {
  return requestWithFallback(
    () => apiClient.get('/offers'),
    () =>
      [...localStore.offers]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .map(normalizeOffer),
    (rows) => (Array.isArray(rows) ? rows.map(normalizeOffer) : []),
  )
}

export async function updateOfferStatus(offerId, status) {
  if (!OFFER_STATUSES.includes(status)) {
    throw createValidationError('حالة العرض ما صحيحة.')
  }
  return requestWithFallback(
    () => apiClient.patch(`/offers/${encodeURIComponent(offerId)}`, { status }),
    () => {
      const offer = localStore.offers.find((o) => o.id === offerId)
      if (!offer) throw createValidationError('عرض الشرا ما موجود.', 404)
      if (offer.status !== 'PENDING') {
        throw createValidationError('العرض دا اتعالج من قبل.', 409)
      }
      const listing = localStore.listings.find((l) => l.id === offer.listingId)
      if (!listing) throw createValidationError('المحصول المرتبط بالعرض ما موجود.', 404)

      if (status === 'REJECTED') {
        offer.status = 'REJECTED'
        offer.updatedAt = new Date().toISOString()
        return { offer: normalizeOffer(offer), listing: normalizeListing(listing), rejectedOfferIds: [] }
      }

      if (listing.status !== 'AVAILABLE') {
        throw createValidationError('المحصول دا اتباع خلاص لعرض تاني.', 409)
      }

      const now = new Date().toISOString()
      const siblings = localStore.offers.filter(
        (o) => o.listingId === listing.id && o.id !== offer.id && o.status === 'PENDING',
      )
      offer.status = 'ACCEPTED'
      offer.updatedAt = now
      listing.status = 'SOLD'
      listing.soldAt = now
      listing.acceptedOfferId = offer.id
      siblings.forEach((o) => {
        o.status = 'REJECTED'
        o.updatedAt = now
      })
      return {
        offer: normalizeOffer(offer),
        listing: normalizeListing(listing),
        rejectedOfferIds: siblings.map((o) => o.id),
      }
    },
    (updated) => ({
      offer: normalizeOffer(updated),
      listing: updated?.listing ? normalizeListing(updated.listing) : undefined,
    }),
  )
}

export function getGuides(stateCode) {
  return requestWithFallback(
    () => apiClient.get('/guides', { params: cleanParams({ state: stateCode }) }),
    () =>
      (stateCode ? localStore.guides.filter((g) => g.stateCode === stateCode) : localStore.guides).map(
        normalizeGuide,
      ),
    (rows) => (Array.isArray(rows) ? rows.map(normalizeGuide) : []),
  )
}

export async function registerAccount(payload) {
  try {
    const cleanBody = cleanParams({
      name: String(payload.name ?? '').trim(),
      phone: String(payload.phone ?? '').trim(),
      password: String(payload.password ?? ''),
      role: payload.role || 'FARMER',
      stateCode: payload.stateCode || undefined,
      locality: payload.locality ? String(payload.locality).trim() : undefined,
    })
    const response = await apiClient.post('/auth/register', cleanBody)
    return unwrapResponse(response)
  } catch (error) {
    throw toServerError(error)
  }
}

export async function loginAccount(payload) {
  try {
    const response = await apiClient.post('/auth/login', {
      phone: String(payload.phone ?? '').trim(),
      password: String(payload.password ?? ''),
    })
    return unwrapResponse(response)
  } catch (error) {
    throw toServerError(error)
  }
}

export async function logoutAccount() {
  try {
    await apiClient.post('/auth/logout')
  } catch {
    return
  }
}

export async function fetchCurrentUser() {
  try {
    const response = await apiClient.get('/auth/me')
    const data = unwrapResponse(response)
    const user = data?.user ?? data
    return user && typeof user === 'object' && user.id ? user : null
  } catch {
    return null
  }
}
