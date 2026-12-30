/** 필수 환경 변수가 비어 있으면 앱 시작 시점에 바로 실패시켜, 잘못된 주소로 조용히 요청하는 일을 막는다. */
function required(name: string, value: string | undefined): string {
  // 1) 필수값 검사: 비어 있으면 시작 시점에 바로 실패시켜, 잘못된 주소로 조용히 요청하는 일을 막는다.
  if (!value) {
    throw new Error(`환경 변수 ${name}이(가) 없습니다. .env.example을 .env.local로 복사하세요.`)
  }
  return value
}

/** 빌드 시점에 주입되는 VITE_* 환경 변수 모음. 주소는 코드에 하드코딩하지 않는다. */
export const config = {
  apiBaseUrl: required('VITE_API_BASE_URL', import.meta.env.VITE_API_BASE_URL),
  wsUrl: required('VITE_WS_URL', import.meta.env.VITE_WS_URL),
  sockJsUrl: required('VITE_SOCKJS_URL', import.meta.env.VITE_SOCKJS_URL),
}
