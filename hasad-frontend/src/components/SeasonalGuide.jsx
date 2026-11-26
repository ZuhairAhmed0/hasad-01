import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  BookOpen,
  Bug,
  Calendar,
  Droplets,
  FlaskConical,
  Layers,
  MapPin,
  MapPinned,
  Search,
  ShieldExclamationPoint,
  Sprout,
} from 'lucide-react'
import { getCropImage } from '../data/mockData'
import {
  MAP_CENTER,
  MAP_ZOOM,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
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

const STATE_LABELS = {
  gedaref: 'القضارف — مطري',
  gezira: 'الجزيرة — مروي',
}

const CROP_GUIDE_SECTIONS = {
  'الذرة (فتريتة)': {
    calendar: 'الرمي: يوليو – نص أغسطس ➔ القطع: نوفمبر – ديسمبر',
    irrigation: 'شغّال على موية الخريف؛ افتح المجاري في واطة البادوبة التقيلة عشان الموية ما تركد.',
    nutrition: 'جهّز الأرض بدري بالدسك وأدي جرعة يوريا مع الإنبات وتقاوي تقاوم البودا.',
    pests: 'هموش الذرة، العنتد، الزرزور، والبودا؛ ازرع مع جيرانك في زمن واحد ونشّف الحبوب كويس قبال التخزين.',
    soilType: 'طينية ثقيلة متشققة — بادوبة (100% Cl في الفشقة ووسط القضارف)',
    soil: 'واطة البادوبة في الفشقة والقضارف بتمسك موية الخريف؛ احرث بالدسك بعد أول مطرة عشان تكسر القشرة وتقفل الشقوق.',
  },
  'السمسم الأبيض': {
    calendar: 'الرمي: يوليو ➔ القطع: أكتوبر قبال الكعكول يفتح',
    irrigation: 'محصول مطري بيستحمل العطش لكن حساس شديد لركود الموية حول الجذور في أول أسابيع.',
    nutrition: 'سوبر فوسفات خفيف قبال الزراعة مع كديب ونضافة الحشائش في أول شهر.',
    pests: 'الكوامة وذبابة السمسم والبق؛ اقطع بدري أول ما الورق التحت يصفر ووقّفو في «حِلّة» لحدي ما ينشف.',
    soilType: 'طينية ثقيلة في الفاو والقريشة (100% Cl) وطينية طميية في البطانة (31% ClLo)',
    soil: 'واطة الفاو طينية تقيلة؛ شق مجاري سطحية تصرّف الموية الزايدة طوالي عشان جذور السمسم ما تعفّن.',
  },
  'الفول المصري': {
    calendar: 'الزراعة: أواخر أكتوبر – نص نوفمبر ➔ الحصاد: فبراير – مارس',
    irrigation: 'بيحتاج 7 لـ 9 ريات خفيفة ومنتظمة كل 10 لـ 14 يوم بدون تغريق للحواشة.',
    nutrition: 'سوبر فوسفات مع الزراعة + رش «مثبّت النوارة» (بورون وكالسيوم) أول ما يزهّر عشان الزهر يمسك.',
    pests: 'العسلة (المنّ)، الذبابة البيضاء، ودودة القرون؛ فتّش الحواشة كل أسبوع ورش الصباح بدري.',
    soilType: 'طينية ثقيلة في مدني الكبرى وجنوب الجزيرة (100% Cl)',
    soil: 'طين الجزيرة بيمسك الموية؛ ازرع الفول فوق «سراب» عالية وصرّف الموية الزايدة خلال 24 ساعة لحماية الجذور.',
  },
  'القمح': {
    calendar: 'الزراعة: نوفمبر (أحسن وقت عشان يلحق البرد) ➔ الحصاد: مارس',
    irrigation: '6 لـ 8 ريات منتظمة، وأهمها رية التفريع بعد 21 يوم ورية طرد السنابل.',
    nutrition: 'سماد الداب مع الزراعة، وقسّم اليوريا على دفعتين في الرية التانية والرابعة.',
    pests: 'المنّ والصدأ والحشائش؛ ازرع تقاوي معتمدة زي إمام وبوهين والتزم بموعد نوفمبر.',
    soilType: 'طينية ثقيلة غالبة في المناقل (88% Cl، 9% SaClLo، 3% ClLo)',
    soil: 'واطة المناقل طينية تقيلة؛ نعّم مهد البذرة بالتزحيف الكويس وما تغرّق الحواشة في الرية الأولى عشان ما تعمل قشرة.',
  },
  'الطماطم': {
    calendar: 'الشتل: سبتمبر – نوفمبر ➔ اللقيط: ديسمبر – مارس كل 4 أيام',
    irrigation: 'موية منتظمة كل 5 لـ 7 أيام بدون عطش وفجأة تغريق عشان الثمر ما يتشقق.',
    nutrition: 'اهتم بالكالسيوم والبوتاسيوم ورش مثبّت النوارة لما النهار يكون حار.',
    pests: 'التوتا أبسلوتا والذبابة البيضاء؛ القُط بدري الصباح ونزّل المحصول طوالي كعرض مستعجل.',
    soilType: 'خليط طيني وطميي ورملية خفيفة في الحصاحيصا (63% Cl، 20% ClLo، 17% SaClLo)',
    soil: 'أراضي الجريرة والجيوب الرملية الطميية في الحصاحيصا والكاملين ممتازة للطماطم لجودة تهويتها وتصريفها.',
  },
}

export default function SeasonalGuide({ guides = [], isLoading = false }) {
  const [stateFilter, setStateFilter] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [boundaryMode, setBoundaryMode] = useState('loading')
  const [allLocalities, setAllLocalities] = useState([])
  const [soilData, setSoilData] = useState(null)
  const [showSoilLayer, setShowSoilLayer] = useState(true)
  const [showLocalities, setShowLocalities] = useState(true)
  const [showGuidePins, setShowGuidePins] = useState(true)
  const [activeLocality, setActiveLocality] = useState(null)
  const [focusedGuideId, setFocusedGuideId] = useState(null)

  const mapWrapperRef = useRef(null)
  const mapContainerRef = useRef(null)
  const mapInstanceRef = useRef(null)
  const statesLayerRef = useRef(null)
  const soilOverlayRef = useRef(null)
  const localitiesLayerRef = useRef(null)
  const guidesLayerRef = useRef(null)
  const guideMarkersByIdRef = useRef({})
  const cardRefs = useRef({})
  const allBoundsRef = useRef(null)
  const stateBoundsByCodeRef = useRef({})
  const stateFilterRef = useRef(stateFilter)
  const activeLocalityRef = useRef(activeLocality)
  const stateSelectHandlerRef = useRef(null)

  const filteredGuides = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return guides
      .filter((guide) => !stateFilter || guide.stateCode === stateFilter)
      .filter((guide) => {
        if (!query) return true
        const haystack = [
          guide.cropName,
          guide.title,
          guide.summary,
          guide.calendar,
          guide.irrigation,
          guide.nutrition,
          guide.pests,
          guide.soilType,
          guide.soil,
          ...(guide.tips || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return haystack.includes(query)
      })
  }, [guides, stateFilter, searchQuery])

  const visibleLocalitiesCount = useMemo(
    () =>
      allLocalities.filter((f) => !stateFilter || f.properties.stateCode === stateFilter).length,
    [allLocalities, stateFilter],
  )

  const activeLocalitySoil = activeLocality
    ? soilData?.localities?.[activeLocality.pcode] || null
    : null

  const handleSelectStateFilter = (code, shouldZoom = true) => {
    setStateFilter(code)
    setActiveLocality(null)
    const map = mapInstanceRef.current
    if (!shouldZoom || !map) return
    if (!code && allBoundsRef.current?.isValid()) {
      map.flyToBounds(allBoundsRef.current, { padding: [22, 22], duration: 0.6 })
    } else if (code && stateBoundsByCodeRef.current[code]) {
      map.flyToBounds(stateBoundsByCodeRef.current[code], {
        padding: [24, 24],
        maxZoom: 9,
        duration: 0.6,
      })
    }
  }

  const handleLocateGuideOnMap = (guide) => {
    setFocusedGuideId(guide.id)
    if (stateFilter && stateFilter !== guide.stateCode) {
      setStateFilter(guide.stateCode)
    }
    mapWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    const marker = guideMarkersByIdRef.current[guide.id]
    const map = mapInstanceRef.current
    if (marker && map) {
      map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 8), { duration: 0.55 })
      marker.openPopup()
    }
  }

  useEffect(() => {
    stateSelectHandlerRef.current = handleSelectStateFilter
  })

  useEffect(() => {
    const container = mapContainerRef.current
    if (!container) return undefined

    let active = true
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

    Promise.all([loadOfficialGeoLayers(), loadSoilProfiles()]).then(([geoRes, soilRes]) => {
      if (!active) return

      const { statesGeoJson, localities, usedApproximate } = geoRes
      const boundsMap = {}
      const layer = L.geoJSON(statesGeoJson, {
        style: (feature) => getStateFeatureStyle(feature, stateFilterRef.current),
        onEachFeature: (feature, featureLayer) => {
          const { stateCode, nameAr, areaSqKm } = feature.properties
          if (featureLayer.getBounds) {
            boundsMap[stateCode] = featureLayer.getBounds()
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
            click: () => stateSelectHandlerRef.current?.(stateCode, true),
            mouseover: (e) =>
              e.target.setStyle(getStateFeatureStyle(feature, stateFilterRef.current, true)),
            mouseout: (e) =>
              e.target.setStyle(getStateFeatureStyle(feature, stateFilterRef.current, false)),
          })
        },
      }).addTo(map)

      statesLayerRef.current = layer
      stateBoundsByCodeRef.current = boundsMap
      const bounds = layer.getBounds()
      if (bounds.isValid()) {
        allBoundsRef.current = bounds
        map.fitBounds(bounds, { padding: [22, 22] })
      }

      setAllLocalities(localities)
      if (soilRes) setSoilData(soilRes)
      setBoundaryMode(usedApproximate ? 'approximate' : 'official')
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
      const overlay = L.imageOverlay(overlayUrl, soilData.overlay.bounds, {
        opacity: 0.62,
        interactive: false,
      }).addTo(map)
      soilOverlayRef.current = overlay
    }
  }, [showSoilLayer, soilData])

  useEffect(() => {
    stateFilterRef.current = stateFilter
    const layer = statesLayerRef.current
    if (!layer) return
    layer.setStyle((feature) => {
      const base = getStateFeatureStyle(feature, stateFilter)
      return showSoilLayer ? { ...base, fillOpacity: 0.04 } : base
    })
  }, [stateFilter, boundaryMode, showSoilLayer])

  useEffect(() => {
    activeLocalityRef.current = activeLocality
    const group = localitiesLayerRef.current
    if (!group) return
    group.clearLayers()

    if (!showLocalities || allLocalities.length === 0) return

    const visible = allLocalities.filter(
      (f) => !stateFilter || f.properties.stateCode === stateFilter,
    )
    if (visible.length === 0) return

    const geoLayer = L.geoJSON(
      { type: 'FeatureCollection', features: visible },
      {
        style: (feature) => getLocalityFeatureStyle(feature, activeLocality?.pcode ?? null),
        onEachFeature: (feature, featureLayer) => {
          const { localityNameAr, areaSqKm, stateCode, pcode } = feature.properties
          const locSoil = soilData?.localities?.[pcode]
          const soilLine = locSoil
            ? `<br/><span style="color:#5C3D2E;">الواطة: ${escapeHtml(locSoil.summaryAr)}</span>`
            : ''
          const tooltipHtml = `<strong>محلية ${escapeHtml(localityNameAr)}</strong>${
            areaSqKm ? ` — ${formatNumber(areaSqKm)} كم²` : ''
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
  }, [allLocalities, stateFilter, showLocalities, activeLocality, soilData])

  useEffect(() => {
    const group = guidesLayerRef.current
    if (!group) return
    group.clearLayers()
    guideMarkersByIdRef.current = {}

    if (!showGuidePins || filteredGuides.length === 0) return

    filteredGuides.forEach((guide, index) => {
      const fallback = CROP_GUIDE_SECTIONS[guide.cropName] || {}
      const enrichedGuide = {
        ...guide,
        soilType: guide.soilType || fallback.soilType || '',
      }
      const { coords, localityAr } = getGuideLocation(enrichedGuide, index)
      const isFocused = guide.id === focusedGuideId

      const icon = L.divIcon({
        className: '',
        html: `<div class="hasad-guide-pin ${isFocused ? 'is-active' : ''}"><span class="hasad-guide-pin-dot"></span><span>${escapeHtml(guide.cropName)}</span></div>`,
        iconSize: null,
        iconAnchor: [45, 14],
        popupAnchor: [0, -14],
      })

      const marker = L.marker(coords, { icon })
      marker.bindPopup(buildGuidePopupHtml(enrichedGuide, localityAr), {
        className: 'hasad-popup',
        maxWidth: 310,
      })

      marker.on('click', () => {
        setFocusedGuideId(guide.id)
        const cardEl = cardRefs.current[guide.id]
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }
      })

      group.addLayer(marker)
      guideMarkersByIdRef.current[guide.id] = marker
    })
  }, [filteredGuides, showGuidePins, focusedGuideId])

  return (
    <section aria-labelledby="seasonal-guide-title" className="w-full">
      <header className="mb-5 border-b border-[#DCD7CC] pb-5">
        <p className="text-xs font-semibold tracking-wide text-[#B45309]">
          <span className="font-mono tabular-nums">03</span> — إرشادات الزراعة وطبيعة الواطة
        </p>
        <h2 id="seasonal-guide-title" className="mt-1 text-2xl font-semibold text-[#1C1917]">
          المرشد الزراعي وخريطة التربة
        </h2>
        <p className="mt-1 text-sm text-[#57534E]">
          دليل المزارع لمواعيد الزراعة والحصاد والريات وخدمة الواطة في مطري القضارف وحواشات الجزيرة.
        </p>
      </header>

      <div
        role="note"
        className="mb-6 flex items-start gap-2.5 rounded-lg border border-[#EBD5B8] bg-[#FBF3E8] px-4 py-3 text-xs leading-6 text-[#8A4207]"
      >
        <ShieldExclamationPoint size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" />
        <p>
          الإرشادات دي مبنية على مواسم الزراعة وخريطة التربة السطحية للولايتين؛ برضو راجع المرشد أو المهندس الزراعي في
          منطقتك عشان يحدد ليك جرعات السماد والدوا بدقة حسب حواشتك.
        </p>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#DCD7CC] bg-white p-3.5">
        <div
          role="group"
          aria-label="تصفية الإرشاد حسب الولاية"
          className="inline-flex flex-wrap rounded-md border border-[#DCD7CC] bg-[#F7F5F0] p-0.5"
        >
          {[
            { code: '', label: 'كل الولايات' },
            { code: 'gedaref', label: 'القضارف — مطري' },
            { code: 'gezira', label: 'الجزيرة — مروي' },
          ].map((tab) => {
            const isActive = stateFilter === tab.code
            return (
              <button
                key={tab.code || 'all'}
                type="button"
                onClick={() => handleSelectStateFilter(tab.code, true)}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive ? 'bg-[#1A3C34] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            strokeWidth={1.75}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#57534E]"
          />
          <input
            type="search"
            aria-label="فتّش باسم المحصول"
            placeholder="فتّش بالمحصول أو نوع الواطة (بادوبة، طينية...)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-md border border-[#DCD7CC] bg-white py-1.5 pr-9 pl-3 text-xs text-[#1C1917] focus:border-[#1A3C34] focus:outline-none"
          />
        </div>
      </div>

      <article
        ref={mapWrapperRef}
        className="mb-6 overflow-hidden rounded-lg border border-[#DCD7CC] bg-white"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCD7CC] px-4 py-3">
          <div className="flex items-center gap-2 text-[#1C1917]">
            <MapPinned size={16} strokeWidth={1.75} className="text-[#1A3C34]" />
            <div>
              <h3 className="text-sm font-semibold">
                خريطة مناطق المحاصيل وطبيعة الواطة{' '}
                {stateFilter ? `— ${STATE_FALLBACK_NAMES[stateFilter]}` : '— القضارف والجزيرة'}
              </h3>
              <p className="text-xs text-[#57534E]">
                مرّر المؤشر فوق أي محلية عشان تشوف نوع واطتها، أو اضغط على المحصول لفتح بطاقتو.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={showSoilLayer}
              onClick={() => setShowSoilLayer((v) => !v)}
              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                showSoilLayer
                  ? 'border-[#5C3D2E] bg-[#5C3D2E] text-white'
                  : 'border-[#DCD7CC] bg-white text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Sprout size={12} strokeWidth={1.75} />
              <span>طبقة التربة</span>
            </button>

            <button
              type="button"
              aria-pressed={showLocalities}
              onClick={() => setShowLocalities((v) => !v)}
              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                showLocalities
                  ? 'border-[#1A3C34] bg-[#1A3C34] text-white'
                  : 'border-[#DCD7CC] bg-white text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Layers size={12} strokeWidth={1.75} />
              <span>المحليات ({visibleLocalitiesCount})</span>
            </button>

            <button
              type="button"
              aria-pressed={showGuidePins}
              onClick={() => setShowGuidePins((v) => !v)}
              className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                showGuidePins
                  ? 'border-[#B45309] bg-[#B45309] text-white'
                  : 'border-[#DCD7CC] bg-white text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <BookOpen size={12} strokeWidth={1.75} />
              <span>علامات المحاصيل ({filteredGuides.length})</span>
            </button>

            {stateFilter && (
              <button
                type="button"
                onClick={() => handleSelectStateFilter('', true)}
                className="rounded border border-[#DCD7CC] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#1C1917] hover:border-[#1A3C34]"
              >
                عرض الولايتين
              </button>
            )}
          </div>
        </div>

        <div className="relative isolate">
          <div
            ref={mapContainerRef}
            dir="ltr"
            className="h-[370px] w-full lg:h-[430px]"
            role="application"
            aria-label="خريطة المرشد الزراعي وقوام التربة لولايتي القضارف والجزيرة"
          />

          {boundaryMode === 'loading' && (
            <div className="pointer-events-none absolute inset-0 z-[1000] flex items-center justify-center bg-[#F7F5F0]/70 text-sm text-[#57534E]">
              جاري تجهيز خريطة الولايات والتربة…
            </div>
          )}

          {showSoilLayer && soilData?.legend?.length > 0 && (
            <div className="absolute bottom-3 left-3 z-[1000] rounded-md border border-[#DCD7CC] bg-white/95 px-3 py-2 text-[11px] text-[#1C1917] shadow-sm">
              <p className="mb-1.5 font-semibold text-[#5C3D2E]">دليل ألوان الواطة / التربة السطحية</p>
              <div className="flex flex-wrap items-center gap-2.5">
                {soilData.legend.map((item) => (
                  <span key={item.code} className="inline-flex items-center gap-1.5">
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
            <div className="absolute top-3 right-3 z-[1000] max-w-xs rounded-md border border-[#C9D8D2] bg-white/95 px-3 py-2 text-xs text-[#1C1917] shadow-sm">
              <div className="flex items-center gap-1.5 font-semibold">
                <MapPin size={13} strokeWidth={1.75} className="text-[#B45309]" />
                <span>محلية {activeLocality.nameAr}</span>
                {activeLocality.areaSqKm ? (
                  <span className="font-mono text-[11px] font-normal text-[#57534E]">
                    ({formatNumber(activeLocality.areaSqKm)} كم²)
                  </span>
                ) : null}
              </div>
              {activeLocalitySoil && (
                <p className="mt-1 text-[11px] leading-5 text-[#5C3D2E]">
                  <strong>الواطة:</strong> {activeLocalitySoil.summaryAr}
                </p>
              )}
            </div>
          )}
        </div>
      </article>

      {isLoading && (
        <div className="space-y-4">
          {[0, 1].map((index) => (
            <div key={index} className="rounded-lg border border-[#DCD7CC] bg-white p-5">
              <div className="h-5 w-1/3 rounded bg-[#F3F1EC]" />
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <div className="h-24 rounded bg-[#F3F1EC]" />
                <div className="h-24 rounded bg-[#F3F1EC]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && filteredGuides.length === 0 && (
        <div className="rounded-lg border border-[#DCD7CC] bg-white px-6 py-12 text-center">
          <BookOpen size={28} strokeWidth={1.75} className="mx-auto text-[#57534E]" />
          <h3 className="mt-3 text-base font-semibold text-[#1C1917]">مافي بطاقات إرشادية مطابقة</h3>
          <p className="mt-1 text-sm text-[#57534E]">امسح نص البحث أو اختار «كل الولايات» عشان تشوف كل المحاصيل.</p>
          {(stateFilter || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                handleSelectStateFilter('', true)
                setSearchQuery('')
              }}
              className="mt-4 rounded-md border border-[#DCD7CC] bg-[#F7F5F0] px-4 py-2 text-xs font-medium text-[#1C1917] hover:bg-[#EFECE5]"
            >
              أظهر كل المحاصيل
            </button>
          )}
        </div>
      )}

      {!isLoading && filteredGuides.length > 0 && (
        <div className="space-y-6">
          {filteredGuides.map((guide, index) => {
            const fallback = CROP_GUIDE_SECTIONS[guide.cropName] || {}
            const hub = getGuideLocation(guide, index)
            const isFocused = focusedGuideId === guide.id
            const soilTypeLabel = guide.soilType || fallback.soilType || ''
            const soilTipsText = guide.soil || guide.soilManagementTips || fallback.soil || ''

            const sections = [
              {
                key: 'calendar',
                title: 'مواعيد الزراعة والحصاد',
                Icon: Calendar,
                text: guide.calendar || fallback.calendar || guide.summary,
              },
              {
                key: 'irrigation',
                title: 'الري والموية (الريات)',
                Icon: Droplets,
                text: guide.irrigation || fallback.irrigation || guide.tips?.[0] || guide.summary,
              },
              {
                key: 'nutrition',
                title: 'التسميد وخدمة المحصول',
                Icon: FlaskConical,
                text: guide.nutrition || fallback.nutrition || guide.tips?.[1] || guide.summary,
              },
              {
                key: 'pests',
                title: 'الآفات والوقاية منها',
                Icon: Bug,
                text: guide.pests || fallback.pests || guide.tips?.[2] || guide.summary,
              },
            ]

            return (
              <article
                key={guide.id}
                ref={(el) => {
                  if (el) cardRefs.current[guide.id] = el
                }}
                className={`overflow-hidden rounded-lg border bg-white transition-colors ${
                  isFocused ? 'border-[#B45309] ring-1 ring-[#B45309]/35' : 'border-[#DCD7CC]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DCD7CC] px-5 py-4">
                  <div className="flex items-start gap-4">
                    <img
                      src={getCropImage(guide.cropName)}
                      alt={guide.cropName}
                      loading="lazy"
                      className="h-20 w-20 shrink-0 rounded-lg border border-[#EFECE5] bg-[#FAF9F6] p-2 object-contain"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-md border border-[#C9D8D2] bg-[#E8EFEC] px-2 py-0.5 font-medium text-[#1A3C34]">
                          {STATE_LABELS[guide.stateCode] || guide.stateCode}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#DCD7CC] bg-[#FAF9F6] px-2 py-0.5 text-[#1C1917]">
                          <MapPin size={12} strokeWidth={1.75} className="text-[#B45309]" />
                          <span>{hub.localityAr}</span>
                        </span>
                        <span className="rounded-md border border-[#DCD7CC] bg-[#FAF9F6] px-2 py-0.5 text-[#57534E]">
                          {guide.season}
                        </span>
                        {soilTypeLabel && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#DECFC2] bg-[#F5EFEA] px-2 py-0.5 font-medium text-[#5C3D2E]">
                            <Sprout size={12} strokeWidth={1.75} />
                            <span>{soilTypeLabel}</span>
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-lg font-semibold text-[#1C1917]">
                        {guide.cropName} — {guide.title}
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-[#57534E]">{guide.summary}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleLocateGuideOnMap(guide)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#DCD7CC] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#1A3C34] hover:border-[#1A3C34] hover:bg-[#E8EFEC]"
                  >
                    <MapPinned size={14} strokeWidth={1.75} />
                    <span>شوف موقعو في الخريطة</span>
                  </button>
                </div>

                <div className="grid gap-px bg-[#DCD7CC] md:grid-cols-2">
                  {sections.map(({ key, title, Icon, text }) => (
                    <div key={key} className="bg-white p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#1A3C34]">
                        <Icon size={15} strokeWidth={1.75} />
                        <h4>{title}</h4>
                      </div>
                      <p className="mt-2 text-xs leading-6 text-[#1C1917]">{text}</p>
                    </div>
                  ))}
                </div>

                {soilTipsText && (
                  <div className="border-t border-[#DCD7CC] bg-[#FAF7F4] px-5 py-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#5C3D2E]">
                      <Sprout size={15} strokeWidth={1.75} />
                      <h4>طبيعة الواطة (التربة) وخدمتها في الحواشة</h4>
                    </div>
                    <p className="mt-1.5 text-xs leading-6 text-[#1C1917]">{soilTipsText}</p>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
