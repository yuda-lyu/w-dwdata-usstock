import createDwdata from 'w-dwdata-yahoo/src/createDwdata.mjs'
import market from './market.mjs'


/**
 * 美股(個股、ETF、指數)日線之下載、還原與落檔工具。以本套件之市場描述(代號規則，見normalizeSymbol)建立共用核心w-dwdata-yahoo之四個函數；請求、重試、節制、解析、還原、落檔、選項與回傳值之語意皆同核心(見w-dwdata-yahoo之README與文件)，本市場無專屬之選項。
 * 回傳之四個函數：
 * downloadData(symbol, timeStart, timeEnd, opt)下載指定期間(含兩端)之日線，resolve回傳陣列，無資料為[]，請求失敗為undefined；
 * saveData(name, symbol, opt)下載全部歷史(或自opt.dayStart起)並整檔覆寫存為<opt.fdData>/<name>/<代號>.json(代號之第一段為Windows保留裝置名者，如'CON'，檔名加前綴'_')；
 * syncData(name, symbol, opt)回傳{ run, stop }之定時同步任務；
 * getCode(symbol, opt)回傳資料來源所用之代號(不連網)。
 * 代號格式不合者於連網前拋錯(Promise之函數為reject)：'invalid symbol: must be a US ticker like 'AAPL' or 'BRK.B', or an index like '^GSPC''。
 *
 * @function WDwdataUsstock
 * @returns {Object} 回傳物件 { downloadData, saveData, syncData, getCode }
 * @example
 *
 * import WDwdataUsstock from 'w-dwdata-usstock'
 *
 * let wdd = WDwdataUsstock()
 * console.log(wdd.getCode('BRK.B'))
 * // => 'BRK-B'
 *
 */
let WDwdataUsstock = () => {
    return createDwdata(market)
}


export default WDwdataUsstock
