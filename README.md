# office-teamflow-fe

office-teamflow 프론트엔드. 지금은 회원가입·로그인 화면과, 로그인 후 백엔드와의 STOMP 연결·ping/pong 왕복 시간을 확인하는 홈 화면이 있다.

- React 19, TypeScript, Vite 8, Tailwind CSS 4
- react-router-dom, React Query
- @stomp/stompjs, sockjs-client
- 반응형 웹: 모든 화면은 모바일 우선이다(360px 기준). PC 너비까지 지원한다.

## REST와 STOMP(WebSocket)의 역할

서버와 두 가지 방식으로 통신한다. 원칙은 **"저장·조회는 REST, 변경 알림은 STOMP"**다.

| | REST (`fetch`, `src/api/`) | STOMP (`@stomp/stompjs`, `src/realtime/`) |
|---|---|---|
| 맡는 일 | 데이터 저장·조회, 인증 | 서버가 보내는 실시간 알림 받기 |
| 지금 쓰는 곳 | 회원가입, 로그인, 세션 복원·토큰 갱신, 로그아웃, 내 정보 | 홈 화면의 연결 확인(ping/pong), 처리 오류 수신 |
| 이후 단계 | 보드·카드·댓글 생성·수정·조회 | 같은 보드를 보는 다른 사람의 변경을 화면에 바로 반영 |

**왜 나눠 쓰는가**
- **REST**
  - 요청마다 성공·실패가 상태 코드로 분명히 돌아온다. 화면은 그 결과로 오류를 보여주거나 다시 시도한다.
  - refresh 토큰은 JS가 읽지 못하는 HttpOnly 쿠키라서, 브라우저가 HTTP 요청에 자동으로 실어 보낸다. 그래서 인증은 REST로 한다.
- **STOMP**
  - REST는 물어봐야만 답을 준다. 다른 사람의 변경을 바로 보려면 서버가 열린 연결로 먼저 보내줘야 한다.
  - STOMP는 목적지를 구독하는 방식이라 "이 보드의 변경만" 받기 쉽다. heartbeat와 자동 재연결, SockJS 폴백도 들어 있다.

**함께 쓰는 순서 (보드 단계부터)**
1. 사용자가 바꾼 내용을 REST로 저장한다. 응답을 기다리지 않고 화면을 먼저 바꿔 둔다(낙관적 업데이트).
2. 서버가 저장을 커밋한 뒤 STOMP로 이벤트를 보낸다.
3. 이벤트가 오면 그 값으로 화면을 맞춘다. 서버 값이 최종이다.

- 두 방식 모두 같은 access 토큰을 쓴다. REST는 요청마다 `Authorization` 헤더에, STOMP는 연결할 때 CONNECT 헤더에 넣는다.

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
   ├─ main.tsx                    # 진입점: QueryClientProvider, AuthProvider, BrowserRouter
   ├─ App.tsx                     # 라우트
   ├─ config.ts                   # VITE_* 환경 변수 읽기
   ├─ index.css                   # Tailwind
   ├─ api/
   │  ├─ http.ts                  # 요청 1회, ApiError(상태·코드·Retry-After)
   │  ├─ parse.ts                 # 응답 형식 검사
   │  ├─ session.ts               # 인증 상태, access 토큰(메모리), refresh·login·logout
   │  ├─ client.ts                # 인증 요청(401이면 refresh 후 1회 재시도)
   │  ├─ users.ts                 # /api/users/me
   │  └─ queryClient.ts           # React Query 설정
   ├─ auth/
   │  ├─ AuthProvider.tsx         # 앱을 열 때 세션 복원, 복원 중 로딩
   │  ├─ useAuthState.ts          # 인증 상태 훅
   │  └─ guards.tsx               # RequireAuth, GuestOnly
   ├─ components/
   │  ├─ AuthForm.tsx             # 로그인·가입 공용 폼
   │  └─ errorMessage.ts          # 오류를 화면 문구로 바꿈(서버 메시지 사용)
   ├─ pages/
   │  ├─ LoginPage.tsx, SignupPage.tsx
   │  ├─ HomePage.tsx             # 사용자 이름, 로그아웃, 연결 확인
   │  └─ ConnectionCheck.tsx      # 연결 상태·전송 방식 표시, 전송 방식 선택, Ping
   ├─ realtime/
   │  ├─ StompProvider.tsx, StompContext.ts  # 로그인한 화면이 함께 쓰는 연결 하나
   │  ├─ transport.ts             # 전송 방식, 자동 폴백 규칙
   │  ├─ stompClient.ts           # STOMP Client 생성 (WebSocket/SockJS, heartbeat, 재연결, 토큰 주입)
   │  ├─ useStompConnection.ts    # 연결 상태 훅
   │  └─ usePingPong.ts           # ping 전송, pong·오류 수신 훅
   └─ types/
      ├─ api.ts                   # REST 페이로드 타입
      └─ events.ts                # STOMP 페이로드 타입
