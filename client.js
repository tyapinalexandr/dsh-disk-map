/** Disk map: sidebar entry and the folder map in the main column. */

/*
 * Client bundles of one combo share a classic-script scope. Keep every
 * declaration inside this wrapper so a reload does not throw
 * "already been declared" and skip registration.
 */
;(() => {
const NS = 'disk-map'
const PANEL_ID = 'disk-map'
const ROUTE = 'disk-map/v1'
const PALETTE = ['#3e78a8', '#c4843c', '#3f8f78', '#a85a62', '#6a6aab', '#8a8f3f', '#3f7f8a', '#a86b45', '#4f8f6a', '#7d6a4a']

const en = {
  panel: 'Disk map',
  title: 'Disk map',
  subtitle: 'See what uses space on this Mac, then move it to the Trash',
  computer: 'Computer',
  home: 'Home',
  downloads: 'Downloads',
  caches: 'Caches',
  trash: 'Trash',
  refresh: 'Refresh',
  cancel: 'Cancel',
  scanning: 'Scanning\u2026',
  elapsed: '{seconds} s',
  slow: 'The first look at the whole disk can take a few minutes. Home, Downloads, and Caches are quicker.',
  used: 'Used',
  free: 'Free',
  disk: 'Disk',
  name: 'Name',
  size: 'Size',
  kindDir: 'Folder',
  kindFile: 'File',
  kindLink: 'Link',
  kindOther: 'Item',
  up: 'Up',
  move: 'Move to Trash',
  emptyTrash: 'Empty Trash',
  reveal: 'Show in Finder',
  confirmTrash: 'Move {count} to the Trash ({size})? You can put them back from the Trash.',
  confirmEmpty: 'Empty the macOS Trash permanently? This deletes everything in the Trash, not only the open folder. Nothing can be restored.',
  emptyHint: 'macOS may ask once more. The open folder is not what gets deleted.',
  cancelled: 'Scan cancelled',
  meterHint: 'The bar is the whole disk. The map is the open folder, counted by walking its files, so the two totals can differ.',
  trashedPartial: 'Moved {count} to the Trash. {failed} stayed put.',
  unshown: 'Not shown',
  smallFiles: 'Small files',
  selected: 'Selected: {count}, {size}',
  protectedHint: 'Only items in your home folder can be removed. The home folder itself, Library, system files, and the DeepSeek Harness profile stay put.',
  details: 'Details',
  hideDetails: 'Hide details',
  unlock: 'Allow removing protected items',
  unlockHint: 'Protected items can go to the Trash: the home folder, Library, system files, and the DeepSeek Harness profile. macOS can still refuse one. The Trash and the disk root stay put. This turns off when you leave the panel.',
  confirmTrashUnlocked: 'Move {count} to the Trash ({size})? This can include the home folder, Library, system files, or the DeepSeek Harness profile. Put them back from the Trash only if macOS allows it.',
  partial: 'Some folders could not be read.',
  truncated: '{count} smaller items are hidden. Open a folder to see further.',
  empty: 'This folder is empty',
  loading: 'Reading the disk\u2026',
  duration: 'Looked through in {seconds} s',
  chartLabel: 'Disk map of {name}, {size}',
  select: 'Select {name}',
  otherEntries: '{count} more',
  crumbs: 'Folder path',
  errProtected: 'That cannot be moved to the Trash',
  errMissing: 'That is no longer on the disk',
  errDirectory: 'That is a file, not a folder',
  errForbidden: 'Access denied',
  errTimeout: 'The scan took too long. Open a smaller folder.',
  errUnsupported: 'Disk map works only on a Mac',
  errFailed: 'That action failed',
  trashed: 'Moved to the Trash: {count}',
  emptied: 'The Trash was emptied',
}

const ru = {
  panel: '\u041a\u0430\u0440\u0442\u0430 \u0434\u0438\u0441\u043a\u0430',
  title: '\u041a\u0430\u0440\u0442\u0430 \u0434\u0438\u0441\u043a\u0430',
  subtitle: '\u0427\u0442\u043e \u0437\u0430\u043d\u0438\u043c\u0430\u0435\u0442 \u043c\u0435\u0441\u0442\u043e \u043d\u0430 \u044d\u0442\u043e\u043c Mac \u2014 \u0438 \u0447\u0442\u043e \u043c\u043e\u0436\u043d\u043e \u0443\u0431\u0440\u0430\u0442\u044c \u0432 \u041a\u043e\u0440\u0437\u0438\u043d\u0443',
  computer: '\u041a\u043e\u043c\u043f\u044c\u044e\u0442\u0435\u0440',
  home: '\u0414\u043e\u043c\u043e\u0439',
  downloads: '\u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0438',
  caches: '\u041a\u044d\u0448\u0438',
  trash: '\u041a\u043e\u0440\u0437\u0438\u043d\u0430',
  refresh: '\u041e\u0431\u043d\u043e\u0432\u0438\u0442\u044c',
  cancel: '\u041e\u0442\u043c\u0435\u043d\u0430',
  scanning: '\u0421\u043a\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435\u2026',
  elapsed: '{seconds} \u0441',
  slow: '\u041f\u0435\u0440\u0432\u044b\u0439 \u043f\u0440\u043e\u0441\u043c\u043e\u0442\u0440 \u0432\u0441\u0435\u0433\u043e \u0434\u0438\u0441\u043a\u0430 \u043c\u043e\u0436\u0435\u0442 \u0437\u0430\u043d\u044f\u0442\u044c \u043d\u0435\u0441\u043a\u043e\u043b\u044c\u043a\u043e \u043c\u0438\u043d\u0443\u0442. \u0414\u043e\u043c\u043e\u0439, \u0417\u0430\u0433\u0440\u0443\u0437\u043a\u0438 \u0438 \u041a\u044d\u0448\u0438 \u043e\u0442\u043a\u0440\u044b\u0432\u0430\u044e\u0442\u0441\u044f \u0431\u044b\u0441\u0442\u0440\u0435\u0435.',
  used: '\u0417\u0430\u043d\u044f\u0442\u043e',
  free: '\u0421\u0432\u043e\u0431\u043e\u0434\u043d\u043e',
  disk: '\u0414\u0438\u0441\u043a',
  name: '\u0418\u043c\u044f',
  size: '\u0420\u0430\u0437\u043c\u0435\u0440',
  kindDir: '\u041f\u0430\u043f\u043a\u0430',
  kindFile: '\u0424\u0430\u0439\u043b',
  kindLink: '\u0421\u0441\u044b\u043b\u043a\u0430',
  kindOther: '\u041e\u0431\u044a\u0435\u043a\u0442',
  up: '\u041d\u0430\u0432\u0435\u0440\u0445',
  move: '\u0412 \u041a\u043e\u0440\u0437\u0438\u043d\u0443',
  emptyTrash: '\u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c \u041a\u043e\u0440\u0437\u0438\u043d\u0443',
  reveal: '\u041f\u043e\u043a\u0430\u0437\u0430\u0442\u044c \u0432 Finder',
  confirmTrash: '\u041f\u0435\u0440\u0435\u043c\u0435\u0441\u0442\u0438\u0442\u044c \u0432 \u041a\u043e\u0440\u0437\u0438\u043d\u0443: {count} ({size})? \u0418\u0445 \u043c\u043e\u0436\u043d\u043e \u0432\u0435\u0440\u043d\u0443\u0442\u044c \u0438\u0437 \u041a\u043e\u0440\u0437\u0438\u043d\u044b.',
  confirmEmpty: '\u041e\u0447\u0438\u0441\u0442\u0438\u0442\u044c \u041a\u043e\u0440\u0437\u0438\u043d\u0443 macOS \u0431\u0435\u0437\u0432\u043e\u0437\u0432\u0440\u0430\u0442\u043d\u043e? \u0423\u0434\u0430\u043b\u044f\u0442\u0441\u044f \u0432\u0441\u0435 \u0444\u0430\u0439\u043b\u044b \u0432 \u041a\u043e\u0440\u0437\u0438\u043d\u0435, \u0430 \u043d\u0435 \u0442\u043e\u043b\u044c\u043a\u043e \u043e\u0442\u043a\u0440\u044b\u0442\u0430\u044f \u043f\u0430\u043f\u043a\u0430. \u0412\u0435\u0440\u043d\u0443\u0442\u044c \u0438\u0445 \u0431\u0443\u0434\u0435\u0442 \u043d\u0435\u043b\u044c\u0437\u044f.',
  emptyHint: 'macOS \u043c\u043e\u0436\u0435\u0442 \u0441\u043f\u0440\u043e\u0441\u0438\u0442\u044c \u0435\u0449\u0451 \u0440\u0430\u0437. \u041e\u0442\u043a\u0440\u044b\u0442\u0430\u044f \u043f\u0430\u043f\u043a\u0430 \u043f\u0440\u0438 \u044d\u0442\u043e\u043c \u043d\u0435 \u0443\u0434\u0430\u043b\u044f\u0435\u0442\u0441\u044f.',
  cancelled: '\u0421\u043a\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435 \u043e\u0442\u043c\u0435\u043d\u0435\u043d\u043e',
  meterHint: '\u041f\u043e\u043b\u043e\u0441\u043a\u0430 \u2014 \u0432\u0435\u0441\u044c \u0434\u0438\u0441\u043a. \u041a\u0430\u0440\u0442\u0430 \u2014 \u0442\u043e\u043b\u044c\u043a\u043e \u043e\u0442\u043a\u0440\u044b\u0442\u0430\u044f \u043f\u0430\u043f\u043a\u0430, \u043f\u043e \u043e\u0431\u0445\u043e\u0434\u0443 \u0444\u0430\u0439\u043b\u043e\u0432, \u043f\u043e\u044d\u0442\u043e\u043c\u0443 \u0441\u0443\u043c\u043c\u044b \u043c\u043e\u0433\u0443\u0442 \u0440\u0430\u0437\u043b\u0438\u0447\u0430\u0442\u044c\u0441\u044f.',
  trashedPartial: '\u0412 \u041a\u043e\u0440\u0437\u0438\u043d\u0435: {count}. \u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u043f\u0435\u0440\u0435\u043c\u0435\u0441\u0442\u0438\u0442\u044c: {failed}.',
  unshown: '\u041d\u0435 \u043f\u043e\u043a\u0430\u0437\u0430\u043d\u043e',
  smallFiles: '\u041c\u0435\u043b\u043a\u0438\u0435 \u0444\u0430\u0439\u043b\u044b',
  selected: '\u0412\u044b\u0431\u0440\u0430\u043d\u043e: {count}, {size}',
  protectedHint: '\u0423\u0431\u0440\u0430\u0442\u044c \u043c\u043e\u0436\u043d\u043e \u0442\u043e\u043b\u044c\u043a\u043e \u0442\u043e, \u0447\u0442\u043e \u043b\u0435\u0436\u0438\u0442 \u0432 \u0434\u043e\u043c\u0430\u0448\u043d\u0435\u0439 \u043f\u0430\u043f\u043a\u0435. \u0421\u0430\u043c\u0430 \u0434\u043e\u043c\u0430\u0448\u043d\u044f\u044f \u043f\u0430\u043f\u043a\u0430, \u0411\u0438\u0431\u043b\u0438\u043e\u0442\u0435\u043a\u0438, \u0441\u0438\u0441\u0442\u0435\u043c\u043d\u044b\u0435 \u0444\u0430\u0439\u043b\u044b \u0438 \u043f\u0440\u043e\u0444\u0438\u043b\u044c DeepSeek Harness \u043d\u0435 \u0442\u0440\u043e\u0433\u0430\u044e\u0442\u0441\u044f.',
  details: '\u041f\u043e\u0434\u0440\u043e\u0431\u043d\u0435\u0435',
  hideDetails: '\u0421\u043a\u0440\u044b\u0442\u044c',
  unlock: '\u0420\u0430\u0437\u0440\u0435\u0448\u0438\u0442\u044c \u0443\u0434\u0430\u043b\u0435\u043d\u0438\u0435 \u0437\u0430\u0449\u0438\u0449\u0451\u043d\u043d\u043e\u0433\u043e',
  unlockHint: '\u0412 \u041a\u043e\u0440\u0437\u0438\u043d\u0443 \u043c\u043e\u0436\u043d\u043e \u043e\u0442\u043f\u0440\u0430\u0432\u0438\u0442\u044c \u0438 \u0434\u043e\u043c\u0430\u0448\u043d\u044e\u044e \u043f\u0430\u043f\u043a\u0443, \u0438 \u00ab\u0411\u0438\u0431\u043b\u0438\u043e\u0442\u0435\u043a\u0438\u00bb, \u0438 \u0441\u0438\u0441\u0442\u0435\u043c\u043d\u044b\u0435 \u0444\u0430\u0439\u043b\u044b, \u0438 \u043f\u0440\u043e\u0444\u0438\u043b\u044c DeepSeek Harness. macOS \u0432\u0441\u0451 \u0440\u0430\u0432\u043d\u043e \u043c\u043e\u0436\u0435\u0442 \u043e\u0442\u043a\u0430\u0437\u0430\u0442\u044c. \u0421\u0430\u043c\u0430 \u041a\u043e\u0440\u0437\u0438\u043d\u0430 \u0438 \u043a\u043e\u0440\u0435\u043d\u044c \u0434\u0438\u0441\u043a\u0430 \u043d\u0435 \u0442\u0440\u043e\u0433\u0430\u044e\u0442\u0441\u044f. \u0413\u0430\u043b\u043e\u0447\u043a\u0430 \u0441\u0431\u0440\u0430\u0441\u044b\u0432\u0430\u0435\u0442\u0441\u044f, \u043a\u043e\u0433\u0434\u0430 \u043f\u0430\u043d\u0435\u043b\u044c \u0437\u0430\u043a\u0440\u044b\u0432\u0430\u0435\u0442\u0441\u044f.',
  confirmTrashUnlocked: '\u041f\u0435\u0440\u0435\u043c\u0435\u0441\u0442\u0438\u0442\u044c \u0432 \u041a\u043e\u0440\u0437\u0438\u043d\u0443: {count} ({size})? \u0421\u0440\u0435\u0434\u0438 \u043d\u0438\u0445 \u043c\u043e\u0433\u0443\u0442 \u0431\u044b\u0442\u044c \u0434\u043e\u043c\u0430\u0448\u043d\u044f\u044f \u043f\u0430\u043f\u043a\u0430, \u00ab\u0411\u0438\u0431\u043b\u0438\u043e\u0442\u0435\u043a\u0438\u00bb, \u0441\u0438\u0441\u0442\u0435\u043c\u043d\u044b\u0435 \u0444\u0430\u0439\u043b\u044b \u0438\u043b\u0438 \u043f\u0440\u043e\u0444\u0438\u043b\u044c DeepSeek Harness. \u0412\u0435\u0440\u043d\u0443\u0442\u044c \u043f\u043e\u043b\u0443\u0447\u0438\u0442\u0441\u044f, \u0442\u043e\u043b\u044c\u043a\u043e \u0435\u0441\u043b\u0438 macOS \u044d\u0442\u043e \u043f\u043e\u0437\u0432\u043e\u043b\u0438\u0442.',
  partial: '\u0427\u0430\u0441\u0442\u044c \u043f\u0430\u043f\u043e\u043a \u043d\u0435 \u043f\u0440\u043e\u0447\u0438\u0442\u0430\u043b\u0430\u0441\u044c.',
  truncated: '\u0421\u043a\u0440\u044b\u0442\u043e \u0431\u043e\u043b\u0435\u0435 \u043c\u0435\u043b\u043a\u0438\u0445: {count}. \u041e\u0442\u043a\u0440\u043e\u0439\u0442\u0435 \u043f\u0430\u043f\u043a\u0443, \u0447\u0442\u043e\u0431\u044b \u0443\u0432\u0438\u0434\u0435\u0442\u044c \u0434\u0430\u043b\u044c\u0448\u0435.',
  empty: '\u041f\u0430\u043f\u043a\u0430 \u043f\u0443\u0441\u0442\u0430',
  loading: '\u0421\u0447\u0438\u0442\u0430\u044e \u043c\u0435\u0441\u0442\u043e \u043d\u0430 \u0434\u0438\u0441\u043a\u0435\u2026',
  duration: '\u041f\u0440\u043e\u0441\u043c\u043e\u0442\u0440 \u0437\u0430\u043d\u044f\u043b {seconds} \u0441',
  chartLabel: '\u041a\u0430\u0440\u0442\u0430 \u0434\u0438\u0441\u043a\u0430: {name}, {size}',
  select: '\u0412\u044b\u0431\u0440\u0430\u0442\u044c {name}',
  otherEntries: '\u0415\u0449\u0451 {count}',
  crumbs: '\u041f\u0443\u0442\u044c \u043a \u043f\u0430\u043f\u043a\u0435',
  errProtected: '\u042d\u0442\u043e \u043d\u0435\u043b\u044c\u0437\u044f \u043f\u0435\u0440\u0435\u043c\u0435\u0441\u0442\u0438\u0442\u044c \u0432 \u041a\u043e\u0440\u0437\u0438\u043d\u0443',
  errMissing: '\u042d\u0442\u043e\u0433\u043e \u0443\u0436\u0435 \u043d\u0435\u0442 \u043d\u0430 \u0434\u0438\u0441\u043a\u0435',
  errDirectory: '\u042d\u0442\u043e \u0444\u0430\u0439\u043b, \u0430 \u043d\u0435 \u043f\u0430\u043f\u043a\u0430',
  errForbidden: '\u041d\u0435\u0442 \u0434\u043e\u0441\u0442\u0443\u043f\u0430',
  errTimeout: '\u0421\u043a\u0430\u043d\u0438\u0440\u043e\u0432\u0430\u043d\u0438\u0435 \u0448\u043b\u043e \u0441\u043b\u0438\u0448\u043a\u043e\u043c \u0434\u043e\u043b\u0433\u043e. \u041e\u0442\u043a\u0440\u043e\u0439\u0442\u0435 \u043f\u0430\u043f\u043a\u0443 \u043c\u0435\u043d\u044c\u0448\u0435.',
  errUnsupported: '\u041a\u0430\u0440\u0442\u0430 \u0434\u0438\u0441\u043a\u0430 \u0440\u0430\u0431\u043e\u0442\u0430\u0435\u0442 \u0442\u043e\u043b\u044c\u043a\u043e \u043d\u0430 Mac',
  errFailed: '\u041d\u0435 \u0443\u0434\u0430\u043b\u043e\u0441\u044c \u0432\u044b\u043f\u043e\u043b\u043d\u0438\u0442\u044c \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0435',
  trashed: '\u0412 \u041a\u043e\u0440\u0437\u0438\u043d\u0435: {count}',
  emptied: '\u041a\u043e\u0440\u0437\u0438\u043d\u0430 \u043e\u0447\u0438\u0449\u0435\u043d\u0430',
}

window.__ModuleLoader__.load({
  id: '@local/dsh-disk-map',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    function PanelIcon(props) {
      const size = props.size || 16
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'currentColor',
        'aria-hidden': true,
      }, h('path', {
        fillRule: 'evenodd',
        d: 'M8 1.2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6zm0 2.7a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2z',
      }))
    }

    function Panel(props) {
      const t = props.t
      const [overview, setOverview] = React.useState(null)
      const [overviewAttempt, setOverviewAttempt] = React.useState(0)
      const [path, setPath] = React.useState('')
      const [reload, setReload] = React.useState({ n: 0, force: false, path: '' })
      const [data, setData] = React.useState(null)
      const [loading, setLoading] = React.useState(true)
      const [elapsed, setElapsed] = React.useState(0)
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')
      const [cancelled, setCancelled] = React.useState(false)
      const [busy, setBusy] = React.useState(false)
      const [pending, setPending] = React.useState(null)
      const [picked, setPicked] = React.useState([])
      const [hover, setHover] = React.useState('')
      const [unrestricted, setUnrestricted] = React.useState(false)
      const [aboutOpen, setAboutOpen] = React.useState(false)
      const abortRef = React.useRef(null)

      React.useEffect(() => {
        const controller = new AbortController()
        fetch(ROUTE, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(async response => {
            const body = await response.json().catch(() => null)
            if (!body || body.ok !== true) throw body?.error || { code: 'failed' }
            setOverview(body.value)
            setError('')
            setPath(current => current || body.value.computerPath)
          })
          .catch(cause => {
            if (cause && cause.name === 'AbortError') return
            setError(messageOf(t, cause))
            setLoading(false)
          })
        return () => controller.abort()
      }, [t, overviewAttempt])

      React.useEffect(() => {
        setPicked([])
        setPending(null)
        setNotice('')
      }, [path])

      React.useEffect(() => {
        if (!pending) return undefined
        function onKey(event) {
          if (event.key === 'Escape') setPending(null)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [pending])

      React.useEffect(() => {
        if (!path) return undefined
        const controller = new AbortController()
        abortRef.current = () => controller.abort()
        let disposed = false
        let poll = 0
        const started = Date.now()
        setError('')
        setCancelled(false)
        const slow = window.setTimeout(() => {
          if (!disposed) setLoading(true)
        }, 250)
        const timer = window.setInterval(() => setElapsed(Math.max(0, Math.round((Date.now() - started) / 1000))), 1000)
        const params = new URLSearchParams({ path, wait: '0' })
        if (reload.force && reload.path === path) params.set('refresh', '1')
        fetch(`${ROUTE}?${params}`, { signal: controller.signal, headers: { accept: 'application/json' } })
          .then(async response => {
            const body = await response.json().catch(() => null)
            if (disposed) return
            if (!body || body.ok !== true) throw body?.error || { code: 'failed' }
            setData(body.value)
            setLoading(false)
            if (body.value.scanning && !body.value.complete) {
              poll = window.setTimeout(() => {
                if (!disposed) setReload(current => ({ n: current.n + 1, force: false, path }))
              }, 700)
            }
          })
          .catch(cause => {
            if (disposed) return
            if (cause && cause.name === 'AbortError') {
              setCancelled(true)
              return
            }
            setError(messageOf(t, cause))
          })
          .finally(() => {
            if (!disposed) {
              window.clearTimeout(slow)
              setLoading(false)
            }
          })
        return () => {
          disposed = true
          abortRef.current = null
          controller.abort()
          window.clearTimeout(slow)
          window.clearTimeout(poll)
          window.clearInterval(timer)
        }
      }, [path, reload, t])

      const lang = uiLang()
      const view = data && data.path === path ? data : null
      const unlocked = unrestricted && view?.place !== 'trash'
      const entries = (view?.entries || []).map(entry => (
        unlocked && entry.path ? { ...entry, canTrash: true } : entry
      ))
      const pickedEntries = entries.filter(entry => entry.path && picked.includes(entry.path))
      const selected = pickedEntries.filter(entry => entry.canTrash)
      const selectedBytes = selected.reduce((sum, entry) => sum + entry.bytes, 0)
      const placeName = view ? placeLabel(t, view) : t('computer')
      const scanningNow = Boolean(view?.scanning && !view?.complete) || (loading && !view)
      const scanningComputer = scanningNow && overview && path === overview.computerPath
      const scanSeconds = view ? Math.max(0, Math.round((view.durationMs || 0) / 1000)) : elapsed

      function open(next) {
        if (!next || next === path) return
        setNotice('')
        setPath(next)
      }

      function toggle(entry) {
        setPicked(current => current.includes(entry.path)
          ? current.filter(item => item !== entry.path)
          : current.concat(entry.path))
      }

      async function post(action) {
        const response = await fetch(ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify(action),
        })
        const body = await response.json().catch(() => null)
        if (!body || body.ok !== true) throw body?.error || { code: 'failed' }
        return body.value
      }

      async function run(action) {
        setBusy(true)
        setError('')
        setNotice('')
        try {
          if (action.action === 'trash') {
            const paths = action.paths || []
            const trashed = []
            const failed = []
            for (let index = 0; index < paths.length; index += 50) {
              const value = await post({
                action: 'trash',
                paths: paths.slice(index, index + 50),
                ...(action.unrestricted ? { unrestricted: true } : {}),
              })
              trashed.push(...(value.trashed || []))
              failed.push(...(value.failed || []))
            }
            setPending(null)
            setPicked([])
            if (failed.length) setError(t('trashedPartial', { count: trashed.length, failed: failed.length }))
            else setNotice(t('trashed', { count: trashed.length }))
          } else {
            await post(action)
            setPending(null)
            setPicked([])
            if (action.action === 'emptyTrash') setNotice(t('emptied'))
          }
          if (path) setReload(current => ({ n: current.n + 1, force: true, path }))
        } catch (cause) {
          setError(messageOf(t, cause))
        } finally {
          setBusy(false)
        }
      }

      return h('div', { className: 'dsh-dm', 'aria-busy': loading },
        h('style', null, CSS),
        h('header', { className: 'dsh-dm-head', 'data-window-drag': '' },
          h('h1', null, t('title')),
          h('div', { className: 'dsh-dm-tools' },
            h('button', {
              type: 'button',
              className: 'dsh-dm-btn',
              disabled: busy,
              onClick: () => {
                if (!path) setOverviewAttempt(value => value + 1)
                else setReload(current => ({ n: current.n + 1, force: true, path }))
              },
            }, t('refresh')),
            h('button', {
              type: 'button',
              className: 'dsh-dm-btn dsh-dm-btn-danger',
              disabled: busy,
              onClick: () => setPending({ action: 'emptyTrash' }),
            }, t('emptyTrash')))),
        overview ? h('div', { className: 'dsh-dm-shortcuts', role: 'group' },
          overview.shortcuts.map(item => h('button', {
            type: 'button',
            key: item.id,
            className: path === item.path ? 'dsh-dm-btn dsh-dm-btn-selected' : 'dsh-dm-btn',
            'aria-pressed': path === item.path,
            onClick: () => open(item.path),
          }, t(item.id)))) : null,
        h('div', { className: 'dsh-dm-path' },
          view?.parent ? h('button', { type: 'button', className: 'dsh-dm-btn', onClick: () => open(view.parent) }, t('up')) : null,
          h('nav', { className: 'dsh-dm-crumbs', 'aria-label': t('crumbs') },
            (view?.crumbs || []).map((crumb, index, all) => {
              const label = crumb.id ? t(crumb.id) : crumb.label
              const last = index === all.length - 1
              return h('span', { key: `${crumb.path}:${index}`, className: 'dsh-dm-crumb' },
                index ? h('span', { 'aria-hidden': true, className: 'dsh-dm-sep' }, '/') : null,
                last
                  ? h('span', { 'aria-current': 'page' }, label)
                  : h('button', { type: 'button', onClick: () => open(crumb.path) }, label))
            })),
          selected.length ? h('span', { className: 'dsh-dm-sub' }, t('selected', {
            count: selected.length,
            size: formatBytes(selectedBytes, lang),
          })) : null,
          selected.length ? h('button', {
            type: 'button',
            className: 'dsh-dm-btn dsh-dm-btn-danger',
            disabled: busy,
            onClick: () => setPending({
              action: 'trash',
              paths: selected.map(entry => entry.path),
              count: selected.length,
              bytes: selectedBytes,
              unrestricted: unlocked,
              names: selected.map(entry => entry.name).slice(0, 6).join(', ') + (selected.length > 6 ? '\u2026' : ''),
            }),
          }, t('move')) : null,
          pickedEntries.length === 1 ? h('button', {
            type: 'button',
            className: 'dsh-dm-btn',
            disabled: busy || Boolean(pending),
            onClick: () => void run({ action: 'reveal', path: pickedEntries[0].path }),
          }, t('reveal')) : null),
        pending ? h('div', { className: 'dsh-dm-confirm', role: 'alertdialog', 'aria-modal': 'true', 'aria-live': 'polite' },
          h('div', null,
            h('p', null, pending.action === 'emptyTrash'
              ? t('confirmEmpty')
              : t(pending.unrestricted ? 'confirmTrashUnlocked' : 'confirmTrash', { count: pending.count, size: formatBytes(pending.bytes, lang) })),
            h('p', { className: 'dsh-dm-sub' }, pending.action === 'emptyTrash'
              ? t('emptyHint')
              : pending.names)),
          h('div', { className: 'dsh-dm-tools' },
            h('button', {
              type: 'button',
              className: 'dsh-dm-btn dsh-dm-btn-danger',
              disabled: busy,
              onClick: () => void run(pending.action === 'emptyTrash'
                ? { action: 'emptyTrash', confirm: true }
                : { action: 'trash', paths: pending.paths, unrestricted: pending.unrestricted === true }),
            }, pending.action === 'emptyTrash' ? t('emptyTrash') : t('move')),
            h('button', {
              type: 'button',
              className: 'dsh-dm-btn',
              autoFocus: true,
              disabled: busy,
              onClick: () => setPending(null),
            }, t('cancel')))) : null,
        notice ? h('p', { className: 'dsh-dm-notice', role: 'status' }, notice) : null,
        error ? h('p', { className: 'dsh-dm-error', role: 'alert' }, error) : null,
        h('div', { className: 'dsh-dm-body' },
          h('div', { className: pending ? 'dsh-dm-list is-locked' : 'dsh-dm-list' },
            !entries.length && scanningNow ? h('p', { className: 'dsh-dm-empty' }, `${t('scanning')} ${t('elapsed', { seconds: scanSeconds })}`) : null,
            !scanningNow && view && !entries.length ? h('p', { className: 'dsh-dm-empty' }, t('empty')) : null,
            !scanningNow && !view && cancelled ? h('p', { className: 'dsh-dm-empty' }, t('cancelled')) : null,
            entries.length ? h('div', { className: 'dsh-dm-row dsh-dm-row-head' },
              h('span', null),
              h('span', null, t('name')),
              h('span', null, t('size'))) : null,
            entries.map((entry, index) => rowView(h, t, lang, entry, index, {
              max: Math.max(...entries.map(item => item.bytes), 1),
              total: view?.bytes || 1,
              selected: picked.includes(entry.path),
              hover: hover === (entry.path || entry.name),
              onHover: setHover,
              onOpen: open,
              onToggle: toggle,
            }))),
          h('div', { className: 'dsh-dm-chart' },
            entries.length ? h(Sunburst, {
              h,
              entries,
              total: view?.bytes || 0,
              label: placeName,
              lang,
              t,
              hover,
              onHover: setHover,
              onOpen: open,
              onToggle: toggle,
            }) : (!entries.length ? null : h('p', { className: 'dsh-dm-empty' }, t('empty'))))),
        h('footer', { className: 'dsh-dm-dock' },
          h('div', { className: 'dsh-dm-dock-bar' },
            overview ? h('div', { className: 'dsh-dm-dock-disk' },
              h('strong', null, overview.startupName || t('disk')),
              h('span', null, `${formatBytes(overview.bytesUsed, lang)} / ${formatBytes(overview.bytesTotal, lang)}`),
              h('span', {
                className: 'dsh-dm-meter',
                role: 'meter',
                'aria-label': overview.startupName || t('disk'),
                'aria-valuemin': 0,
                'aria-valuemax': 100,
                'aria-valuenow': usedPercent(overview),
              }, h('span', { style: { width: `${usedPercent(overview)}%` } }))) : null,
            scanningNow ? h('span', null, `${t('scanning')} ${t('elapsed', { seconds: scanSeconds })}`) : null,
            scanningNow ? h('button', { type: 'button', className: 'dsh-dm-btn', onClick: () => abortRef.current?.() }, t('cancel')) : null,
            view?.warnings ? h('span', { className: 'dsh-dm-warn' }, t('partial')) : null,
            h('button', {
              type: 'button',
              className: 'dsh-dm-btn',
              'aria-expanded': aboutOpen,
              onClick: () => setAboutOpen(value => !value),
            }, aboutOpen ? t('hideDetails') : t('details'))),
          aboutOpen ? h('div', { className: 'dsh-dm-dock-more' },
            h('p', { className: 'dsh-dm-sub' }, t('subtitle')),
            overview ? h('p', { className: 'dsh-dm-sub' }, `${t('free')} ${formatBytes(overview.bytesFree, lang)} · ${t('meterHint')}`) : null,
            scanningComputer ? h('p', { className: 'dsh-dm-sub' }, t('slow')) : null,
            view && !scanningNow ? h('p', { className: 'dsh-dm-sub' }, t('duration', { seconds: Math.max(1, Math.round((view.durationMs || 0) / 1000)) })) : null,
            view?.truncated ? h('p', { className: 'dsh-dm-warn' }, t('truncated', { count: view.truncated })) : null,
            h('label', { className: unrestricted ? 'dsh-dm-unlock is-on' : 'dsh-dm-unlock' },
              h('input', {
                type: 'checkbox',
                checked: unrestricted,
                onChange: event => setUnrestricted(event.target.checked),
              }),
              h('span', null, t('unlock'))),
            h('p', { className: 'dsh-dm-sub' }, unrestricted ? t('unlockHint') : t('protectedHint'))) : null))
    }

    function Sunburst(props) {
      const { entries, total, label, lang, t, hover, onHover, onOpen, onToggle } = props
      const create = props.h
      const size = 320
      const center = 160
      const shown = entries.reduce((acc, entry) => acc + entry.bytes, 0)
      const folderBytes = total > shown ? total : shown || 1
      const hidden = Math.max(0, folderBytes - shown)
      const hasOuter = entries.some(entry => entry.children && entry.children.length)
      let angle = -Math.PI / 2
      const shapes = []
      entries.forEach((entry, index) => {
        const sweep = (entry.bytes / folderBytes) * Math.PI * 2
        const start = angle
        const end = angle + sweep
        angle = end
        if (sweep <= 0.001) return
        const key = entry.path || entry.name
        const color = PALETTE[index % PALETTE.length]
        shapes.push({
          key, color, start, end, ring: 'inner',
          name: entry.name,
          path: entry.path || '',
          canOpen: Boolean(entry.canOpen),
          canSelect: Boolean(entry.path),
          entry,
          bytes: entry.bytes,
        })
        if (!hasOuter || !entry.children?.length) return
        const childSum = entry.children.reduce((acc, child) => acc + child.bytes, 0) || entry.bytes
        let childAngle = start
        entry.children.forEach(child => {
          const childSweep = (child.bytes / childSum) * (end - start)
          const childEnd = childAngle + childSweep
          if (childSweep > 0.001) {
            shapes.push({
              key: child.path || `${key}/${child.name || 'rest'}`,
              color,
              start: childAngle,
              end: childEnd,
              ring: 'outer',
              name: child.remainder ? t('unshown') : child.name,
              path: '',
              canOpen: false,
              canSelect: false,
              bytes: child.bytes,
            })
          }
          childAngle = childEnd
        })
      })
      if (hidden > 0) {
        shapes.push({
          key: 'unshown',
          color: '#8a8580',
          start: angle,
          end: angle + (hidden / folderBytes) * Math.PI * 2,
          ring: 'inner',
          name: t('unshown'),
          path: '',
          canOpen: false,
          canSelect: false,
          bytes: hidden,
        })
      }
      return create('svg', {
        className: 'dsh-dm-sun',
        viewBox: `0 0 ${size} ${size}`,
        role: 'img',
        'aria-label': t('chartLabel', { name: label, size: formatBytes(total, lang) }),
      },
      shapes.map(shape => create('path', {
        key: `${shape.ring}:${shape.key}`,
        d: arcPath(center, center, shape.ring === 'inner' ? 62 : 112, shape.ring === 'inner' ? 108 : 150, shape.start, shape.end),
        fill: shape.color,
        opacity: hover && hover !== shape.key ? 0.4 : (shape.ring === 'outer' ? 0.78 : 1),
        stroke: 'var(--dsw-alias-bg-base)',
        strokeWidth: hover === shape.key ? 2 : 1,
        style: { cursor: shape.canOpen || shape.canSelect ? 'pointer' : 'default' },
        onMouseEnter: () => onHover(shape.key),
        onMouseLeave: () => onHover(''),
        onClick: () => {
          if (shape.canOpen && shape.path) onOpen(shape.path)
          else if (shape.canSelect && shape.entry) onToggle(shape.entry)
        },
      }, create('title', null, `${shape.name || label} ${formatBytes(shape.bytes, lang)}`))),
      create('circle', { cx: center, cy: center, r: 58, fill: 'var(--dsw-alias-bg-base)' }),
      create('text', { x: center, y: center - 2, textAnchor: 'middle', className: 'dsh-dm-sun-size' }, formatBytes(total, lang)),
      create('text', { x: center, y: center + 18, textAnchor: 'middle', className: 'dsh-dm-sun-name' }, clip(label, 18)))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, ru }), 'disk-map: locale')
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          label: () => t('panel'),
        }, PanelIcon)), 'disk-map: sidebar')
        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, function DiskMapPanel() {
          const [, redraw] = React.useState(0)
          React.useEffect(() => ctx.locale.subscribe(() => redraw(value => value + 1)), [])
          return h(Panel, { t })
        })), 'disk-map: panel')
      },
    }
  },
})

