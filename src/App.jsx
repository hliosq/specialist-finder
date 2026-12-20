import { useEffect, useRef, useState } from 'react'
import { DEPARTMENTS, RADII } from './departments.js'
import { fetchHospitals } from './api.js'
import LocationPicker from './LocationPicker.jsx'

export default function App() {
  const [dept, setDept] = useState(null) // { code, name }
  const [radius, setRadius] = useState(1000)
  const [place, setPlace] = useState(null) // { lat, lon, label }
  const [search, setSearch] = useState({ state: 'idle' }) // idle | loading | done | error
  const requestId = useRef(0)

  const canSearch = dept && place && search.state !== 'loading'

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
      if (id === requestId.current) setSearch({ state: 'done', ...result, dept, radius })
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

function Results({ search, onRetry }) {
  if (search.state === 'idle') return null
  if (search.state === 'loading') return <Loading />
  if (search.state === 'error') {
    return (
      <section className="result-box error" role="alert">
        <p>{search.message}</p>
        <button type="button" className="secondary" onClick={onRetry}>
          다시 시도
        </button>
      </section>
    )
  }

  // 3단계 확인용: 몇 곳이 나오는지만 보여줘요. (카드와 전문의 확인은 4단계)
  const sorted = [...search.items].sort((a, b) => a.distance - b.distance)
  return (
    <section className="result-box" aria-live="polite">
      <p className="result-summary">
        {search.radius >= 1000 ? `${search.radius / 1000}km` : `${search.radius}m`} 안에서 {search.dept.name}를 진료하는
        곳 <strong>{search.total}곳</strong>
      </p>
      <ul className="preview-list">
        {sorted.slice(0, 5).map((h) => (
          <li key={h.ykiho}>
            {h.yadmNm} <span>{Math.round(h.distance)}m</span>
          </li>
        ))}
      </ul>
      <p className="hint">전문의가 있는지 확인하는 기능은 다음 단계에서 붙여요.</p>
    </section>
  )
}

// 로딩 표시: 5초가 넘으면 느린 서버 안내를 덧붙여요
function Loading() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 5000)
    return () => clearTimeout(t)
  }, [])
  return (
    <section className="result-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p>병원을 찾고 있어요…</p>
      {slow && <p className="hint">공공데이터 서버가 느려요. 조금만 기다려 주세요. (최대 40초)</p>}
    </section>
  )
}
