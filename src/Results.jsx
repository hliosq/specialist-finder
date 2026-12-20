import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchSpecialistCount } from './api.js'

const BATCH = 10 // 한 번에 전문의를 확인할 병원 수
const PARALLEL = 10 // 동시에 보내는 요청 수 (공공 서버가 한 곳에 10초 넘게 걸려서 한꺼번에 확인해요)

export default function Results({ search, onRetry }) {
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
  if (search.items.length === 0) {
    return (
      <section className="result-box" aria-live="polite">
        <p>
          {formatRadius(search.radius)} 안에는 {search.dept.name}를 진료하는 곳이 없어요.
        </p>
        <p className="hint">거리를 넓히거나 다른 동네로 찾아 보세요.</p>
      </section>
    )
  }
  // key: 새로 검색하면 확인 상태를 처음부터 다시 시작해요
  return <SpecialistResults key={search.id} {...search} />
}

// 가까운 병원부터 10곳씩 전문의가 있는지 확인하고, 있는 곳만 카드로 보여줘요
function SpecialistResults({ items, total, dept, radius }) {
  const [limit, setLimit] = useState(Math.min(BATCH, items.length))
  const [checks, setChecks] = useState({}) // ykiho → { status: 'pending' | 'yes' | 'no' | 'fail', count }
  const started = useRef(new Set())
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const checkAll = useCallback(
    (targets) => {
      const queue = targets.filter((h) => !started.current.has(h.ykiho))
      // 이름에 진료과가 들어간 곳(예: OO이비인후과의원)부터 확인해서 첫 결과가 빨리 뜨게 해요
      queue.sort((a, b) => b.yadmNm.includes(dept.name) - a.yadmNm.includes(dept.name))
      if (!queue.length) return
      queue.forEach((h) => started.current.add(h.ykiho))
      setChecks((c) => ({ ...c, ...Object.fromEntries(queue.map((h) => [h.ykiho, { status: 'pending' }])) }))

      const worker = async () => {
        for (let h = queue.shift(); h; h = queue.shift()) {
          let result
          try {
            const count = await fetchSpecialistCount(h.ykiho, dept.code)
            result = { status: count > 0 ? 'yes' : 'no', count }
          } catch {
            result = { status: 'fail' }
          }
          if (mounted.current) setChecks((c) => ({ ...c, [h.ykiho]: result }))
        }
      }
      for (let i = 0; i < PARALLEL; i++) worker()
    },
    [dept.code, dept.name],
  )

  const shown = items.slice(0, limit)
  useEffect(() => {
    checkAll(shown)
  }, [checkAll, limit]) // eslint-disable-line react-hooks/exhaustive-deps

  const statusOf = (h) => checks[h.ykiho]?.status ?? 'pending'
  const found = shown.filter((h) => statusOf(h) === 'yes')
  const failed = shown.filter((h) => statusOf(h) === 'fail')
  const pending = shown.filter((h) => statusOf(h) === 'pending').length
  const done = shown.length - pending
  const remaining = items.length - limit

  function retryFailed() {
    failed.forEach((h) => started.current.delete(h.ykiho))
    checkAll(failed)
  }

  return (
    <section className="results" aria-live="polite">
      <div className="result-head">
        <p className="result-summary">
          {dept.name} 전문의가 있는 곳 <strong>{found.length}곳</strong>
        </p>
        <p className="result-sub">
          {formatRadius(radius)} 안에서 {dept.name}를 진료하는 {total}곳 중 가까운 {limit}곳을 {pending > 0 ? '확인하고 있어요' : '확인했어요'}
          {total > items.length && ` (가까운 ${items.length}곳까지 볼 수 있어요)`}
        </p>
        {pending > 0 && (
          <div className="progress" role="status">
            <div className="progress-bar">
              <span style={{ width: `${(done / shown.length) * 100}%` }} />
            </div>
            <p className="hint">
              전문의 확인 중… {done}/{shown.length}
            </p>
          </div>
        )}
      </div>

      <ul className="hospital-list">
        {found.map((h) => (
          <HospitalCard key={h.ykiho} hospital={h} dept={dept} count={checks[h.ykiho].count} />
        ))}
      </ul>

      {pending === 0 && found.length === 0 && (
        <p className="result-box">
          가까운 {limit}곳 중에는 {dept.name} 전문의가 있는 곳이 없어요.
          {remaining > 0 && ' 더 확인해 볼까요?'}
        </p>
      )}

      {failed.length > 0 && pending === 0 && (
        <div className="result-box error">
          <p>{failed.length}곳은 공공데이터 서버가 바빠서 전문의를 확인하지 못했어요.</p>
          <button type="button" className="secondary" onClick={retryFailed}>
            다시 확인하기
          </button>
        </div>
      )}

      {remaining > 0 && (
        <button
          type="button"
          className="secondary wide more"
          disabled={pending > 0}
          onClick={() => setLimit((n) => Math.min(n + BATCH, items.length))}
        >
          {pending > 0 ? '확인하는 중…' : `다음 ${Math.min(BATCH, remaining)}곳 더 확인하기`}
        </button>
      )}
    </section>
  )
}

function HospitalCard({ hospital: h, dept, count }) {
  const tel = h.telno ? String(h.telno).replace(/[^0-9]/g, '') : ''
  const mapUrl = `https://map.kakao.com/link/map/${encodeURIComponent(h.yadmNm)},${h.YPos},${h.XPos}`
  const homepage = h.hospUrl ? (/^https?:\/\//.test(h.hospUrl) ? h.hospUrl : `http://${h.hospUrl}`) : ''

  return (
    <li className="hospital">
      <div className="hospital-top">
        <h3 className="hospital-name">{h.yadmNm}</h3>
        <span className="hospital-distance">{formatDistance(h.distance)}</span>
      </div>
      <p className="hospital-meta">
        <span className="badge">
          {dept.name} 전문의 {count}명
        </span>
        <span>{h.clCdNm}</span>
      </p>
      <p className="hospital-addr">{h.addr}</p>
      <div className="hospital-actions">
        {tel && (
          <a className="action" href={`tel:${tel}`}>
            📞 전화
          </a>
        )}
        <a className="action" href={mapUrl} target="_blank" rel="noreferrer">
          🗺 지도
        </a>
        {homepage && (
          <a className="action" href={homepage} target="_blank" rel="noreferrer">
            🔗 홈페이지
          </a>
        )}
      </div>
    </li>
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

function formatRadius(m) {
  return m >= 1000 ? `${m / 1000}km` : `${m}m`
}

function formatDistance(value) {
  const m = Math.round(Number(value))
  return m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`
}
