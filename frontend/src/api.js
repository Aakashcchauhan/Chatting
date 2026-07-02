import { SERVER_URL } from './socket.js';

async function request(path, options) {
  const { headers: optionHeaders, ...restOptions } = options || {};
  const res = await fetch(`${SERVER_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...optionHeaders,
    },
    ...restOptions,
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await res.json() : null;

  if (!res.ok) {
    const errorMessage = body?.error || body?.message || `Request failed: ${res.status}`;
    const error = new Error(errorMessage);
    error.status = res.status;
    error.body = body;
    throw error;
  }

  return body;
}

export const api = {
  getUsers: () => request('/api/users'),
  getConversations: (userId) => request(`/api/conversations/${userId}`),
  getMessages: (conversationId) => request(`/api/messages/${conversationId}`),
  startConversation: (userA, userB) =>
    request('/api/conversations', { method: 'POST', body: JSON.stringify({ userA, userB }) }),
  search: (userId, query) => request(`/api/search?userId=${encodeURIComponent(userId)}&query=${encodeURIComponent(query)}`),
  createAccount: (username) => request('/api/register', { method: 'POST', body: JSON.stringify({ username }) }),
  accessAccount: (username) => request('/api/auth/login', { method: 'POST', body: JSON.stringify({ username }) }),
  authByUsername: (mode, username) =>
    request('/api/auth/username', { method: 'POST', body: JSON.stringify({ mode, username }) }),
  me: (token) =>
    request('/api/auth/me', {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }),
  getNotifications: (userId) => request(`/api/notifications/${userId}`),
  markNotificationsRead: (userId) => request(`/api/notifications/${userId}/read`, { method: 'POST' }),
  sendFriendRequest: (token, username) =>
    request('/api/friends/request', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username }),
    }),
  respondFriendRequest: (token, requestId, action) =>
    request('/api/friends/respond', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ requestId, action }),
    }),
};
