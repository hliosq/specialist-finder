// 화면에서 쓰는 데이터 불러오기 함수 모음
// 오류가 나면 사람이 읽기 쉬운 문장을 담은 Error를 던져요.

// 1) 내 위치 (브라우저 위치 권한 사용)
export function getMyPosition() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('이 브라우저는 위치 찾기를 지원하지 않아요. 동네 이름으로 찾아 주세요.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude, label: '현재 위치' }),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('위치 권한이 꺼져 있어요. 아래에 동네 이름을 입력해 주세요.'))
        } else {
          reject(new Error('지금 위치를 찾지 못했어요. 동네 이름으로 찾아 주세요.'))
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    )
  })
}

// 2) 동네·역 이름 → 좌표 (OpenStreetMap 지명 검색, 키 필요 없음)
export async function findPlace(query) {
  const url = new URL('https://nominatim.openstreetmap.org/search')
  url.search = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    countrycodes: 'kr',
    limit: '1',
    'accept-language': 'ko',
  })
  const places = await getJson(url, '동네를 찾는 중에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.')
  if (!places.length) {
    throw new Error(`'${query}'을(를) 찾지 못했어요. 동 이름이나 역 이름으로 다시 입력해 보세요. (예: 망원동, 강남역)`)
  }
  const p = places[0]
  // "망원동, 마포구, 서울특별시, 대한민국" → "망원동, 마포구"
  const label = p.display_name.split(',').slice(0, 2).map((s) => s.trim()).join(', ')
  return { lat: Number(p.lat), lon: Number(p.lon), label }
}

// 3) 근처 병원 목록 (내 중계 함수 → 심평원 병원정보서비스)
export async function fetchHospitals({ lat, lon, radius, deptCode, rows = 100 }) {
  const params = new URLSearchParams({
    xPos: lon.toFixed(6), // 공공 API는 x = 경도, y = 위도
    yPos: lat.toFixed(6),
    radius: String(radius),
    dgsbjtCd: deptCode,
    numOfRows: String(rows),
    pageNo: '1',
  })
  const data = await getJson(`/api/hospitals?${params}`)
  const body = data.response.body
  // 결과가 1개면 목록이 아니라 하나만 와서, 항상 목록으로 맞춰요
  const items = body.items ? [].concat(body.items.item) : []
  // 가까운 순으로 정렬해서 돌려줘요 (공공 API 순서가 거리순과 조금 달라요)
  items.sort((a, b) => Number(a.distance) - Number(b.distance))
  return { total: Number(body.totalCount) || 0, items }
}

// 4) 한 병원의 특정 과 전문의 수 (내 중계 함수 → 의료기관별상세정보서비스)
export async function fetchSpecialistCount(ykiho, deptCode) {
  const data = await getJson(`/api/specialists?ykiho=${encodeURIComponent(ykiho)}`)
  const body = data.response.body
  const items = body.items ? [].concat(body.items.item) : []
  // 과 코드가 "01"처럼 글자로 올 때도, 1처럼 숫자로 올 때도 있어서 두 자리 글자로 맞춰 비교해요
  const match = items.find((it) => String(it.dgsbjtCd).padStart(2, '0') === deptCode)
  return match ? Number(match.dtlSdrCnt) || 0 : 0
}

// 공통: JSON 불러오기 + 쉬운 오류 문장
async function getJson(url, fallbackMessage = '정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.') {
  let res
  try {
    res = await fetch(url)
  } catch {
    throw new Error('인터넷 연결을 확인해 주세요.')
  }
  let data = null
  try {
    data = await res.json()
  } catch {
    // JSON이 아닌 응답
  }
  if (!res.ok) {
    if (res.status === 502) throw new Error('공공데이터 서버가 지금 응답하지 않아요. 잠시 후 다시 시도해 주세요.')
    throw new Error(data?.error || fallbackMessage)
  }
  if (data === null) throw new Error(fallbackMessage)
  return data
}
