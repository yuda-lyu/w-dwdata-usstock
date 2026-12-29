# w-dwdata-usstock
A download tool for US stock daily data (stocks, ETFs and indexes).

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![npm version](http://img.shields.io/npm/v/w-dwdata-usstock.svg?style=flat)](https://npmjs.org/package/w-dwdata-usstock) 
[![license](https://img.shields.io/npm/l/w-dwdata-usstock.svg?style=flat)](https://npmjs.org/package/w-dwdata-usstock) 
[![npm download](https://img.shields.io/npm/dt/w-dwdata-usstock.svg)](https://npmjs.org/package/w-dwdata-usstock) 
[![npm download](https://img.shields.io/npm/dm/w-dwdata-usstock.svg)](https://npmjs.org/package/w-dwdata-usstock) 
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-dwdata-usstock.svg)](https://www.jsdelivr.com/package/npm/w-dwdata-usstock)

## 定位
美股(個股、ETF、指數)日線下載、還原、落檔與同步工具

## 何時用 / 不適用
- 適用:下載美股個股、ETF 與指數(如 `^GSPC`)之日線,並取得依除權息與分割還原之價格.
- 適用:直接用 `BRK.B` 之股別寫法,本套件轉成來源所用之 `BRK-B`.
- 適用:把日線整檔覆寫存成 JSON 檔,或定時同步長期更新.
- 不適用:台股請用 `w-dwdata-twstock`;`BTC-USD`、`EURUSD=X`、`ES=F` 等代號在本套件被拒,請用 `w-dwdata-yahoo`.
- 不適用:只提供日線(`interval=1d`),不含盤前盤後與分時資料.

## API 一覽
<!-- wpt:api:start files=WDwdataUsstock.mjs -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WDwdataUsstock |  | 美股(個股、ETF、指數)日線之下載、還原與落檔工具。以本套件之市場描述(代號規則，見normalizeSymbol)建立共用核心w-dwdata-yahoo之四個函數；請求、重試、節制、解析、還原、落檔、選項與回傳值之語意皆同核心(見w-dwdata-yahoo之README與文件)，本市場無專屬之選項。 |

<!-- wpt:api:end -->

## Installation

### Using npm(ES6 module):
```alias
npm i w-dwdata-usstock
```

#### Example:
> **Link:** [[dev source code](https://github.com/yuda-lyu/w-dwdata-usstock/blob/master/g-saveData.mjs)]
```alias
import WDwdataUsstock from 'w-dwdata-usstock'

async function test() {

    //wdd
    let wdd = WDwdataUsstock()

    //下載AAPL 2020年1月之日線(回傳陣列, 無資料為[], 請求失敗為undefined)
    let rows = await wdd.downloadData('AAPL', '2020-01-01', '2020-01-31')
    console.log(rows.length, rows[0])
    // 21 {
    //   time: '2020-01-02T00:00:00',
    //   Open: 74.05999755859375, High: 75.1500015258789, Low: 73.79750061035156, Close: 75.0875015258789,
    //   Volumn: 135480400,
    //   AdjClose: 72.21665954589844,
    //   OpenAdj: 71.22844043246958, HighAdj: 72.27676996547423, LowAdj: 70.97597960533032, CloseAdj: 72.21665954589844
    // }

    //連同除權息與分割事件(2020年8月之4比1分割)
    let r = await wdd.downloadData('AAPL', '2020-08-26', '2020-09-03', { useEvents: true })
    console.log(r.rows.length, r.splits)
    // 7 [ { date: '2020-08-31', numerator: 4, denominator: 1, splitRatio: '4:1' } ]

    //來源所用之代號(不連網): 點轉連字號
    console.log(wdd.getCode('BRK.B'))
    // BRK-B

    //存成檔案(<fdData>/<name>/<代號>.json), 每次整檔覆寫
    let s = await wdd.saveData('sp100', 'AAPL', { fdData: './data' })
    console.log(s.status, s.n, s.first, s.last, s.fp)
    // saved 11583 1980-12-12 2026-11-27 /.../data/sp100/AAPL.json

    //定時同步(每6小時整檔覆寫一次)
    let p = wdd.syncData('sp100', 'AAPL', { fdData: './data', useShowLog: true })
    p.run()
    // ...
    p.stop()

}
test()
```

## 用法

下例以本機假伺服器代替資料來源,離線可執行;實際使用時不給 `endpoint`,即向來源請求(需連網).

```alias
import http from 'http'
import WDwdataUsstock from 'w-dwdata-usstock/src/WDwdataUsstock.mjs'

let { getCode, downloadData } = WDwdataUsstock()

//來源所用之代號(不連網): 股別之點轉連字號
console.log(getCode('brk.b'), getCode('^gspc'))
// => BRK-B ^GSPC

//本機假伺服器: 回應兩個交易日之合成日線, 並記下收到之路徑
let paths = []
let ts = (day) => Date.parse(`${day}T14:30:00Z`) / 1000 //紐約09:30
let body = {
    chart: {
        result: [{
            meta: { currency: 'USD', gmtoffset: -18000 },
            timestamp: [ts('2020-01-02'), ts('2020-01-03')],
            indicators: {
                quote: [{ open: [10, 11], high: [12, 13], low: [9, 10], close: [11, 12], volume: [1000, 2000] }],
                adjclose: [{ adjclose: [5.5, 6] }],
            },
        }],
        error: null,
    },
}
let server = http.createServer((req, res) => {
    paths.push(req.url.split('?')[0])
    res.end(JSON.stringify(body))
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
let opt = { endpoint: `http://127.0.0.1:${server.address().port}/v8/finance/chart/`, timeInterval: 0 }

//下載日線(含兩端)
let rows = await downloadData('BRK.B', '2020-01-01', '2020-01-31', opt)
console.log(paths[0])
// => /v8/finance/chart/BRK-B
console.log(rows.length, rows[0].time, rows[0].CloseAdj)
// => 2 2020-01-02T00:00:00 5.5

server.close()
```

## Shared core

本套件為共用核心 [w-dwdata-yahoo](https://github.com/yuda-lyu/w-dwdata-yahoo) 之美股版本：`WDwdataUsstock()` 以本套件之市場描述(下節之代號規則)建立核心之 `{ downloadData, saveData, syncData, getCode }`。本套件**沒有市場專屬之選項**。

下列語意與核心相同，以 [核心之 README](https://github.com/yuda-lyu/w-dwdata-yahoo#readme) 為準：

- 資料來源與 HTTP 之行為(轉址、代理、禁用埠)。
- 欄位、清理規則、還原價與其回溯改變、期間與換日。
- 回傳值與錯誤(無資料為 `[]`、請求失敗為 `undefined`)、重試、請求節制與停止(`halted`)。
- 各選項(`useEvents`、`useOpenBar`、`endpoint`、`dayStart`、`fdData`、重試與逾時、`onTrace` 等)與其無效時之處置。
- `saveData` 之檔案內容與回傳、`syncData` 之行為。

本套件之 dist 內嵌核心；核心之修正須待本套件重建發布，才到達以套件名匯入(dist)者。以 Node 內建之 `fetch` 請求(實測 Node 24.22.1)。

## Data source

資料來源為公開之圖表介面(不需金鑰，只送出代號與期間)。**此為非官方介面，無服務保證**：格式、可用性、頻率限制與涵蓋之標的皆可能不預告改變或停止；資料之使用須遵守來源之服務條款，本套件不保證資料之正確、完整與即時。

## Symbols

| 使用者給之代號 | 說明 | 送至來源之代號(`getCode`) | `saveData` 之檔名 |
|---|---|---|---|
| `AAPL`、`aapl` | 個股與 ETF：1 ~ 5 個字母，大小寫皆可 | `AAPL` | `AAPL.json` |
| `BRK.B`、`brk-b` | 股別：接 `.` 或 `-` 與 1 ~ 2 個字母；`.` 轉為 `-`(來源不認 `BRK.B`) | `BRK-B` | `BRK-B.json` |
| `^GSPC`、`^dji`、`^IXIC` | 指數：`^` 接 1 ~ 8 個字母或數字 | `^GSPC`、`^DJI`、`^IXIC` | `^GSPC.json` 等 |
| `CON`、`PRN` | 代號為 Windows 保留裝置名者，檔名加前綴 `_` | `CON`、`PRN` | `_CON.json`、`_PRN.json` |

- 只收 ASCII，先驗格式再轉大寫。
- 不合上表之格式者(例如 `2330.TW`、`BTC-USD`、`EURUSD=X`、`ES=F`，或含數字、空白、路徑與查詢字元之代號、非字串)於連網前拋錯(回傳 Promise 之函數為 reject)：`invalid symbol: must be a US ticker like 'AAPL' or 'BRK.B', or an index like '^GSPC'`(訊息不帶輸入值)。

## Known limitations

- 來源為非官方介面，其資料品質非本套件所能保證。實測(2026-11-30)所見：數值為單精度浮點之量級(如 `74.05999755859375`)；同一日之 `AdjClose` 於期間不同之兩次請求間可差約 1e-7(相對)。
- 來源於停牌等日可能補平盤零量列(`Open = High = Low = Close` 且 `Volumn = 0`)；不剔除，使用端可自行判斷。
- `time` 由核心依來源所附之交易所時區名(`America/New_York`)逐筆換算，含日光節約；時區名不可用時才以 `gmtoffset`(請求當下之偏移)換算，而日線之時刻為開盤時刻，與午夜相隔數小時，兩者所得之日期相同。
- 只提供日線(`interval=1d`)；不含盤前盤後、分時與其他週期。
- 檔案為 JSON 文字，全史之檔不小(實測 AAPL 自 1980-12-12 至 2026-11-27 共 11,583 列，約 3.5 MB；`^GSPC` 自 1927-12-30 共 24,845 列，約 7.2 MB)；`dayStart` 可縮小範圍。
- 兩個以上之行程並行請求時，頻率節制不跨行程。

## Tests

`npm test`(只連本機之假伺服器，不連來源)。連網之手動核對：`node test/tools/liveNetwork.mjs`(約 5 個請求；全部通過離開碼 0)。

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-dwdata-usstock/global.html).
