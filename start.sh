#!/bin/sh
# Artia 啟動腳本（Linux；macOS 請雙擊 start.command）
# 檢查 Node.js → 第一次先安裝套件 → 建置 → 在本機啟動並打開瀏覽器
# Artia launcher (Linux; on macOS double-click start.command)

cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "找不到 Node.js。請到 https://nodejs.org 下載標示「LTS」的版本並安裝，裝好後再執行一次這個啟動檔。"
  echo "Node.js was not found. Download the version marked \"LTS\" from https://nodejs.org , install it, then run this launcher again."
  echo ""
  exit 1
fi

node scripts/check-node-version.mjs || exit 1

if [ ! -d node_modules ]; then
  echo "第一次執行：正在安裝需要的套件，要等幾分鐘… / First run: installing packages, this takes a few minutes..."
  # --ignore-scripts：安裝只裝套件，不跑 postinstall 的 nuxt prepare（它會讀 site.config.json，設定有錯會被誤報成安裝失敗；建置時會再準備一次）
  if ! npm ci --ignore-scripts; then
    echo ""
    echo "安裝套件失敗，請看上面的訊息（常見原因：沒有網路）。"
    echo "Installing packages failed; see the messages above (a common cause is no internet connection)."
    exit 1
  fi
fi

echo "正在建置網站… / Building the site..."
if ! npm run build; then
  echo ""
  echo "建置失敗，請看上面的訊息（常見原因：site.config.json 有欄位寫錯）。"
  echo "The build failed; see the messages above (a common cause is a mistake in site.config.json)."
  exit 1
fi

exec node scripts/start-local.mjs
