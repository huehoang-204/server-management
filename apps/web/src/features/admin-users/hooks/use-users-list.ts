import { type ListUsersQuery } from '@sms/shared-types';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { userQueryKeys } from '../query-keys';
import { listUsers } from '../services/users.api';

export function useUsersList(query: ListUsersQuery) {
  return useQuery({
    queryKey: userQueryKeys.list(query),
    queryFn: () => listUsers(query),
    // Giữ trang cũ trong lúc tải trang mới → bảng không nhấp nháy khi chuyển trang/tìm kiếm.
    placeholderData: keepPreviousData,
  });
}
