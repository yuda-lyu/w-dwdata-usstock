import isestr from 'wsemi/src/isestr.mjs'


//market, 本套件之市場描述(單一擁有者, 規則帳本W6): 套件名(警告訊息之前綴)、市場專屬之opt鍵名(本市場無)、代號之格式與轉換
//由src/WDwdataUsstock.mjs交給核心w-dwdata-yahoo之createDwdata(契約見核心帳本W21); 請求、解析、還原與落檔皆在核心


//代號之格式(只收ASCII字母與數字, 先驗格式再轉大寫, 免得locale相依之轉大寫把其他字元變成ASCII)
let RE_STOCK = /^[A-Za-z]{1,5}([.-][A-Za-z]{1,2})?$/ //個股與ETF: 1~5個字母, 可接'.'或'-'與1~2個字母(股別, 如BRK.B、BRK-B)
let RE_INDEX = /^\^[A-Za-z0-9]{1,8}$/ //指數: '^'接1~8個字母或數字(如^GSPC、^DJI、^IXIC)


let MSG = 'invalid symbol: must be a US ticker like \'AAPL\' or \'BRK.B\', or an index like \'^GSPC\''


/**
 * 將使用者給之代號轉為資料來源所用之代號(市場描述之normalizeSymbol，由核心於連網前呼叫；亦即getCode之轉換規則)。個股與ETF為1~5個字母(大小寫皆可，轉為大寫)，股別以'.'或'-'接1~2個字母，'.'轉為'-'(來源以連字號表示股別，如'BRK.B'轉為'BRK-B'；來源不認'BRK.B')；指數為'^'接1~8個字母或數字(如'^GSPC'，轉為大寫)。格式不合(含非字串)即拋固定訊息之錯誤(不帶輸入值)。
 *
 * @function normalizeSymbol
 * @param {String} symbol - 代號，例如 'AAPL'、'BRK.B'、'^GSPC'
 * @returns {String} 回傳資料來源所用之代號，例如 'AAPL'、'BRK-B'、'^GSPC'
 */
let normalizeSymbol = (symbol) => {
    if (!isestr(symbol)) {
        throw new Error(MSG)
    }
    if (RE_INDEX.test(symbol)) {
        return symbol.toUpperCase()
    }
    if (RE_STOCK.test(symbol)) {
        return symbol.toUpperCase().replace('.', '-')
    }
    throw new Error(MSG)
}


let market = {
    pkg: 'w-dwdata-usstock',
    optKeys: [],
    normalizeSymbol,
}


export default market
