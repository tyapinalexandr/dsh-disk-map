/**
 * Disk overview, one-folder walk, and Trash for Disk map.
 *
 * Sizes come from `du`. Nothing is deleted until a confirmed Trash or empty-Trash
 * call. Trash is allowed only for a real item inside the home directory, unless
 * the request sets unrestricted. That flag is the panel checkbox; the agent tool
 * never sends it. Unrestricted can move the home directory, ~/Library, system
 * files, and the DeepSeek Harness profile. The Trash and the filesystem root
 * stay put either way. Children of ~/Library, such as Caches, can be moved
 * without that flag.
 */

import { execFile } from 'node:child_process'
import { lstat, readdir, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import path from 'node:path'

/** Host route. The browser requests the same path without the leading slash. */
export const ROUTE_PATH = '/disk-map/v1'

const SCAN_TIMEOUT_MS = 180_000
const ACTION_TIMEOUT_MS = 60_000
const CACHE_MS = 120_000
const MAX_ENTRIES = 200
const MAX_CHILDREN = 24
const MAX_BUFFER = 64 * 1024 * 1024
const LINE = /^(\d+)\t(.+)$/

export class DiskError extends Error {
  /** @param {string} code @param {string} message */
  constructor(code, message) {
    super(message)
    this.name = 'DiskError'
    this.code = code
  }
}

/** @type {Map<string, { at: number, value: object }>} */
const cache = new Map()
/** @type {Map<string, ScanSession>} */
const sessions = new Map()
let scanGeneration = 0
let gate = Promise.resolve()

/**
 * @typedef {{ name: string, path: string | null, id?: string, bytes: number, kind: string, children: ScanNode[], done: boolean, pending: boolean, fileBytes?: number, parent?: ScanNode | null }} ScanNode
 * @typedef {{ root: string, status: string, started: number, warnings: number, generation: number, index: Map<string, ScanNode>, rootNode: ScanNode, abort?: () => void, error?: Error }} ScanSession
 */
/** @type {Promise<Policy> | null} */
let policyPromise = null

/**
 * @typedef {{ home: string, computer: string, treeBlocked: string[], exactBlocked: string[] }} Policy
 */

/** @param {() => Promise<T>} fn @template T */
function queued(fn) {
  const run = gate.then(fn, fn)
  gate = run.then(() => {}, () => {})
  return run
}

export function clearCache() {
  cache.clear()
  scanGeneration += 1
  for (const session of sessions.values()) session.abort?.()
  sessions.clear()
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {{ signal?: AbortSignal, timeout?: number, maxBuffer?: number }} [options]
 */
function runFile(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(command, args, {
      maxBuffer: options.maxBuffer ?? 1024 * 1024,
      timeout: options.timeout,
      signal: options.signal,
      killSignal: 'SIGKILL',
    }, (error, stdout, stderr) => {
      const out = String(stdout ?? '')
      const errText = String(stderr ?? '')
      if (options.signal?.aborted || error?.name === 'AbortError' || error?.code === 'ABORT_ERR') {
        reject(new DiskError('aborted', 'cancelled'))
        return
      }
      if (error?.killed) {
        reject(new DiskError('timeout', 'timed out'))
        return
      }
      if (error && !out) {
        const detail = errText.trim().split('\n').at(-1) || error.message
        reject(new DiskError('failed', detail))
        return
      }
      resolve({ stdout: out, stderr: errText })
    })
  })
}

/** @param {string} root @param {string} filePath */
export function partsOf(root, filePath) {
  const normalRoot = root === '/' ? '/' : root.replace(/\/+$/, '')
  if (filePath === normalRoot) return []
  const prefix = normalRoot === '/' ? '/' : `${normalRoot}/`
  if (!filePath.startsWith(prefix)) return null
  const rest = filePath.slice(prefix.length)
  if (!rest || rest.includes('\0')) return null
  return rest.split('/')
}

/**
 * @param {{ path: string, bytes: number }[]} records
 * @param {string} root
 */
