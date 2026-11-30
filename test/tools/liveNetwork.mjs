//連網實測(手動執行, 不在npm test內): 以資料來源之公開介面(非官方, 無服務保證)核對美股之代號規則與歷史資料
//用法(於套件根): node test/tools/liveNetwork.mjs [--only N2]
//只送代號與期間; 全部約5個請求, 依核心之節制(任兩次請求相隔至少700毫秒); 以固定之歷史區間斷言筆數與首末日, 來源修訂歷史資料時須更新斷言
//各請求之結果(kind、httpStatus、attempts)取自onTrace之result與done事件並印出
//全部通過離開碼0, 有失敗(含斷網、被擋)離開碼1; 只下載不寫檔
//規格: sgud/rule/rulebook.md 之 W6、U3; 共用之清理與還原規則見核心w-dwdata-yahoo之帳本
import assert from 'assert'
import WDwdataUsstock from '../../src/WDwdataUsstock.mjs'


let { downloadData } = WDwdataUsstock()

//obs, 各請求之觀察(由onTrace之事件取得)
let obs = []
let tracer = (label, events = []) => {
    return {
        onTrace: (e) => {
            events.push(e)
            if (e.type === 'result') {
                obs.push(`${label} attempt[${e.n}] kind[${e.kind}] status[${e.httpStatus}]`)
            }
            if (e.type === 'done') {
                obs.push(`${label} done kind[${e.kind}] attempts[${e.attempts}]`)
            }
        },
    }
}

let cases = []
let it = (name, fn) => cases.push({ name, fn })

it('N1 AAPL 2020-01: 21個交易日, 首日2020-01-02、末日2020-01-31; 各列之欄位與還原之一致性', async () => {
    //2020-01-01(元旦)與2020-01-20(馬丁路德金紀念日)休市, 其餘平日21天
    let rows = await downloadData('AAPL', '2020-01-01', '2020-01-31', tracer('N1'))
    assert.ok(Array.isArray(rows), '取不到資料(斷網或被擋, 見觀察之kind)')
    assert.strictEqual(rows.length, 21)
    assert.strictEqual(rows[0].time, '2020-01-02T00:00:00')
    assert.strictEqual(rows[20].time, '2020-01-31T00:00:00')
    assert.ok(!rows.some((v) => v.time === '2020-01-20T00:00:00'))
    for (let k = 0; k < rows.length; k++) {
        let r = rows[k]
        assert.ok([r.Open, r.High, r.Low, r.Close, r.AdjClose, r.OpenAdj, r.HighAdj, r.LowAdj, r.CloseAdj].every((v) => Number.isFinite(v) && v > 0))
        assert.ok(r.High >= Math.max(r.Open, r.Close) && r.Low <= Math.min(r.Open, r.Close))
        assert.ok(r.Volumn > 0)
        assert.strictEqual(r.CloseAdj, r.AdjClose)
        assert.ok(Math.abs(r.OpenAdj / r.Open - r.AdjClose / r.Close) < 1e-9)
        //其後有除息, 故還原收盤略低於收盤
        assert.ok(r.AdjClose / r.Close > 0.9 && r.AdjClose / r.Close < 1)
        if (k > 0) {
            assert.ok(r.time > rows[k - 1].time)
        }
    }
})

it('N2 AAPL 2020-08-26 ~ 2020-09-03: 4比1分割(2020-08-31)之事件, 價格已依分割調整', async () => {
    let r = await downloadData('AAPL', '2020-08-26', '2020-09-03', { useEvents: true, ...tracer('N2') })
    assert.ok(r !== undefined, '取不到資料(斷網或被擋, 見觀察之kind)')
    assert.strictEqual(r.rows.length, 7)
    assert.strictEqual(r.rows[0].time, '2020-08-26T00:00:00')
    assert.strictEqual(r.rows[6].time, '2020-09-03T00:00:00')
    assert.deepStrictEqual(r.splits, [{ date: '2020-08-31', numerator: 4, denominator: 1, splitRatio: '4:1' }])
    //2020-08-28之實際成交價約499, 已依分割調整約125
    let d = r.rows.find((v) => v.time === '2020-08-28T00:00:00')
    assert.ok(d.Close > 120 && d.Close < 130, String(d.Close))
    assert.deepStrictEqual(r.dividends, [])
})

it('N3 BRK.B(轉為BRK-B)2020-01-01 ~ 2020-01-14共9日; 指數^GSPC同; 不存在之代號回[](kind為notFound、404、1次)', async () => {
    let a = await downloadData('BRK.B', '2020-01-01', '2020-01-14', tracer('N3a'))
    assert.ok(Array.isArray(a), '取不到資料(斷網或被擋, 見觀察之kind)')
    assert.deepStrictEqual([a.length, a[0].time, a[8].time], [9, '2020-01-02T00:00:00', '2020-01-14T00:00:00'])
    let g = await downloadData('^GSPC', '2020-01-01', '2020-01-14', tracer('N3b'))
    assert.ok(Array.isArray(g), '取不到資料(斷網或被擋, 見觀察之kind)')
    assert.deepStrictEqual([g.length, g[0].time, g[8].time], [9, '2020-01-02T00:00:00', '2020-01-14T00:00:00'])
    assert.ok(g[0].Volumn > 0)
    let events = []
    let d = await downloadData('ZZZZZ', '2020-01-01', '2020-01-14', tracer('N3c', events))
    assert.deepStrictEqual(d, [])
    let result = events.filter((e) => e.type === 'result')
    let done = events.find((e) => e.type === 'done')
    assert.deepStrictEqual(result.map((e) => [e.kind, e.httpStatus]), [['notFound', 404]])
    assert.deepStrictEqual([done.kind, done.attempts], ['notFound', 1])
})


let main = async () => {
    let only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null
    let nRun = 0
    let nFail = 0
    for (let c of cases) {
        if (only !== null && !c.name.startsWith(`${only} `)) {
            continue
        }
        nRun++
        try {
            await c.fn()
            console.log(`ok   ${c.name}`)
        }
        catch (err) {
            nFail++
            console.log(`FAIL ${c.name}`)
            console.log(`     ${err.message}`)
        }
    }
    console.log('observations:')
    for (let l of obs) {
        console.log(`  ${l}`)
    }
    console.log(`cases[${nRun}] fail[${nFail}]`)
    process.exitCode = nFail > 0 || nRun === 0 ? 1 : 0
}
main()
