const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')

function loadTsModule(relativePath) {
  const fullPath = path.resolve(__dirname, relativePath)
  const source = fs.readFileSync(fullPath, 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020
    }
  })
  const loadedModule = { exports: {} }
  new Function('module', 'exports', 'require', outputText)(
    loadedModule,
    loadedModule.exports,
    require
  )
  return loadedModule.exports
}

const sortState = loadTsModule('../src/views/system/dict/dict-item-sort-state.ts')
const cacheSync = loadTsModule('../src/stores/dict-cache-sync.ts')

async function run() {
  // 1. 测试拖拽落点计算与顺序重排（含停用项保位与快照不可变）
  const initialItems = [
    { id: 101, name: '活动', sort: 1, status: 1 },
    { id: 102, name: '旧分类', sort: 2, status: 0 },
    { id: 103, name: '召唤', sort: 3, status: 1 },
    { id: 104, name: '通行证', sort: 4, status: 1 }
  ]

  assert.equal(sortState.getNextDictItemSort([]), 1)
  assert.equal(sortState.getNextDictItemSort(initialItems), 5)

  assert.equal(sortState.resolveDropPlacement(110, 100, 40), 'before')
  assert.equal(sortState.resolveDropPlacement(125, 100, 40), 'after')

  // 将第 1 项拖到第 3 项之前 -> 落点索引应为 1；拖到第 3 项之后 -> 落点索引应为 2
  assert.equal(sortState.computeDropTargetIndex(0, 2, 'before'), 1)
  assert.equal(sortState.computeDropTargetIndex(0, 2, 'after'), 2)
  // 将第 4 项拖到第 2 项之前 -> 落点索引应为 1；拖到第 2 项之后 -> 落点索引应为 2
  assert.equal(sortState.computeDropTargetIndex(3, 1, 'before'), 1)
  assert.equal(sortState.computeDropTargetIndex(3, 1, 'after'), 2)

  // 原地放下不触发保存
  const noop = sortState.reorderDictItemList(initialItems, 1, 1)
  assert.equal(noop.changed, false)
  assert.equal(noop.nextItems, initialItems)

  // 停用项（id=102）拖到末尾，原快照不被修改，新列表连续重排为 1..4
  const moved = sortState.reorderDictItemList(initialItems, 1, 3)
  assert.equal(moved.changed, true)
  assert.deepEqual(moved.itemIds, [101, 103, 104, 102])
  assert.deepEqual(
    moved.nextItems.map(item => ({ id: item.id, sort: item.sort, status: item.status })),
    [
      { id: 101, sort: 1, status: 1 },
      { id: 103, sort: 2, status: 1 },
      { id: 104, sort: 3, status: 1 },
      { id: 102, sort: 4, status: 0 }
    ]
  )
  // 原快照保持不变，便于失败回滚
  assert.deepEqual(
    initialItems.map(item => ({ id: item.id, sort: item.sort })),
    [
      { id: 101, sort: 1 },
      { id: 102, sort: 2 },
      { id: 103, sort: 3 },
      { id: 104, sort: 4 }
    ]
  )

  // 2. 测试字典缓存原地刷新与并发防覆盖
  assert.equal(cacheSync.extractDictChangeCode({ type: 'dict-change', dictCode: ' wallpaper_type ' }), 'wallpaper_type')
  assert.equal(cacheSync.extractDictChangeCode({ type: 'dict-change', dictCode: '   ' }), null)
  assert.equal(cacheSync.extractDictChangeCode(null), null)

  // 未加载到内存时：只清理持久化，不发网络请求
  let removedCodes = []
  let fetchCalls = 0
  const skipped = await cacheSync.refreshDictCacheEntry('lol_calendar_category', {
    hasMemoryCache: () => false,
    removePersisted: code => removedCodes.push(code),
    fetchDict: async () => {
      fetchCalls += 1
      return { dictCode: 'lol_calendar_category', hashCode: 'h1', dictItems: [] }
    },
    applyDict: () => {
      throw new Error('should not apply when not in memory')
    },
    nextToken: () => 1,
    isLatestToken: () => true
  })
  assert.equal(skipped, false)
  assert.deepEqual(removedCodes, ['lol_calendar_category'])
  assert.equal(fetchCalls, 0)

  // 已加载到内存时：原地刷新不删内存键，且并发旧请求不会覆盖新请求
  const memoryCache = {
    wallpaper_source: { dictCode: 'wallpaper_source', hashCode: 'old', dictItems: [{ id: 1 }] }
  }
  const tokens = {}
  let resolveFirst
  let resolveSecond
  const firstFetch = new Promise(resolve => {
    resolveFirst = resolve
  })
  const secondFetch = new Promise(resolve => {
    resolveSecond = resolve
  })
  let callIndex = 0
  const deps = {
    hasMemoryCache: code => Boolean(memoryCache[code]),
    removePersisted: () => {},
    fetchDict: () => {
      callIndex += 1
      return callIndex === 1 ? firstFetch : secondFetch
    },
    applyDict: (code, data) => {
      memoryCache[code] = data
    },
    nextToken: code => {
      tokens[code] = (tokens[code] || 0) + 1
      return tokens[code]
    },
    isLatestToken: (code, token) => tokens[code] === token
  }

  const p1 = cacheSync.refreshDictCacheEntry('wallpaper_source', deps)
  // 刷新请求进行中，内存缓存仍然保留旧数据不闪空
  assert.equal(memoryCache.wallpaper_source.hashCode, 'old')

  const p2 = cacheSync.refreshDictCacheEntry('wallpaper_source', deps)
  resolveSecond({ dictCode: 'wallpaper_source', hashCode: 'v2', dictItems: [{ id: 2 }] })
  assert.equal(await p2, true)
  assert.equal(memoryCache.wallpaper_source.hashCode, 'v2')

  // 较早发出的请求晚返回时，不得覆盖 v2
  resolveFirst({ dictCode: 'wallpaper_source', hashCode: 'v1', dictItems: [{ id: 1 }] })
  assert.equal(await p1, false)
  assert.equal(memoryCache.wallpaper_source.hashCode, 'v2')

  // 3. 轻量源码契约断言
  const modalSource = fs.readFileSync(
    path.resolve(__dirname, '../src/views/system/dict/SysDictItemModal.vue'),
    'utf8'
  )
  assert.match(modalSource, /:pagination="false"/)
  assert.match(modalSource, /listDictItems\(/)
  assert.match(modalSource, /sortDictItems\(/)
  assert.match(modalSource, /sortingDictCodes\[requestDictCode\]/)
  assert.match(modalSource, /isCurrentSession\(/)
  assert.match(modalSource, /dictStore\.refreshDict\(/)

  const formSource = fs.readFileSync(
    path.resolve(__dirname, '../src/views/system/dict/SysDictItemForm.vue'),
    'utf8'
  )
  assert.equal(formSource.includes(':min="1"'), false, '表单不应拦截 <= 0 的顺序槽位，交由后端自动收敛')
  assert.equal(formSource.includes('min: 1'), false, '表单校验不应拦截 <= 0 或空顺序槽位')

  const mittSource = fs.readFileSync(
    path.resolve(__dirname, '../src/hooks/mitt.ts'),
    'utf8'
  )
  assert.match(mittSource, /'dict-change': DictChangeMessage/)

  const layoutSource = fs.readFileSync(
    path.resolve(__dirname, '../src/layouts/BasicLayout.vue'),
    'utf8'
  )
  assert.match(layoutSource, /emitter\.on\('dict-change', handleDictChange\)/)
  assert.match(layoutSource, /emitter\.off\('dict-change', handleDictChange\)/)

  console.log('dict item sorting frontend tests passed')
}

run().catch(err => {
  console.error(err)
  process.exit(1)
})
