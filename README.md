# office-teamflow-fe

office-teamflow 프론트엔드. 지금은 백엔드와의 STOMP 연결과 ping/pong 왕복 시간을 확인하는 화면 하나가 있다.

- React 19, TypeScript, Vite 8, Tailwind CSS 4
- @stomp/stompjs, sockjs-client
- React Query (Provider만 설정)

## 실행 방법

### 요구 사항
- Node.js 20.19 이상 또는 22.12 이상 (Vite 8 요구 사항)
- 백엔드가 http://localhost:8080 에서 실행 중이어야 한다. 실행법은 [office-teamflow-be README](https://github.com/baekcode/office-teamflow-be#readme) 참고.

### 명령
```bash
# 저장소 루트(office-teamflow-fe)에서 실행
cp .env.example .env.local
npm install
npm run dev           # http://localhost:5173 (포트 고정)
```

| 스크립트 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 (5173, 포트가 사용 중이면 실패) |
| `npm run build` | 타입체크 후 프로덕션 빌드 (`dist/`) |
| `npm run typecheck` | 타입체크만 |
| `npm run lint` | ESLint |
| `npm run preview` | 빌드 결과 미리보기 |

5173 포트는 고정이다. 백엔드의 허용 origin 기본값이 `http://localhost:5173`이기 때문이다.

## 환경 변수

`.env.example`을 `.env.local`로 복사해 쓴다(`.env.local`은 git 제외). 값이 없으면 앱이 시작할 때 에러를 낸다.

| 변수 | 기본값 | 설명 |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080` | REST 주소 |
| `VITE_WS_URL` | `ws://localhost:8080/ws` | 네이티브 WebSocket STOMP 주소 |
| `VITE_SOCKJS_URL` | `http://localhost:8080/ws-sockjs` | SockJS 주소 |

## 폴더 구조

```
office-teamflow-fe/
├─ .env.example, index.html, vite.config.ts, eslint.config.js, tsconfig*.json
└─ src/
   ├─ main.tsx                    # 진입점, QueryClientProvider
   ├─ config.ts                   # VITE_* 환경 변수 읽기
   ├─ index.css                   # Tailwind
   ├─ pages/
   │  └─ ConnectionCheckPage.tsx  # 연결 상태·실제 전송 방식 표시, 전송 방식 선택, Ping
   ├─ realtime/
   │  ├─ transport.ts             # 전송 방식, 자동 폴백 규칙
   │  ├─ stompClient.ts           # STOMP Client 생성 (WebSocket/SockJS, heartbeat, 재연결)
   │  ├─ useStompConnection.ts    # 연결 상태 훅
   │  └─ usePingPong.ts           # ping 전송, pong·오류 수신 훅
   └─ types/
      └─ events.ts                # STOMP 페이로드 타입
```

## STOMP 사용

- 연결: heartbeat 10초/10초. 끊기면 3초 뒤 자동으로 다시 연결한다.
- 전송 방식: `자동`(기본), `WebSocket`, `SockJS` 중에서 고른다. `WebSocket`과 `SockJS`는 디버깅용으로, 고른 방식만 쓴다.
- 자동 모드 규칙 (`src/realtime/transport.ts`)
  - 먼저 네이티브 WebSocket(`VITE_WS_URL`)으로 연결한다.
  - 이 페이지에서 WebSocket으로 한 번도 연결된 적 없이, 연결 완료(CONNECTED) 전에 연속 2번(`MAX_NATIVE_FAILURES`) 실패하면 SockJS(`VITE_SOCKJS_URL`)로 바꾼다. 방화벽 등으로 WebSocket이 막힌 환경을 위한 것이다.
  - WebSocket으로 한 번이라도 연결됐다면 이후 끊김은 서버 문제로 보고 WebSocket으로 계속 재연결한다.
  - SockJS로 바꾼 뒤에는 새로고침 전까지 SockJS를 유지한다.
- 구독: `/user/queue/pong`, `/user/queue/errors`
- 전송: `/app/ping`
- 페이로드 타입(`PingRequest`, `PongResponse`, `ErrorMessage`)은 [office-teamflow-be README의 페이로드 표](https://github.com/baekcode/office-teamflow-be#페이로드)와 1:1로 맞춘다.

## 화면에서 확인하기

1. 백엔드와 프론트엔드를 실행하고 http://localhost:5173 에 접속한다.
2. 상단 배지가 "연결됨 · WebSocket"인지 확인한다.
3. Ping 버튼을 누르면 목록에 nonce, 왕복 시간(ms), 서버 시각이 추가된다.
4. 전송 방식을 SockJS로 바꾸고 2~3을 반복한다.
5. 백엔드를 종료하면 "끊김 · 재연결 중"이 되고, 다시 실행하면 자동으로 "연결됨"이 된다.
6. 자동 전환 확인: `.env.local`의 `VITE_WS_URL`을 없는 경로(예: `ws://localhost:8080/ws-blocked`)로 바꾸고 dev 서버를 재시작한다. 2번 실패 뒤 "연결됨 · SockJS(자동 전환)"이 된다. 확인 후 원래 값으로 되돌린다.
