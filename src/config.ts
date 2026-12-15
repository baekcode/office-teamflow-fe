function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(`환경 변수 ${name}이(가) 없습니다. .env.example을 .env.local로 복사하세요.`)
  }
  return value
}

export const config = {
  apiBaseUrl: required('VITE_API_BASE_URL', import.meta.env.VITE_API_BASE_URL),
  wsUrl: required('VITE_WS_URL', import.meta.env.VITE_WS_URL),
  sockJsUrl: required('VITE_SOCKJS_URL', import.meta.env.VITE_SOCKJS_URL),
}
