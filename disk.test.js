import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { assessTrash, breadcrumb, buildTree, containerUsed, dispatch, partsOf } from './disk.js'

const policy = {
  home: '/Users/ada',
  computer: '/System/Volumes/Data',
  treeBlocked: ['/Users/ada/.Trash', '/Users/ada/.dsh'],
  exactBlocked: ['/Users/ada/Library'],
}

test('containerUsed is the whole disk minus free space', () => {
  const total = 245_107_195_904
  const free = 41_017_597_952
  const dataVolume = 175_743_041_536
  assert.equal(containerUsed(total, free, dataVolume), total - free)
  assert.equal(containerUsed(null, free, dataVolume), dataVolume)
  assert.equal(containerUsed(total, null, dataVolume), dataVolume)
  assert.equal(containerUsed(10, 11, 4), 4)
  assert.equal(containerUsed(null, null, null), null)
})

test('partsOf treats the filesystem root as one level', () => {
  assert.deepEqual(partsOf('/', '/'), [])
  assert.deepEqual(partsOf('/', '/Users'), ['Users'])
  assert.deepEqual(partsOf('/', '/Users/ada'), ['Users', 'ada'])
  assert.equal(partsOf('/data', '/other'), null)
})

test('buildTree keeps two levels and the folder total', () => {
  const tree = buildTree([
    { path: '/data', bytes: 100 },
    { path: '/data/Users', bytes: 70 },
    { path: '/data/Users/ada', bytes: 60 },
    { path: '/data/usr', bytes: 30 },
    { path: '/data/usr/bin', bytes: 10 },
    { path: '/elsewhere', bytes: 5 },
  ], '/data')
  assert.equal(tree.bytes, 100)
  assert.equal(tree.entries[0].name, 'Users')
  assert.equal(tree.entries[0].bytes, 70)
  assert.deepEqual(tree.entries[0].children, [{ name: 'ada', path: '/data/Users/ada', bytes: 60 }])
  assert.equal(tree.entries[1].name, 'usr')
  assert.equal(tree.entries[1].children[0].name, 'bin')
})

test('assessTrash allows home files and blocks the profile, Library, and Trash', () => {
  assert.equal(assessTrash('/Users/ada/Downloads/a.zip', policy).ok, true)
  assert.equal(assessTrash('/Users/ada/Library/Caches/com.apple', policy).ok, true)
  assert.equal(assessTrash('/Users/ada', policy).code, 'protected')
  assert.equal(assessTrash('/Users/ada/Library', policy).code, 'protected')
  assert.equal(assessTrash('/Users/ada/.dsh/profiles', policy).code, 'protected')
  assert.equal(assessTrash('/Users/ada/.Trash/file', policy).code, 'protected')
  assert.equal(assessTrash('/etc/hosts', policy).code, 'protected')
  assert.equal(assessTrash('Downloads/a.zip', policy).code, 'invalid')
})

test('assessTrash blocks a folder that contains the Harness profile', () => {
  const nested = {
    ...policy,
    treeBlocked: ['/Users/ada/Documents/Harness'],
  }
  assert.equal(assessTrash('/Users/ada/Documents', nested).code, 'protected')
  assert.equal(assessTrash('/Users/ada/Documents/notes.txt', nested).ok, true)
})

test('assessTrash unrestricted lifts the home, Library, and profile fence', () => {
  const open = { unrestricted: true }
  assert.equal(assessTrash('/etc/hosts', policy, open).ok, true)
  assert.equal(assessTrash('/Users/ada', policy, open).ok, true)
  assert.equal(assessTrash('/Users/ada/Library', policy, open).ok, true)
  assert.equal(assessTrash('/Users/ada/.dsh/profiles', policy, open).ok, true)
  assert.equal(assessTrash('/Users/ada/.Trash/file', policy, open).code, 'protected')
  assert.equal(assessTrash('/', policy, open).code, 'protected')
  const nested = { ...policy, treeBlocked: ['/Users/ada/Documents/Harness'] }
  assert.equal(assessTrash('/Users/ada/Documents', nested, open).ok, true)
})

test('breadcrumb shortens the home directory', () => {
  const home = '/System/Volumes/Data/Users/ada'
  const crumbs = breadcrumb(`${home}/Downloads/old`, {
    home,
    computer: '/System/Volumes/Data',
  })
  assert.deepEqual(crumbs.map(item => item.id || item.label), ['computer', 'home', 'Downloads', 'old'])
  assert.equal(crumbs.at(-1).path, `${home}/Downloads/old`)
})

test('scan reads this plugin folder', async () => {
  const folder = path.dirname(fileURLToPath(import.meta.url))
  const value = await dispatch({ action: 'scan', path: folder, depth: 1 })
  assert.equal(value.path, folder)
  assert.ok(value.bytes > 0)
  assert.ok(value.entries.some(entry => entry.name === 'disk.js' && entry.kind === 'file'))
})

test('trash refuses a path outside the home folder without deleting it', async () => {
  await assert.rejects(
    () => dispatch({ action: 'trash', paths: ['/etc'] }),
    (error) => error instanceof Error && error.code === 'protected',
  )
})

test('emptyTrash does nothing unless confirm is true', async () => {
  await assert.rejects(
    () => dispatch({ action: 'emptyTrash', confirm: false }),
    (error) => error instanceof Error && error.code === 'invalid',
  )
})