function rowView(h, t, lang, entry, index, state) {
  const key = entry.path || entry.name
  const color = PALETTE[index % PALETTE.length]
  const width = Math.max(2, Math.round((entry.bytes / state.max) * 100))
  const title = entry.id === 'small-files' ? t('smallFiles') : entry.name
  const kind = entry.kind === 'dir' ? t('kindDir') : entry.kind === 'file' ? t('kindFile') : entry.kind === 'link' ? t('kindLink') : t('kindOther')
  const className = state.hover ? 'dsh-dm-row is-hover' : 'dsh-dm-row'
  return h('div', {
    key: key,
    className,
    onMouseEnter: () => state.onHover(key),
    onMouseLeave: () => state.onHover(''),
  },
  h('button', {
    type: 'button',
    className: 'dsh-dm-check',
    role: 'checkbox',
    'aria-checked': state.selected,
    'aria-disabled': !entry.canTrash,
    disabled: !entry.canTrash,
    'aria-label': t('select', { name: title }),
    title: entry.canTrash ? undefined : t('errProtected'),
    onClick: () => { if (entry.canTrash) state.onToggle(entry) },
  }, state.selected ? h('span', { 'aria-hidden': true }, '\u2713') : null),
  h('button', {
    type: 'button',
    className: 'dsh-dm-open',
    onClick: () => {
      if (entry.canOpen) state.onOpen(entry.path)
      else if (entry.path) state.onToggle(entry)
    },
  },
  h('span', { className: 'dsh-dm-name' }, title),
  h('span', { className: 'dsh-dm-kind' }, kind)),
  h('span', { className: 'dsh-dm-size' }, entry.pending && !entry.bytes ? '\u2026' : formatBytes(entry.bytes, lang)),
  h('span', { className: 'dsh-dm-bar', style: { width: `${width}%`, background: color } }))
}

