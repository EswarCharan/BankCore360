import client from './client';

export const notificationService = {
  getByCustomer: (customerId) =>
    client.get('/notifications', { params: { customerId } }).then((r) => r.data),

  getUnreadCount: (customerId) =>
    client.get('/notifications/unread-count', { params: { customerId } }).then((r) => r.data.count),

  markRead: (id) =>
    client.patch(`/notifications/${id}/read`).then((r) => r.data),

  markAllRead: (customerId) =>
    client.patch('/notifications/read-all', null, { params: { customerId } }).then((r) => r.data),
};
