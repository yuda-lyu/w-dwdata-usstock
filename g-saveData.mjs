import WDwdataUsstock from './src/WDwdataUsstock.mjs'


async function test() {

    let { saveData } = WDwdataUsstock()

    //name, 資料名稱分類(資料夾名)
    let name = 'sp100'

    //symbols, 個股、股別(點會轉為連字號)與指數
    let symbols = ['AAPL', 'BRK.B', '^GSPC']

    //逐一下載並整檔覆寫存檔(<fdData>/<name>/<代號>.json), 請求之間自動間隔至少700毫秒
    for (let symbol of symbols) {
        let r = await saveData(name, symbol, {
            dayStart: '2020-01-01', //未給時為1900-01-01(全部歷史)
            fdData: './data',
            useShowLog: true,
        })
        console.log(symbol, r.status, r.n, r.first, r.last)

        //429或403用盡重試, 續送會延長封鎖, 應停止
        if (r.halted) {
            console.log('halted', r.kind)
            break
        }
    }

}
test()
    .catch((err) => {
        console.log(err)
    })
// get sp100 AAPL [2020-01-01] -> [2026-12-01] downloading...
// get sp100 AAPL [2020-01-01] -> [2026-12-01] finish, rows[1736] 2020-01-02 ~ 2026-11-27
// AAPL saved 1736 2020-01-02 2026-11-27
// ...


//node g-saveData.mjs