function placeLabel(t, data) {
  if (data.place === 'computer') return t('computer')
  if (data.place === 'home') return t('home')
  if (data.place === 'trash') return t('trash')
  return data.name || t('computer')
}

function messageOf(t, cause) {
  const code = cause && cause.code
  if (code === 'protected') return t('errProtected')
  if (code === 'not-found') return t('errMissing')
  if (code === 'not-directory') return t('errDirectory')
  if (code === 'forbidden') return t('errForbidden')
  if (code === 'timeout') return t('errTimeout')
  if (code === 'unsupported') return t('errUnsupported')
  return t('errFailed')
}

function usedPercent(overview) {
  const total = Number(overview.bytesTotal)
  const used = Number(overview.bytesUsed)
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(used)) return 0
  return Math.max(0, Math.min(100, Math.round((used / total) * 100)))
}

function formatBytes(bytes, lang) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value < 0) return '\u2014'
  const russian = String(lang || '').toLowerCase().startsWith('ru')
  const units = russian ? ['\u0411', '\u041a\u0411', '\u041c\u0411', '\u0413\u0411', '\u0422\u0411'] : ['B', 'KB', 'MB', 'GB', 'TB']
  let size = value
  let index = 0
  while (size >= 1000 && index < units.length - 1) {
    size /= 1000
    index += 1
  }
  const digits = index === 0 || size >= 100 ? 0 : size >= 10 ? 1 : 2
  const text = new Intl.NumberFormat(russian ? 'ru-RU' : 'en-US', {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  }).format(size)
  return `${text} ${units[index]}`
}