export function buildTree(records, root) {
  /** @type {Map<string, { name: string, path: string, bytes: number, children: { name: string, path: string, bytes: number }[] }>} */
  const children = new Map()
  let bytes = 0
  for (const record of records) {
    const parts = partsOf(root, record.path)
    if (!parts) continue
    if (parts.length === 0) {
      bytes = record.bytes
      continue
    }
    if (parts.length > 2) continue
    if (parts.length === 1) {
      const current = children.get(parts[0]) ?? { name: parts[0], path: record.path, bytes: 0, children: [] }
      current.bytes = record.bytes
      current.path = record.path
      children.set(parts[0], current)
      continue
    }
    const parent = children.get(parts[0]) ?? {
      name: parts[0],
      path: path.join(root, parts[0]),
      bytes: 0,
      children: [],
    }
    parent.children.push({ name: parts[1], path: record.path, bytes: record.bytes })
    children.set(parts[0], parent)
  }
  const entries = [...children.values()].sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
  return { bytes, entries }
}

/**
 * @param {string} candidate
 * @param {Pick<Policy, 'home' | 'treeBlocked' | 'exactBlocked'>} policy
 * @param {{ unrestricted?: boolean }} [options]
 * @returns {{ ok: true } | { ok: false, code: 'invalid' | 'protected' }}
 */
export function assessTrash(candidate, policy, options = {}) {
  if (typeof candidate !== 'string' || !candidate || candidate.includes('\0') || !path.isAbsolute(candidate)) {
    return { ok: false, code: 'invalid' }
  }
  const real = path.resolve(candidate)
  const home = path.resolve(policy.home)
  if (real === '/' || home === '/') return { ok: false, code: 'protected' }
  const unlocked = options.unrestricted === true
  if (!unlocked && (real === home || !real.startsWith(`${home}/`))) {
    return { ok: false, code: 'protected' }
  }
  if (!unlocked) {
    for (const blocked of policy.exactBlocked) {
      if (path.resolve(blocked) === real) return { ok: false, code: 'protected' }
    }
  }
  for (const blocked of policy.treeBlocked) {
    const root = path.resolve(blocked)
    if (!root || root === '/') continue
    // The Trash stays blocked so it is emptied, not moved into itself.
    // A profile root also blocks its parent; unrestricted skips that, not the Trash.
    const trashRoot = path.basename(root) === '.Trash'
    if (unlocked && !trashRoot) continue
    if (real === root || real.startsWith(`${root}/`)) return { ok: false, code: 'protected' }
    if (!unlocked && root.startsWith(`${real}/`)) return { ok: false, code: 'protected' }
  }
  return { ok: true }
}

/**
 * @param {string} real
 * @param {Pick<Policy, 'home' | 'computer'>} policy
 */
export function breadcrumb(real, policy) {
  /** @type {{ id?: string, label?: string, path: string }[]} */
  const items = [{ id: 'computer', path: policy.computer }]
  if (real === policy.computer) return items
  if (real === policy.home || real.startsWith(`${policy.home}/`)) {
    items.push({ id: 'home', path: policy.home })
    let acc = policy.home
    for (const part of real.slice(policy.home.length + 1).split('/').filter(Boolean)) {
      acc = path.join(acc, part)
      items.push({ label: part, path: acc })
    }
    return items
  }
  if (policy.computer !== '/' && !real.startsWith(`${policy.computer}/`)) {
    /** @type {{ label: string, path: string }[]} */
    const outside = []
    let acc = ''
    for (const part of real.split('/').filter(Boolean)) {
      acc += `/${part}`
      outside.push({ label: part, path: acc })
    }
    return outside
  }
  const rest = policy.computer === '/' ? real.slice(1) : real.slice(policy.computer.length + 1)
  let acc = policy.computer
  for (const part of rest.split('/').filter(Boolean)) {
    acc = path.join(acc, part)
    items.push({ label: part, path: acc })
  }
  return items
}

/** @param {string} stdout @param {string} label */
function field(stdout, label) {
  for (const line of stdout.split('\n')) {
    const trimmed = line.trim()
    if (trimmed.startsWith(label)) return trimmed.slice(label.length).replace(/^:\s*/, '').trim()
  }
  return ''
}

/** @param {string} text */
function bytesFrom(text) {
  const match = /\((\d+)\s+Bytes\)/.exec(text)
  return match ? Number(match[1]) : null
}

/**
 * Disk Size and free space describe the whole APFS container. Volume Used
 * Space is only one volume inside it, so pairing that figure with the
 * container size makes the disk look emptier than the free space allows.
 * @param {number | null} total
 * @param {number | null} free
 * @param {number | null} volumeUsed
 */
