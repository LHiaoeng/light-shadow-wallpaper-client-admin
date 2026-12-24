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

const { parseBeijingTime, getActivityProgressStatus, ACTIVITY_PROGRESS_META } = loadTsModule(
  '../src/views/lol/calendar/activity-status.ts'
)

function bj(iso) {
  return Date.parse(iso + '+08:00')
}

function run() {
  // 1. parseBeijingTime 边界与校验
  assert.equal(parseBeijingTime('2026-12-21 10:00:00'), bj('2026-12-21T10:00:00'))
  assert.equal(parseBeijingTime('2026-12-21T10:30'), bj('2026-12-21T10:30:00'))
  assert.equal(parseBeijingTime('2026-12-21', false), bj('2026-12-21T00:00:00'))
  assert.equal(parseBeijingTime('2026-12-21', true), bj('2026-12-21T23:59:59'))
  assert.equal(parseBeijingTime('2026-02-30 10:00:00'), null)
  assert.equal(parseBeijingTime('2026-13-01 00:00:00'), null)
  assert.equal(parseBeijingTime('2026-12-21 25:00:00'), null)
  assert.equal(parseBeijingTime('invalid'), null)
  assert.equal(parseBeijingTime(''), null)
  assert.equal(parseBeijingTime(null), null)
  assert.equal(parseBeijingTime(undefined), null)

  // 2. 普通活动：未开始 / 刚好开始 / 进行中 / 结束秒内 / 刚好结束
  const normal = {
    startTime: '2026-12-21 10:00:00',
    endTime: '2026-12-25 20:00:00',
    longTerm: false
  }
  assert.deepEqual(
    getActivityProgressStatus(normal, bj('2026-12-21T09:59:59.999')),
    ACTIVITY_PROGRESS_META.UPCOMING
  )
  assert.deepEqual(
    getActivityProgressStatus(normal, bj('2026-12-21T10:00:00.000')),
    ACTIVITY_PROGRESS_META.ONGOING
  )
  assert.deepEqual(
    getActivityProgressStatus(normal, bj('2026-12-23T12:00:00.000')),
    ACTIVITY_PROGRESS_META.ONGOING
  )
  assert.deepEqual(
    getActivityProgressStatus(normal, bj('2026-12-25T20:00:00.999')),
    ACTIVITY_PROGRESS_META.ONGOING
  )
  assert.deepEqual(
    getActivityProgressStatus(normal, bj('2026-12-25T20:00:01.000')),
    ACTIVITY_PROGRESS_META.ENDED
  )

  // 3. 全天活动（23:59:59 边界）
  const allDay = {
    startTime: '2026-12-21 00:00:00',
    endTime: '2026-12-21 23:59:59',
    longTerm: false
  }
  assert.deepEqual(
    getActivityProgressStatus(allDay, bj('2026-12-21T23:59:59.500')),
    ACTIVITY_PROGRESS_META.ONGOING
  )
  assert.deepEqual(
    getActivityProgressStatus(allDay, bj('2026-12-22T00:00:00.000')),
    ACTIVITY_PROGRESS_META.ENDED
  )

  // 4. 抢先开启活动
  const early = {
    earlyStartTime: '2026-12-20 08:00:00',
    startTime: '2026-12-21 10:00:00',
    endTime: '2026-12-25 23:59:59',
    longTerm: false
  }
  assert.deepEqual(
    getActivityProgressStatus(early, bj('2026-12-20T07:59:59.999')),
    ACTIVITY_PROGRESS_META.UPCOMING
  )
  assert.deepEqual(
    getActivityProgressStatus(early, bj('2026-12-20T08:00:00.000')),
    ACTIVITY_PROGRESS_META.EARLY
  )
  assert.deepEqual(
    getActivityProgressStatus(early, bj('2026-12-21T09:59:59.999')),
    ACTIVITY_PROGRESS_META.EARLY
  )
  assert.deepEqual(
    getActivityProgressStatus(early, bj('2026-12-21T10:00:00.000')),
    ACTIVITY_PROGRESS_META.ONGOING
  )
  assert.deepEqual(
    getActivityProgressStatus(early, bj('2026-12-26T00:00:00.000')),
    ACTIVITY_PROGRESS_META.ENDED
  )

  // 5. 长期活动：未来开始 / 已开始 / 无 startTime
  const longTermFuture = {
    startTime: '2026-12-25 00:00:00',
    endTime: undefined,
    longTerm: true
  }
  assert.deepEqual(
    getActivityProgressStatus(longTermFuture, bj('2026-12-21T12:00:00.000')),
    ACTIVITY_PROGRESS_META.UPCOMING
  )
  assert.deepEqual(
    getActivityProgressStatus(longTermFuture, bj('2026-12-25T00:00:00.000')),
    ACTIVITY_PROGRESS_META.ONGOING
  )
  assert.deepEqual(
    getActivityProgressStatus({ startTime: undefined, endTime: undefined, longTerm: true }, bj('2026-12-21T12:00:00.000')),
    ACTIVITY_PROGRESS_META.ONGOING
  )

  // 6. 结束时间待定（非长期、endTime 为空）
  const tbd = {
    startTime: '2026-12-21 10:00:00',
    endTime: undefined,
    longTerm: false
  }
  assert.deepEqual(
    getActivityProgressStatus(tbd, bj('2026-12-21T09:59:59.999')),
    ACTIVITY_PROGRESS_META.UPCOMING
  )
  assert.deepEqual(
    getActivityProgressStatus(tbd, bj('2026-12-21T10:00:00.000')),
    ACTIVITY_PROGRESS_META.ONGOING
  )

  // 7. 缺失 startTime 且非长期活动
  assert.equal(
    getActivityProgressStatus({ startTime: undefined, endTime: undefined, longTerm: false }, bj('2026-12-21T12:00:00.000')),
    null
  )

  console.log('calendar-activity-status.test.cjs: all assertions passed')
}

run()
