// Cấu trúc điều hướng. Mỗi mục là 1 tab.
export const NAV = [
  { id: 'overview', label: 'Tổng quan', icon: 'home' },
  { id: 'budget', label: 'Thu chi', icon: 'wallet' },
  { id: 'settings', label: 'Cài đặt', icon: 'gear' },
];

const KEY = 'fin.tabOrder';

/** Thứ tự tab (riêng từng thiết bị). Tab mới / thiếu được thêm vào cuối. */
export function tabOrder() {
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { /* ignore */ }
  const ids = NAV.map((n) => n.id);
  const order = saved.filter((id) => ids.includes(id));
  for (const id of ids) if (!order.includes(id)) order.push(id);
  return order.map((id) => NAV.find((n) => n.id === id));
}

export function setTabOrder(ids) {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* ignore */ }
}

export function resetTabOrder() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export const navItem = (tab) => NAV.find((n) => n.id === tab) || NAV[0];