export function containerUsed(total, free, volumeUsed) {
  if (Number.isFinite(total) && Number.isFinite(free) && total >= free) return total - free
  return Number.isFinite(volumeUsed) ? volumeUsed : null
}

/** @param {string} mount */
async function readVolume(mount) {
  try {
    const { stdout } = await runFile('diskutil', ['info', mount], { timeout: 10_000 })
    const bytesTotal = bytesFrom(field(stdout, 'Disk Size'))
    const bytesFree = bytesFrom(field(stdout, 'Container Free Space')) ?? bytesFrom(field(stdout, 'Volume Free Space'))
    const volumeUsed = bytesFrom(field(stdout, 'Volume Used Space'))
    return {
      name: field(stdout, 'Volume Name'),
      bytesTotal,
      bytesUsed: containerUsed(bytesTotal, bytesFree, volumeUsed),
      bytesFree,
    }
  } catch {
    const { stdout } = await runFile('df', ['-k', mount], { timeout: 10_000 })
    const cols = stdout.trim().split('\n').at(-1)?.trim().split(/\s+/) ?? []
    const blocks = Number(cols[1])
    const used = Number(cols[2])
    const avail = Number(cols[3])
    const bytesTotal = Number.isFinite(blocks) ? blocks * 1024 : null
    const bytesFree = Number.isFinite(avail) ? avail * 1024 : null
    const volumeUsed = Number.isFinite(used) ? used * 1024 : null
    return {
      name: '',
      bytesTotal,
      bytesUsed: containerUsed(bytesTotal, bytesFree, volumeUsed),
      bytesFree,
    }
  }
}

async function loadPolicy() {
  let computer = '/'
  try {
    await lstat('/System/Volumes/Data')
    computer = await realpath('/System/Volumes/Data')
  } catch {
    computer = '/'
  }
  const home = await realpath(homedir())
  /** @type {string[]} */
  const treeBlocked = []
  const trash = path.join(home, '.Trash')
  try {
    await lstat(trash)
    treeBlocked.push(await realpath(trash))
  } catch {
    treeBlocked.push(trash)
  }
  for (const envName of ['DSH_HOME', 'DSH_PROFILE_DIR']) {
    const value = process.env[envName]
    if (!value) continue
    try {
      treeBlocked.push(await realpath(value))
    } catch {
      // Missing profile path is not a protected root.
    }
  }
  /** @type {string[]} */
  const exactBlocked = []
  const library = path.join(home, 'Library')
  try {
    await lstat(library)
    exactBlocked.push(await realpath(library))
  } catch {
    // No Library directory.
  }
  return { home, computer, treeBlocked, exactBlocked }
}

function policy() {
  if (!policyPromise) {
    policyPromise = loadPolicy().catch(error => {
      policyPromise = null
      throw error
    })
  }
  return policyPromise
}

/** @param {string} target */
async function placeOf(target) {
  const current = await policy()
  try {
    const info = await lstat(target)
    if (!info.isDirectory()) throw new DiskError('not-directory', 'not a folder')
  } catch (error) {
    if (error instanceof DiskError) throw error
    throw new DiskError('not-found', 'folder not found')
  }
  const real = await realpath(target)
  let place = 'folder'
  if (real === current.computer) place = 'computer'
  else if (real === current.home) place = 'home'
  else if (real === path.join(current.home, '.Trash') || current.treeBlocked.includes(real) && path.basename(real) === '.Trash') place = 'trash'
  return { policy: current, real, place }
}

/**
 * @param {{ name: string, path: string, bytes: number, children: { name: string, path: string | null, bytes: number, remainder?: boolean }[] }} entry
 * @param {Policy} current
 */
async function decorate(entry, current) {
  let info
  try {
    info = await lstat(entry.path)
  } catch {
    return { ...publicEntry(entry), kind: 'other', canOpen: false, canTrash: false }
  }
  if (info.isSymbolicLink()) {
    return {
      ...publicEntry(entry),
      kind: 'link',
      canOpen: false,
      canTrash: assessTrash(entry.path, current).ok,
    }
  }
  let real = entry.path
  try {
    real = await realpath(entry.path)
  } catch {
    return { ...publicEntry(entry), kind: info.isDirectory() ? 'dir' : 'file', canOpen: false, canTrash: false }
  }
  const canTrash = assessTrash(real, current).ok
  if (info.isDirectory()) {
    return { ...publicEntry(entry), kind: 'dir', canOpen: true, canTrash }
  }
  return { ...publicEntry(entry), kind: 'file', canOpen: false, canTrash }
}

