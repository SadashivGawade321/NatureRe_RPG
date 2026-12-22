export function formatINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export function formatDate(isoOrYmd) {
  if (!isoOrYmd) return 'Not set';
  const d = new Date(isoOrYmd);
  if (Number.isNaN(d.getTime())) return String(isoOrYmd);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return 'Not set';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getStatusVariant(status) {
  switch (status) {
    case 'Completed':
    case 'Approved':
    case 'Synced':
      return 'success';
    case 'In Progress':
    case 'Ongoing':
    case 'Under Review':
    case 'Submitted':
      return 'info';
    case 'On Hold':
    case 'Pending Review':
    case 'Pending Sync':
    case 'Correction Required':
    case 'Upcoming':
    case 'Planned':
      return 'warning';
    case 'Rejected':
    case 'Failed':
    case 'High':
      return 'error';
    default:
      return 'neutral';
  }
}
