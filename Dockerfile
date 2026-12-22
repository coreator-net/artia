# =============================================================================
# Artia - Multi-stage Dockerfile
# 
# 這個 Dockerfile 使用多階段建置來優化映像大小
# Stage 1: 建置應用程式
# Stage 2: 執行生產環境
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Build
# -----------------------------------------------------------------------------
FROM node:24-alpine AS builder

# 設定工作目錄
WORKDIR /app

# 複製 package files
COPY package*.json ./

# 安裝依賴
# --ignore-scripts：postinstall 的 nuxt prepare 在這一步還沒有原始碼與設定檔（COPY . . 在後面），跑了沒有意義；
# 下面的 nuxt build 會自己做 prepare。相依套件裡唯一有安裝腳本的是 esbuild，
# 它的平台執行檔由 optionalDependencies 直接裝好，不需要那支腳本
RUN npm ci --ignore-scripts

# 複製原始碼
# 建置時會讀 site.config.json（公開設定，驗證不過就建置失敗）與 content/（Arthub 的輸出，被 gitignore，建置前要先放好）
# 機密（SMTP 帳密、收件／寄件信箱）不在建置脈絡裡（.dockerignore 排除 .env），執行時才由環境變數帶入
COPY . .

# 建置應用程式
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 2: Production
# -----------------------------------------------------------------------------
FROM node:24-alpine AS production

# 設定環境變數
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

# 設定工作目錄
WORKDIR /app

# 從 builder 階段複製建置產物（擁有者是 root，執行時的 node 使用者只能讀）
COPY --from=builder /app/.output /app/.output

# 不以 root 執行。Nuxt Content 啟動時會在 .output/server/ 底下建 contents.sqlite（含 journal 檔），
# 所以只讓 node 群組能在這一層「新增」檔案；加上 sticky bit，node 不能刪改 root 擁有的程式檔，
# 其餘建置產物維持唯讀
RUN chgrp node /app/.output/server && chmod 1775 /app/.output/server
USER node

# 暴露埠號
EXPOSE 3000

# 健康檢查：打輕量的 /api/health，不要每 30 秒做一次首頁 SSR
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

# 啟動應用程式
CMD ["node", ".output/server/index.mjs"]