/** @param {{ name: string, path: string, bytes: number, children: { name: string, path: string | null, bytes: number, remainder?: boolean }[] }} entry */
function publicEntry(entry) {
  const children = entry.children
    .slice()
    .sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
  /** @type {{ name: string, path: string | null, bytes: number, remainder?: boolean }[]} */
  let shown = children
  if (children.length > MAX_CHILDREN) {
    shown = children.slice(0, MAX_CHILDREN)
    const rest = entry.bytes - shown.reduce((sum, child) => sum + child.bytes, 0)
    if (rest > 0) shown.push({ name: '', path: null, bytes: rest, remainder: true })
  }
  return { name: entry.name, path: entry.path, bytes: entry.bytes, children: shown }
}

/**
 * Files and links beside the directories `du -d` already listed.
 * macOS accepts `-a` or `-d`, not both, so files are measured here.
 * @param {string} real
 * @param {Set<string>} known
 */
async function filesAt(real, known) {
  /** @type {{ name: string, path: string, bytes: number, children: [] }[]} */
  const files = []
  let names
  try {
    names = await readdir(real, { withFileTypes: true })
  } catch {
    return files
  }
  for (const dirent of names) {
    if (known.has(dirent.name) || dirent.isDirectory()) continue
    const full = path.join(real, dirent.name)
    try {
      const info = await lstat(full)
      const bytes = Number.isFinite(info.blocks) ? info.blocks * 512 : info.size
      files.push({ name: dirent.name, path: full, bytes, children: [] })
    } catch {
      // A file that disappears mid-scan is omitted.
    }
  }
  return files
}

/** @param {string} stdout */
function parseDu(stdout) {
  /** @type {{ path: string, bytes: number }[]} */
  const records = []
  for (const line of stdout.split('\n')) {
    const match = LINE.exec(line)
    if (!match) continue
    const blocks = Number(match[1])
    if (!Number.isFinite(blocks)) continue
    records.push({ path: match[2], bytes: blocks * 1024 })
  }
  return records
}

/** @param {string} stderr */
function warningCount(stderr) {
  return stderr.split('\n').filter(line => /denied|not permitted/i.test(line)).length
}

async function overview() {
  const current = await policy()
  const startup = await readVolume('/')
  const data = current.computer === '/' ? startup : await readVolume(current.computer)
  /** @type {{ id: string, path: string }[]} */
  const shortcuts = [{ id: 'computer', path: current.computer }, { id: 'home', path: current.home }]
  for (const [id, target] of [
    ['downloads', path.join(current.home, 'Downloads')],
    ['caches', path.join(current.home, 'Library', 'Caches')],
    ['trash', path.join(current.home, '.Trash')],
  ]) {
    try {
      const info = await lstat(target)
      if (info.isDirectory()) shortcuts.push({ id, path: await realpath(target) })
    } catch {
      // Optional shortcut.
    }
  }
  return {
    computerPath: current.computer,
    homePath: current.home,
    startupName: startup.name || 'Macintosh HD',
    volumeName: data.name || startup.name || '',
    bytesTotal: data.bytesTotal,
    bytesUsed: data.bytesUsed,
    bytesFree: data.bytesFree,
    shortcuts,
  }
}

const WALK_CONCURRENCY = 48
const SMALL_FILE = 256 * 1024
const KEEP_ALL_BELOW = 400

function ioGate(limit) {
  let active = 0
  /** @type {Array<() => void>} */
  const waiters = []
  return {
    async acquire() {
      if (active < limit) {
        active += 1
        return
      }
      await new Promise(resolve => waiters.push(resolve))
    },
    release() {
      const next = waiters.shift()
      if (next) next()
      else active -= 1
    },
  }
}

