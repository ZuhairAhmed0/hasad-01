import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  BookOpen,
  Bug,
  Calendar,
  CalendarDays,
  Database,
  Droplets,
  Info,
  Layers,
  MapPin,
  MapPinned,
  Minus,
  Sprout,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { getGuides, getPrices, getStates } from '../api'
import { CURRENCY_LABEL, DEMO_DATE, getCropImage } from '../data/mockData'
import {
  MAP_CENTER,
  MAP_ZOOM,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  STATE_CODES,
  STATE_FALLBACK_NAMES,
  buildGuidePopupHtml,
  escapeHtml,
  formatNumber,
  getGuideLocation,
  getLocalityFeatureStyle,
  getStateFeatureStyle,
  loadOfficialGeoLayers,
  loadSoilProfiles,
} from '../utils/mapGeo'

const ICON_PROPS = { size: 16, strokeWidth: 1.75 }

const TREND_META = {
  UP: { label: 'طالع', Icon: TrendingUp, className: 'text-[#1A3C34] bg-[#E8EFEC] border-[#C9D8D2]' },
  STABLE: { label: 'ثابت', Icon: Minus, className: 'text-[#57534E] bg-[#F3F1EC] border-[#DCD7CC]' },
  DOWN: { label: 'نازل', Icon: TrendingDown, className: 'text-[#B45309] bg-[#FBF3E8] border-[#EBD5B8]' },
}

