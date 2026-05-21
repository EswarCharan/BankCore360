export const fmt = {
  currency: (v) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v ?? 0),

  number: (v) =>
    new Intl.NumberFormat('en-US').format(v ?? 0),

  date: (v) =>
    v ? new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(v)) : '—',

  datetime: (v) =>
    v ? new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(v)) : '—',

  maskAccount: (num) => {
    if (!num) return '—';
    const s = String(num);
    return `****${s.slice(-4)}`;
  },

  initials: (name) => {
    if (!name) return '?';
    return name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  },

  avatarColor: (name) => {
    const colors = ['#003087','#0066cc','#166534','#92400e','#7c2d12','#1e3a5f','#374151','#1d4ed8'];
    if (!name) return colors[0];
    return colors[name.charCodeAt(0) % colors.length];
  },

  emi: (principal, annualRate, tenureMonths) => {
    if (!principal || !tenureMonths) return 0;
    const r = (annualRate || 10.5) / 12 / 100;
    return Math.round((principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1));
  },
};
