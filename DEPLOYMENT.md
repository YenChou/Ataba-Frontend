# Ataba Frontend - Cloud Run 部署指南

本文檔說明如何將 Ataba Frontend 部署到 Google Cloud Run。

## 前置需求

### 1. 安裝 Google Cloud SDK

```bash
# macOS (使用 Homebrew)
brew install --cask google-cloud-sdk

# 或從官網下載
# https://cloud.google.com/sdk/docs/install
```

### 2. 初始化 gcloud CLI

```bash
# 登入 Google Cloud
gcloud auth login

# 設定預設專案（可選，腳本會提示輸入）
gcloud config set project YOUR_PROJECT_ID
```

### 3. 確認 Docker 已安裝

```bash
# 檢查 Docker 版本
docker --version
```

## 快速部署

### 方法 1: 使用自動部署腳本（推薦）

```bash
# 執行部署腳本
./scripts/deploy-cloud-run.sh
```

腳本會提示你輸入 GCP Project ID，然後自動完成：
- 啟用必要的 GCP APIs
- 建置 Docker 映像
- 部署到 Cloud Run
- 顯示應用程式 URL

### 方法 2: 手動部署

#### 步驟 1: 設定 GCP 專案

```bash
# 設定專案 ID
export PROJECT_ID="your-gcp-project-id"
export REGION="asia-east1"  # 香港區域
export SERVICE_NAME="ataba-frontend"

# 設定 gcloud
gcloud config set project $PROJECT_ID
```

#### 步驟 2: 啟用必要的 API

```bash
gcloud services enable cloudbuild.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable containerregistry.googleapis.com
```

#### 步驟 3: 建置並推送 Docker 映像

```bash
# 使用 Cloud Build 建置映像
gcloud builds submit --tag gcr.io/$PROJECT_ID/$SERVICE_NAME
```

#### 步驟 4: 部署到 Cloud Run

```bash
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10
```

#### 步驟 5: 取得服務 URL

```bash
gcloud run services describe $SERVICE_NAME \
  --platform managed \
  --region $REGION \
  --format 'value(status.url)'
```

## 本地測試 Docker 映像

在部署前，你可以在本地測試 Docker 映像：

```bash
# 建置映像
docker build -t ataba-frontend .

# 執行容器
docker run -p 8080:8080 ataba-frontend

# 在瀏覽器開啟 http://localhost:8080 測試
```

## 環境變數設定

如需設定環境變數，修改部署腳本或使用以下指令：

```bash
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --set-env-vars "KEY1=value1,KEY2=value2"
```

或使用 `.env` 檔案：

```bash
gcloud run deploy $SERVICE_NAME \
  --image gcr.io/$PROJECT_ID/$SERVICE_NAME \
  --env-vars-file .env.yaml
```

## 自訂網域設定

### 1. 在 Cloud Run 對應自訂網域

```bash
gcloud run domain-mappings create \
  --service $SERVICE_NAME \
  --domain www.atabahk.com \
  --region $REGION
```

### 2. 更新 DNS 記錄

根據 gcloud 指令的輸出，在你的 DNS 提供商新增對應的記錄。

## 持續部署設定（自動部署）

**push 到 `main` 就會自動部署。** 流程：

1. GitHub Actions（`.github/workflows/deploy.yml`）執行 lint 與型別檢查。
2. 透過 Workload Identity Federation 以 `github-deployer` 服務帳號登入 GCP。GitHub 上**不存放任何 GCP 金鑰**；只有本 repo（以 repository_id 鎖定）的 `refs/heads/main` 能換到憑證。
3. 執行 `gcloud builds submit --config cloudbuild.yaml`：Cloud Build 以 `ataba-build` 服務帳號建置映像（標記 commit SHA 與 `latest`）、推送到 `gcr.io`，並部署到 Cloud Run。
4. 部署後檢查 `/`、`/products`、`/contact` 是否回應 200。

也可以在 GitHub → Actions → Deploy to Cloud Run → Run workflow 手動觸發（僅限 `main`）。GitHub Actions 無法使用時，可用 `PROJECT_ID=<PROJECT_ID> ./scripts/deploy-cloud-run.sh` 執行同一份 `cloudbuild.yaml`。

| 服務帳號 | 用途 | 權限 |
|---|---|---|
| `github-deployer` | GitHub Actions 送出 build | `cloudbuild.builds.editor`、`logging.viewer`、`serviceUsageConsumer`、Cloud Build 原始碼 bucket 寫入、以 `ataba-build` 身分執行 |
| `ataba-build` | Cloud Build 建置與部署 | `run.developer`、`logging.logWriter`、`gcr.io` 寫入、原始碼 bucket 讀取、以 `ataba-web` 身分部署 |
| `ataba-web` | 網站執行身分 | Firestore 讀寫、兩個 Secret 的讀取 |

## 執行環境設定（Contact 表單）

