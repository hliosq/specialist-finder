import { useEffect, useRef, useState } from 'react'
import { DEPARTMENTS, RADII } from './departments.js'
import { fetchHospitals } from './api.js'
import LocationPicker from './LocationPicker.jsx'
import Results from './Results.jsx'

// 지난번에 고른 조건을 이 기기 브라우저에만 기억해 둬요 (서버로 보내지 않아요)
const SAVED_KEY = 'specialist-finder:last'
function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED_KEY)) || {}
    return {
      dept: DEPARTMENTS.find((d) => d.code === saved.deptCode) || null,
      radius: RADII.some((r) => r.value === saved.radius) ? saved.radius : 1000,
      place: saved.place && Number.isFinite(saved.place.lat) ? saved.place : null,
    }
  } catch {
    return { dept: null, radius: 1000, place: null }
  }
}

export default function App() {
  const [saved] = useState(loadSaved)
  const [dept, setDept] = useState(saved.dept) // { code, name }
  const [radius, setRadius] = useState(saved.radius)
  const [place, setPlace] = useState(saved.place) // { lat, lon, label }
  const [search, setSearch] = useState({ state: 'idle' }) // idle | loading | done | error
  const requestId = useRef(0)

  const canSearch = dept && place && search.state !== 'loading'

  useEffect(() => {
    try {
      // "현재 위치"는 매번 달라질 수 있어서, 이름으로 찾은 동네만 기억해요
      const keepPlace = place && place.label !== '현재 위치' ? place : null
      localStorage.setItem(SAVED_KEY, JSON.stringify({ deptCode: dept?.code, radius, place: keepPlace }))
    } catch {
      // 사생활 보호 모드 등에서 저장이 막혀도 앱은 그대로 동작해요
    }
  }, [dept, radius, place])

  // 조건(진료과·위치·거리)이 바뀌면 예전 결과는 지워요
  function change(setter) {
    return (value) => {
      setter(value)
      requestId.current++
      setSearch({ state: 'idle' })
    }
  }

  async function runSearch() {
    const id = ++requestId.current
    setSearch({ state: 'loading' })
    try {
      const result = await fetchHospitals({ lat: place.lat, lon: place.lon, radius, deptCode: dept.code })
      if (id === requestId.current) setSearch({ state: 'done', id, ...result, dept, radius })
    } catch (err) {
      if (id === requestId.current) setSearch({ state: 'error', message: err.message })
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <p className="eyebrow">전문의가 있는 병원만 골라서</p>
        <h1 className="title">
          우리 동네
          <br />
          전문의 찾기
        </h1>
        <p className="lead">진료과를 고르면 그 과 전문의가 있는 가까운 병원을 거리순으로 보여드려요.</p>
      </header>

      <main>
        <section className="card">
          <h2 className="section-title">어떤 진료과를 찾으세요?</h2>
          <div className="chips" role="group" aria-label="진료과">
            {DEPARTMENTS.map((d) => (
              <button
                key={d.code}
                type="button"
                className="chip"
                aria-pressed={dept?.code === d.code}
                onClick={() => change(setDept)(d)}
              >
                {d.name}
              </button>
            ))}
          </div>

          <h2 className="section-title">어디에서 찾을까요?</h2>
          <LocationPicker place={place} onChange={change(setPlace)} />

          <h2 className="section-title">얼마나 가까운 곳까지?</h2>
          <div className="segmented" role="group" aria-label="찾을 거리">
            {RADII.map((r) => (
              <button key={r.value} type="button" aria-pressed={radius === r.value} onClick={() => change(setRadius)(r.value)}>
                {r.label}
              </button>
            ))}
          </div>

          <button type="button" className="primary" disabled={!canSearch} onClick={runSearch}>
            {search.state === 'loading' ? '찾는 중…' : dept ? `${dept.name} 전문의 찾기` : '진료과를 먼저 골라 주세요'}
          </button>
          {!place && dept && <p className="hint">위치를 정하면 찾을 수 있어요.</p>}
        </section>

        <Results search={search} onRetry={runSearch} />
      </main>

      <footer className="footer">
        <p className="notice">응급 상황에서는 바로 119에 연락하세요.</p>
        <p>데이터 출처: 건강보험심사평가원 병원정보서비스 · 의료기관별상세정보서비스 (공공데이터포털)</p>
        <p>
          위치 검색: ©{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>{' '}
          기여자
        </p>
      </footer>
    </div>
  )
}
