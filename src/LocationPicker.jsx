import { useState } from 'react'
import { findPlace, getMyPosition } from './api.js'

// 위치 고르기: "내 위치" 버튼 또는 동네·역 이름 검색
export default function LocationPicker({ place, onChange }) {
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(null) // 'gps' | 'search' | null
  const [error, setError] = useState('')

  async function use(getter, kind) {
    setBusy(kind)
    setError('')
    try {
      onChange(await getter())
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(null)
    }
  }

  if (place) {
    return (
      <div className="place-chosen">
        <span>📍 {place.label}</span>
        <button type="button" className="link-button" onClick={() => onChange(null)}>
          바꾸기
        </button>
      </div>
    )
  }

  return (
    <div className="location">
      <button type="button" className="secondary wide" disabled={busy !== null} onClick={() => use(getMyPosition, 'gps')}>
        {busy === 'gps' ? '위치 확인 중…' : '📍 내 위치 사용하기'}
      </button>

      <form
        className="place-form"
        onSubmit={(e) => {
          e.preventDefault()
          const q = query.trim()
          if (q) use(() => findPlace(q), 'search')
        }}
      >
        <label className="visually-hidden" htmlFor="place-input">
          동네나 역 이름
        </label>
        <input
          id="place-input"
          type="search"
          inputMode="search"
          enterKeyHint="search"
          placeholder="또는 동네·역 이름 (예: 망원동, 강남역)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" className="secondary" disabled={busy !== null || !query.trim()}>
          {busy === 'search' ? '찾는 중' : '찾기'}
        </button>
      </form>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