export default function MapPrices({
  selectedState: controlledState,
  onStateChange,
  guides: externalGuides,
  onOpenGuidesTab,
}) {
  const [internalState, setInternalState] = useState('gedaref')
  const selectedState = controlledState ?? internalState

  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const statesLayerRef = useRef(null)
  const soilOverlayRef = useRef(null)
  const localitiesLayerRef = useRef(null)
  const guidesLayerRef = useRef(null)
  const guideMarkersByIdRef = useRef({})
  const allBoundsRef = useRef(null)
  const stateBoundsByCodeRef = useRef({})
  const selectedStateRef = useRef(selectedState)
  const activeLocalityRef = useRef(null)
  const selectHandlerRef = useRef(null)

  const [boundaryMode, setBoundaryMode] = useState('loading')
  const [allLocalities, setAllLocalities] = useState([])
  const [soilData, setSoilData] = useState(null)
  const [showSoilLayer, setShowSoilLayer] = useState(false)
  const [showLocalities, setShowLocalities] = useState(true)
  const [showGuidePins, setShowGuidePins] = useState(true)
  const [activeLocality, setActiveLocality] = useState(null)
  const [focusedGuideId, setFocusedGuideId] = useState(null)

  const [statesResult, setStatesResult] = useState({ data: [], isLiveApi: null })
  const [fallbackGuides, setFallbackGuides] = useState([])
  const [pricesResult, setPricesResult] = useState({
    stateCode: null,
    data: [],
    isLiveApi: null,
    error: null,
  })

  const guidesList = useMemo(
    () => (Array.isArray(externalGuides) && externalGuides.length ? externalGuides : fallbackGuides),
    [externalGuides, fallbackGuides],
  )

  const handleSelectState = (code, shouldZoom = false) => {
    if (controlledState === undefined) setInternalState(code)
    onStateChange?.(code)
    setActiveLocality(null)
    if (shouldZoom && mapInstanceRef.current && stateBoundsByCodeRef.current[code]) {
      mapInstanceRef.current.flyToBounds(stateBoundsByCodeRef.current[code], {
        padding: [24, 24],
        maxZoom: 9,
        duration: 0.65,
      })
    }
  }

  const handleResetMapBounds = () => {
    setActiveLocality(null)
    if (mapInstanceRef.current && allBoundsRef.current?.isValid()) {
      mapInstanceRef.current.flyToBounds(allBoundsRef.current, {
        padding: [20, 20],
        duration: 0.6,
      })
    }
  }

  const handleFocusGuideOnMap = (guide) => {
    setFocusedGuideId(guide.id)
    if (guide.stateCode !== selectedState) {
      handleSelectState(guide.stateCode, false)
    }
    const marker = guideMarkersByIdRef.current[guide.id]
    const map = mapInstanceRef.current
    if (marker && map) {
      map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 8), { duration: 0.55 })
      marker.openPopup()
    }
  }

  useEffect(() => {
    selectHandlerRef.current = handleSelectState
  })

  useEffect(() => {
    const container = mapContainerRef.current
    if (!container) return undefined

    const map = L.map(container, {
      center: MAP_CENTER,
      zoom: MAP_ZOOM,
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: true,
    })
    L.control.zoom({ position: 'topleft' }).addTo(map)
    L.tileLayer(OSM_TILE_URL, {
      attribution: OSM_ATTRIBUTION,
      maxZoom: 15,
    }).addTo(map)

    localitiesLayerRef.current = L.layerGroup().addTo(map)
    guidesLayerRef.current = L.layerGroup().addTo(map)
    mapInstanceRef.current = map

    let active = true

    Promise.all([loadOfficialGeoLayers(), loadSoilProfiles()])
      .then(([{ statesGeoJson, localities, usedApproximate }, soilRes]) => {
        if (!active) return

        const stateBoundsMap = {}
        const layer = L.geoJSON(statesGeoJson, {
          style: (feature) => getStateFeatureStyle(feature, selectedStateRef.current),
          onEachFeature: (feature, featureLayer) => {
            const { stateCode, nameAr, areaSqKm } = feature.properties
            if (featureLayer.getBounds) {
              stateBoundsMap[stateCode] = featureLayer.getBounds()
            }
            const stateSoil = soilRes?.states?.[stateCode]
            const label = stateSoil
              ? `${nameAr} (${formatNumber(areaSqKm)} كم²) — الواطة: ${stateSoil.summaryAr}`
              : areaSqKm
                ? `${nameAr} (${formatNumber(areaSqKm)} كم²)`
                : nameAr
            featureLayer.bindTooltip(label, {
              sticky: true,
              direction: 'top',
              className: 'hasad-tooltip',
            })
            featureLayer.on({
              click: () => selectHandlerRef.current?.(stateCode, true),
              mouseover: (e) => e.target.setStyle(getStateFeatureStyle(feature, selectedStateRef.current, true)),
              mouseout: (e) => e.target.setStyle(getStateFeatureStyle(feature, selectedStateRef.current)),
            })
          },
        }).addTo(map)

        statesLayerRef.current = layer
        stateBoundsByCodeRef.current = stateBoundsMap
        const bounds = layer.getBounds()
        if (bounds.isValid()) {
          allBoundsRef.current = bounds
          map.fitBounds(bounds, { padding: [20, 20] })
        }

        setAllLocalities(localities)
        if (soilRes) setSoilData(soilRes)
        setBoundaryMode(usedApproximate ? 'approximate' : 'official')
      })
      .catch(() => {
        if (active) setBoundaryMode('error')
      })

    return () => {
      active = false
      statesLayerRef.current = null
      soilOverlayRef.current = null
      localitiesLayerRef.current = null
      guidesLayerRef.current = null
      guideMarkersByIdRef.current = {}
      map.remove()
      mapInstanceRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!map) return

    if (soilOverlayRef.current) {
      map.removeLayer(soilOverlayRef.current)
      soilOverlayRef.current = null
    }

    if (showSoilLayer && soilData?.overlay?.bounds && soilData?.overlay?.url) {
      const overlayUrl = `${import.meta.env.BASE_URL}${soilData.overlay.url}`
      soilOverlayRef.current = L.imageOverlay(overlayUrl, soilData.overlay.bounds, {
        opacity: 0.62,
        interactive: false,
      }).addTo(map)
    }
  }, [showSoilLayer, soilData])

  useEffect(() => {
    selectedStateRef.current = selectedState
    const layer = statesLayerRef.current
    if (!layer) return
    layer.setStyle((feature) => {
      const base = getStateFeatureStyle(feature, selectedState)
      return showSoilLayer ? { ...base, fillOpacity: 0.04 } : base
    })
  }, [selectedState, boundaryMode, showSoilLayer])

  useEffect(() => {
    activeLocalityRef.current = activeLocality
    const group = localitiesLayerRef.current
    if (!group) return
    group.clearLayers()

    if (!showLocalities || allLocalities.length === 0) return

    const visibleLocalities = allLocalities.filter(
      (f) => f.properties.stateCode === selectedState,
    )

    if (visibleLocalities.length === 0) return

    const geoLayer = L.geoJSON(
      { type: 'FeatureCollection', features: visibleLocalities },
      {
        style: (feature) =>
          getLocalityFeatureStyle(feature, activeLocality?.pcode ?? null),
        onEachFeature: (feature, featureLayer) => {
          const { localityNameAr, areaSqKm, stateCode, pcode } = feature.properties
          const locSoil = soilData?.localities?.[pcode]
          const soilLine = locSoil
            ? `<br/><span style="color:#5C3D2E;">الواطة: ${escapeHtml(locSoil.summaryAr)}</span>`
            : ''
          const tooltipHtml = `<strong>محلية ${escapeHtml(localityNameAr)}</strong>${areaSqKm ? ` — ${formatNumber(areaSqKm)} كم²` : ''
            }${soilLine}`
          featureLayer.bindTooltip(tooltipHtml, {
            sticky: true,
            direction: 'top',
            className: 'hasad-tooltip',
          })
          featureLayer.on({
            click: (e) => {
              L.DomEvent.stopPropagation(e)
              setActiveLocality({ pcode, nameAr: localityNameAr, areaSqKm, stateCode })
              if (stateCode !== selectedStateRef.current) {
                selectHandlerRef.current?.(stateCode, false)
              }
            },
            mouseover: (e) =>
              e.target.setStyle(
                getLocalityFeatureStyle(feature, activeLocalityRef.current?.pcode ?? null, true),
              ),
            mouseout: (e) =>
              e.target.setStyle(
                getLocalityFeatureStyle(feature, activeLocalityRef.current?.pcode ?? null, false),
              ),
          })
        },
      },
    )

    group.addLayer(geoLayer)
  }, [allLocalities, selectedState, showLocalities, activeLocality, soilData])

  useEffect(() => {
    const group = guidesLayerRef.current
    if (!group) return
    group.clearLayers()
    guideMarkersByIdRef.current = {}

    if (!showGuidePins || guidesList.length === 0) return

    guidesList.forEach((guide, index) => {
      const { coords, localityAr } = getGuideLocation(guide, index)
      const isSelectedState = guide.stateCode === selectedState
      const isFocused = guide.id === focusedGuideId

      const icon = L.divIcon({
        className: '',
        html: `<div class="hasad-guide-pin ${isFocused ? 'is-active' : ''}" style="${isSelectedState ? '' : 'opacity:0.78;'
          }"><span class="hasad-guide-pin-dot"></span><span>${escapeHtml(guide.cropName)}</span></div>`,
        iconSize: null,
        iconAnchor: [45, 14],
        popupAnchor: [0, -14],
      })

      const marker = L.marker(coords, { icon })
      marker.bindPopup(buildGuidePopupHtml(guide, localityAr), {
        className: 'hasad-popup',
        maxWidth: 310,
      })

      marker.on('click', () => {
        setFocusedGuideId(guide.id)
        if (guide.stateCode !== selectedStateRef.current) {
          selectHandlerRef.current?.(guide.stateCode, false)
        }
      })

      group.addLayer(marker)
      guideMarkersByIdRef.current[guide.id] = marker
    })
  }, [guidesList, selectedState, showGuidePins, focusedGuideId])

  useEffect(() => {
    let active = true
    getStates()
      .then((result) => active && setStatesResult(result))
      .catch(() => active && setStatesResult({ data: [], isLiveApi: null }))

    if (!Array.isArray(externalGuides) || externalGuides.length === 0) {
      getGuides()
        .then((res) => active && setFallbackGuides(res.data ?? []))
        .catch(() => { })
    }

    return () => {
      active = false
    }
  }, [externalGuides])

  useEffect(() => {
    let active = true
    getPrices(selectedState)
      .then((result) => {
        if (active) {
          setPricesResult({
            stateCode: selectedState,
            data: result.data ?? [],
            isLiveApi: result.isLiveApi,
            error: null,
          })
        }
      })
      .catch((error) => {
        if (active) {
          setPricesResult({ stateCode: selectedState, data: [], isLiveApi: null, error: error.message })
        }
      })
    return () => {
      active = false
    }
  }, [selectedState])

  const isLoadingPrices = pricesResult.stateCode !== selectedState

  const priceRows = useMemo(() => {
    if (isLoadingPrices || !Array.isArray(pricesResult.data)) return []
    return pricesResult.data
      .filter((row) => row.stateCode === selectedState)
      .sort((a, b) => a.cropName.localeCompare(b.cropName, 'ar'))
  }, [pricesResult, selectedState, isLoadingPrices])

  const stateGuides = useMemo(
    () => guidesList.filter((guide) => guide.stateCode === selectedState),
    [guidesList, selectedState],
  )

  const stateLocalitiesCount = useMemo(
    () => allLocalities.filter((f) => f.properties.stateCode === selectedState).length,
    [allLocalities, selectedState],
  )

  const stateInfo = useMemo(
    () => statesResult.data.find((s) => s.code === selectedState) ?? null,
    [statesResult, selectedState],
  )

  const stateTabs = statesResult.data.length
    ? statesResult.data
    : STATE_CODES.map((code) => ({ code, nameAr: STATE_FALLBACK_NAMES[code] }))

  return (
    <section aria-labelledby="map-prices-title" className="w-full space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DCD7CC] pb-5">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[#B45309]">
            <span className="font-mono tabular-nums">01</span> — بورصة المحاصيل والخريطة
          </p>
          <h2 id="map-prices-title" className="mt-1 text-2xl font-semibold text-[#1C1917]">
            خريطة الولايات وأسعار السوق اليوم
          </h2>
          <p className="mt-1 text-sm text-[#57534E]">
            اضغط على الولاية في الخريطة عشان تعاين أسعار السوق ومناطق المحاصيل وطبيعة الواطة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label="اختيار الولاية"
            className="inline-flex flex-wrap rounded-md border border-[#DCD7CC] bg-white p-0.5"
          >
            {stateTabs.map((state) => {
              const isActive = state.code === selectedState
              return (
                <button
                  key={state.code}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelectState(state.code, true)}
                  className={`rounded px-4 py-1.5 text-sm font-medium transition-colors ${isActive ? 'bg-[#1A3C34] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                >
                  {state.nameAr}
                </button>
              )
            })}
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        <article className="overflow-hidden rounded-lg border border-[#DCD7CC] bg-white lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCD7CC] px-4 py-3">
            <div className="flex items-center gap-2 text-[#1C1917]">
              <MapPinned {...ICON_PROPS} className="text-[#1A3C34]" />
              <h3 className="text-sm font-semibold">{stateInfo?.nameAr ?? STATE_FALLBACK_NAMES[selectedState]}</h3>
            </div>
            <div className="flex items-center gap-1.5">
              {boundaryMode === 'official' && (
                <span className="rounded-md border border-[#C9D8D2] bg-[#E8EFEC] px-2 py-0.5 text-[11px] font-medium text-[#1A3C34]">
                  حدود رسمية
                </span>
              )}
              {stateInfo && (
                <span className="rounded-md border border-[#DCD7CC] px-2 py-0.5 text-xs text-[#57534E]">
                  {stateInfo.farmingSystem}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE5] bg-[#FAF9F6] px-3.5 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                aria-pressed={showSoilLayer}
                onClick={() => setShowSoilLayer((v) => !v)}
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors ${showSoilLayer
                    ? 'border-[#5C3D2E] bg-[#5C3D2E] text-white'
                    : 'border-[#DCD7CC] bg-white text-[#57534E] hover:text-[#1C1917]'
                  }`}
              >
                <Sprout size={12} strokeWidth={1.75} />
                <span>الواطة / التربة</span>
              </button>

              <button
                type="button"
                aria-pressed={showLocalities}
                onClick={() => setShowLocalities((v) => !v)}
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors ${showLocalities
                    ? 'border-[#1A3C34] bg-[#1A3C34] text-white'
                    : 'border-[#DCD7CC] bg-white text-[#57534E] hover:text-[#1C1917]'
                  }`}
              >
                <Layers size={12} strokeWidth={1.75} />
                <span>المحليات ({stateLocalitiesCount})</span>
              </button>

              <button
                type="button"
                aria-pressed={showGuidePins}
                onClick={() => setShowGuidePins((v) => !v)}
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors ${showGuidePins
                    ? 'border-[#B45309] bg-[#B45309] text-white'
                    : 'border-[#DCD7CC] bg-white text-[#57534E] hover:text-[#1C1917]'
                  }`}
              >
                <BookOpen size={12} strokeWidth={1.75} />
                <span>المحاصيل ({guidesList.length})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetMapBounds}
              className="rounded border border-[#DCD7CC] bg-white px-2 py-1 text-[11px] font-medium text-[#57534E] hover:border-[#1A3C34] hover:text-[#1C1917]"
            >
              عرض الولايتين
            </button>
          </div>

          <div className="relative isolate">
            <div
              ref={mapContainerRef}
              dir="ltr"
              className="h-[390px] w-full lg:h-[430px]"
              role="application"
              aria-label="خريطة ولايتي القضارف والجزيرة والمحليات والمرشد الزراعي"
            />

            {boundaryMode === 'loading' && (
              <div className="pointer-events-none absolute inset-0 z-[1000] flex items-center justify-center bg-[#F7F5F0]/70 text-sm text-[#57534E]">
                جاري تحميل الخريطة…
              </div>
            )}

            {showSoilLayer && soilData?.legend?.length > 0 && (
              <div className="absolute bottom-3 left-3 z-[1000] max-w-[92%] rounded-md border border-[#DCD7CC] bg-white/95 px-2.5 py-1.5 text-[10.5px] text-[#1C1917] shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  {soilData.legend.map((item) => (
                    <span key={item.code} className="inline-flex items-center gap-1">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-xs border border-black/15"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>{item.nameAr}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {activeLocality && (
              <div className="absolute top-3 right-3 z-[1000] max-w-[85%] rounded-md border border-[#C9D8D2] bg-white/95 px-2.5 py-1.5 text-xs text-[#1C1917] shadow-sm">
                <div className="flex items-center gap-1.5">
                  <MapPin size={13} strokeWidth={1.75} className="text-[#B45309]" />
                  <span>
                    محلية <strong>{activeLocality.nameAr}</strong>
                    {activeLocality.areaSqKm ? ` (${formatNumber(activeLocality.areaSqKm)} كم²)` : ''}
                  </span>
                </div>
                {soilData?.localities?.[activeLocality.pcode] && (
                  <p className="mt-0.5 text-[11px] text-[#5C3D2E]">
                    الواطة: {soilData.localities[activeLocality.pcode].summaryAr}
                  </p>
                )}
              </div>
            )}

            {boundaryMode === 'approximate' && (
              <div className="absolute bottom-3 right-3 z-[1000] flex max-w-[85%] items-start gap-1.5 rounded-md border border-[#EBD5B8] bg-[#FBF3E8] px-2.5 py-1.5 text-[11px] leading-5 text-[#8A4207]">
                <Layers {...ICON_PROPS} size={14} className="mt-0.5 shrink-0" />
                <span>حدود تقريبية مؤقتة</span>
              </div>
            )}

            {boundaryMode === 'error' && (
              <div className="absolute bottom-3 right-3 z-[1000] rounded-md border border-[#DCD7CC] bg-white px-2.5 py-1.5 text-[11px] text-[#57534E]">
                ما قدرنا نحمّل حدود الولايات.
              </div>
            )}
          </div>

          {stateInfo && (
            <dl className="grid grid-cols-2 border-t border-[#DCD7CC] text-xs">
              <div className="border-l border-[#DCD7CC] px-4 py-3">
                <dt className="text-[#57534E]">حاضرة الولاية</dt>
                <dd className="mt-0.5 font-medium text-[#1C1917]">{stateInfo.capital}</dd>
              </div>
              <div className="px-4 py-3">
                <dt className="text-[#57534E]">أهم المحاصيل</dt>
                <dd className="mt-0.5 font-medium text-[#1C1917]">{stateInfo.mainCrops?.join('، ')}</dd>
              </div>
            </dl>
          )}
        </article>

        <article className="flex flex-col rounded-lg border border-[#DCD7CC] bg-white lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCD7CC] px-4 py-3">
            <div className="flex items-center gap-2 text-[#1C1917]">
              <Database {...ICON_PROPS} className="text-[#1A3C34]" />
              <h3 className="text-sm font-semibold">أسعار السوق الاسترشادية</h3>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs text-[#57534E]">
              <CalendarDays {...ICON_PROPS} size={14} />
              تحديث يوم
              <span className="font-mono tabular-nums text-[#1C1917]">
                {priceRows[0]?.updatedAt || DEMO_DATE}
              </span>
            </span>
          </div>

          <div className="flex items-start gap-2 border-b border-[#EBD5B8] bg-[#FBF3E8] px-4 py-2.5 text-xs leading-5 text-[#8A4207]">
            <Info {...ICON_PROPS} size={14} className="mt-0.5 shrink-0" />
            <p>
              الأسعار دي <strong className="font-semibold">استرشادية من حركة الأسواق</strong> بال{CURRENCY_LABEL}{' '}
              عشان تعرف سعر يومك وتقارن بنفس الوحدة المعتمدة لكل محصول.
            </p>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-[#DCD7CC] text-xs text-[#57534E]">
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">المحصول</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">السوق</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">الوحدة</th>
                  <th scope="col" className="px-4 py-2.5 text-left font-medium">أقل سعر</th>
                  <th scope="col" className="px-4 py-2.5 text-left font-medium">أعلى سعر</th>
                  <th scope="col" className="px-4 py-2.5 text-left font-medium">المتوسط</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">حركة السوق</th>
                  <th scope="col" className="px-4 py-2.5 text-right font-medium">التاريخ</th>
                </tr>
              </thead>
              <tbody>
                {isLoadingPrices &&
                  [0, 1, 2].map((i) => (
                    <tr key={`skeleton-${i}`} className="border-b border-[#EFECE5]">
                      <td colSpan={8} className="px-4 py-3">
                        <div className="h-4 w-full rounded bg-[#F3F1EC]" />
                      </td>
                    </tr>
                  ))}

                {!isLoadingPrices && pricesResult.error && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-sm text-[#B45309]">
                      {pricesResult.error}
                    </td>
                  </tr>
                )}

                {!isLoadingPrices && !pricesResult.error && priceRows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-sm text-[#57534E]">
                      مافي أسعار مسجلة للولاية دي حالياً.
                    </td>
                  </tr>
                )}

                {priceRows.map((row) => {
                  const trend = TREND_META[row.trend] ?? TREND_META.STABLE
                  const TrendIcon = trend.Icon
                  return (
                    <tr key={row.id} className="border-b border-[#EFECE5] last:border-b-0 hover:bg-[#FAF9F6]">
                      <td className="px-4 py-2.5 font-medium text-[#1C1917]">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={getCropImage(row.cropName)}
                            alt={row.cropName}
                            loading="lazy"
                            className="h-9 w-9 shrink-0 rounded-md border border-[#EFECE5] bg-[#FAF9F6] p-1 object-contain"
                          />
                          <span>{row.cropName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-[#57534E]">{row.marketName}</td>
                      <td className="px-4 py-2.5 text-xs text-[#57534E]">{row.unit}</td>
                      <td className="px-4 py-2.5 text-left font-mono tabular-nums text-[#57534E]">
                        {formatNumber(row.minPrice)}
                      </td>
                      <td className="px-4 py-2.5 text-left font-mono tabular-nums text-[#57534E]">
                        {formatNumber(row.maxPrice)}
                      </td>
                      <td className="px-4 py-2.5 text-left font-mono font-semibold tabular-nums text-[#1A3C34]">
                        {formatNumber(row.avgPrice)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${trend.className}`}
                        >
                          <TrendIcon {...ICON_PROPS} size={14} />
                          {trend.label}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-[#57534E]">{row.updatedAt}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCD7CC] px-4 py-2.5 text-xs text-[#57534E]">
            <span>
              عدد المحاصيل: <span className="font-mono tabular-nums text-[#1C1917]">{priceRows.length}</span>
            </span>
            <span>الأسعار بال{CURRENCY_LABEL} لكل وحدة كيل معتمدة</span>
          </footer>
        </article>
      </div>

      <article className="overflow-hidden rounded-lg border border-[#DCD7CC] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCD7CC] bg-[#FAF9F6] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen {...ICON_PROPS} className="text-[#1A3C34]" />
            <div>
              <h3 className="text-sm font-semibold text-[#1C1917]">
                إرشادات الزراعة على الخريطة — {stateInfo?.nameAr ?? STATE_FALLBACK_NAMES[selectedState]}
              </h3>
              <p className="text-xs text-[#57534E]">
                اضغط على أي محصول تحت عشان تشوف منطقتو في الخريطة وتفتح إرشاداتو.
              </p>
            </div>
          </div>

          {onOpenGuidesTab && (
            <button
              type="button"
              onClick={onOpenGuidesTab}
              className="rounded-md border border-[#DCD7CC] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A3C34] hover:border-[#1A3C34]"
            >
              افتح المرشد الزراعي كامل
            </button>
          )}
        </div>

        {stateGuides.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-[#57534E]">
            جاري تجهيز البطاقات الإرشادية للولاية دي…
          </div>
        ) : (
          <div className="grid gap-4 p-5 md:grid-cols-2 lg:grid-cols-3">
            {stateGuides.map((guide, index) => {
              const hub = getGuideLocation(guide, index)
              const isFocused = focusedGuideId === guide.id
              return (
                <div
                  key={guide.id}
                  onClick={() => handleFocusGuideOnMap(guide)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleFocusGuideOnMap(guide)
                    }
                  }}
                  className={`cursor-pointer rounded-lg border p-4 transition-colors ${isFocused
                      ? 'border-[#B45309] bg-[#FBF3E8]/40'
                      : 'border-[#DCD7CC] bg-white hover:border-[#1A3C34]'
                    }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded border border-[#C9D8D2] bg-[#E8EFEC] px-2 py-0.5 text-[11px] font-semibold text-[#1A3C34]">
                        <MapPin size={11} strokeWidth={1.75} />
                        <span>{hub.localityAr}</span>
                      </span>
                      <h4 className="mt-2 text-base font-semibold text-[#1C1917]">{guide.cropName}</h4>
                      <span className="text-[11px] font-medium text-[#B45309]">{guide.season}</span>
                    </div>
                    <img
                      src={getCropImage(guide.cropName)}
                      alt={guide.cropName}
                      loading="lazy"
                      className="h-14 w-14 shrink-0 rounded-lg border border-[#EFECE5] bg-[#FAF9F6] p-1.5 object-contain"
                    />
                  </div>

                  {guide.soilType && (
                    <p className="mt-2.5 inline-flex items-center gap-1 rounded border border-[#DECFC2] bg-[#F5EFEA] px-2 py-0.5 text-[11px] font-medium text-[#5C3D2E]">
                      <Sprout size={11} strokeWidth={1.75} className="shrink-0" />
                      <span className="line-clamp-1">{guide.soilType}</span>
                    </p>
                  )}

                  <dl className="mt-3 space-y-2 text-xs leading-5">
                    <div className="flex items-start gap-1.5">
                      <Calendar size={13} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[#1A3C34]" />
                      <p className="text-[#1C1917]">{guide.calendar || guide.summary}</p>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <Droplets size={13} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[#1A3C34]" />
                      <p className="line-clamp-2 text-[#57534E]">{guide.irrigation}</p>
                    </div>
                    {(guide.soil || guide.soilManagementTips) && (
                      <div className="flex items-start gap-1.5">
                        <Sprout size={13} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[#5C3D2E]" />
                        <p className="line-clamp-2 text-[#5C3D2E]">{guide.soil || guide.soilManagementTips}</p>
                      </div>
                    )}
                    <div className="flex items-start gap-1.5">
                      <Bug size={13} strokeWidth={1.75} className="mt-0.5 shrink-0 text-[#B45309]" />
                      <p className="line-clamp-2 text-[#8A4207]">{guide.pests}</p>
                    </div>
                  </dl>
                </div>
              )
            })}
          </div>
        )}
      </article>
    </section>
  )
}
