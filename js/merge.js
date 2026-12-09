import { mergeBudget } from './budget.js';

// Gộp dữ liệu của 2 thiết bị (máy này + file trên Dropbox/Drive).
//  - Thu chi: hợp nhất giao dịch, tôn trọng khoản đã xóa (mergeBudget).
//  - Dữ liệu người dùng tự nhập (cài đặt, tiền mặt): mỗi phần lấy bên sửa phần đó sau cùng.
//  - Ảnh chụp tài sản: gộp theo ngày.

const SECTIONS = ['settings', 'cash'];
const editTime = (s, k) => s.edits?.[k] ?? s.editedAt ?? 0; // file cũ chỉ có `editedAt` chung

export function mergeStates(local, remote) {
  // Hòa (vd máy mới chưa sửa gì, hoặc dữ liệu cũ chưa có editedAt) → ưu tiên bản trên cloud
  const edited = (k) => (editTime(local, k) > editTime(remote, k) ? local : remote);
  const snaps = new Map();
  for (const s of [...(remote.snapshots || []), ...(local.snapshots || [])]) snaps.set(s.date, s);
  return {
    ...remote,
    ...local,
    settings: edited('settings').settings,
    cash: edited('cash').cash,
    edits: Object.fromEntries(SECTIONS.map((k) => [k, Math.max(editTime(local, k), editTime(remote, k))])),
    editedAt: Math.max(local.editedAt || 0, remote.editedAt || 0),
    updatedAt: Math.max(local.updatedAt || 0, remote.updatedAt || 0),
    budget: mergeBudget(local.budget, remote.budget),
    snapshots: [...snaps.values()].sort((p, q) => p.date.localeCompare(q.date)),
  };
}
