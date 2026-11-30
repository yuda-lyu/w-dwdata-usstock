import assert from 'assert'
import fs from 'fs'
import http from 'http'
import path from 'path'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import WDwdataUsstock from '../src/WDwdataUsstock.mjs'
import fx, { makeBody } from './tools/fixture.mjs'


//規格: sgud/rule/rulebook.md 之 U1(入口: WDwdataUsstock以本市場描述建立核心之四入口)、W6(代號之轉換: 網址之代號段、檔名、getCode; 格式不合於連網前拒)
//四入口各一接線案, 皆經真實之核心w-dwdata-yahoo與本機假伺服器(接縫不用替身); 請求、解析、落檔之細節屬核心之測試

let fdRoot = path.resolve('./test/_tmp/api-entrances')
let server = null
let endpoint = ''
let urls = []

//URL_CASES, [使用者給之代號, 來源所用之代號, 網址路徑中之代號段, 檔名]
let URL_CASES = [
    ['BRK.B', 'BRK-B', 'BRK-B', 'BRK-B.json'],
    ['^gspc', '^GSPC', '%5EGSPC', '^GSPC.json'],
    ['CON', 'CON', 'CON', '_CON.json'], //Windows保留裝置名, 檔名加前綴'_', 代號本身不變
]

//base, 各案共用之選項: 打本機假伺服器, 不節制、不重試
let base = () => {
    return { endpoint, fdData: fdRoot, timeInterval: 0, retryTimes: 0 }
}

//segs, 各請求網址中之代號段
let segs = () => {
    return urls.map((u) => u.slice('/v8/finance/chart/'.length, u.indexOf('?')))
}

//waitDone, 等syncData之第1輪結束(以事件同步)
let waitDone = (opt) => {
    return new Promise((resolve) => {
        opt.onTrace = (e) => {
            if (e.type === 'syncDone') {
                resolve(e)
            }
        }
    })
}

//checkFile, 存檔: 回傳之fp為預期之檔名, 檔內之code為代號本身, 3列日線
let checkFile = (name, code, file) => {
    let fp = path.join(fdRoot, name, file)
    let j = JSON.parse(fs.readFileSync(fp, 'utf8'))
    assert.deepStrictEqual([j.code, j.currency, j.rows.length, j.rows[0].time, j.rows[2].Close], [code, 'USD', 3, '2020-01-02T00:00:00', 107])
}


describe('api-entrances', function() {

    before(async function() {
        fs.rmSync(fdRoot, { recursive: true, force: true })
        server = http.createServer((req, res) => {
            urls.push(req.url)
            let code = decodeURIComponent(req.url.slice('/v8/finance/chart/'.length, req.url.indexOf('?')))
            res.writeHead(200, { 'Content-Type': 'application/json' })
            res.end(JSON.stringify(makeBody(code)))
        })
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
        endpoint = `http://127.0.0.1:${server.address().port}/v8/finance/chart/`
    })

    beforeEach(function() {
        urls = []
    })

    after(async function() {
        server.closeAllConnections()
        await new Promise((resolve) => server.close(resolve))
        fs.rmSync(fdRoot, { recursive: true, force: true })
    })

    it('E1 預設匯出回傳四入口(每次呼叫建立新物件); getCode: 股別之點轉連字號、轉大寫; 他市場之代號以本市場之訊息拒絕', function() {
        let wdd = WDwdataUsstock()
        assert.deepStrictEqual(Object.keys(wdd), ['downloadData', 'saveData', 'syncData', 'getCode'])
        assert.ok(Object.values(wdd).every((f) => typeof f === 'function'))
        assert.notStrictEqual(WDwdataUsstock(), wdd)
        let cases = [...URL_CASES, ['brk.b', 'BRK-B'], ['brk-b', 'BRK-B'], ['aapl', 'AAPL']]
        for (let [s, code] of cases) {
            assert.strictEqual(wdd.getCode(s), code, s)
        }
        assert.throws(() => wdd.getCode(fx.otherMarketSymbol), (err) => err.message === fx.msgSymbol)
        assert.throws(() => wdd.getCode(''), (err) => err.message === fx.msgSymbol)
        assert.strictEqual(urls.length, 0)
    })

    it('E2 downloadData: 網址之代號段為轉換後之代號; 回傳日線; 他市場之代號於連網前reject; 警告之前綴為本套件名', async function() {
        let { downloadData } = WDwdataUsstock()
        for (let [s] of URL_CASES) {
            let rows = await downloadData(s, '2020-01-02', '2020-01-06', base())
            assert.deepStrictEqual([rows.length, rows[0].time, rows[2].time, rows[2].Close], [3, '2020-01-02T00:00:00', '2020-01-06T00:00:00', 107], s)
        }
        assert.deepStrictEqual(segs(), URL_CASES.map((c) => c[2]))
        await assert.rejects(() => downloadData(fx.otherMarketSymbol, '2020-01-02', '2020-01-06', base()), (err) => err.message === fx.msgSymbol)
        assert.strictEqual(urls.length, URL_CASES.length)
        //市場描述之pkg為opt.debug警告之前綴(無效之執行參數改用預設)
        getOptReader.resetWarned()
        let logs = []
        await downloadData('AAPL', '2020-01-02', '2020-01-06', { ...base(), retryTimes: 'x', debug: true, funLog: (m) => logs.push(m) })
        getOptReader.resetWarned()
        assert.deepStrictEqual(logs, [`[${fx.pkg} downloadData] invalid opt.retryTimes: must be a non-negative integer, using default 3`])
    })

    it('E3 saveData: 網址之代號段與檔名(保留裝置名之代號CON存為_CON.json); 回傳之code與檔內之code為轉換後之代號; 他市場之代號於連網、建夾前reject', async function() {
        let { saveData } = WDwdataUsstock()
        for (let [s, code, , file] of URL_CASES) {
            let res = await saveData('us', s, base())
            assert.deepStrictEqual([res.status, res.code, res.n, res.fp], ['saved', code, 3, path.join(fdRoot, 'us', file)], s)
            checkFile('us', code, file)
        }
        assert.deepStrictEqual(segs(), URL_CASES.map((c) => c[2]))
        assert.deepStrictEqual(fs.readdirSync(path.join(fdRoot, 'us')).sort(), URL_CASES.map((c) => c[3]).sort())
        await assert.rejects(() => saveData('bad', fx.otherMarketSymbol, base()), (err) => err.message === fx.msgSymbol)
        assert.strictEqual(urls.length, URL_CASES.length)
        assert.strictEqual(fs.existsSync(path.join(fdRoot, 'bad')), false)
    })

    it('E4 syncData: 一輪之網址代號段與檔名同saveData; 他市場之代號於建立時同步拋(不連網)', async function() {
        let { syncData } = WDwdataUsstock()
        for (let [s, code, , file] of URL_CASES) {
            let opt = base()
            let done = waitDone(opt)
            let task = syncData('uss', s, opt)
            task.run()
            let e = await done
            task.stop()
            assert.strictEqual(e.status, 'saved', s)
            checkFile('uss', code, file)
        }
        assert.deepStrictEqual(segs(), URL_CASES.map((c) => c[2]))
        assert.throws(() => syncData('uss-bad', fx.otherMarketSymbol, base()), (err) => err.message === fx.msgSymbol)
        assert.strictEqual(urls.length, URL_CASES.length)
        assert.strictEqual(fs.existsSync(path.join(fdRoot, 'uss-bad')), false)
    })

})
