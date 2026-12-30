/// <reference types="vite/client" />

/** 사용하는 환경 변수 목록. 값이 없을 수 있으므로 optional이고, 검사는 `config.ts`에서 한다. */
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_WS_URL?: string
  readonly VITE_SOCKJS_URL?: string
}
