// README의 STOMP 이벤트 표와 1:1로 맞춘다. 표가 바뀌면 여기도 바꾼다.

/** `/app/ping` (클라이언트 → 서버) */
export interface PingRequest {
  /** 요청 식별자 (비어 있으면 안 됨, 최대 64자) */
  nonce: string
  /** 클라이언트 전송 시각 (epoch ms) */
  clientTime: number
}

/** `/user/queue/pong` (서버 → 보낸 세션) */
export interface PongResponse {
  nonce: string
  clientTime: number
  /** 서버 처리 시각 (epoch ms) */
  serverTime: number
}

/** `/user/queue/errors` (서버 → 보낸 세션) */
export interface ErrorMessage {
  code: string
  message: string
}

/** `/topic/...` 브로드캐스트 공통 봉투 (3단계부터 사용) */
export interface BoardEventEnvelope<TType extends string, TPayload> {
  type: TType
  boardId: number | null
  /** 중복 수신 제거용 UUID */
  eventId: string
  actorId: number
  /** REST 요청의 `X-Client-Request-Id` */
  clientRequestId: string | null
  /** ISO-8601 */
  occurredAt: string
  payload: TPayload
}
