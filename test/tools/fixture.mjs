//fixture, 美股之測試夾具: 接線測試用之代號與合成之來源圖表回應(美股之幣別、時區)


let fixture = {
    pkg: 'w-dwdata-usstock',
    //格式不合時之固定訊息(規則帳本W6)
    msgSymbol: 'invalid symbol: must be a US ticker like \'AAPL\' or \'BRK.B\', or an index like \'^GSPC\'',
    //合於核心之通用Yahoo代號規則而不合美股規則者: 入口接的是本市場時即拒
    otherMarketSymbol: '2330.TW',
}


//DAYS, 合成回應之交易日(2020-01-04、05為週末), 開盤09:30(America/New_York冬令時間, UTC-5, 即14:30Z)
let DAYS = ['2020-01-02', '2020-01-03', '2020-01-06']


//makeBody, 合成來源之回應本文: 各根之各欄逐根相異(依序號), 看值即知來自哪一根; meta.symbol為請求之代號
let makeBody = (code) => {
    let seq = DAYS.map((v, i) => i)
    return {
        chart: {
            result: [{
                meta: { currency: 'USD', symbol: code, exchangeTimezoneName: 'America/New_York', gmtoffset: -18000 },
                timestamp: DAYS.map((d) => Date.parse(`${d}T14:30:00Z`) / 1000),
                indicators: {
                    quote: [{
                        open: seq.map((i) => 100 + i),
                        high: seq.map((i) => 110 + i),
                        low: seq.map((i) => 90 + i),
                        close: seq.map((i) => 105 + i),
                        volume: seq.map((i) => 1000 + i),
                    }],
                    adjclose: [{ adjclose: seq.map((i) => 52 + i) }],
                },
            }],
            error: null,
        },
    }
}


export { makeBody }
export default fixture
