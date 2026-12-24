// PACELC decision tree — Vietnamese labels, light-pill style
const H = (k) => 62 + 30 * k

// root + question
card('start', 780, 140, 440, H(2), 'Bắt đầu', 'light-red', [
  'Hệ thống có bản sao',
  '(replicated system)',
])
card('q', 740, 300, 520, H(2), 'Câu hỏi', 'orange', [
  'Có network partition không?',
  '(mạng bị chia cắt)',
])

// branches
card('pbr', 330, 500, 440, H(2), 'Có · Partition (P)', 'red', [
  'Có network partition',
  'chọn Availability hay Consistency',
])
card('ebr', 1230, 500, 440, H(2), 'Không · Else (E)', 'violet', [
  'Vận hành bình thường',
  'chọn Latency hay Consistency',
])

// leaves
card('pa', 120, 690, 400, H(3), 'Availability (A)', 'green', [
  'Vẫn phục vụ',
  'dù dữ liệu có thể cũ',
  '(stale)',
])
card('pc', 560, 690, 420, H(3), 'Consistency (C)', 'blue', [
  'Từ chối hoặc chờ',
  'để mọi lần đọc thấy',
  'bản ghi mới nhất',
])
card('el', 1020, 690, 420, H(3), 'Latency (L)', 'green', [
  'Trả lời nhanh',
  'chấp nhận lần đọc',
  'có thể cũ (stale)',
])
card('ec', 1480, 690, 420, H(3), 'Consistency (C)', 'blue', [
  'Chờ các bản sao (replicas)',
  'để lần đọc',
  'luôn mới (fresh)',
])

// class matrix
band('b5', 920, 'Bốn lớp PACELC · ví dụ theo Abadi 2012', 'yellow', 1880)
const cols = [580, 1080],
  rows = [1070, 1300]
// column headers (Else leaves)
text('hLl', cols[0] + 110, 1005, 'Else (E) · Latency (L)', { size: 'm', color: 'green' })
text('hCl', cols[1] + 110, 1005, 'Else (E) · Consistency (C)', { size: 'm', color: 'blue' })
text('rowhint', 120, 975, 'Hàng = lựa chọn ở nhánh Partition (P)', { size: 'm', color: 'grey' })
card('hA', 120, rows[0] + 30, 400, H(1), 'Partition (P) · Availability (A)', 'green', [
  'khi partition: vẫn phục vụ',
])
card('hPc', 120, rows[1] + 30, 400, H(1), 'Partition (P) · Consistency (C)', 'blue', [
  'khi partition: từ chối hoặc chờ',
])

card('pael', cols[0], rows[0], 460, H(3), 'PA/EL', 'yellow', [
  'Khi P: Availability (A)',
  'Khi E: Latency (L)',
  'Dynamo · Cassandra · Riak',
])
card('paec', cols[1], rows[0], 460, H(3), 'PA/EC', 'yellow', [
  'Khi P: Availability (A)',
  'Khi E: Consistency (C)',
  'MongoDB',
])
card('pcel', cols[0], rows[1], 460, H(3), 'PC/EL', 'yellow', [
  'Khi P: Consistency (C)',
  'Khi E: Latency (L)',
  'PNUTS',
])
card('pcec', cols[1], rows[1], 460, H(4), 'PC/EC', 'yellow', [
  'Khi P: Consistency (C)',
  'Khi E: Consistency (C)',
  'VoltDB/H-Store · Megastore',
  'BigTable/HBase',
])

card('note', 1580, 1070, 380, H(6), 'Ghi chú', 'grey', [
  'CAP chỉ xét nhánh',
  'Partition (P), vốn hiếm.',
  'PACELC xét thêm nhánh',
  'Else (E), xảy ra',
  'trong vận hành',
  'bình thường, mọi lúc.',
])

arrow('start', 'q', 'light-red')
arrow('q', 'pbr', 'red', { elbow: true, label: 'Có', from: { x: 0.5, y: 1 }, to: { x: 0.5, y: 0 } })
arrow('q', 'ebr', 'violet', {
  elbow: true,
  label: 'Không',
  from: { x: 0.5, y: 1 },
  to: { x: 0.5, y: 0 },
})
arrow('pbr', 'pa', 'green', { elbow: true, from: { x: 0.5, y: 1 }, to: { x: 0.5, y: 0 } })
arrow('pbr', 'pc', 'blue', { elbow: true, from: { x: 0.5, y: 1 }, to: { x: 0.5, y: 0 } })
arrow('ebr', 'el', 'green', { elbow: true, from: { x: 0.5, y: 1 }, to: { x: 0.5, y: 0 } })
arrow('ebr', 'ec', 'blue', { elbow: true, from: { x: 0.5, y: 1 }, to: { x: 0.5, y: 0 } })
return await finish(
  'PACELC: đánh đổi Consistency khi có và khi không có Partition',
  'Hệ thống có bản sao: khi có Partition chọn A hay C; khi bình thường (Else) chọn L hay C. Mỗi lớp = một lựa chọn ở mỗi nhánh.',
)
