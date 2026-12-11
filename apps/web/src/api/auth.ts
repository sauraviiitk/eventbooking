import type { AuthResponse, LoginRequest, RegisterRequest } from '@event-booking/contracts';
import { api } from '@/lib/api';

export const authApi = {
  login: (body: LoginRequest) => api.post<AuthResponse>('/auth/login', body).then((r) => r.data),
  register: (body: RegisterRequest) =>
    api.post<AuthResponse>('/auth/register', body).then((r) => r.data),
};
