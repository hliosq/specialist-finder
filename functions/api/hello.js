// 1단계 확인용 API: 함수가 잘 동작하고 키가 읽히는지만 알려줘요. (키 값 자체는 절대 내보내지 않아요)
export function onRequestGet({ env }) {
  return Response.json({ ok: true, keyLoaded: Boolean(env.HIRA_API_KEY) })
}
