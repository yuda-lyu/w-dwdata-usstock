# 狀態

本檔為當前已開發功能之最新狀態(現況),接續工作時先讀此檔.只記現況,過程寫入`sgud/exp/experience.md`;規則(藍圖)見`sgud/rule/rulebook.md`.

版本以`package.json`為準,`dist/`、`docs/`由發布列產製.本套件為共用核心`w-dwdata-yahoo`(現用1.0.30)之市場套件:`src/`只有市場描述`market.mjs`與入口`WDwdataUsstock.mjs`.

## 功能與狀態

| 功能 | 狀態 | 規則帳本 | 測試檔 |
|---|---|---|---|
| 預設匯出`WDwdataUsstock()`回傳四入口(核心薄包裝) | 已完成 | U1 | `unit-market`(M1)、`api-entrances`(E1~E4) |
| 代號(個股、股別、指數;`getCode`;格式不合於連網前拒) | 已完成 | W6 | `unit-market`(M2~M4)、`api-entrances` |
| 下載、清理、還原、重試、節制、存檔、同步、選項 | 由核心提供 | 核心帳本W1~W5、W7~W22 | 核心之測試(本套件只驗接線) |
| 相依(`w-dwdata-yahoo`、`wsemi`)與dist | 設定已完成;dist於副本建置驗過 | U2 | 無自動測試(發布前依U2之驗證手動核對) |
| 連網手動工具`test/tools/liveNetwork.mjs` | 2026-12-29實跑3案全數通過 | U3 | `liveNetwork`(N1~N3,手動) |
| 標準檔(`LICENSE`、`SECURITY.md`、`.jsdoc`、CI、`script.txt`、`toolg/`、設定檔) | 已建 | U2 | 無 |

## 最近一次驗證

- 2027-01-02:核心1.0.30(請求與同步改用`w-dwdata-source`,停抓、轉址、`Retry-After`之改變見核心README〈Breaking changes〉)、wsemi 1.9.137、Node 26.15.1,`npm test`全套8案綠;`src`未改,打包設定補列`zlib`、`crypto`.未對真實來源實跑.
- 2026-12-29:核心1.0.27、wsemi 1.9.129、Node 26.15.1,`npm test`全套8案綠;`test/tools/liveNetwork.mjs`對真實來源3案通過.`src`未改.以下為較早之驗證.
- 日期:2026-11-30(改為核心之薄包裝;核心`w-dwdata-yahoo` 1.0.1、`wsemi` 1.9.90、Node 24.22.1).
- 測試:`npm test`全套8案(unit 4、api 4)綠;全套平行連跑5次、`api-entrances`單檔20次皆綠;於`npm pack`安裝之套件目錄(解析守門)全套8案綠.
- 修前紅:本輪之8案對原型:6紅(M1~M4紅在原型無市場描述之匯出;E3、E4紅在`CON.json`對`_CON.json`)、2綠(E1、E2為沿用原型之行為).
- 變異:25項(`market.mjs`之代號規則與市場描述21項、`WDwdataUsstock.mjs`之接線4項;另基準),全部被殺死.
- 前後對拍(原型對本套件,本機假伺服器):40萬筆隨機代號與14種非字串、8種來源情境×5代號之回傳值、請求路徑與查詢、`console`輸出與輸出樹,共400,340項0差異;保留裝置名之檔名為預期差異.
- Lint:`eslint src test g-saveData.mjs` 0錯(`toolg/gDistRollup.mjs`之未用`getFiles`為標準寫法原文).JSDoc可產生.private-guard:CLEAN.
- dist(副本以`toolg/gDistRollup.mjs`建置、打包安裝):`require`與`import`皆可載入、解析落點在安裝夾內、`getCode('BRK.B')`為`BRK-B`、以dist存檔`CON`得`_CON.json`;dist只`require` `path`、`fs`,內嵌核心,不含axios.

## 已知缺口與待辦

- 本套件之dist內嵌核心:核心每次發布後須重建發布本套件(帳本U2).
- 核心之已知限制(429與403之真實回應未實測、節制不跨行程亦不跨`worker_threads`之執行緒、`noData`依說明前綴判定)見核心之`sgud/state/state.md`.