/** @param {unknown[]} items @param {number} limit @param {(item: any) => Promise<void>} fn */
async function mapLimit(items, limit, fn) {
  let index = 0
  async function worker() {
    while (index < items.length) {
      const current = index
      index += 1
      await fn(items[current])
    }
  }
  const workers = Math.min(limit, items.length)
  if (workers > 0) await Promise.all(Array.from({ length: workers }, () => worker()))
}

/** @param {ScanSession} session @param {string} real */
function sessionOwns(session, real) {
  return real === session.root || real.startsWith(`${session.root}/`)
}

/** @param {string} real */
function sessionContaining(real) {
  /** @type {ScanSession | null} */
  let best = null
  for (const session of sessions.values()) {
    if (!sessionOwns(session, real)) continue
    if (!best || session.root.length > best.root.length) best = session
  }
  return best
}

/** @param {ScanNode} node */
function recompute(node) {
  let bytes = node.fileBytes || 0
  for (const child of node.children) {
    if (child.kind === 'dir' && child.path) bytes += child.bytes
  }
  node.bytes = bytes
}

/** @param {ScanNode} node */
function bubble(node) {
  let current = node.parent
  while (current) {
    recompute(current)
    current = current.parent
  }
}

/**
 * One walk of a root. Later folders are slices of this tree, not new scans.
 * @param {string} root
 */
function startWalk(root) {
  for (const [existingRoot, existing] of [...sessions]) {
    if (existingRoot === root || existingRoot.startsWith(`${root}/`)) {
      existing.abort?.()
      sessions.delete(existingRoot)
    }
  }
  const generation = scanGeneration
  /** @type {ScanNode} */
  const rootNode = {
    name: root === '/' ? '' : path.basename(root),
    path: root,
    kind: 'dir',
    bytes: 0,
    fileBytes: 0,
    children: [],
    done: false,
    pending: true,
    parent: null,
  }
  /** @type {ScanSession} */
  const session = {
    root,
    status: 'running',
    started: Date.now(),
    warnings: 0,
    generation,
    index: new Map([[root, rootNode]]),
    rootNode,
  }
  const ac = new AbortController()
  session.abort = () => ac.abort()
  sessions.set(root, session)
  const gate = ioGate(WALK_CONCURRENCY)
  visit(session, rootNode, gate, ac.signal, null).then(() => {
    if (session.generation !== scanGeneration) return
    session.status = ac.signal.aborted ? 'aborted' : 'done'
  }).catch(error => {
    if (session.generation !== scanGeneration) return
    session.status = 'error'
    session.error = error instanceof Error ? error : new Error(String(error))
  })
  return session
}

/**
 * @param {ScanSession} session
 * @param {ScanNode} node
 * @param {ReturnType<typeof ioGate>} gate
 * @param {AbortSignal} signal
 * @param {number | null} rootDev
 */
