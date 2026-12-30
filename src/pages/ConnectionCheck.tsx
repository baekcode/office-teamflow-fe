import type { Transport, TransportMode } from '../realtime/transport'
import { usePingPong } from '../realtime/usePingPong'
import { useStomp } from '../realtime/StompContext'
import type { ConnectionStatus } from '../realtime/useStompConnection'

/** 연결 상태별 배지 문구와 색 */
const STATUS_BADGES: Record<ConnectionStatus, { label: string; className: string }> = {
  connecting: { label: '연결 중', className: 'bg-yellow-100 text-yellow-800' },
  connected: { label: '연결됨', className: 'bg-green-100 text-green-800' },
  disconnected: { label: '끊김 · 재연결 중', className: 'bg-gray-200 text-gray-800' },
  error: { label: '오류 · 재연결 중', className: 'bg-red-100 text-red-800' },
}

/** 전송 방식 표시 이름 */
const TRANSPORT_LABELS: Record<Transport, string> = {
  websocket: 'WebSocket',
  sockjs: 'SockJS',
}

/** 전송 방식 선택지 (디버그용 수동 선택 포함) */
const MODES: { value: TransportMode; label: string }[] = [
  { value: 'auto', label: '자동' },
  { value: 'websocket', label: 'WebSocket' },
  { value: 'sockjs', label: 'SockJS' },
]

/** STOMP 연결 상태, 전송 방식 선택, ping/pong 왕복 시간을 보여주는 연결 확인 화면 */
export function ConnectionCheck() {
  // 1) 상태 읽기: 공유 연결의 상태와 ping 결과를 가져와, 배지 문구와 자동 전환 표시를 만든다.
  const { mode, setMode, status, transport, client } = useStomp()
  const { results, error, sendPing } = usePingPong(client)
  const badge = STATUS_BADGES[status]
  const autoSwitched = mode === 'auto' && transport === 'sockjs' ? '(자동 전환)' : ''

  return (
    <section className="space-y-4">
      {/* 2) 상태 배지: 연결 상태와 지금 쓰는 전송 방식(자동 전환 여부 포함) */}
      <header className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">연결 확인</h2>
        <span role="status" className={`rounded-full px-3 py-1 text-sm ${badge.className}`}>
          {badge.label} · {TRANSPORT_LABELS[transport]}
          {autoSwitched}
        </span>
      </header>

      {/* 3) 전송 방식 선택: 자동/WebSocket/SockJS. 라디오는 터치 44px 이상으로 둔다. */}
      <fieldset className="flex flex-col sm:flex-row sm:gap-4">
        <legend className="mb-1 text-sm text-gray-500">전송 방식</legend>
        {MODES.map(({ value, label }) => (
          <label key={value} className="flex min-h-11 min-w-11 items-center gap-2">
            <input
              type="radio"
              name="transport"
              checked={mode === value}
              onChange={() => setMode(value)}
            />
            {label}
          </label>
        ))}
      </fieldset>

      {/* 4) Ping 전송: 연결된 동안에만 누를 수 있다. */}
      <button
        type="button"
        onClick={sendPing}
        disabled={!client}
        className="min-h-11 w-full rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        Ping
      </button>

      {/* 5) 결과: 오류와 ping 목록. 표 대신 목록으로 그려 360px 폭에서도 가로 스크롤이 생기지 않게 한다. */}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <ul aria-label="ping 결과" className="divide-y divide-gray-200 text-sm">
        {results.map((result) => (
          <li key={result.nonce} className="space-y-1 py-2">
            <p className="font-mono text-xs break-all text-gray-500">{result.nonce}</p>
            <p className="flex flex-wrap gap-x-4">
              <span>
                왕복 시간{' '}
                {result.roundTripMs === null ? '응답 대기' : `${result.roundTripMs} ms`}
              </span>
              <span>
                서버 시각{' '}
                {result.serverTime === null
                  ? '-'
                  : new Date(result.serverTime).toLocaleTimeString()}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
