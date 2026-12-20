// /api/specialists → 의료기관별상세정보서비스 "전문과목별 전문의 수" 중계
// 예) /api/specialists?ykiho=병원고유번호
import { relay } from '../../lib/hira.js'

export function onRequestGet(context) {
  return relay({
    ...context,
    path: 'MadmDtlInfoService2.8/getSpcSbjtSdrInfo2.8',
    allowed: ['ykiho'],
    required: ['ykiho'],
    cacheSeconds: 86400, // 전문의 수는 자주 안 바뀌어서 하루 동안 기억해요
  })
}
