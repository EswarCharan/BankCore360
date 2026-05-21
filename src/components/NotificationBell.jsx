import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FiBell, FiX, FiCheck, FiCheckCircle } from 'react-icons/fi';
import { notificationService } from '../api/notificationService';
import { customerService } from '../api/customerService';
import { fmt } from '../utils/format';

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/**
 * `userId` is the auth-service user ID. Notifications are keyed by the
 * customer-service customerId (different number), so we resolve userId → customerId
 * first and then query notifications with that.
 */
export default function NotificationBell({ userId }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const queryClient = useQueryClient();

  // Resolve userId → customerId via customer-service (cached aggressively — it doesn't change).
  const { data: customer } = useQuery({
    queryKey: ['customer-by-user', userId],
    queryFn: () => customerService.getByUserId(userId),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  const customerId = customer?.customerId;
  const enabled = !!customerId;

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', customerId],
    queryFn: () => notificationService.getByCustomer(customerId),
    enabled,
    refetchInterval: 30000,
  });

  const unreadCount = notifications.filter(n => !n.read).length;

  const markReadMutation = useMutation({
    mutationFn: (id) => notificationService.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', customerId] }),
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllRead(customerId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications', customerId] }),
  });

  const handleClickOutside = useCallback((e) => {
    if (panelRef.current && !panelRef.current.contains(e.target)) {
      setOpen(false);
    }
  }, []);

  useEffect(() => {
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open, handleClickOutside]);

  if (!enabled) return null;

  return (
    <div ref={panelRef} style={{ position: 'relative' }}>
      {/* Bell button */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position: 'relative', border: 'none', background: 'transparent',
          color: 'rgba(255,255,255,.85)', cursor: 'pointer', padding: 6,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: 'var(--r-md)',
          transition: 'background .15s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.12)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        title="Notifications"
      >
        <FiBell size={20} />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: 2, right: 2,
            background: '#ef4444', color: '#fff',
            fontSize: 10, fontWeight: 700, lineHeight: 1,
            minWidth: 16, height: 16, borderRadius: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '0 3px',
          }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 8px)', right: 0,
          width: 360, maxHeight: 480,
          background: 'var(--c-surface)', border: '1px solid var(--c-border)',
          borderRadius: 'var(--r-lg)', boxShadow: 'var(--shadow-lg)',
          zIndex: 200, display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
        }}>
          {/* Header */}
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: 'var(--sp-3) var(--sp-4)',
            borderBottom: '1px solid var(--c-border)',
            background: 'var(--c-surface)',
          }}>
            <div style={{ fontWeight: 700, fontSize: 'var(--text-base)', color: 'var(--c-text)' }}>
              Notifications
              {unreadCount > 0 && (
                <span style={{
                  marginLeft: 'var(--sp-2)', background: '#ef4444', color: '#fff',
                  fontSize: 11, fontWeight: 600, padding: '1px 6px', borderRadius: 10,
                }}>
                  {unreadCount} new
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center' }}>
              {unreadCount > 0 && (
                <button
                  onClick={() => markAllMutation.mutate()}
                  disabled={markAllMutation.isPending}
                  title="Mark all as read"
                  style={{
                    border: 'none', background: 'none', color: 'var(--c-primary)',
                    cursor: 'pointer', fontSize: 'var(--text-xs)', fontWeight: 600,
                    display: 'flex', alignItems: 'center', gap: 4, padding: '3px 6px',
                    borderRadius: 'var(--r-sm)',
                  }}
                >
                  <FiCheckCircle size={13} /> Mark all read
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                style={{ border: 'none', background: 'none', color: 'var(--c-text-muted)', cursor: 'pointer', padding: 2 }}
              >
                <FiX size={16} />
              </button>
            </div>
          </div>

          {/* Notification list */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {isLoading ? (
              <div style={{ padding: 'var(--sp-8)', textAlign: 'center', color: 'var(--c-text-muted)' }}>
                Loading…
              </div>
            ) : notifications.length === 0 ? (
              <div style={{ padding: 'var(--sp-8)', textAlign: 'center', color: 'var(--c-text-muted)' }}>
                <FiBell size={32} style={{ marginBottom: 'var(--sp-2)', opacity: .4 }} />
                <div>No notifications yet</div>
              </div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  style={{
                    display: 'flex', gap: 'var(--sp-3)', padding: 'var(--sp-3) var(--sp-4)',
                    borderBottom: '1px solid var(--c-border)',
                    background: n.read ? 'var(--c-surface)' : 'var(--c-info-bg)',
                    cursor: n.read ? 'default' : 'pointer',
                    transition: 'background .12s',
                  }}
                  onClick={() => !n.read && markReadMutation.mutate(n.id)}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 'var(--text-sm)', fontWeight: n.read ? 500 : 700,
                      color: 'var(--c-text)', marginBottom: 2,
                    }}>
                      {n.title}
                    </div>
                    <div style={{
                      fontSize: 'var(--text-xs)', color: 'var(--c-text-2)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {n.message}
                    </div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--c-text-muted)', marginTop: 2 }}>
                      {timeAgo(n.createdAt)}
                    </div>
                  </div>
                  {!n.read && (
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: 'var(--c-primary)', flexShrink: 0, marginTop: 6,
                    }} />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
