import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './http'

/** 앱 전체가 공유하는 React Query 클라이언트. 4xx는 다시 보내도 결과가 같으므로 재시도하지 않는다. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 1) 재시도 정책: 4xx는 다시 보내도 결과가 같으므로 재시도하지 않고, 그 밖의 오류만 최대 2번 더 시도한다.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status < 500) && failureCount < 2,
    },
  },
})
