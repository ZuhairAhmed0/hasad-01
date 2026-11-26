import { APPROX_FALLBACK_GEOJSON, getCropImage } from '../data/mockData'

export const STATE_CODES = ['gedaref', 'gezira']
export const PCODE_TO_STATE = { SD12: 'gedaref', SD15: 'gezira' }
export const STATE_FALLBACK_NAMES = { gedaref: 'ولاية القضارف', gezira: 'ولاية الجزيرة' }
export const STATE_CENTERS = {
  gedaref: [14.2103, 35.0267],
  gezira: [14.5116, 33.2835],
}

export const MAP_CENTER = [14.25, 34.25]
export const MAP_ZOOM = 7
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

export const GUIDE_HUB_LOCATIONS = {
  'gedaref:الذرة (فتريتة)': { coords: [14.3478, 35.7364], localityAr: 'محلية الفشقة' },
  'gedaref:السمسم الأبيض': { coords: [14.0643, 34.1693], localityAr: 'محلية الفاو' },
  'gedaref:الفول السوداني': { coords: [13.1935, 34.9518], localityAr: 'محلية الرهد' },
  'gezira:الفول المصري': { coords: [14.3297, 33.6305], localityAr: 'مدني الكبرى' },
  'gezira:القمح': { coords: [14.1806, 33.0509], localityAr: 'محلية المناقل' },
  'gezira:الطماطم': { coords: [14.8123, 32.9223], localityAr: 'محلية الحصاحيصا' },
  'gezira:البصل الأحمر': { coords: [14.092, 33.4636], localityAr: 'جنوب الجزيرة' },
}

let cachedGeoDataPromise = null
let cachedSoilProfilesPromise = null

export function loadSoilProfiles() {
  if (!cachedSoilProfilesPromise) {
    const baseUrl = import.meta.env.BASE_URL
    cachedSoilProfilesPromise = fetch(`${baseUrl}geojson/soil_profiles.json`)
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => {
        cachedSoilProfilesPromise = null
        return null
      })
  }
  return cachedSoilProfilesPromise
}

