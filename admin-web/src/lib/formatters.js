export function formatINR(amount = 0) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function formatDate(value) {
  if (!value) return 'Just now';
  try {
    const date = typeof value?.toDate === 'function' ? value.toDate() : new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function exportRowsToCsv(filename, headers, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function productImageUrl(imageName) {
  if (!imageName) return '/products/purifier_ro_wall.jpg';
  if (imageName.startsWith('http://') || imageName.startsWith('https://')) return imageName;
  return `/products/${imageName.replace(/\.png$/i, '.jpg')}`;
}