async function visit(session, node, gate, signal, rootDev) {
  if (signal.aborted || session.generation !== scanGeneration || !node.path) return
  let dev = rootDev
  /** @type {import('node:fs').Dirent[]} */
  let dirents = []
  await gate.acquire()
  try {
    if (signal.aborted) return
    const info = await lstat(node.path)
    if (dev == null) dev = info.dev
    else if (info.dev !== dev) {
      node.bytes = Number.isFinite(info.blocks) ? info.blocks * 512 : 0
      node.done = true
      node.pending = false
      return
    }
    dirents = await readdir(node.path, { withFileTypes: true })
  } catch {
    session.warnings += 1
    node.children = []
    node.done = true
    node.pending = false
    return
  } finally {
    gate.release()
  }
  /** @type {{ name: string, path: string, link: boolean }[]} */
  const files = []
  /** @type {{ name: string, path: string }[]} */
  const dirs = []
  for (const dirent of dirents) {
    if (dirent.name === '.DS_Store') continue
    const full = path.join(node.path, dirent.name)
    if (dirent.isSymbolicLink()) files.push({ name: dirent.name, path: full, link: true })
    else if (dirent.isDirectory()) dirs.push({ name: dirent.name, path: full })
    else files.push({ name: dirent.name, path: full, link: false })
  }
  /** @type {{ name: string, path: string, bytes: number, kind: string }[]} */
  const measured = []
  await mapLimit(files, 32, async (file) => {
    if (signal.aborted) return
    await gate.acquire()
    try {
      const info = await lstat(file.path)
      const bytes = Number.isFinite(info.blocks) ? info.blocks * 512 : info.size
      measured.push({ name: file.name, path: file.path, bytes, kind: file.link ? 'link' : 'file' })
    } catch {
      session.warnings += 1
    } finally {
      gate.release()
    }
  })
  let fileBytes = 0
  for (const file of measured) fileBytes += file.bytes
  /** @type {ScanNode[]} */
  const children = []
  /** @type {ScanNode[]} */
  const subnodes = []
  const keepEach = measured.length <= KEEP_ALL_BELOW
  let small = 0
  for (const file of measured) {
    if (keepEach || file.bytes >= SMALL_FILE) {
      children.push({
        name: file.name,
        path: file.path,
        bytes: file.bytes,
        kind: file.kind,
        children: [],
        done: true,
        pending: false,
        parent: node,
      })
    } else small += file.bytes
  }
  for (const dir of dirs) {
    /** @type {ScanNode} */
    const child = {
      name: dir.name,
      path: dir.path,
      bytes: 0,
      fileBytes: 0,
      kind: 'dir',
      children: [],
      done: false,
      pending: true,
      parent: node,
    }
    session.index.set(dir.path, child)
    subnodes.push(child)
    children.push(child)
  }
  if (small > 0) {
    children.push({
      name: '',
      id: 'small-files',
      path: null,
      bytes: small,
      kind: 'other',
      children: [],
      done: true,
      pending: false,
      parent: node,
    })
  }
  node.fileBytes = fileBytes
  node.children = children
  recompute(node)
  bubble(node)
  await Promise.all(subnodes.map(child => visit(session, child, gate, signal, dev)))
  if (signal.aborted || session.generation !== scanGeneration) return
  node.done = true
  node.pending = false
  recompute(node)
  bubble(node)
}

/** @param {ScanSession} session @param {string} real @param {AbortSignal | undefined} signal */
async function waitReady(session, real, signal) {
  const started = Date.now()
  while (Date.now() - started < SCAN_TIMEOUT_MS) {
    if (signal?.aborted) throw new DiskError('aborted', 'cancelled')
    if (session.status === 'error') throw session.error
    const node = session.index.get(real)
    if ((node?.done && !node.pending) || session.status === 'done') return
    await new Promise(resolve => setTimeout(resolve, 80))
  }
  throw new DiskError('timeout', 'timed out')
}

/**
 * @param {ScanSession} session
 * @param {ScanNode | undefined} node
 * @param {string} real
 * @param {Policy} current
 */
function present(session, node, real, current) {
  const place = real === current.computer
    ? 'computer'
    : real === current.home
      ? 'home'
      : path.basename(real) === '.Trash'
        ? 'trash'
        : 'folder'
  const children = (node?.children || []).slice().sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
  let truncated = 0
  let shown = children
  if (shown.length > MAX_ENTRIES) {
    truncated = shown.length - MAX_ENTRIES
    shown = shown.slice(0, MAX_ENTRIES)
  }
  const entries = shown.map(child => ({
    name: child.name,
    id: child.id || null,
    path: child.path,
    bytes: child.bytes,
    kind: child.kind,
    pending: Boolean(child.pending),
    canOpen: child.kind === 'dir' && Boolean(child.path),
    canTrash: child.path ? assessTrash(child.path, current).ok : false,
    children: (child.children || [])
      .filter(item => item.bytes > 0 && !item.pending)
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, MAX_CHILDREN)
      .map(item => ({
        name: item.name,
        path: item.path,
        bytes: item.bytes,
        remainder: item.id === 'small-files',
      })),
  }))
  return {
    path: real,
    place,
    name: place === 'folder' ? path.basename(real) : '',
    parent: real === session.root ? null : path.dirname(real),
    bytes: node?.bytes || 0,
    crumbs: breadcrumb(real, current),
    entries,
    truncated,
    warnings: session.warnings,
    durationMs: Date.now() - session.started,
    cached: session.status === 'done',
    complete: Boolean(node?.done),
    scanning: session.status === 'running',
  }
}

/**
 * @param {Record<string, unknown>} request
 * @param {{ signal?: AbortSignal }} [options]
 */
