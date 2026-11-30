import assert from 'assert'
import * as mk from '../src/market.mjs'
import fx from './tools/fixture.mjs'


//規格: sgud/rule/rulebook.md 之 W6(市場描述: 套件名、無市場專屬之選項、代號之格式與轉換; 格式不合即拋固定訊息, 不帶輸入值)
//市場描述交給核心之接線見api-entrances

describe('unit-market', function() {

    let norm = (s) => mk.default.normalizeSymbol(s)

    it('M1 市場描述: 恰為pkg、optKeys、normalizeSymbol三鍵之一般物件; 套件名; 無市場專屬之opt鍵', function() {
        let m = mk.default
        assert.deepStrictEqual(Object.keys(m).sort(), ['normalizeSymbol', 'optKeys', 'pkg'])
        assert.strictEqual(Object.getPrototypeOf(m), Object.prototype)
        assert.strictEqual(m.pkg, fx.pkg)
        assert.deepStrictEqual(m.optKeys, [])
        assert.strictEqual(typeof m.normalizeSymbol, 'function')
    })

    it('M2 個股與ETF: 1~5個字母(大小寫皆可, 轉大寫); 股別以點或連字號接1~2個字母, 點轉連字號; 結果再轉換一次不變', function() {
        let cases = [
            ['AAPL', 'AAPL'],
            ['aapl', 'AAPL'],
            ['F', 'F'],
            ['GOOGL', 'GOOGL'],
            ['SPY', 'SPY'],
            ['ABCDE', 'ABCDE'],
            ['CON', 'CON'],
            ['BRK.B', 'BRK-B'],
            ['brk.b', 'BRK-B'],
            ['BRK-B', 'BRK-B'],
            ['brk-b', 'BRK-B'],
            ['BF.B', 'BF-B'],
            ['ABCDE.AB', 'ABCDE-AB'],
        ]
        for (let [s, code] of cases) {
            assert.strictEqual(norm(s), code, s)
            assert.strictEqual(norm(code), code, code)
        }
    })

    it('M3 指數: 脫字號接1~8個字母或數字(轉大寫)', function() {
        let cases = [['^GSPC', '^GSPC'], ['^gspc', '^GSPC'], ['^DJI', '^DJI'], ['^IXIC', '^IXIC'], ['^VIX', '^VIX'], ['^SP500TR', '^SP500TR'], ['^ABCDEFGH', '^ABCDEFGH'], ['^A', '^A']]
        for (let [s, code] of cases) {
            assert.strictEqual(norm(s), code, s)
            assert.strictEqual(norm(code), code, code)
        }
    })

    it('M4 格式不合即拋錯(固定訊息、不帶輸入值): 空、空白、過長、數字、他市場、含路徑或查詢字元、非字串、非ASCII', function() {
        let revoked = Proxy.revocable({}, {})
        revoked.revoke()
        let bads = [
            '', ' ', ' AAPL', 'AAPL ', 'AAPL\n', 'AA PL', 'AAPL.', '.B', 'TOOLONG', 'ABCDEF', 'BRK.BBB', 'BRK..B', 'A.B.C', 'BRK.B.C', 'BRK.-B', 'BRK_B',
            '^', '^TOOLONGXYZ', '^ABCDEFGHI', '^GS PC', '^^GSPC', 'AAPL^', '^GSPC.B', ' ^GSPC', '^GSPC ',
            'AA/PL', 'AAPL/../x', 'AAPL?x=1', 'AAPL#1', 'AAPL%20', 'AAPL\\x', 'AAP\nL',
            '2330', fx.otherMarketSymbol, 'BTC-USD', 'EURUSD=X', 'ES=F', 'M&M', 'A1', 'COM1',
            'AAPı', 'ＡＡＰＬ', 'AAPıL',
            null, undefined, 123, {}, [], ['AAPL'], ['^GSPC'], Object('AAPL'), Object('^GSPC'), true, () => 'AAPL', Symbol('AAPL'), revoked.proxy,
        ]
        bads.forEach((s, i) => {
            let err = null
            try {
                norm(s)
            }
            catch (e) {
                err = e
            }
            assert.ok(err !== null && err.message === fx.msgSymbol, `bads[${i}]`)
        })
        //訊息不帶輸入值
        assert.throws(() => norm('SECRET/TOKEN?x'), (err) => !err.message.includes('SECRET'))
    })

})