export function formatNumber(value) {
  return Number(value ?? 0).toLocaleString('en-US')
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function getGuideLocation(guide, index = 0) {
  const key = `${guide.stateCode}:${guide.cropName}`
  if (GUIDE_HUB_LOCATIONS[key]) return GUIDE_HUB_LOCATIONS[key]
  const base = STATE_CENTERS[guide.stateCode] || MAP_CENTER
  const angle = (index * 137.5 * Math.PI) / 180
  return {
    coords: [base[0] + Math.sin(angle) * 0.32, base[1] + Math.cos(angle) * 0.32],
    localityAr: STATE_FALLBACK_NAMES[guide.stateCode] || '',
  }
}

export function getStateFeatureStyle(feature, selectedState, isHovered = false) {
  const code = feature?.properties?.stateCode
  const isAllSelected = !selectedState
  const isSelected = isAllSelected || code === selectedState
  const isApproximate = Boolean(feature?.properties?.isApproximate)
  return {
    color: isSelected ? '#1A3C34' : '#78716C',
    weight: isSelected ? 2.4 : 1.4,
    opacity: 1,
    fillColor: isSelected ? '#1A3C34' : '#DCD7CC',
    fillOpacity: isSelected
      ? isHovered
        ? 0.24
        : isAllSelected
          ? 0.13
          : 0.17
      : isHovered
        ? 0.48
        : 0.3,
    dashArray: isApproximate ? '6 4' : null,
  }
}

export function getLocalityFeatureStyle(feature, activeLocalityPcode, isHovered = false) {
  const isPicked = feature?.properties?.pcode === activeLocalityPcode
  return {
    color: isPicked ? '#B45309' : '#1A3C34',
    weight: isPicked ? 2 : 1,
    opacity: isPicked ? 0.95 : 0.5,
    fillColor: isPicked || isHovered ? '#B45309' : '#1A3C34',
    fillOpacity: isPicked ? 0.25 : isHovered ? 0.18 : 0.04,
    dashArray: isPicked ? null : '4 4',
  }
}

export function buildGuidePopupHtml(guide, localityAr) {
  const calendarText =
    guide.calendar ||
    (guide.plantingWindow && guide.harvestWindow
      ? `${guide.plantingWindow} ➔ ${guide.harvestWindow}`
      : guide.summary || '')
  const soilTypeText = guide.soilType || ''
  const irrigationText = guide.irrigation || guide.irrigationSchedule || ''
  const pestsText = guide.commonPests || guide.pests || ''
  const imgSrc = escapeHtml(getCropImage(guide.cropName))

  return `
    <div style="min-width:250px;max-width:305px;padding:12px 14px;direction:rtl;text-align:right;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
        <span style="background:#E8EFEC;color:#1A3C34;border:1px solid #C9D8D2;border-radius:4px;padding:1px 7px;font-size:11px;font-weight:600;">
          ${escapeHtml(localityAr)}
        </span>
        <span style="color:#B45309;font-size:11px;font-weight:600;">
          ${escapeHtml(guide.season || guide.seasonType || '')}
        </span>
      </div>
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
        <img src="${imgSrc}" alt="${escapeHtml(guide.cropName)}" style="width:42px;height:42px;object-fit:contain;border-radius:6px;border:1px solid #EFECE5;background:#FAF9F6;padding:3px;flex-shrink:0;" />
        <div style="font-size:14px;font-weight:700;color:#1C1917;">
          ${escapeHtml(guide.cropName)}
        </div>
      </div>
      ${
        soilTypeText
          ? `<div style="font-size:11px;line-height:1.5;color:#5C3D2E;background:#F5EFEA;border:1px solid #DECFC2;border-radius:5px;padding:5px 7px;margin-bottom:6px;">
              <strong>طبيعة الواطة:</strong> ${escapeHtml(soilTypeText)}
            </div>`
          : ''
      }
      ${
        calendarText
          ? `<div style="font-size:11.5px;line-height:1.55;color:#1C1917;background:#FAF9F6;border:1px solid #EFECE5;border-radius:5px;padding:6px 8px;margin-bottom:6px;">
              <strong style="color:#1A3C34;">المواعيد:</strong> ${escapeHtml(calendarText)}
            </div>`
          : ''
      }
      ${
        irrigationText
          ? `<div style="font-size:11.5px;line-height:1.5;color:#57534E;margin-bottom:4px;">
              <strong style="color:#1C1917;">الموية:</strong> ${escapeHtml(irrigationText)}
            </div>`
          : ''
      }
      ${
        pestsText
          ? `<div style="font-size:11px;line-height:1.45;color:#8A4207;background:#FBF3E8;border:1px solid #EBD5B8;border-radius:5px;padding:5px 7px;margin-top:6px;">
              <strong>الآفات:</strong> ${escapeHtml(pestsText)}
            </div>`
          : ''
      }
    </div>
  `
}

export function loadOfficialGeoLayers() {
  if (!cachedGeoDataPromise) {
    const baseUrl = import.meta.env.BASE_URL
    cachedGeoDataPromise = Promise.all([
      fetch(`${baseUrl}geojson/sdn_admin1.geojson`),
      fetch(`${baseUrl}geojson/sdn_admin2.geojson`),
    ])
      .then(async ([admin1Res, admin2Res]) => {
        let stateFeatures = []
        let usedApproximate = false

        if (admin1Res.ok) {
          const admin1Json = await admin1Res.json()
          const matched = (admin1Json?.features || []).filter(
            (f) => PCODE_TO_STATE[f?.properties?.adm1_pcode],
          )
          if (matched.length === 2) {
            stateFeatures = matched.map((feature) => {
              const stateCode = PCODE_TO_STATE[feature.properties.adm1_pcode]
              return {
                ...feature,
                properties: {
                  ...feature.properties,
                  stateCode,
                  nameAr: STATE_FALLBACK_NAMES[stateCode],
                  nameEn: feature.properties.adm1_name,
                  areaSqKm: Math.round(Number(feature.properties.area_sqkm || 0)),
                  isApproximate: false,
                },
              }
            })
          }
        }

        if (stateFeatures.length === 0) {
          usedApproximate = true
          stateFeatures = STATE_CODES.map((code) => APPROX_FALLBACK_GEOJSON[code])
        }

        const localities = []
        if (admin2Res.ok) {
          const admin2Json = await admin2Res.json()
          ;(admin2Json?.features || []).forEach((feature) => {
            const stateCode = PCODE_TO_STATE[feature?.properties?.adm1_pcode]
            if (!stateCode) return
            localities.push({
              ...feature,
              properties: {
                ...feature.properties,
                stateCode,
                pcode: feature.properties.adm2_pcode,
                localityNameAr: feature.properties.adm2_name1 || feature.properties.adm2_name,
                localityNameEn: feature.properties.adm2_name,
                areaSqKm: Math.round(Number(feature.properties.area_sqkm || 0)),
              },
            })
          })
        }

        return {
          statesGeoJson: { type: 'FeatureCollection', features: stateFeatures },
          localities,
          usedApproximate,
        }
      })
      .catch(() => {
        cachedGeoDataPromise = null
        return {
          statesGeoJson: {
            type: 'FeatureCollection',
            features: STATE_CODES.map((code) => APPROX_FALLBACK_GEOJSON[code]),
          },
          localities: [],
          usedApproximate: true,
        }
      })
  }

  return cachedGeoDataPromise
}
