import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import path from 'node:path'
const rootRequire = createRequire(import.meta.url)

test('Recharts reads nested chart values through its actual supported lodash parent', () => {
  const parent = createRequire(rootRequire.resolve('recharts/lib/util/ChartUtils.js'))
  assert.equal(parent('lodash/package.json').version, '4.18.1')
  const { getValueByDataKey } = parent('./ChartUtils.js')
  assert.equal(getValueByDataKey({ series: { count: 4 } }, 'series.count', 0), 4)
  assert.equal(getValueByDataKey({}, 'series.count', 0), 0)
})

test('PostCSS preserves CSS and source positions using its actual source-map-js parent', async () => {
  const parent = createRequire(rootRequire.resolve('postcss'))
  assert.equal(parent('source-map-js/package.json').version, '1.3.0')
  const postcss = rootRequire('postcss')
  const result = await postcss([root => root.walkDecls(decl => { if (decl.prop === 'color') decl.value = 'blue' })])
    .process('a{color:red}', { from: 'input.css', to: 'output.css', map: { inline: false } })
  assert.match(result.css, /color:blue/)
  const { SourceMapConsumer } = parent('source-map-js')
  const consumer = new SourceMapConsumer(result.map.toJSON())
  assert.equal(consumer.originalPositionFor({ line: 1, column: 2 }).source, 'input.css')
})

test('three-stdlib FBX loader keeps its actual supported fflate branch compatible', () => {
  const parent = createRequire(path.join(path.dirname(rootRequire.resolve('three-stdlib')), 'loaders/FBXLoader.cjs'))
  const zip = parent('fflate')
  const bytes = new TextEncoder().encode('Bounded FBX compressed array fixture')
  assert.deepEqual(zip.unzlibSync(zip.zlibSync(bytes)), bytes)
  const { FBXLoader } = parent('./FBXLoader.cjs')
  assert.equal(typeof new FBXLoader().parse, 'function')
})

test('external fflate ZIP metadata round-trips bounded filenames and content', () => {
  const zip = rootRequire('fflate')
  const content = new TextEncoder().encode('bounded archive data')
  const result = zip.unzipSync(zip.zipSync({ 'mesh.txt': content }))
  assert.deepEqual(Object.keys(result), ['mesh.txt'])
  assert.deepEqual(result['mesh.txt'], content)
})
