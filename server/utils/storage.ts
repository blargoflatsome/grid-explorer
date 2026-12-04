// The one module that reads and writes files. Everything else goes through it,
// so it can be swapped (for example for Tauri) without touching the rest of the app.
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { libraryKinds } from '#shared/schemas/library'

const SETTINGS_FILE = 'settings.local.json'
const DEFAULT_DATA_DIR = 'data'
const STARTER_LIBRARY_DIR = join('starter', 'library')

/** The data folder from settings.local.json, or data/ in the app folder. */
export async function getDataDir(): Promise<string> {
  const root = process.cwd()
  let dir = DEFAULT_DATA_DIR
  try {
    const settings: unknown = JSON.parse(await readFile(join(root, SETTINGS_FILE), 'utf8'))
    if (
      settings &&
      typeof settings === 'object' &&
      'dataDir' in settings &&
      typeof settings.dataDir === 'string' &&
      settings.dataDir.trim()
    ) {
      dir = settings.dataDir.trim()
    }
  } catch {
    // No settings file yet: use the default folder.
  }
  return resolve(root, dir)
}

/** Resolves a path inside the data folder and refuses anything outside it. */
async function dataPath(relPath: string): Promise<string> {
  const base = await getDataDir()
  const full = resolve(base, relPath)
  const rel = relative(base, full)
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Path outside the data folder: ${relPath}`,
    })
  }
  return full
}

/** Reads a JSON file from the data folder. Returns undefined if it does not exist. */
export async function readJson(relPath: string): Promise<unknown> {
  const full = await dataPath(relPath)
  if (!existsSync(full)) return undefined
  return JSON.parse(await readFile(full, 'utf8'))
}

/** Writes a JSON file to the data folder. Writes to a temp file first so a crash never leaves half a file. */
export async function writeJson(relPath: string, data: unknown): Promise<void> {
  const full = await dataPath(relPath)
  await mkdir(dirname(full), { recursive: true })
  const temp = `${full}.tmp`
  await writeFile(temp, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  await rename(temp, full)
}

/** A file-name-safe time stamp, such as 2026-12-04T02-09-37-123Z. */
function timeStamp(): string {
  return new Date().toISOString().replace(/[:.]/g, '-')
}

/**
 * Writes a JSON file, first copying the current version to backups/<folder>/<name>/.
 * Keeps the newest `keep` backups and removes older ones.
 */
export async function writeJsonWithBackup(
  relPath: string,
  data: unknown,
  keep = 10,
): Promise<void> {
  const full = await dataPath(relPath)
  if (existsSync(full)) {
    const backupDir = await dataPath(join('backups', dirname(relPath), basename(relPath, '.json')))
    await mkdir(backupDir, { recursive: true })
    await copyFile(full, join(backupDir, `${timeStamp()}.json`))
    const backups = (await readdir(backupDir)).filter((f) => f.endsWith('.json')).sort()
    for (const old of backups.slice(0, Math.max(0, backups.length - keep))) {
      await rm(join(backupDir, old))
    }
  }
  await writeJson(relPath, data)
}

/** Moves a file to trash/ in the data folder instead of erasing it. Returns false if it was not there. */
export async function moveToTrash(relPath: string): Promise<boolean> {
  const full = await dataPath(relPath)
  if (!existsSync(full)) return false
  const target = await dataPath(
    join('trash', dirname(relPath), `${basename(relPath, '.json')}-${timeStamp()}.json`),
  )
  await mkdir(dirname(target), { recursive: true })
  await rename(full, target)
  return true
}

/** Names of the .json files in a folder of the data folder, without the extension. */
export async function listJson(relDir: string): Promise<string[]> {
  const full = await dataPath(relDir)
  if (!existsSync(full)) return []
  const entries = await readdir(full, { withFileTypes: true })
  return entries
    .filter((e) => e.isFile() && e.name.endsWith('.json'))
    .map((e) => e.name.slice(0, -'.json'.length))
}

/** Copies any missing library file from the starter set into the data folder. Never overwrites. */
export async function ensureLibrary(): Promise<void> {
  for (const kind of libraryKinds) {
    const target = await dataPath(join('library', `${kind}.json`))
    if (existsSync(target)) continue
    await mkdir(dirname(target), { recursive: true })
    await copyFile(join(process.cwd(), STARTER_LIBRARY_DIR, `${kind}.json`), target)
  }
}