```

## 화면과 라우트

| 경로 | 접근 | 내용 |
|---|---|---|
| `/login` | 로그인 안 한 사용자만 | 이메일·비밀번호 로그인 |
| `/signup` | 로그인 안 한 사용자만 | 이메일·비밀번호·이름으로 가입. 성공하면 `/login`으로 이동해 안내 문구를 보여준다 |
| `/` | 로그인한 사용자만 | 사용자 이름, 로그아웃 버튼, STOMP 연결 확인 |
| 그 밖 | | `/`로 보낸다 |

- 로그인하지 않았는데 `/`에 오면 `/login`으로 보낸다. 로그인했는데 `/login`·`/signup`에 오면 `/`로 보낸다.
- 반응형 기준
  - 기본 스타일은 360px 기준이고, 넓은 화면은 `sm:`/`md:`/`lg:`로 확장한다.
  - 터치 대상은 44px 이상이고, 입력 글자는 16px 이상이다(iOS 자동 확대 방지).
  - 360px에서 가로 스크롤이 없다.

## 인증 동작

- 토큰 보관
  - access 토큰은 메모리(`api/session.ts`)에만 둔다. 새로고침하면 사라진다.
  - refresh 토큰은 서버가 HttpOnly 쿠키로 관리한다. JS에서는 읽을 수 없다.
- 앱을 열 때: `POST /api/auth/refresh`(`credentials: 'include'`)로 세션을 되살린다. 복원하는 동안은 로딩 화면이다.
  - 성공하면 로그인 상태가 된다.
  - 401/403이면 로그인 화면으로 간다.
  - 503(서버 잠금 대기 초과)이면 `Retry-After`초(없으면 1초, 최대 5초)를 기다렸다 다시 시도한다. 최대 3번 다시 시도하고, 그래도 503이면 로그인 화면으로 간다.
  - 네트워크 오류나 다른 5xx도 로그인 화면으로 간다.
- 인증이 필요한 요청
  - `Authorization: Bearer`를 붙여 보낸다.
  - 401을 받으면 refresh를 한 번 하고 원래 요청을 한 번 다시 보낸다. refresh가 거부되면 로그아웃 상태가 된다.
- refresh는 하나로 묶는다(single-flight). refresh 토큰은 한 번만 쓸 수 있어서, 동시에 여러 곳에서 refresh가 필요해도 요청은 하나만 보낸다.
- 쿠키를 바꾸는 login·refresh·logout은 순서대로 하나씩 실행한다.
- 로그인 중에 refresh가 네트워크 오류나 5xx로 실패하면, 세션이 끝난 게 아니므로 로그인 상태를 바꾸지 않는다.
- 로그아웃
  - 서버가 쿠키를 지운 뒤에만 로그아웃 상태로 바꾼다.
  - 실패하면(503 포함) 로그인 상태를 유지하고 오류를 보여준다. 다시 누르면 된다.
- 알려진 한계: 탭 여러 개가 동시에 refresh하면, 서버가 재사용으로 판단해 다시 로그인해야 할 수 있다.

## STOMP 사용

- 연결
  - 로그인 상태일 때만 연결한다. 로그아웃하면 연결을 끊는다.
  - 연결을 시도할 때마다 최신 access 토큰을 CONNECT 헤더 `Authorization: Bearer`에 넣는다.
  - 서버가 ERROR `UNAUTHORIZED`를 보내면 refresh한 뒤 새 토큰으로 다시 연결한다. refresh가 거부되면 로그아웃 상태가 된다.
  - heartbeat는 10초/10초다. 끊기면 3초 뒤 자동으로 다시 연결한다.
- 전송 방식
  - `자동`(기본), `WebSocket`, `SockJS` 중에서 고른다.
  - `WebSocket`과 `SockJS`는 디버깅용이고, 고른 방식만 쓴다.
- 자동 모드 규칙 (`src/realtime/transport.ts`)
  - 먼저 네이티브 WebSocket(`VITE_WS_URL`)으로 연결한다.
  - 이 페이지에서 WebSocket으로 한 번도 연결된 적이 없고, 연결 완료(CONNECTED) 전에 연속 2번(`MAX_NATIVE_FAILURES`) 실패하면 SockJS(`VITE_SOCKJS_URL`)로 바꾼다. 방화벽 등으로 WebSocket이 막힌 환경을 위한 것이다.
  - WebSocket으로 한 번이라도 연결됐다면, 이후 끊김은 서버 문제로 보고 WebSocket으로 계속 재연결한다.
  - 서버가 보낸 STOMP ERROR(인증·권한 거부)는 폴백 실패로 세지 않는다.
  - SockJS로 바꾼 뒤에는 새로고침 전까지 SockJS를 유지한다.
- 구독: `/user/queue/pong`, `/user/queue/errors`
- 전송: `/app/ping`
- 페이로드 타입: `src/types/events.ts`(STOMP)와 `src/types/api.ts`(REST)는 [office-teamflow-be README](https://github.com/baekcode/office-teamflow-be#readme)의 페이로드 표와 1:1로 맞춘다.

## 화면에서 확인하기

1. 백엔드와 프론트엔드를 실행하고 http://localhost:5173 에 접속한다. 로그인 화면이 나온다.
2. "회원가입"에서 이메일, 비밀번호(8자 이상), 이름을 넣고 가입한다. 로그인 화면으로 돌아오고 안내 문구가 보인다.
3. 같은 정보로 로그인한다. 홈 화면에 이름이 보이고, 상단 배지가 "연결됨 · WebSocket"이 된다.
4. Ping 버튼을 누르면 목록에 nonce, 왕복 시간(ms), 서버 시각이 추가된다.
5. 새로고침해도 로그인 상태가 유지된다(refresh 쿠키로 복원).
6. 전송 방식을 SockJS로 바꾸고 4를 반복한다.
7. 백엔드를 종료하면 "끊김 · 재연결 중"이 되고, 다시 실행하면 자동으로 "연결됨"이 된다.
   - `TEAMFLOW_JWT_SECRET` 없이 실행했다면 재시작 때 서명 키가 바뀌어 기존 access 토큰이 무효가 된다.
   - 이때는 서버가 ERROR `UNAUTHORIZED`를 보내고, 프론트가 refresh로 새 토큰을 받아 다시 연결한다. refresh 토큰은 DB에 있어서 키가 바뀌어도 쓸 수 있다.
8. 로그아웃을 누르면 로그인 화면으로 가고 연결이 끊긴다. 새로고침해도 로그인 화면이다.
9. 틀린 비밀번호로 로그인하면 "이메일 또는 비밀번호가 올바르지 않습니다."가 보인다.
10. 모바일 확인: 브라우저 개발자 도구의 기기 모드로 390×844(모바일)와 1280×800(PC)에서 1~8을 반복한다. 가로 스크롤이 없어야 한다.
11. 자동 전환 확인
    - `.env.local`의 `VITE_WS_URL`을 없는 경로(예: `ws://localhost:8080/ws-blocked`)로 바꾸고 dev 서버를 재시작한다.
    - 로그인하면 2번 실패 뒤 "연결됨 · SockJS(자동 전환)"이 된다.
    - 확인 후 원래 값으로 되돌린다.
