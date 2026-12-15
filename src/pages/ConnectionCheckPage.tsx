import { useState } from 'react'
import type { Transport, TransportMode } from '../realtime/transport'
import { usePingPong } from '../realtime/usePingPong'
import { useStompConnection, type ConnectionStatus } from '../realtime/useStompConnection'

const STATUS_BADGES: Record<ConnectionStatus, { label: string; className: string }> = {
  connecting: { label: '연결 중', className: 'bg-yellow-100 text-yellow-800' },
  connected: { label: '연결됨', className: 'bg-green-100 text-green-800' },
  disconnected: { label: '끊김 · 재연결 중', className: 'bg-gray-200 text-gray-800' },
  error: { label: '오류 · 재연결 중', className: 'bg-red-100 text-red-800' },
}

const TRANSPORT_LABELS: Record<Transport, string> = {
  websocket: 'WebSocket',
  sockjs: 'SockJS',
}

const MODES: { value: TransportMode; label: string }[] = [
  { value: 'auto', label: '자동' },
  { value: 'websocket', label: 'WebSocket' },
  { value: 'sockjs', label: 'SockJS' },
]

export function ConnectionCheckPage() {
  const [mode, setMode] = useState<TransportMode>('auto')
  const { status, transport, client } = useStompConnection(mode)
  const { results, error, sendPing } = usePingPong(client)
  const badge = STATUS_BADGES[status]
  const autoSwitched = mode === 'auto' && transport === 'sockjs' ? '(자동 전환)' : ''

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-8">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">TeamFlow 연결 확인</h1>
        <span role="status" className={`rounded-full px-3 py-1 text-sm ${badge.className}`}>
          {badge.label} · {TRANSPORT_LABELS[transport]}
          {autoSwitched}
        </span>
      </header>

      <fieldset className="flex gap-4">
        <legend className="mb-1 text-sm text-gray-500">전송 방식</legend>
        {MODES.map(({ value, label }) => (
          <label key={value} className="flex items-center gap-1">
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

      <button
        type="button"
        onClick={sendPing}
        disabled={!client}
        className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Ping
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <table className="w-full text-left text-sm">
        <thead className="text-gray-500">
          <tr>
            <th className="py-1 font-normal">nonce</th>
            <th className="py-1 font-normal">왕복 시간</th>
            <th className="py-1 font-normal">서버 시각</th>
          </tr>
        </thead>
        <tbody>
          {results.map((result) => (
            <tr key={result.nonce} className="border-t border-gray-200">
              <td className="py-1 font-mono text-xs">{result.nonce}</td>
              <td className="py-1">
                {result.roundTripMs === null ? '응답 대기' : `${result.roundTripMs} ms`}
              </td>
              <td className="py-1">
                {result.serverTime === null
                  ? '-'
                  : new Date(result.serverTime).toLocaleTimeString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  )
}
