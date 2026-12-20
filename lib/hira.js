// 공공데이터포털(건강보험심사평가원) API를 대신 불러 주는 중계 도우미예요.
// 하는 일: ① 허용한 값만 골라 ② 숨겨 둔 인증키를 붙여 ③ 공공 API에 보내고 ④ 결과를 그대로 돌려줘요.
// 인증키(env.HIRA_API_KEY)는 Cloudflare 안에만 있고, 화면(브라우저)으로는 절대 나가지 않아요.

const BASE = 'https://apis.data.go.kr/B551182'

export async function relay({ env, request, path, allowed, required = [], cacheSeconds, waitUntil }) {
  if (!env.HIRA_API_KEY) {
    return fail(500, '서버에 인증키가 설정되지 않았어요.')
  }

  const from = new URL(request.url).searchParams
  const missing = required.filter((name) => !from.get(name))
  if (missing.length) {
    return fail(400, `필요한 값이 빠졌어요: ${missing.join(', ')}`)
  }

  // 같은 요청을 최근에 받아 둔 게 있으면 공공 서버를 다시 부르지 않고 바로 돌려줘요 (느린 서버 대비)
  // 저장 이름은 내 주소(request.url)라서 키가 들어가지 않아요
  const cache = caches.default
  const cacheKey = new Request(request.url, { method: 'GET' })
  const cached = await cache.match(cacheKey)
  if (cached) return cached

  // 화면에서 보낸 값 중 허용한 것만 옮겨 담아요 (그 밖의 값은 버려요)
  const url = new URL(`${BASE}/${path}`)
  for (const name of allowed) {
    const value = from.get(name)
    if (value !== null && value !== '') url.searchParams.set(name, value)
  }
  url.searchParams.set('ServiceKey', env.HIRA_API_KEY)
  url.searchParams.set('_type', 'json')

  // 공공 API 서버는 가끔 아주 느리거나(10~30초) 일시 오류(코드 99)를 줘요.
  // 그래서 전체 40초 안에서, 한 번에 최대 25초까지 기다리며 다시 시도해요.
  const deadline = Date.now() + 40000
  let lastError = '공공데이터 서버가 응답하지 않아요.'
  for (let attempt = 1; attempt <= 3 && deadline - Date.now() > 3000; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(Math.min(25000, deadline - Date.now())) })
      const data = await res.json()
      const code = data?.response?.header?.resultCode
      if (String(code) === '00') {
        const response = Response.json(data, {
          headers: { 'Cache-Control': `public, max-age=${cacheSeconds}` },
        })
        waitUntil(cache.put(cacheKey, response.clone()))
        return response
      }
      // 키 문제처럼 다시 해도 소용없는 오류는 바로 알려줘요
      const authMsg = data?.OpenAPI_ServiceResponse?.cmmMsgHeader?.returnAuthMsg
      if (authMsg) return fail(502, `공공데이터 인증 오류: ${authMsg}`)
      lastError = '공공데이터 서버가 잠시 바빠요.'
    } catch {
      lastError = '공공데이터 서버가 응답하지 않아요.'
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  return fail(502, lastError)
}

function fail(status, message) {
  return Response.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } })
}
