// 자주 찾는 진료과 (다음 단계에서 검색과 연결할 거예요)
const DEPARTMENTS = ['내과', '소아청소년과', '이비인후과', '피부과', '정형외과', '산부인과', '안과', '정신건강의학과']

export default function App() {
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
        <section className="card" aria-labelledby="find-title">
          <h2 id="find-title" className="section-title">어떤 진료과를 찾으세요?</h2>
          <div className="chips">
            {DEPARTMENTS.map((name) => (
              <button key={name} type="button" className="chip" disabled>
                {name}
              </button>
            ))}
          </div>
          <button type="button" className="primary" disabled>
            📍 내 위치로 찾기
          </button>
          <p className="hint">검색 기능은 다음 단계에서 연결돼요.</p>
        </section>

      </main>

      <footer className="footer">
        <p className="notice">응급 상황에서는 바로 119에 연락하세요.</p>
        <p>데이터 출처: 건강보험심사평가원 병원정보서비스 · 의료기관별상세정보서비스 (공공데이터포털)</p>
      </footer>
    </div>
  )
}