async function scan(request, options = {}) {
  const raw = request.path
  if (typeof raw !== 'string' || !raw || raw.includes('\0') || !path.isAbsolute(raw)) {
    throw new DiskError('invalid', 'path must be absolute')
  }
  const { policy: current, real } = await placeOf(raw)
  const refresh = request.refresh === true || request.refresh === '1' || request.refresh === 1
  let session = sessionContaining(real)
  if (refresh && session) {
    const root = session.root
    session.abort?.()
    sessions.delete(root)
    session = null
  }
  if (!session) session = startWalk(refresh ? (sessionContaining(real)?.root || real) : real)
  const wait = request.wait !== false && request.wait !== '0' && request.wait !== 0
  if (wait) await waitReady(session, real, options.signal)
  return present(session, session.index.get(real), real, current)
}

/** @param {unknown} value */
function pathList(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 50) {
    throw new DiskError('invalid', 'paths must be a list of 1 to 50 absolute paths')
  }
  return value.map(item => {
    if (typeof item !== 'string' || !item || item.includes('\0') || !path.isAbsolute(item)) {
      throw new DiskError('invalid', 'paths must be absolute')
    }
    return item
  })
}

/** @param {string} target @param {Policy} current @param {{ unrestricted?: boolean }} [options] */
async function assertTrashable(target, current, options = {}) {
  let info
  try {
    info = await lstat(target)
  } catch {
    throw new DiskError('not-found', 'not found')
  }
  if (info.isSymbolicLink()) {
    const verdict = assessTrash(target, current, options)
    if (!verdict.ok) throw new DiskError(verdict.code, 'cannot move to Trash')
    return target
  }
  let real
  try {
    real = await realpath(target)
  } catch {
    throw new DiskError('not-found', 'not found')
  }
  const verdict = assessTrash(real, current, options)
  if (!verdict.ok) throw new DiskError(verdict.code, 'cannot move to Trash')
  return target
}

/** @param {string} target */
async function moveToTrash(target) {
  await runFile('osascript', [
    '-e', 'on run argv',
    '-e', 'tell application "Finder" to delete (POSIX file (item 1 of argv) as alias)',
    '-e', 'end run',
    target,
  ], { timeout: ACTION_TIMEOUT_MS })
}

/** @param {Record<string, unknown>} request */
async function trash(request) {
  const paths = pathList(request.paths)
  const current = await policy()
  const options = { unrestricted: request.unrestricted === true }
  /** @type {{ path: string, name: string }[]} */
  const trashed = []
  /** @type {{ path: string, code: string }[]} */
  const failed = []
  for (const target of paths) {
    try {
      const checked = await assertTrashable(target, current, options)
      await moveToTrash(checked)
      trashed.push({ path: checked, name: path.basename(checked) })
    } catch (error) {
      const code = error instanceof DiskError ? error.code : 'failed'
      failed.push({ path: target, code })
    }
  }
  clearCache()
  if (!trashed.length) {
    throw new DiskError(failed[0]?.code || 'failed', 'nothing was moved to the Trash')
  }
  return { trashed, failed }
}

/** @param {Record<string, unknown>} request */
async function emptyTrash(request) {
  if (request.confirm !== true) throw new DiskError('invalid', 'confirm must be true')
  await runFile('osascript', ['-e', 'tell application "Finder" to empty trash'], { timeout: ACTION_TIMEOUT_MS })
  clearCache()
  return { emptied: true }
}

/** @param {Record<string, unknown>} request */
async function reveal(request) {
  const target = request.path
  if (typeof target !== 'string' || !path.isAbsolute(target) || target.includes('\0')) {
    throw new DiskError('invalid', 'path must be absolute')
  }
  try {
    await lstat(target)
  } catch {
    throw new DiskError('not-found', 'not found')
  }
  await runFile('open', ['-R', target], { timeout: 10_000 })
  return { revealed: target }
}

/**
 * @param {Record<string, unknown>} request
 * @param {{ signal?: AbortSignal }} [options]
 */
export async function dispatch(request, options = {}) {
  if (process.platform !== 'darwin') {
    throw new DiskError('unsupported', 'Disk map works on macOS only')
  }
  const action = request.action
  if (action === 'overview') return overview()
  if (action === 'scan') return scan(request, options)
  if (action === 'trash') return trash(request)
  if (action === 'emptyTrash') return emptyTrash(request)
  if (action === 'reveal') return reveal(request)
  throw new DiskError('invalid', 'unknown action')
}
