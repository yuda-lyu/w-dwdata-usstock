# 累積經驗

本檔為執行工作時特有之累積經驗,留給後續之嘗試、執行與判斷,由agent自行編列、擴充與維護.過長時抽出舊者為`experience_<年月日>.md`,並於本檔註明何時抽出.

## 建立(2026-11-30,原型)

- **來源之行為先探測再寫碼**(公開端點,只送代號與期間,請求間隔1.2秒,共約20個請求):空範圍為HTTP 200而無`timestamp`;無此代號為404;期間全在未來與起日晚於迄日皆為400(說明文字不同);`BRK.B`(點)為404、`BRK-B`為資料;`period1`可為負(`^GSPC`自1927-12-30);原始回應存於暫存夾,見規則帳本〈站點與判準〉.
- **`Date.parse`對字串過寬**:`Date.parse('-5')`、`'5 5 5'`皆得到有效時刻,`Retry-After: -5`被當成年份而得到0毫秒之等待;`Retry-After`之日期須先驗IMF-fixdate格式再交給`Date.parse`(`unit`層以`'5 5 5'`、`'-5'`、`'soon'`驗證).
- **整數鍵依數值遞增列舉**:測「事件依日期排序」時,物件之鍵若為epoch秒(整數鍵),`Object.entries`本就依鍵遞增,與日期遞增同序,使「排序被拿掉」之變異存活;須讓鍵之次序與`date`欄之次序不同才驗得到排序(`unit-parseChart` P12之後段).
- **`Number.isFinite`不做型別轉換**:`Number.isFinite('12')`為false,故`isPos`之`typeof v === 'number'`與`Number.isFinite`部分重疊,拿掉前者之變異為等價變異(以隨機輸入對拍驗證);保留前者是為使意圖明確.
- **兩類觀察事件同名會互相干擾**:`syncData`把`opt.onTrace`同時用於輪次事件與轉傳給請求層之事件,初版兩者都有`done`而使測試之等待判錯;改輪次事件為`syncRun`、`syncDone`.
- **自寫工具函數先查wsemi**:資料夾名之檢測原自寫正規式與保留名表,查wsemi得`isFileName`(`platform: 'win32'`、`win32Strict: true`)已含,改用;原子寫檔用`fsWriteTextAtomic`;`getOptReader`讀`opt`(永不拋、無效時於`opt.debug`輸出固定詞彙之警告).wsemi無「判定整數後回傳轉換值」與「無效即拋」之讀取,故`src/opts.mjs`之`rdInt`、`rdStrict`為自寫(見`sgud/feedback/feedback.md`).
- **跨套件規格未能讀取**:撰寫時無從讀取主控端維護之跨套件規格(輸入檢測規格等),選項之檢測(執行參數無效改用預設、決定資料口徑者無效即拋、整數類接受數字字串並轉為數值、訊息`invalid <名稱>: must be <種類>`且不帶輸入值、檢測先於任何副作用)與觀察回調(`onTrace`)之作法,係依既有同系列套件(w-dwdata-binance)之規則帳本與JSDoc所引之條號(K3、K4、K7、V17、V19、V20、§11、R-TRACE-01)推斷;正式建立前宜以規格逐份核對.
- **測試不連網之作法**:本機假伺服器(`test/tools/fakeServer.mjs`,埠由作業系統配發,依腳本依序回應,腳本用完回410使多出之請求現形)加注入之`timers.sleep`與`timers.now`(重試之等待只記錄毫秒數、節制之時鐘由測試控制);連網之測試集中於`api-network.test.mjs`一檔(節制為行程內之狀態,不同測試檔在`mocha --parallel`下是不同行程,分開會使請求過密).
- **合成資料**:`test/tools/chartData.mjs`之`bar(i)`使各根之開、收、高、低、量、還原收盤之比皆隨序號改變,看值即知來自哪一根;時間戳由當地日期與時刻依fixture之偏移產生,時區換日之測試以當地晚間(或凌晨)之時刻使UTC日期與當地日期不同.
- **變異測試之作法**:鏡像根(複製套件含`node_modules`,不建目錄連結)逐項植入單點變異,以`mocha --no-parallel --bail`(不含連網之測試檔)判定;find須恰出現一次、依檔案實際換行轉換;每次執行前先把`src`與`test`同步到鏡像根並先跑基準.

## 改為共用核心之薄包裝(2026-11-30,第766項)

上節提及之`src/opts.mjs`、`test/tools/fakeServer.mjs`、`test/tools/chartData.mjs`、`api-network.test.mjs`已移入核心`w-dwdata-yahoo`或改為`test/tools/liveNetwork.mjs`;共用部分之經驗見核心之`sgud/exp/experience.md`.

- **薄包裝之接線測試**:市場描述的對錯,在入口上要以「合核心通用代號規則而不合本市場」之代號(`2330.TW`)驗拒收,才分得出入口接的是本市場還是核心之通用市場;只驗合格代號時,兩者之網址段可能相同(`^GSPC`、`BRK-B`).
- **市場描述以預設匯出之一般物件提供**:核心之`checkMarket`要求原型為`Object.prototype`或`null`之物件且各鍵為自有資料屬性.
- **修前紅與對拍要用原型時**:原型依賴axios而套件已不依賴之,於`./tmp`之鏡像根另行安裝axios即可,wsemi與mocha向上解析到套件根之`node_modules`,不必建目錄連結.
- **前後對拍之有效作法**:同一本機假伺服器、同一組輸入,比回傳值、請求之路徑與查詢、`console`輸出與整個輸出樹(只除`fetchedAt`列);先以「多寫一檔」「少寫一檔」「改一個數字」三種植入驗工具本身.本輪40萬筆代號與8情境×5代號之下載與存檔0差異,唯一預期差異為保留裝置名之檔名(`CON.json`對`_CON.json`).
