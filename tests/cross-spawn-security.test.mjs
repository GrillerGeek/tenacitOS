import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const rootRequire = createRequire(import.meta.url)

for (const parent of ['eslint', 'cross-env']) {
  const parentRequire = createRequire(rootRequire.resolve(parent))
  const spawn = parentRequire('cross-spawn')
  test(`${parent} resolves the supported security release`, () => {
    assert.equal(parentRequire('cross-spawn/package.json').version, '7.1.2')
  })

  test(`${parent} Windows cmd-shim keeps trailing backslashes and quoted arguments distinct`, { skip: process.platform !== 'win32' }, () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tenacitos-spawn-'))
    try {
      const probe = path.join(dir, 'probe.cjs')
      const shim = path.join(dir, 'probe.cmd')
      fs.writeFileSync(probe, 'process.stdout.write(JSON.stringify(process.argv.slice(2)))\n')
      fs.writeFileSync(shim, `@"${process.execPath}" "${probe}" %*\r\n`)
      for (const args of [['x\\\\', '--guard'], ['x\\\\" --injected', '--guard']]) {
        const result = spawn.sync(shim, args, { encoding: 'utf8', timeout: 10000 })
        assert.ifError(result.error)
        assert.equal(result.status, 0, result.stderr)
        assert.deepEqual(JSON.parse(result.stdout), args)
      }
    } finally {
      assert.equal(path.dirname(dir), os.tmpdir())
      fs.rmSync(dir, { recursive: true })
    }
  })

  test(`${parent} async spawn preserves ordinary Node arguments`, async () => {
    const child = spawn(process.execPath, ['-e', 'process.stdout.write(JSON.stringify(process.argv.slice(1)))', 'a b', 'tail\\'], { stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    child.stdout.on('data', chunk => { output += chunk })
    const code = await new Promise((resolve, reject) => { child.on('error', reject); child.on('close', resolve) })
    assert.equal(code, 0)
    assert.deepEqual(JSON.parse(output), ['a b', 'tail\\'])
  })
}

test('actual ESLint API still reports a known lint violation', async () => {
  const { ESLint } = await import('eslint')
  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [{ rules: { semi: ['error', 'always'] } }] })
  const [result] = await eslint.lintText('const value = 1\n')
  assert.equal(result.errorCount, 1)
  assert.equal(result.messages[0].ruleId, 'semi')
})
