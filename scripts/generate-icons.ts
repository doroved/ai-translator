import { writeFileSync } from 'fs'

// Generate simple colored square PNG icons
function generatePng(size: number, color: [number, number, number]): Buffer {
  // PNG signature
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])
  
  // IHDR chunk
  const ihdr = createChunk('IHDR', Buffer.from([
    (size >> 24) & 0xFF, (size >> 16) & 0xFF, (size >> 8) & 0xFF, size & 0xFF, // width
    (size >> 24) & 0xFF, (size >> 16) & 0xFF, (size >> 8) & 0xFF, size & 0xFF, // height
    0x08, // bit depth
    0x02, // color type (RGB)
    0x00, // compression
    0x00, // filter
    0x00, // interlace
  ]))
  
  // IDAT chunk (compressed image data)
  const rawData: number[] = []
  for (let y = 0; y < size; y++) {
    rawData.push(0x00) // filter byte
    for (let x = 0; x < size; x++) {
      rawData.push(color[0], color[1], color[2])
    }
  }
  
  const compressed = Buffer.from(rawData)
  const idat = createChunk('IDAT', compressed)
  
  // IEND chunk
  const iend = createChunk('IEND', Buffer.alloc(0))
  
  return Buffer.concat([signature, ihdr, idat, iend])
}

function createChunk(type: string, data: Buffer): Buffer {
  const typeBuffer = Buffer.from(type)
  const chunkData = Buffer.concat([typeBuffer, data])
  const crc = calculateCrc(chunkData)
  
  const lengthBuffer = Buffer.alloc(4)
  lengthBuffer.writeUInt32BE(data.length, 0)
  
  const crcBuffer = Buffer.alloc(4)
  crcBuffer.writeUInt32BE(crc, 0)
  
  return Buffer.concat([lengthBuffer, chunkData, crcBuffer])
}

function calculateCrc(buffer: Buffer): number {
  const table: number[] = []
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    }
    table.push(c)
  }
  
  let crc = 0xFFFFFFFF
  for (let i = 0; i < buffer.length; i++) {
    crc = table[(crc ^ buffer[i]) & 0xFF] ^ (crc >>> 8)
  }
  return (crc ^ 0xFFFFFFFF) >>> 0
}

// Generate icons with a nice blue color
const iconColor: [number, number, number] = [74, 144, 217]

writeFileSync('icons/icon16.png', generatePng(16, iconColor))
writeFileSync('icons/icon48.png', generatePng(48, iconColor))
writeFileSync('icons/icon128.png', generatePng(128, iconColor))

console.log('Icons generated successfully!')