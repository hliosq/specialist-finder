// /api/hospitals → 병원정보서비스 "병원기본목록" 중계
// 예) /api/hospitals?xPos=127.0985&yPos=37.6132&radius=1000&dgsbjtCd=13
import { relay } from '../../lib/hira.js'

export function onRequestGet(context) {
  return relay({
    ...context,
    path: 'hospInfoServicev2/getHospBasisList',
    allowed: ['xPos', 'yPos', 'radius', 'dgsbjtCd', 'sidoCd', 'sgguCd', 'pageNo', 'numOfRows'],
    required: ['xPos', 'yPos'],
    cacheSeconds: 600, // 같은 검색은 10분 동안 다시 부르지 않아요
  })
}
