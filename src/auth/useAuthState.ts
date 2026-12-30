import { useSyncExternalStore } from 'react'
import { getAuthState, subscribeAuthState } from '../api/session'

/** 인증 상태를 구독해 상태가 바뀌면 컴포넌트를 다시 그린다. */
export function useAuthState() {
  return useSyncExternalStore(subscribeAuthState, getAuthState)
}
