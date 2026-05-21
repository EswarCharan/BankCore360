import client from './client';

export const authService = {
  login: (email, password) =>
    client.post('/auth/login', { email, password }).then((r) => r.data),

  registerStaff: (data) =>
    client.post('/auth/register', data).then((r) => r.data),
};