環境變數和 Secret 設定在 Cloud Run 服務上，`gcloud run deploy` 只換映像檔，會沿用既有設定，所以每次部署不用重新帶入。

| 變數 | 來源 | 用途 |
|---|---|---|
| `GCP_PROJECT_ID` | env | Firestore 專案 |
| `TURNSTILE_SITE_KEY` | env | Cloudflare Turnstile Site Key（公開） |
| `TURNSTILE_SECRET_KEY` | Secret `turnstile-secret-key` | Turnstile 伺服器端驗證 |
| `MAIL_FROM` | env | 寄件信箱（`noreply@atabahk.com`） |
| `MAIL_NOTIFY_TO` | env | 表單通知收件人 |
| `M365_TENANT_ID` / `M365_CLIENT_ID` | env | Entra App 註冊 |
| `M365_CLIENT_SECRET` | Secret `m365-client-secret` | Entra App 用戶端密碼 |

- 執行身分：服務帳號 `ataba-web@<PROJECT_ID>.iam.gserviceaccount.com`，只有 `roles/datastore.user`，以及上面兩個 Secret 的 `secretAccessor`。
- 表單資料存在 Firestore（`asia-east1`）集合 `contactSubmissions`，每筆記錄 `botCheck`、`notification`、`confirmation` 寄信狀態。
- M365 未設定時，寄信狀態會記為 `skipped`，表單照常存資料。

更新 Secret（不要把值貼進指令列或聊天）：

```bash
read -rs V && printf %s "$V" | gcloud secrets versions add <secret-name> --project <PROJECT_ID> --data-file=- && unset V
```

### M365 Client Secret 到期與更換

- 目前的 Client Secret 建立於 2026-12-04，以 24 個月計算，**2028-12-04 到期**（實際到期日以 Entra → 應用程式註冊 → ATABA Website Mailer → 憑證及祕密 為準）。**請在 2028-11-04 前更換**，到期後網站會無法寄信（表單仍會存資料，寄信狀態記為 `failed`）。
- 更換步驟：
  1. 請 M365 管理員在 Entra 為 ATABA Website Mailer 新增一組用戶端密碼（舊的先不要刪）。
  2. 用上面的指令把新密碼存成 `m365-client-secret` 的新版本（Cloud Run 讀取 `latest`）。
  3. 讓 Cloud Run 重新讀取：`gcloud run services update ataba-frontend --region asia-east1 --project <PROJECT_ID> --update-labels secret-rotated=$(date +%Y%m%d)`。
  4. 在網站送一筆測試，確認通知信與確認信都寄出後，再請管理員刪除舊密碼，並停用 Secret 的舊版本。
- 寄信權限由 Exchange 的 Application RBAC 限制，只能以 `noreply@atabahk.com` 寄信。

部署腳本只部署已 commit 的程式碼，映像檔以 commit SHA 標記，Cloud Run 版本會帶 `git-sha` label。

## 監控與日誌

### 查看日誌

```bash
# 即時日誌
gcloud run services logs tail $SERVICE_NAME --region $REGION

# 查看最近的日誌
gcloud run services logs read $SERVICE_NAME --region $REGION --limit 50
```

### Cloud Console

前往 [Cloud Run Console](https://console.cloud.google.com/run) 查看：
- 服務狀態
- 請求量
- 延遲時間
- 錯誤率

## 成本優化

目前配置：
- **Memory**: 512Mi（可根據需求調整）
- **CPU**: 1 vCPU
- **Min instances**: 0（空閒時不收費）
- **Max instances**: 10

Cloud Run 按使用量計費：
- 免費額度：每月 200 萬次請求
- 只在處理請求時收費
- 空閒時自動縮放為 0

## 常見問題

### 建置失敗

如果建置失敗，檢查：
1. Dockerfile 語法是否正確
2. next.config.ts 中 `output: 'standalone'` 是否已設定
3. 所有依賴套件是否已在 package.json 中列出

### 部署後無法存取

1. 確認 `--allow-unauthenticated` 已設定
2. 檢查防火牆規則
3. 查看 Cloud Run 日誌確認錯誤訊息

### 映像太大

優化建議：
1. 使用 `.dockerignore` 排除不必要的檔案
2. 使用 multi-stage build（已在 Dockerfile 中實作）
3. 清理未使用的依賴套件

## 回滾到先前版本

```bash
# 列出所有版本
gcloud run revisions list --service $SERVICE_NAME --region $REGION

# 回滾到特定版本
gcloud run services update-traffic $SERVICE_NAME \
  --to-revisions REVISION_NAME=100 \
  --region $REGION
```

## 相關資源

- [Cloud Run 文檔](https://cloud.google.com/run/docs)
- [Next.js Deployment 文檔](https://nextjs.org/docs/deployment)
- [Cloud Build 文檔](https://cloud.google.com/build/docs)
- [GCP Pricing Calculator](https://cloud.google.com/products/calculator)