function uiLang() {
  if (typeof document !== 'undefined' && document.documentElement.lang) return document.documentElement.lang
  return typeof navigator !== 'undefined' ? navigator.language : 'en'
}

function clip(text, max) {
  const value = String(text || '')
  return value.length > max ? `${value.slice(0, max - 1)}\u2026` : value
}

function arcPath(cx, cy, r0, r1, a0, a1) {
  const sweep = a1 - a0
  if (sweep >= Math.PI * 2 - 0.0001) {
    return `${arcPath(cx, cy, r0, r1, a0, a0 + Math.PI)} ${arcPath(cx, cy, r0, r1, a0 + Math.PI, a0 + Math.PI * 2 - 0.0001)}`
  }
  const large = sweep > Math.PI ? 1 : 0
  const point = (radius, angle) => [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]
  const [x0, y0] = point(r1, a0)
  const [x1, y1] = point(r1, a1)
  const [x2, y2] = point(r0, a1)
  const [x3, y3] = point(r0, a0)
  return `M ${x0} ${y0} A ${r1} ${r1} 0 ${large} 1 ${x1} ${y1} L ${x2} ${y2} A ${r0} ${r0} 0 ${large} 0 ${x3} ${y3} Z`
}

const CSS = `
.dsh-dm {
  box-sizing: border-box;
  height: 100%;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 16px 10px;
  overflow: hidden;
  padding-left: calc(var(--dsh-frame-leading-clearance, 0px) + 16px);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
  overflow-x: hidden;
  container-type: inline-size;
  container-name: disk-map;
}
.dsh-dm * { box-sizing: border-box; }
.dsh-dm-head { padding-top: 8px; }
[data-platform='darwin'] .dsh-dm-head {
  padding-top: calc(8px + var(--dsh-frame-top-clearance, 0px));
}
.dsh-dm h1 { margin: 0; font-size: 15px; font-weight: 600; line-height: 20px; }
.dsh-dm p { margin: 0; }
.dsh-dm-sub { color: var(--dsw-alias-label-secondary); }
.dsh-dm-head, .dsh-dm-tools, .dsh-dm-volume-text, .dsh-dm-shortcuts, .dsh-dm-path, .dsh-dm-confirm, .dsh-dm-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.dsh-dm-head { justify-content: space-between; align-items: center; flex-shrink: 0; }
.dsh-dm-shortcuts, .dsh-dm-path, .dsh-dm-confirm, .dsh-dm-dock, .dsh-dm-sub { flex-shrink: 0; max-width: 100%; }
.dsh-dm-shortcuts { width: 100%; gap: 6px; }
.dsh-dm-shortcuts .dsh-dm-btn { height: 28px; padding: 0 10px; }
.dsh-dm-meter {
  flex: 1 1 72px;
  min-width: 72px;
  max-width: 160px;
  height: 6px;
  border-radius: 99px;
  background: var(--dsw-alias-bg-layer-2);
  overflow: hidden;
}
.dsh-dm-meter > span {
  display: block;
  height: 100%;
  background: var(--dsw-alias-brand-primary);
}
.dsh-dm-btn {
  height: 32px;
  padding: 0 12px;
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md, 12px);
  cursor: pointer;
}
.dsh-dm-btn:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
.dsh-dm-btn:disabled { opacity: 0.45; cursor: default; }
.dsh-dm-btn-selected { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-brand-primary); }
.dsh-dm-btn-danger { color: var(--dsw-alias-state-error-primary); }
.dsh-dm-btn:focus-visible, .dsh-dm-open:focus-visible, .dsh-dm-check:focus-visible, .dsh-dm-crumbs button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.dsh-dm-path { min-height: 32px; }
.dsh-dm-crumbs button {
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  cursor: pointer;
}
.dsh-dm-crumbs button:hover { color: var(--dsw-alias-label-primary); }
.dsh-dm-sep { color: var(--dsw-alias-label-secondary); }
.dsh-dm-confirm {
  justify-content: space-between;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md, 12px);
  background: var(--dsw-alias-bg-layer-1);
}
.dsh-dm-error { color: var(--dsw-alias-state-error-primary); }
.dsh-dm-notice { color: var(--dsw-alias-label-primary); }
.dsh-dm-body {
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: auto;
}
.dsh-dm-list {
  min-height: 0;
  min-width: 0;
  overflow: visible;
  position: relative;
  background: var(--dsw-alias-bg-base);
}
.dsh-dm-list.is-locked { pointer-events: none; opacity: 0.72; }
.dsh-dm-warn { color: var(--dsw-alias-state-warn-primary, var(--dsw-alias-label-secondary)); }
.dsh-dm-chart {
  flex: 0 0 auto;
  width: 100%;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.dsh-dm-empty { color: var(--dsw-alias-label-secondary); padding: 12px 0; }
.dsh-dm-row {
  position: relative;
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  min-height: 40px;
  padding: 4px 8px 6px;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
}
.dsh-dm-row-head {
  position: sticky;
  top: 0;
  z-index: 1;
  min-height: 28px;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-base);
  font-weight: 500;
}
.dsh-dm-row.is-hover { background: var(--dsw-alias-bg-layer-2); }
.dsh-dm-open {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.dsh-dm-name {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-dm-kind { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 16px; }
.dsh-dm-size { font-variant-numeric: tabular-nums; white-space: nowrap; }
.dsh-dm-bar {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 2px;
  max-width: 100%;
  pointer-events: none;
}
.dsh-dm-check {
  width: 16px;
  height: 16px;
  padding: 0;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-brand-primary);
  font-size: 12px;
  line-height: 14px;
  cursor: pointer;
}
.dsh-dm-check[aria-checked='true'] {
  border-color: var(--dsw-alias-brand-primary);
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-dm-sun {
  width: min(100%, 240px, 32vh);
  height: auto;
  aspect-ratio: 1;
  display: block;
}
.dsh-dm-sun-size { fill: currentColor; font-size: 16px; font-weight: 500; }
.dsh-dm-sun-name { fill: var(--dsw-alias-label-secondary); font-size: 12px; }
.dsh-dm-dock {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
}
.dsh-dm-dock-bar, .dsh-dm-dock-more {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.dsh-dm-dock-disk { display: inline-flex; align-items: center; gap: 8px; min-width: 0; flex: 1 1 180px; }
.dsh-dm-dock-disk strong { color: var(--dsw-alias-label-primary); font-weight: 600; }
.dsh-dm-dock-more { align-items: flex-start; flex-direction: column; }
.dsh-dm-unlock {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  color: var(--dsw-alias-label-primary);
}
.dsh-dm-unlock input { margin: 0; }
.dsh-dm-unlock.is-on { color: var(--dsw-alias-state-error-primary); }
@container disk-map (max-width: 520px) {
  .dsh-dm-head { flex-wrap: wrap; }
}
@container disk-map (min-width: 900px) {
  .dsh-dm { padding-right: 24px; padding-left: calc(var(--dsh-frame-leading-clearance, 0px) + 24px); }
  .dsh-dm-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(260px, 380px);
    gap: 16px;
    overflow: hidden;
  }
  .dsh-dm-list { overflow: auto; }
  .dsh-dm-sun { width: min(100%, 380px); max-height: none; }
}
@media (max-width: 899px) {
  .dsh-dm-body { display: flex; flex-direction: column; }
}
`
})()
