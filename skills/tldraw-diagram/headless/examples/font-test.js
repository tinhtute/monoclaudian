const rt2 = (lines) => ({
  type: 'doc',
  content: lines.map((l) => ({ type: 'paragraph', content: [{ type: 'text', text: l }] })),
})
const t = 'Có network partition không? · Hệ thống có bản sao · Từ chối hoặc chờ · Độ trễ · ễ ợ ự ẵ ỗ'
;['draw', 'sans', 'serif', 'mono'].forEach((f, i) =>
  editor.createShape({
    type: 'text',
    x: 0,
    y: i * 80,
    props: { richText: rt2([f + ': ' + t]), font: f, size: 'm' },
  }),
)
return { ok: 1 }
