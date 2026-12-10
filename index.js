/**
 * Host half: the sidebar panel and the agent share `dispatch`.
 * The browser posts here; the tool is the same operation for the agent.
 */

import { DiskError, ROUTE_PATH, dispatch } from './disk.js'

export const name = 'disk-map'
export const inject = ['tools', 'webServer']

const MAX_BODY_BYTES = 64 * 1024

/** @param {import('@deepseek-ai/cordis').Context} ctx */
export function apply(ctx) {
  ctx.effect(() => ctx.tools.register(tool()), 'disk-map: tool')
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    auth: 'required',
    path: ROUTE_PATH,
    handler: handle,
  }), 'disk-map: route')
}

function tool() {
  return {
    name: 'disk-map',
    description: 'Disk map: see what uses disk space on this Mac and clean it up. overview reads volume size. scan walks one folder. trash moves home-folder items to the Trash (recoverable). emptyTrash permanently deletes the Trash and requires confirm true. System files, the home folder, ~/Library itself, and the DeepSeek Harness profile cannot be trashed. reveal shows one item in Finder.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        action: {
          type: 'string',
          enum: ['overview', 'scan', 'trash', 'emptyTrash', 'reveal'],
          description: 'overview is the volume summary. scan lists one folder. trash moves paths to the Trash. emptyTrash permanently empties the Trash. reveal shows a path in Finder.',
        },
        path: {
          type: 'string',
          description: 'Absolute folder to scan, or the item to reveal.',
        },
        paths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Absolute paths to move to the Trash. Only items inside the home folder are accepted.',
        },
        depth: {
          type: 'integer',
          enum: [1, 2],
          description: 'How many folder levels scan should include. Defaults to 2.',
        },
        refresh: {
          type: 'boolean',
          description: 'Scan again instead of using the short-lived cache.',
        },
        confirm: {
          type: 'boolean',
          description: 'Must be true for emptyTrash. That action permanently deletes everything in the Trash.',
        },
      },
      required: ['action'],
    },
    isConcurrencySafe(args) {
      const action = args && typeof args === 'object' ? args.action : ''
      return action === 'overview' || action === 'scan' || action === 'reveal'
    },
    timeoutMs: 200_000,
    output: {
      schema: { type: 'object', additionalProperties: true },
      render(_args, value) {
        const text = value && typeof value === 'object' && 'summary' in value
          ? String(/** @type {{ summary?: unknown }} */ (value).summary)
          : JSON.stringify(value)
        return [{ type: 'text', text }]
      },
    },
    async execute(args) {
      const input = args && typeof args === 'object' ? /** @type {Record<string, unknown>} */ (args) : {}
      // The panel checkbox is the only way to lift the Trash fence. An agent
      // call cannot set it, even if the argument is present.
      const request = { ...input }
      delete request.unrestricted
      try {
        const value = await dispatch(request)
        return { ...value, summary: summarize(input.action, value) }
      } catch (error) {
        if (error instanceof DiskError) throw Object.assign(new Error(error.message), { code: error.code })
        throw error
      }
    },
  }
}

/** @param {unknown} action @param {unknown} value */
function summarize(action, value) {
  const record = value && typeof value === 'object' ? /** @type {Record<string, unknown>} */ (value) : {}
  if (action === 'overview') {
    return `${String(record.startupName || 'Disk')}: ${formatBytes(record.bytesUsed)} used, ${formatBytes(record.bytesFree)} free`
  }
  if (action === 'scan') {
    const entries = Array.isArray(record.entries) ? record.entries : []
    const top = entries.slice(0, 8).map(entry => {
      const row = /** @type {{ name?: string, bytes?: number }} */ (entry)
      return `${row.name || 'item'} ${formatBytes(row.bytes)}`
    }).join(', ')
    return `${record.place === 'computer' ? 'Computer' : record.name || record.path}: ${formatBytes(record.bytes)}${top ? `; ${top}` : ''}`
  }
  if (action === 'trash') {
    const trashed = Array.isArray(record.trashed) ? record.trashed.length : 0
    const failed = Array.isArray(record.failed) ? record.failed.length : 0
    return `Moved ${trashed} to the Trash${failed ? `, ${failed} failed` : ''}`
  }
  if (action === 'emptyTrash') return 'Emptied the Trash'
  if (action === 'reveal') return `Revealed ${String(record.revealed || '')}`
  return 'Done'
}

