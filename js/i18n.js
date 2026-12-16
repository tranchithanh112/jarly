// Đa ngôn ngữ (vi / en). Giao diện viết bằng tiếng Việt; khi chọn English, sau mỗi lần render
// app dịch các đoạn chữ trong DOM (text, placeholder, title…) theo từ điển bên dưới.
//  - EXACT: câu cố định (so khớp cả đoạn, đã trim)
//  - RULES: câu có số / tên chèn vào (regex, áp dụng lần lượt)

let lang = (() => {
  const browser = typeof navigator !== 'undefined' && /^vi\b/i.test(navigator.language || '') ? 'vi' : 'en';
  try { return localStorage.getItem('fin.lang') || browser; } catch { return browser; }
})();

export const getLang = () => lang;
export const locale = () => (lang === 'en' ? 'en-US' : 'vi-VN');
export function setLang(l) {
  lang = l === 'en' ? 'en' : 'vi';
  try { localStorage.setItem('fin.lang', lang); } catch { /* ignore */ }
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

const EXACT = {
  // ---- điều hướng & chung
  'Tổng quan': 'Overview', 'Thu chi': 'Budget',
  'Cài đặt': 'Settings', 'Thêm': 'Add', 'Xóa': 'Delete', 'Sửa': 'Edit',
  'Lưu': 'Save', 'Hủy': 'Cancel', 'Mở': 'Open', 'Mặc định': 'Default', 'Lên': 'Up', 'Xuống': 'Down',
  'Tiền tệ hiển thị': 'Display currency', 'Giao diện sáng / tối': 'Light / dark mode',
  'Ghi thu chi': 'Add transaction', 'Ẩn / hiện số dư': 'Hide / show balances', 'Ẩn số dư': 'Hide balances', 'Hiện số dư': 'Show balances', 'Điều hướng': 'Navigation', '☁ Chưa sync': '☁ Not synced',
  'Bấm để đồng bộ ngay': 'Tap to sync now', 'Kết nối Dropbox / Google Drive trong Cài đặt': 'Connect Dropbox / Google Drive in Settings',

  // ---- tổng quan
  'Tài sản ròng': 'Net worth', 'Dòng tiền tháng này': 'Cash flow this month', 'Tỷ lệ tiết kiệm': 'Savings rate',
  'Quỹ dự phòng': 'Emergency fund', 'Tháng này': 'This month',
  'Nhập thu chi ở tab Thu chi': 'Add income & expenses in Budget',
  'Tiền mặt · nhập chi tiêu ở tab Thu chi để tính số tháng': 'Cash · add expenses in Budget to compute months',
  'Sức khỏe tài chính:': 'Financial health:',
  'Tổng hợp từ tỷ lệ tiết kiệm, quỹ dự phòng, nợ và việc giữ đúng ngân sách hũ.':
    'Combines savings rate, emergency fund, debt and sticking to your jar budgets.',
  'Nợ / thu nhập': 'Debt / income', 'Giữ đúng ngân sách hũ': 'Staying within jar budgets',
  'Rất tốt': 'Excellent', 'Khá': 'Good', 'Trung bình': 'Fair', 'Cần cải thiện': 'Needs work', 'Chưa đủ dữ liệu': 'Not enough data',
  'Nhập thu chi để tính điểm.': 'Add income and expenses to get a score.',
  'Chưa có dữ liệu thu chi — vào tab': 'No budget data yet — open the',
  'để thêm lương (định kỳ) và các khoản chi.': 'tab to add your salary (recurring) and expenses.',
  'Phân bổ tài sản': 'Asset allocation', 'Theo tài khoản': 'By account',
  'Thu chi 6 tháng': 'Income & spending, 6 months', 'Chưa có dữ liệu thu chi.': 'No budget data yet.',
  'Tài sản ròng theo thời gian': 'Net worth over time',
  'Mỗi ngày lưu 1 điểm khi số dư thay đổi.': 'One point is saved per day when your balances change.',
  'Cần ít nhất 2 ngày dữ liệu để vẽ biểu đồ.': 'Need at least 2 days of data to draw the chart.',
  'Tiền mặt & tài sản khác': 'Cash & other assets',
  'Tự cộng/trừ theo thu chi · tính vào quỹ dự phòng': 'Auto-adjusted by transactions · counts toward emergency fund',
  'Sửa số dư': 'Edit balance', 'Chưa có — tiền gửi ngân hàng, tiền mặt, vàng…': 'None yet — bank deposits, cash, gold…',
  'Tên (vd: Tiết kiệm VCB)': 'Name (e.g. Savings account)', 'Số dư (vd 52tr)': 'Balance (e.g. 52m)',
  'Nợ': 'Debts', 'Không có nợ': 'No debts', 'Sửa dư nợ': 'Edit balance',
  'Thẻ tín dụng, vay mua nhà/xe, vay người quen…': 'Credit cards, mortgage/car loans, personal loans…',
  'Tên khoản nợ': 'Debt name', 'Dư nợ': 'Balance', 'Trả / tháng': 'Payment / month', 'Lãi %/năm': 'Rate %/yr',
  'Thu': 'Income', 'Tiêu dùng': 'Spending', 'Để dành & đầu tư': 'Saved & invested', 'Khác': 'Other',

  // ---- thu chi
  'Tháng trước': 'Previous month', 'Tháng sau': 'Next month', 'Chi': 'Expense',
  'Số tiền — vd 45k, 1.2tr': 'Amount — e.g. 45k, 1.2m', 'Ghi chú (tuỳ chọn)': 'Note (optional)',
  'Tự cộng/trừ vào tài khoản': 'Auto-apply to account', 'Không trừ vào tài khoản': "Don't apply to an account",
  'Thu nhập': 'Income', 'Thiết yếu + Hưởng thụ': 'Essentials + Fun', 'Chưa phân bổ': 'Unallocated',
  'Thu − tiêu − để dành': 'Income − spending − saved', '(Thu − tiêu dùng) / thu': '(Income − spending) / income',
  'Các hũ tháng này': 'Jars this month', 'Chi theo danh mục': 'Spending by category', 'Chưa có khoản chi.': 'No expenses yet.',
  '6 tháng gần nhất': 'Last 6 months', 'Giao dịch': 'Transactions', 'định kỳ': 'recurring',
  'Chưa có giao dịch trong tháng.': 'No transactions this month.',
  'Thiết lập hũ, khoản định kỳ & danh mục': 'Jars, recurring items & categories',
  'Lưu tỷ lệ': 'Save ratios', 'Quỹ dự phòng mục tiêu (tháng)': 'Emergency fund target (months)',
  'Khoản định kỳ (tự thêm mỗi tháng)': 'Recurring items (added automatically)',
  'Khoản': 'Item', 'Số tiền': 'Amount', 'Ngày': 'Date', 'Chu kỳ': 'Frequency', 'Từ tháng': 'From month',
  'Chưa có — vd Lương ngày 5, Netflix 3 tháng/lần.': 'None yet — e.g. salary on the 5th, Netflix every 3 months.',
  'Số tiền (vd 15tr)': 'Amount (e.g. 15m)', 'Ngày trong tháng (1–28)': 'Day of month (1–28)',
  'Tháng trả lần đầu (tính từ đó theo chu kỳ)': 'First payment month (repeats from there)', 'Ghi chú': 'Note',
  'Thêm danh mục': 'Add category', 'Tên danh mục': 'Category name', 'thu': 'income',
  'Hằng tháng': 'Monthly', '2 tháng/lần': 'Every 2 months', '3 tháng/lần': 'Every 3 months', '6 tháng/lần': 'Every 6 months', 'Hằng năm': 'Yearly',
  'Chọn danh mục': 'Pick a category', 'Số tiền không hợp lệ': 'Invalid amount',
  'Số tiền không hợp lệ (vd 45k, 1.2tr, 150000)': 'Invalid amount (e.g. 45k, 1.2m, 150000)', 'Số không hợp lệ': 'Invalid number',
  'Đã lưu tỷ lệ hũ': 'Jar ratios saved',
  'Xóa khoản định kỳ này? (Các giao dịch đã sinh vẫn được giữ)': 'Delete this recurring item? (Existing transactions are kept)',
  'Xóa khoản nợ này?': 'Delete this debt?',

  // bảng sửa số dư / dư nợ (Tổng quan)
  'Nhập số dư thực tế hiện tại (xem trong app ngân hàng). Các khoản thu chi ghi sau lúc này sẽ tự cộng / trừ vào số dư.':
    'Enter the actual current balance (check your banking app). Entries recorded after this are added / subtracted automatically.',
  'Nhập số tiền còn nợ hiện tại.': 'Enter the amount still owed.', 'Nhập số tiền hợp lệ': 'Enter a valid amount',
  'Không tìm thấy tài khoản này — có thể vừa bị xóa trên máy khác': 'Account not found — it may have just been deleted on another device',
  'Không tìm thấy khoản nợ này — có thể vừa bị xóa trên máy khác': 'Debt not found — it may have just been deleted on another device',

  // thu chi (giao diện mới)
  'Báo cáo': 'Report', 'Thiết lập': 'Setup', '+ Ghi khoản mới': '+ New entry', 'Ghi khoản mới': 'New entry',
  'Ghi khoản đầu tiên': 'Add your first entry', 'Ghi khoản thu': 'Add income',
  'Thu vào': 'Income', 'Tiêu': 'Spent', 'Để dành': 'Saved', 'Hôm qua': 'Yesterday',
  'Còn tiêu được': 'Left to spend', 'Còn tiêu được tháng này': 'Left to spend this month', 'Còn lại': 'Left over',
  'Đã tiêu quá': 'Over budget by', 'Xem 4 hũ': 'Show 4 jars', 'Ẩn 4 hũ': 'Hide 4 jars',
  'Ghi lương hoặc thu nhập để biết còn tiêu được bao nhiêu.': 'Add your salary or other income to see how much you can still spend.',
  'Tài khoản': 'Account', 'nghìn': 'thousand', 'triệu': 'million', 'Đóng': 'Close',
  'Sửa khoản chi': 'Edit expense', 'Sửa khoản thu': 'Edit income', 'Lưu khoản chi': 'Save expense', 'Lưu khoản thu': 'Save income',
  'Lưu thay đổi': 'Save changes', 'Không bắt buộc': 'Optional', 'Xóa khoản này': 'Delete this entry',
  'Nhập số tiền lớn hơn 0': 'Enter an amount greater than 0', 'Chọn ngày': 'Pick a date',
  'Không tìm thấy khoản này — có thể vừa bị xóa trên máy khác': "Couldn't find this entry — it may have just been deleted on another device",
  'Đã cập nhật khoản chi': 'Expense updated', 'Đã cập nhật khoản thu': 'Income updated',
  'Đã khôi phục khoản chi': 'Expense restored', 'Đã khôi phục khoản thu': 'Income restored',
  'Tiêu vào đâu': 'Where your money went', 'Chưa có khoản tiêu nào trong tháng.': 'No spending this month.',
  'Chưa có khoản để dành nào trong tháng.': 'Nothing saved or invested this month.',
  'Khoản tự động hằng tháng': 'Recurring entries', '+ Thêm': '+ Add', 'Chưa có khoản tự động nào.': 'No recurring entries yet.',
  'Lương, tiền nhà, hóa đơn… tự ghi vào đúng ngày, không cần nhập tay mỗi tháng.': 'Salary, rent, bills… are logged automatically on their day — no need to enter them every month.',
  'Sửa khoản tự động': 'Edit recurring entry', 'Thêm khoản tự động': 'Add recurring entry', 'Xóa khoản tự động': 'Delete recurring entry',
  'Vào ngày': 'Day of month', 'Lặp lại': 'Repeat', 'Bắt đầu từ': 'Starting from',
  'Thay đổi áp dụng cho các lần sau; các khoản đã ghi giữ nguyên.': 'Changes apply from now on; entries already logged stay as they are.',
  'Đã xóa khoản tự động (các khoản đã ghi vẫn giữ)': 'Recurring entry deleted (entries already logged are kept)',
  'Đã khôi phục khoản tự động': 'Recurring entry restored',
  'Chia thu nhập': 'Income split',
  'Mỗi khi có thu nhập, app chia theo tỷ lệ này để tính "Còn tiêu được" và mục tiêu để dành.': 'Whenever income comes in, the app splits it by these ratios to work out "Left to spend" and your savings targets.',
  'chi tiêu cần thiết': 'must-have spending', 'chi cho bản thân': 'spending on yourself', 'tiền để dành': 'money set aside', 'tiền đầu tư': 'money invested',
  'Quỹ dự phòng nên đủ mấy tháng chi tiêu': 'Emergency fund target (months of spending)', 'Tổng 100% ✓': 'Total 100% ✓',
  'Số tháng quỹ dự phòng phải từ 1 đến 24': 'Emergency fund months must be between 1 and 24', 'Đã lưu cách chia thu nhập': 'Income split saved',
  'Sửa danh mục': 'Edit category', 'Xóa danh mục': 'Delete category', 'Biểu tượng': 'Icon', 'Thuộc hũ': 'Jar', 'Ví dụ: Tiền nhà': 'e.g. Rent',
  'Nhập tên danh mục': 'Enter a category name', 'Đã có danh mục tên này': 'A category with this name already exists',
  'Không tìm thấy danh mục này — có thể vừa bị xóa trên máy khác': "Couldn't find this category — it may have just been deleted on another device",

  'Tất cả': 'All', 'Trạng thái': 'Status', 'Tổng': 'Total', 'Hôm nay': 'Today', '%': '%',

  // ---- cài đặt
  'Thứ tự tab': 'Tab order', 'Lưu riêng trên thiết bị này.': 'Saved on this device only.',
  'Đồng bộ đám mây (JSON)': 'Cloud sync (JSON)', 'Kết nối Dropbox': 'Connect Dropbox',
  'Kết nối Google Drive': 'Connect Google Drive', 'Ngắt kết nối': 'Disconnect', 'Đồng bộ ngay': 'Sync now',
  '↑ Ghi đè lên cloud': '↑ Overwrite cloud', '↓ Tải từ cloud (ghi đè máy này)': '↓ Download from cloud (overwrite this device)',
  'Tự động đồng bộ khi mở app và sau mỗi thay đổi': 'Auto-sync on open and after every change',
  'Hiển thị & tính toán': 'Display & calculation', 'Tiền tệ chính': 'Home currency',
  '(thu chi, nợ — đổi sau không quy đổi số đã ghi)': '(budget, debts; changing it later does not convert saved amounts)',
  'Sao lưu thủ công': 'Manual backup', 'Xuất JSON': 'Export JSON', 'Nhập JSON': 'Import JSON',
  'Xóa toàn bộ dữ liệu': 'Delete all data',
  'Giao diện': 'Appearance', 'Ngôn ngữ': 'Language', 'Chế độ': 'Mode',
  'Tự động': 'Auto', 'Sáng': 'Light', 'Tối': 'Dark', 'Màu sắc': 'Color theme',
  'Đồng': 'Bronze', 'Trong suốt': 'Glass',

  'Đã kết nối Google Drive': 'Google Drive connected', 'Đã ngắt kết nối': 'Disconnected', 'Đã nhận dữ liệu từ cloud': 'Received data from cloud',
  'Đã tải lên cloud': 'Uploaded to cloud', 'Đã gộp dữ liệu 2 bên': 'Merged both sides', 'Đã đồng bộ': 'In sync',
  'Đã ghi đè lên cloud': 'Cloud overwritten', 'Đã tải từ cloud': 'Downloaded from cloud', 'Chưa có file trên cloud': 'No file on cloud yet',
  'Dữ liệu trên máy này sẽ bị thay bằng dữ liệu trên cloud. Tiếp tục?': 'Data on this device will be replaced by the cloud copy. Continue?',
  'Đã lưu cài đặt': 'Settings saved', 'Đã nhập dữ liệu': 'Data imported',

  'Xóa TOÀN BỘ dữ liệu trên máy này? Nếu đang bật tự động đồng bộ, file trên cloud cũng sẽ bị ghi đè. Hãy xuất JSON trước nếu cần.':
    'Delete ALL data on this device? If auto-sync is on, the cloud file will be overwritten too. Export JSON first if needed.',
  'Đã kết nối Dropbox': 'Dropbox connected',
  'Redirect URI cần khai báo:': 'Required redirect URI:',
  'Giao diện: theo hệ thống': 'Mode: follow system', 'Giao diện: sáng': 'Mode: light', 'Giao diện: tối': 'Mode: dark',
  'File JSON không đúng định dạng': 'Invalid JSON file', 'Chưa kết nối Dropbox / Google Drive': 'Dropbox / Google Drive not connected',
  'Chưa có Dropbox App Key': 'Missing Dropbox App Key', 'Chưa có Google Client ID': 'Missing Google Client ID',

  'Đã có bản mới — chạm để cập nhật': 'A new version is available — tap to update',
  'Phiên đăng nhập Dropbox không hợp lệ, hãy thử lại': 'Invalid Dropbox sign-in session, please try again',
  'Đã hủy kết nối Dropbox': 'Dropbox connection cancelled',

  'Mục tiêu tài sản': 'Net worth goal', 'vd 1 tỷ, 500tr, 50000': 'e.g. 1b, 500m, 50000', 'Đã đạt mục tiêu.': 'Goal reached.',
  'Tài sản ròng bạn muốn đạt. App hiện tiến độ và ước tính khi nào đạt dựa trên mức để dành hằng tháng.': 'The net worth you want to reach. The app shows progress and estimates when you will get there from your monthly savings.',
  'Xóa mục tiêu tài sản?': 'Delete the net worth goal?',
  'Chi tiêu': 'Spending', 'Chưa nhập thu chi': 'No budget entries',

  // ---- biểu đồ theo thời gian
  '1T': '1M', '3T': '3M', '6T': '6M', '1N': '1Y', 'từ đầu': 'since start',
  'Chưa đủ dữ liệu — cần ít nhất 2 ngày.': 'Not enough data yet — needs at least 2 days.',

  // thông báo thao tác
  'Hoàn tác': 'Undo', 'Nhập tên': 'Enter a name',
  'Đã bỏ khoản vừa ghi': 'Entry removed', 'Xem tổng kết': 'See summary', 'Tiêu nhiều nhất': 'Top spending',
  'Tháng này chưa ghi thu nhập.': 'No income recorded this month.', 'Xem chi tiết ở Thu chi': 'See details in Budget',
  'Gõ nhanh: cà phê 35k, grab 50k hôm qua 8h tối…': 'Quick add: coffee 4.5, lunch 12 yesterday 1pm…', 'Giờ': 'Time',
  'Hiểu là': 'Understood as', 'chưa rõ danh mục': 'category unclear', 'chưa có số tiền': 'no amount',
  'Đã bỏ các khoản vừa ghi': 'Entries removed', 'Ghi lại khoản này hôm nay': 'Log this again today', 'Gõ nhanh số tiền và danh mục': 'Quick add amount and category', 'Đã khôi phục mục tiêu': 'Goal restored',
  'Dư nợ (vd 52tr)': 'Balance (e.g. 52tr)', 'Trả / tháng (vd 3tr)': 'Monthly payment (e.g. 3tr)',
  'Google Drive cần đăng nhập lại — bấm ☁ để đồng bộ': 'Google Drive needs you to sign in again — tap ☁ to sync', 'Hay ghi': 'Frequent', 'Sắp đến hạn:': 'Coming up:', 'mới': 'new',
  'Tìm khoản: ghi chú, danh mục, tài khoản…': 'Search: note, category, account…', 'Tìm giao dịch': 'Search transactions',
  'Cập nhật →': 'Update →', 'So với tháng trước': 'Vs last month',
  'Xem thu chi tháng này': "See this month's budget", 'Xem 4 hũ ở tab Thu chi': 'See the 4 jars in Budget',
  'Tới mục Tiền mặt': 'Go to Cash', 'Tới mục Nợ': 'Go to Debts',
  'Không lưu được vào máy (bộ nhớ trình duyệt đầy). Hãy Xuất JSON để sao lưu.': "Couldn't save on this device (browser storage is full). Export JSON to back up.",
  'Dữ liệu trên cloud sẽ bị thay bằng dữ liệu trên máy này. Tiếp tục?': 'Cloud data will be replaced with the data on this device. Continue?',
  'Dữ liệu trên máy này sẽ bị thay bằng dữ liệu trong file. Tiếp tục?': "This device's data will be replaced with the file's data. Continue?",
  'Đã bật tự động đồng bộ': 'Auto sync on', 'Đã tắt tự động đồng bộ': 'Auto sync off',
  'File không phải JSON hợp lệ': 'The file is not valid JSON',
  'Đã xóa toàn bộ dữ liệu trên máy này': 'All data on this device deleted',
  'Đã xóa mục tiêu': 'Goal deleted', 'Đã lưu mục tiêu': 'Goal saved',
};

// Danh mục & hũ mặc định (xuất hiện chen trong chuỗi, vd "🍜 Ăn uống", "Hũ Thiết yếu")
const TERMS = [
  ['Hóa đơn & điện thoại', 'Bills & phone'], ['Cafe & đi chơi', 'Coffee & going out'], ['Gửi tiết kiệm', 'Savings deposit'],
  ['Mua CK / quỹ', 'Buy stocks / funds'], ['Thu nhập phụ', 'Side income'], ['Gửi gia đình', 'Family support'],
  ['Nạp crypto', 'Crypto deposit'], ['Lãi đầu tư', 'Investment income'], ['Quỹ dự phòng', 'Emergency fund'],
  ['Ăn uống', 'Food'], ['Di chuyển', 'Transport'], ['Sức khỏe', 'Health'], ['Trả nợ', 'Debt payment'], ['Mua sắm', 'Shopping'],
  ['Du lịch', 'Travel'], ['Giải trí', 'Entertainment'], ['Quà tặng', 'Gifts'], ['Thu khác', 'Other income'],
  ['Thưởng', 'Bonus'], ['Lương', 'Salary'],
  ['Thiết yếu', 'Essentials'], ['Tiết kiệm', 'Savings'], ['Đầu tư', 'Investing'], ['Hưởng thụ', 'Fun'],
  ['Hũ ', 'Jar '],
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Vài chữ nghĩa khác nhau tùy tab nên không dùng chung được: "Danh mục" là Categories ở tab Thu chi và các bảng của nó;
// "Tháng 10/2026" ở Tổng quan vẫn là "Month 10/2026", ở Thu chi là "Oct 2026".
const BUDGET_SCOPE = '#tab-budget, .sheet-dlg';
const BUDGET_ONLY = [
  [/^Danh mục$/, 'Categories'],
  [/^Tháng (\d+)\/(\d{4})$/, (m, a, y) => `${MONTHS[a - 1]} ${y}`],
];

const RULES = [
  [/^Tháng (\d\d\/\d{4})$/, 'Month $1'],
  [/^(.+) so với tháng trước$/, '$1 vs last month'],
  [/^Để dành & đầu tư (.+)$/, 'Saved & invested $1'],
  [/^của (.+)$/, 'of $1'],
  [/^Còn (.+) · nhập thu chi vài tháng để ước tính ngày đạt$/, '$1 to go · log a few months of budget to estimate a date'],
  [/^Còn (.+?)( · dự kiến đạt khoảng)?$/, (m, v, eta) => `${v} to go` + (eta ? ' · expected around' : '')],
  [/^\(~(\d+) tháng\), với mức tăng ~(.+)\/tháng (từ thu chi|theo xu hướng tài sản)$/,
    (m, n, v, from) => `(~${n} months), growing ~${v}/month ${from === 'từ thu chi' ? 'from your budget' : 'on the net worth trend'}`],
  // thời gian tương đối & đơn vị
  [/^([▲▼] .+) so với (\d+) ngày trước$/, '$1 vs $2 days ago'],
  [/(\d+) phút trước/g, '$1 min ago'], [/(\d+) giờ trước/g, '$1 h ago'], [/(\d+) ngày trước/g, '$1 d ago'],
  [/vừa xong/g, 'just now'], [/chưa bao giờ/g, 'never'],
  [/^Tháng (\d+)\/(\d+)$/, (m, a, y) => `${MONTHS[a - 1]} ${y}`],
  [/^(\d+),(\d) tháng$/, '$1.$2 months'],
  [/^([\d.,]+) tháng$/, '$1 months'],
  [/^TB (\d+) tháng gần nhất$/, 'Avg of last $1 months'],
  [/^Thu (.+) · tiêu (.+)$/, 'In $1 · spent $2'],
  [/^Tiền mặt (.+)$/, 'Cash $1'],
  [/^Tài sản (.+?)( − nợ (.+))?$/, (m, a, _d, d) => `Assets ${a}${d ? ` − debt ${d}` : ''}`],
  [/^Trả hằng tháng (.+)$/, 'Monthly payments $1'],
  [/Chốt (.+?) lúc (.+?)(\s*·|$)/, 'Set $1 at $2$3'], [/từ (\d+) khoản thu chi/, 'from $1 transactions'],
  [/%\/năm/g, '%/yr'], [/\/th$/, '/mo'],
  // sức khỏe tài chính
  [/^Tỷ lệ tiết kiệm dưới 10% — thử giảm hũ Hưởng thụ hoặc tăng thu nhập\.$/, 'Savings rate below 10% — trim the Fun jar or grow income.'],
  [/^Nên nâng tỷ lệ tiết kiệm lên ≥ 30% khi còn sống cùng gia đình\.$/, 'Aim for a savings rate ≥ 30% while living with family.'],
  [/^Quỹ dự phòng mới đủ (\d+),(\d) tháng chi tiêu, mục tiêu (\d+) tháng \(tiền mặt\)\.$/, 'Emergency fund covers $1.$2 months of spending; target is $3 months (cash).'],
  [/^Tiền trả nợ chiếm (\d+)% thu nhập — nên dưới 30%\.$/, 'Debt payments take $1% of income — keep it under 30%.'],
  [/^(\d+) hũ tiêu dùng \(Thiết yếu \/ Hưởng thụ\) đang vượt hạn mức tháng này\.$/, '$1 spending jar(s) (Essentials / Fun) are over budget this month.'],
  // thu chi
  [/^Chia thu nhập (.+) theo tỷ lệ$/, 'Splitting income $1 by ratio'],
  [/^vượt mục tiêu (.+)$/, 'above target by $1'], [/^vượt (.+)$/, 'over by $1'], [/^còn (.+)$/, '$1 left'], [/^cần thêm (.+)$/, '$1 to go'],
  [/ · hạn mức$/, ' · limit'], [/ · mục tiêu$/, ' · target'],
  [/^(\d+) khoản$/, '$1 items'],
  [/^\(tổng (\d+)%( — cần bằng 100%)?\)$/, (m, a, b) => `(total ${a}%${b ? ' — must equal 100%' : ''})`],
  [/^Tỷ lệ các hũ$/, 'Jar ratios'],
  [/^Đã lưu khoản thu (.+)$/, 'Income saved: $1'], [/^Đã lưu khoản chi (.+)$/, 'Expense saved: $1'],
  [/^Lưu (\d+) khoản$/, 'Save $1 entries'], [/^Đã lưu (\d+) khoản$/, 'Saved $1 entries'],
  [/^Dòng (\d+): chưa rõ danh mục$/, 'Line $1: category unclear'], [/^Dòng (\d+): chưa có số tiền$/, 'Line $1: no amount'],
  [/^Tổng tỷ lệ đang là (\d+)%, cần bằng 100%$/, 'Ratios add up to $1%, they must equal 100%'],
  [/^(\d+) tháng$/, '$1 months'],
  // bảng sửa số dư / dư nợ (Tổng quan)
  [/^Sửa số dư · (.+)$/, 'Edit balance · $1'], [/^Sửa dư nợ · (.+)$/, 'Edit debt · $1'], [/^Số tiền \((\w+)\)$/, 'Amount ($1)'],
  // cài đặt
  [/^Trạng thái: đã kết nối$/, 'Status: connected to'],
  [/^Trạng thái: chưa kết nối\.\s+File:$/, 'Status: not connected. File:'],
  [/^· lần sync cuối (.+?)\.\s+File:$/, '· last sync $1. File:'],
  [/^\. Khi đồng bộ, thu chi [\s\S]*$/, '. When you sync, budget entries from every device are merged (nothing is lost); data you typed in takes the most recent edit.'],
  [/^\(trống = (.+)\)$/, '(empty = $1)'],
  [/^Xuất \/ nhập toàn bộ dữ liệu (.|\n)*$/, 'Export / import all data (budget, cash, debts, settings) as JSON. Sign-in tokens are not included.'],
  // thông báo thao tác (cụ thể trước, chung sau)
  [/^Đã xuất file (.+)$/, 'Exported $1'],
  [/^Đã cập nhật số dư (.+)$/, 'Updated balance of $1'],
  [/^Đã cập nhật dư nợ (.+)$/, 'Updated debt balance of $1'],
  [/^Đã thêm khoản nợ (.+)$/, 'Added debt $1'],
  [/^Đã xóa khoản nợ (.+)$/, 'Deleted debt $1'],
  [/^Đã khôi phục khoản nợ (.+)$/, 'Restored debt $1'],
  [/^Tổng kết tháng (.+)$/, 'Month in review $1'],
  [/^Bạn giữ lại được (\d+)% thu nhập\.$/, 'You kept $1% of your income.'],
  [/^Bạn tiêu nhiều hơn thu nhập (.+)\.$/, 'You spent $1 more than you earned.'],
  [/^(.+) cao gấp (\d+) lần mức thường \(~(.+)\)\. Đúng thì bấm Lưu lần nữa\.$/, '$1 is $2× your usual (~$3). Tap Save again if correct.'],
  // thu chi (giao diện mới) — các câu "Đã … khoản / danh mục" phải đứng trước 3 câu chung bên dưới
  [/^Chưa có khoản nào trong tháng (\d+)\/(\d{4})$/, (m, a, y) => `No entries in ${MONTHS[a - 1]} ${y}`],
  [/^Đã tiêu (\d+)% ngân sách$/, 'Spent $1% of budget'], [/^Đã tiêu (.+) \/ (.+)$/, 'Spent $1 / $2'],
  [/^≈ (.+) mỗi ngày$/, '≈ $1 a day'],
  [/^Theo tốc độ này: vượt (.+) cuối tháng$/, 'At this pace: $1 over by month end'],
  [/^Theo tốc độ này: cuối tháng còn dư (.+)$/, 'At this pace: $1 left at month end'],
  [/^Đối chiếu số dư$/, 'Reconcile balance'], [/^· (\d+) ngày chưa cập nhật$/, '· not updated for $1 days'],
  [/^(\d+) khoản · (.+)$/, '$1 entries · $2'],
  [/^Không tìm thấy khoản nào khớp “(.+)”$/, 'No entries match “$1”'],
  [/^(.+) · ngày (\d+)$/, '$1 · on the $2'], [/^đã để (.+) \/ mục tiêu (.+)$/, 'saved $1 / target $2'],
  [/Tự động hằng tháng/g, 'Recurring'],
  [/^Tháng này bạn giữ lại được (\d+)% thu nhập\.$/, 'This month you kept $1% of your income.'],
  [/^Tháng này bạn tiêu nhiều hơn thu nhập (.+)\.$/, 'This month you spent $1 more than you earned.'],
  [/^Ngày (\d+)(?: · (Hằng tháng|Hằng năm|(\d+) tháng\/lần))?( · .+)?$/, (m, d, e, n, rest = '') =>
    `Day ${d}` + (e ? ` · ${e === 'Hằng tháng' ? 'Monthly' : e === 'Hằng năm' ? 'Yearly' : `Every ${n} months`}` : '') + rest],
  [/^Danh mục (thu|chi)$/, (m, k) => `${k === 'thu' ? 'Income' : 'Expense'} category`],
  [/^Đã xóa khoản (chi|thu) (.+)$/, (m, k, v) => `${k === 'chi' ? 'Expense' : 'Income'} deleted: ${v}`],
  [/^Đã lưu khoản tự động (.+?)(?: · đã ghi (\d+) khoản đến hôm nay)?$/, (m, name, n) =>
    `Recurring entry saved: ${name}` + (n ? ` · ${n} ${n === '1' ? 'entry' : 'entries'} logged up to today` : '')],
  [/^Đã (lưu|thêm|xóa|khôi phục) danh mục (.+)$/, (m, v, n) =>
    `Category ${{ 'lưu': 'saved', 'thêm': 'added', 'xóa': 'deleted', 'khôi phục': 'restored' }[v]}: ${n}`],
  [/^Không xóa được: còn (\d+) khoản dùng danh mục này$/, (m, n) =>
    `Can't delete: ${n} ${n === '1' ? 'entry still uses' : 'entries still use'} this category`],
  [/^Tổng (\d+)% — cần đúng 100%$/, 'Total $1% — must be exactly 100%'],
  [/^Đã khôi phục (.+)$/, 'Restored $1'],
  [/^Đã thêm (.+)$/, 'Added $1'],
  [/^Đã xóa (.+)$/, 'Deleted $1'],
];

const TERMS_RE = TERMS.map(([vi, en]) => [new RegExp(vi.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'), 'g'), en]);

/** Dịch 1 chuỗi (giữ nguyên khoảng trắng đầu/cuối). scope = 'budget' khi chuỗi nằm trong tab Thu chi (xem BUDGET_ONLY). */
export function tr(s, scope) {
  if (lang === 'vi' || s == null) return s;
  const str = String(s);
  const core = str.trim();
  if (!core) return str;
  if (scope === 'budget') {
    for (const [re, rep] of BUDGET_ONLY) if (re.test(core)) return str.replace(core, core.replace(re, rep));
  }
  let out = EXACT[core];
  if (out == null) {
    if (!/[À-ỹ]/i.test(core)) return str; // không có dấu tiếng Việt → giữ nguyên
    out = core;
    for (const [re, rep] of RULES) {
      if (re.test(out)) {
        re.lastIndex = 0;
        out = out.replace(re, rep);
      }
      re.lastIndex = 0;
    }
    for (const [re, en] of TERMS_RE) out = out.replace(re, en);
  }
  return str.replace(core, out);
}

const ATTRS = ['placeholder', 'title', 'aria-label', 'label'];

/** Dịch toàn bộ chữ trong 1 vùng DOM. */
export function translateDom(root) {
  if (lang === 'vi' || !root) return;
  const scopeOf = (el) => (el?.closest(BUDGET_SCOPE) ? 'budget' : undefined);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    if (n.parentElement?.closest('script,style,code,[data-raw]')) continue; // data-raw: chữ người dùng tự nhập (ghi chú, tên tài khoản)
    const v = tr(n.nodeValue, scopeOf(n.parentElement));
    if (v !== n.nodeValue) n.nodeValue = v;
  }
  for (const el of [root, ...root.querySelectorAll('[placeholder],[title],[aria-label],optgroup[label]')]) {
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v) {
        const t = tr(v, scopeOf(el));
        if (t !== v) el.setAttribute(a, t);
      }
    }
  }
}

// confirm / prompt dùng chuỗi tiếng Việt trong code → dịch khi hiển thị
if (typeof window !== 'undefined' && window.confirm) {
  const nativeConfirm = window.confirm.bind(window);
  const nativePrompt = window.prompt.bind(window);
  window.confirm = (m) => nativeConfirm(tr(m));
  window.prompt = (m, d) => nativePrompt(tr(m), d);
  document.documentElement.lang = lang;
}
