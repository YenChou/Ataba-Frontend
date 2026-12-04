# Ataba 企業網站前端開發 Todo List

## 📋 開發進度追蹤

### ✅ 已完成
- [x] 分析參考網站 https://bestloffice.com/ 的設計和架構
- [x] 分析現有網站備份檔案結構和內容
- [x] 設計新網站整體架構和路由結構 (按照指定頁面)
- [x] 建立共用組件 (Header, Footer, Navigation)
- [x] 實作 Home 首頁
  - [x] Cover Part - 主要橫幅輪播區
  - [x] Hero Section - 公司介紹與 CTA 按鈕
  - [x] Company Stats - 公司統計數據展示
  - [x] Featured Products - 精選產品輪播
  - [x] CTA Section - OEM/ODM 服務推廣
- [x] 實作 About Ataba 主頁面
  - [x] Banner Part - 頁面橫幅區
  - [x] About Us Part - 公司介紹與統計數據
  - [x] Company Video - YouTube 影片嵌入
  - [x] CTA Section - 共用組件
- [x] 建立共用組件 CTASection.tsx
- [x] 修正 Navigation 導航列點擊問題
- [x] Contact Us 表單串接（2026-12-04 上線，Yichen 驗收通過）
  - [x] 表單資料存進 Firestore（`contactSubmissions`），存成功才顯示送出成功
  - [x] Microsoft 365 Graph 從 `noreply@atabahk.com` 寄通知信給 Yichen、確認信給填表人（SPF/DKIM/DMARC PASS）
  - [x] Cloudflare Turnstile 防機器人
  - [x] Cloud Run 改用專用服務帳號 `ataba-web`，密鑰放 Secret Manager（見 DEPLOYMENT.md）
- [x] 修正產品頁：含 `/` 的產品編號 404、DS-727 圖片大小寫、換分類頁碼未重置
- [x] 圖片改為 WebP（產品、首頁精選、Banner、About：523MB → 8.4MB），產品圖放進 git；原圖備份在 repo 外 `~/Project/ataba-image-originals/`
- [x] 自動部署：push 到 `main` 由 GitHub Actions + Cloud Build 部署到 Cloud Run（見 DEPLOYMENT.md）

### 🔄 進行中

### 📝 待辦事項
- [ ] 2028-11-04 前更換 M365 Client Secret（已設 Google 日曆提醒）
- 暫不需要：後台查詢頁 / Firestore 權限（Yichen 先用 Outlook 通知，需要查歷史時再提）
- [ ] 實作 About Ataba 子頁面
  - [ ] Ataba Factory 頁面
  - [ ] OEM/ODM Service 頁面
- [ ] 實作 Product 頁面 (包含 New Products, Handy Calculator, Desktop Calculator, Scientific Calculator 子頁面)
- [ ] 實作 News 新聞頁面
- [ ] 實作 RWD 響應式設計
- [ ] 優化 SEO 和 meta 標籤
- [ ] 測試各頁面功能和響應式設計

## 🗂️ 網站架構

### 頁面結構
```
/ (Home)
├── About Ataba
│   ├── Ataba Factory
│   └── OEM/ODM service
├── Product
│   ├── New Products
│   ├── Handy Calculator
│   ├── Desktop Calculator
│   └── Scientific Calculator
├── News
└── Contact Us
```

### Next.js 專案結構
```
📁 app/
├── 📄 layout.tsx                    (全域佈局)
├── 📄 page.tsx                      (Home 首頁)
├── 📁 about/
│   ├── 📄 page.tsx                  (About Ataba 主頁)
│   ├── 📁 factory/
│   │   └── 📄 page.tsx              (Ataba Factory)
│   └── 📁 oem-odm/
│       └── 📄 page.tsx              (OEM/ODM Service)
├── 📁 products/
│   ├── 📄 page.tsx                  (Product 主頁)
│   ├── 📁 new/
│   │   └── 📄 page.tsx              (New Products)
│   ├── 📁 handy-calculator/
│   │   └── 📄 page.tsx              (Handy Calculator)
│   ├── 📁 desktop-calculator/
│   │   └── 📄 page.tsx              (Desktop Calculator)
│   └── 📁 scientific-calculator/
│       └── 📄 page.tsx              (Scientific Calculator)
├── 📁 news/
│   └── 📄 page.tsx                  (News)
├── 📁 contact/
│   └── 📄 page.tsx                  (Contact Us)
└── 📁 components/
    ├── 📄 Header.tsx                (頁首導航)
    ├── 📄 Footer.tsx                (頁尾)
    ├── 📄 Navigation.tsx            (主導航選單)
    └── 📄 ProductCard.tsx           (產品展示卡片)
```

## 🎨 設計風格指南

### 參考網站
- **主要參考**: https://bestloffice.com/
- **設計風格**: 專業、乾淨的企業形象
- **色彩方案**: 黑白灰主色調，藍色和紅色作為重點色
- **佈局特色**: 表格與卡片式排版，層次分明
- **導航設計**: 簡潔的左側分類 + 頂部導航

### 技術需求
- **RWD**: 響應式設計，支援桌面、平板、手機
- **SEO**: 優化搜尋引擎表現
- **效能**: 快速載入和流暢體驗

## 📝 開發注意事項

1. **嚴格遵循指定的頁面結構**，不要因為舊網站結構而更改
2. **企業級品質**：專業、可信的視覺呈現
3. **使用者體驗**：清晰的導航和資訊架構
4. **品牌一致性**：統一的設計語言和視覺元素
5. **響應式優先**：確保在各種裝置上的最佳體驗

## 🔗 相關文件

- 參考 `CLAUDE.md` 中的技術指南
- 設計參考：https://bestloffice.com/