/** @param {unknown} bytes */
function formatBytes(bytes) {
  const value = typeof bytes === 'number' ? bytes : Number(bytes)
  if (!Number.isFinite(value) || value < 0) return 'unknown'
  if (value < 1000) return `${Math.round(value)} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let size = value / 1000
  let index = 0
  while (size >= 1000 && index < units.length - 1) {
    size /= 1000
    index += 1
  }
  return `${size.toFixed(size >= 10 ? 1 : 2)} ${units[index]}`
}

/**
 * @param {import('node:http').IncomingMessage} req
 * @param {import('node:http').ServerResponse} res
 * @param {{ principal?: { kind?: string } } | undefined} peer
 */
async function handle(req, res, peer) {
  const scanAbort = new AbortController()
  const onClose = () => {
    if (!res.writableEnded) scanAbort.abort()
  }
  req.on('close', onClose)
  try {
    if (peer?.principal?.kind !== 'owner') {
      sendJson(res, 403, fail('forbidden', 'owner access required'))
      return
    }
    if (req.method === 'GET') {
      const url = new URL(String(req.url ?? ROUTE_PATH), 'http://localhost')
      const folder = url.searchParams.get('path')
      const value = folder
        ? await dispatch({
          action: 'scan',
          path: folder,
          refresh: url.searchParams.get('refresh') ?? undefined,
          wait: false,
        }, { signal: scanAbort.signal })
        : await dispatch({ action: 'overview' })
      sendJson(res, 200, { ok: true, value })
      return
    }
    if (req.method !== 'POST') {
      res.statusCode = 405
      res.setHeader('allow', 'GET, POST')
      res.setHeader('cache-control', 'no-store')
      res.end()
      return
    }
    const essence = String(req.headers['content-type'] ?? '').split(';', 1)[0]?.trim().toLowerCase()
    if (essence !== 'application/json') {
      sendJson(res, 415, fail('invalid', 'content-type must be application/json'))
      return
    }
    const text = await readBody(req)
    if (text === null) {
      sendJson(res, 413, fail('invalid', 'request body is too large'))
      return
    }
    let body
    try {
      body = JSON.parse(text)
    } catch {
      sendJson(res, 400, fail('invalid', 'request body is not JSON'))
      return
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      sendJson(res, 400, fail('invalid', 'request body must be an object'))
      return
    }
    const value = await dispatch(/** @type {Record<string, unknown>} */ (body))
    sendJson(res, 200, { ok: true, value })
  } catch (error) {
    if (res.writableEnded) return
    if (error instanceof DiskError) {
      if (error.code === 'aborted') {
        res.statusCode = 499
        res.setHeader('cache-control', 'no-store')
        res.end()
        return
      }
      sendJson(res, statusFor(error.code), fail(error.code, error.message))
      return
    }
    sendJson(res, 500, fail('failed', 'disk-map request failed'))
  } finally {
    req.removeListener('close', onClose)
  }
}

/** @param {string} code */
function statusFor(code) {
  if (code === 'not-found') return 404
  if (code === 'protected' || code === 'forbidden' || code === 'unsupported') return 403
  if (code === 'timeout') return 504
  if (code === 'invalid' || code === 'not-directory') return 400
  return 500
}

/** @param {string} code @param {string} message */
function fail(code, message) {
  return { ok: false, error: { code, message } }
}

/** @param {import('node:http').ServerResponse} res @param {number} status @param {unknown} payload */
function sendJson(res, status, payload) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(payload))
}

/** @param {import('node:http').IncomingMessage} req */
async function readBody(req) {
  /** @type {Buffer[]} */
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.byteLength
    if (size > MAX_BODY_BYTES) {
      req.resume()
      return null
    }
    chunks.push(buffer)
  }
  return Buffer.concat(chunks).toString('utf8')
}
