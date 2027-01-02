# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

本套件為美股(個股、ETF、指數)日線之下載、還原與落檔工具,是共用核心`w-dwdata-yahoo`之市場套件.請求、重試、節制、解析、清理、還原、落檔、同步、選項與回傳值之規則,以核心帳本(核心之`sgud/rule/rulebook.md`,W1~W5、W7~W22)為準,本檔只記本套件之規則(代號W6;入口、相依與dist、連網工具U1~U3).需求出處:使用端 Gitea #256(第766項).

測試之執行:`npm test`;單檔:`npx mocha --no-parallel test/<檔> --timeout 180000`(須以套件根為工作目錄).連網之手動核對:`node test/tools/liveNetwork.mjs`(不在`npm test`內).

## 軸

- **代號**:個股與ETF(1~5個字母)、股別(`.`與`-`)、指數(`^`)、大小寫、Windows保留裝置名之代號(`CON`、`PRN`)、他市場之代號(合核心之通用規則而不合本市場者,如`2330.TW`)、非ASCII、非字串(含包裝物件).
- **入口**:`getCode`、`downloadData`、`saveData`、`syncData`.

## 規則

### W6 代號(單一擁有者:`src/market.mjs`之`normalizeSymbol`)

- 代號先驗格式再轉來源所用之代號,格式不合即拋固定訊息`invalid symbol: must be a US ticker like 'AAPL' or 'BRK.B', or an index like '^GSPC'`(不帶輸入值),由核心於連網、建夾、寫檔前呼叫(Promise之入口reject,同步之入口throw).
- 個股與ETF:`/^[A-Za-z]{1,5}([.-][A-Za-z]{1,2})?$/`,轉大寫,`.`轉`-`(來源不認`BRK.B`,回404;認`BRK-B`);指數:`/^\^[A-Za-z0-9]{1,8}$/`,轉大寫.只收ASCII(先驗格式再轉大寫,免得locale相依之轉大寫把其他字元變成ASCII).非字串(含包裝物件)即拋(wsemi之`isestr`).
- 不收:數字開頭或含數字之個股代號、他市場之後綴(`2330.TW`)、加密貨幣(`BTC-USD`)、外匯(`EURUSD=X`)、期貨(`ES=F`)、含空白與路徑或查詢字元者.
- 回傳須合核心之通用Yahoo代號規則且已大寫(核心另驗,核心帳本W21);本規則之輸出再轉換一次不變.
- 網址之代號段經`encodeURIComponent`(`^GSPC`為`%5EGSPC`);檔名由核心決定(核心帳本W20):`<代號>.json`,代號為保留裝置名者(`CON`、`PRN`、`AUX`、`NUL`)加前綴`_`.
- 盤點:`Grep "normalizeSymbol" src`:只有`market.mjs`(定義與市場描述);呼叫端在核心(四入口皆經之).
- 測試:`unit-market` M2~M4;`api-entrances` E1~E4(網址之代號段、檔名、`getCode`、他市場之代號四入口皆拒).

### U1 入口與市場描述

- `src/WDwdataUsstock.mjs`之預設匯出`WDwdataUsstock()`回傳核心`createDwdata(market)`之`{ downloadData, saveData, syncData, getCode }`,每次呼叫建立新物件;以深層路徑`w-dwdata-yahoo/src/createDwdata.mjs`引用(核心只以深層路徑提供工廠).
- `src/market.mjs`之預設匯出為市場描述,恰為`{ pkg: 'w-dwdata-usstock', optKeys: [], normalizeSymbol }`之一般物件(核心帳本W21);`pkg`為`opt.debug`警告之前綴.本市場無專屬之opt鍵;日後新增者須列於`optKeys`,並以核心給之`view.strict`或`view.rd`讀取.
- 本套件不另寫下載、解析、落檔之程式,不引用核心之其他內部檔;核心之行為需要改變時改核心.
- 對外介面(四入口與其參數、回傳)沿用原型;行為差異只來自核心(見〈破壞性變更紀錄〉).
- 測試:`unit-market` M1;`api-entrances` E1~E4(真核心與本機假伺服器,接縫不用替身;E2驗`pkg`之前綴).

