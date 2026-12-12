import { randomBytes } from 'crypto'
import { spawn } from 'child_process'
import { promises as fs } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import type { Bucket } from '@google-cloud/storage'
import ffmpegPath from 'ffmpeg-static'

const TEAM_VIDEO_ALBUMS = new Set(['vdo-present', 'vdo-wedding-day'])

export function isTeamVideoAlbum(album: string): boolean {
  return TEAM_VIDEO_ALBUMS.has(album)
}

function runFfmpeg(binary: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(binary, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let err = ''
    proc.stderr?.on('data', (chunk: Buffer) => {
      err += chunk.toString()
    })
    proc.on('error', reject)
    proc.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(err.trim() || `ffmpeg_exit_${code}`))
    })
  })
}

async function transcodeFile(
  inputPath: string,
  outputPath: string,
  preset: 'fast' | 'veryfast',
): Promise<void> {
  const binary = ffmpegPath || 'ffmpeg'
  const args = [
    '-nostdin',
    '-y',
    '-i',
    inputPath,
    '-vf',
    "scale='min(1280,iw)':-2",
    '-c:v',
    'libx264',
    '-preset',
    preset,
    '-profile:v',
    'main',
    '-pix_fmt',
    'yuv420p',
    '-b:v',
    '2500k',
    '-maxrate',
    '3000k',
    '-bufsize',
    '6000k',
    '-movflags',
    '+faststart',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-ac',
    '2',
    outputPath,
  ]
  await runFfmpeg(binary, args)
}

/** แทนที่ไฟล์ในถังด้วย MP4 บีบอัดสำหรับมือถือ (H.264 สูงสุด ~720p) */
export async function compressTeamVideoInBucket(
  bucket: Bucket,
  objectName: string,
): Promise<void> {
  const id = randomBytes(8).toString('hex')
  const inPath = join(tmpdir(), `vim-${id}-in`)
  const outPath = join(tmpdir(), `vim-${id}.mp4`)
  const file = bucket.file(objectName)
  try {
    await file.download({ destination: inPath })
    const stat = await fs.stat(inPath)
    const preset = stat.size > 200 * 1024 * 1024 ? 'veryfast' : 'fast'
    console.log('[team] transcode', objectName, stat.size, preset)
    await transcodeFile(inPath, outPath, preset)
    await fs.unlink(inPath).catch(() => {})
    await bucket.upload(outPath, {
      destination: objectName,
      resumable: false,
      metadata: {
        contentType: 'video/mp4',
        cacheControl: 'private, max-age=3600',
      },
    })
  } finally {
    await fs.unlink(inPath).catch(() => {})
    await fs.unlink(outPath).catch(() => {})
  }
}