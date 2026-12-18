// A minimal WebM muxer for test clips: one VP8 track, one cluster, no cues.
// The browser encodes the frames (WebCodecs); this wraps them so a <video> can play them.
// (MediaRecorder produces empty files in Playwright's Chrome on some machines.)

export interface Frame {
  /** VP8 data */
  data: Buffer
  /** milliseconds */
  ms: number
  key: boolean
}

const id = (hex: number) => {
  const bytes: number[] = []
  for (let v = hex; v > 0; v = Math.floor(v / 256)) bytes.unshift(v & 255)
  return Buffer.from(bytes)
}

/** Every size as an 8-byte vint: simple, and always valid */
const size = (n: number) => {
  const b = Buffer.alloc(8)
  b[0] = 0x01
  b.writeUIntBE(Math.floor(n / 2 ** 24), 1, 3)
  b.writeUIntBE(n % 2 ** 24, 4, 4)
  return b
}

const el = (hex: number, ...body: Buffer[]) => {
  const data = Buffer.concat(body)
  return Buffer.concat([id(hex), size(data.length), data])
}

const uint = (hex: number, v: number) => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(v)
  return el(hex, b)
}
const str = (hex: number, s: string) => el(hex, Buffer.from(s, 'ascii'))
const float = (hex: number, v: number) => {
  const b = Buffer.alloc(8)
  b.writeDoubleBE(v)
  return el(hex, b)
}

export function webm(frames: Frame[], width: number, height: number): Buffer {
  const duration = frames.length ? frames[frames.length - 1].ms + 33 : 0
  const header = el(
    0x1a45dfa3,
    uint(0x4286, 1),
    uint(0x42f7, 1),
    uint(0x42f2, 4),
    uint(0x42f3, 8),
    str(0x4282, 'webm'),
    uint(0x4287, 2),
    uint(0x4285, 2),
  )
  const info = el(0x1549a966, uint(0x2ad7b1, 1_000_000), str(0x4d80, 'e2e'), str(0x5741, 'e2e'), float(0x4489, duration))
  const tracks = el(
    0x1654ae6b,
    el(0xae, uint(0xd7, 1), uint(0x73c5, 1), uint(0x83, 1), str(0x86, 'V_VP8'), el(0xe0, uint(0xb0, width), uint(0xba, height))),
  )
  const blocks = frames.map((f) => {
    const head = Buffer.alloc(4)
    head[0] = 0x81 // track 1
    head.writeInt16BE(Math.round(f.ms), 1) // relative to the cluster at 0
    head[3] = f.key ? 0x80 : 0
    return el(0xa3, head, f.data)
  })
  const cluster = el(0x1f43b675, uint(0xe7, 0), ...blocks)
  return Buffer.concat([header, el(0x18538067, info, tracks, cluster)])
}