### U2 相依與dist

- `dependencies`:`w-dwdata-yahoo ^1.0.1`、`wsemi ^1.9.90`;不依賴axios;不用`peerDependencies`.
- `toolg/gDistRollup.mjs`(自有套件之發布與建置腳本之標準寫法):`fns: 'WDwdataUsstock.mjs'`、`hookNameDist`回`'w-dwdata-usstock'`、`external`只列Node內建之`path`、`fs`、`zlib`、`crypto`(後兩者為核心內嵌之`w-dwdata-source`所用);dist沿深層引用打包核心.
- **核心之任何修正須待本套件重建發布,才到達以`main`(dist)引用者**:核心發布即連動重建本套件.dist內嵌核心時,請求節制以`globalThis[Symbol.for('w-dwdata-yahoo.gate.v1')]`與同一行程之其他內嵌核心者共用(核心帳本W18).
- 驗證:於套件之副本執行`node toolg/gDistRollup.mjs`(不改本庫之`dist/`),產物之`require`與`import`皆可載入,`getCode('BRK.B')`為`'BRK-B'`.

### U3 連網手動工具

- `test/tools/liveNetwork.mjs`(手動,不在`npm test`):N1(`AAPL` 2020-01之21日與各列一致性)、N2(`AAPL` 2020-08之4比1分割)、N3(`BRK.B`、`^GSPC`各9日;不存在之代號回`[]`,其`kind`、`httpStatus`、`attempts`取自`onTrace`之`result`與`done`事件).`--only N2`只跑一案.全部通過離開碼0,有失敗或未跑到任何案離開碼1;只下載不寫檔;任兩次請求之間隔由核心節制.
- 本套件之公開函數只有四入口,工具不引用核心之內部函數.

## 站點與判準

實測於2026-11-30(原型,公開端點,不帶金鑰;本套件之測試只連本機假伺服器,連網只在`test/tools/liveNetwork.mjs`):

- `AAPL` 2020-01:21列,首2020-01-02、末2020-01-31(元旦與MLK日休市);4比1分割於2020-08-31,2020-08-28之`Close`約124.8(已依分割調整);`BRK.B`(點)回404,`BRK-B`回資料;`^GSPC`回資料(`Volumn`大於0);不存在之代號(如`ZZZZZ`)回404:`{"chart":{"result":null,"error":{"code":"Not Found","description":"No data found, symbol may be delisted"}}}`.
- 期間無交易日(如週六至週日):HTTP 200,`chart.result[0]`有`meta`而無`timestamp`,`indicators.quote`為`[{}]`、`adjclose`為`[{}]`.起日晚於迄日:HTTP 400`Invalid input - start date cannot be after end date`.期間全在未來:HTTP 400`Data doesn't exist for startDate = .., endDate = ..`.
- `period1`可為負值(`^GSPC`自1927-12-30起有資料);負值範圍內無資料時同為400`Data doesn't exist`.
- 數值為單精度浮點之量級(`74.05999755859375`);同一日之`AdjClose`於期間不同之兩次請求間可差約1e-7(相對):`2020-08-31` AAPL兩次分別為`124.96258544921875`與`124.96260833740234`(單次觀察).
- 回應之`cache-control`為`public, max-age=10`.
- 未實測限流(429、403)之實際回應(不對來源施壓).
- 判準:`downloadData`之結果以回應為準,不補值、不內插;缺值之日剔除(核心帳本W2).

## 破壞性變更紀錄

- 1.0.0(首版):對外介面沿用原型;原型之下載、解析、落檔改由核心提供,相對原型之行為差異即核心帳本〈破壞性變更紀錄〉所列(例:`opt`不可讀或非一般物件即拒(含`getCode`)、`fdData`無效即拒、嚴格鍵讀取拋錯即拒、`endpoint`收嚴、跨來源轉址判`invalidResponse`、保留裝置名之檔名加前綴`_`、各訊息依V19).代號規則與格式錯之訊息與原型相同(與原型對拍:40萬筆隨機字串與14種非字串逐一相同).
