// 내 API(Cloudflare Functions)를 로컬에서 켜는 스크립트예요.
// 사용법: node scripts/dev-api.mjs [폴더=public] [포트=8788]
// Windows는 경로가 너무 길면 실행기가 기록 파일을 못 열어서, 기록 파일만 짧은 임시 폴더에 둬요.
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const wrangler = join(process.cwd(), 'node_modules', 'wrangler', 'bin', 'wrangler.js')
const persistTo = join(tmpdir(), 'specialist-finder-wrangler')
const [dir = 'public', port = '8788'] = process.argv.slice(2)
const args = [wrangler, 'pages', 'dev', dir, '--port', port, '--show-interactive-dev-session=false', '--persist-to', persistTo]

const child = spawn(process.execPath, args, { stdio: 'inherit' })
child.on('exit', (code) => process.exit(code ?? 0))
