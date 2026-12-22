@echo off
rem Artia 啟動腳本（Windows：雙擊執行）
rem 檢查 Node.js → 第一次先安裝套件 → 建置 → 在本機啟動並打開瀏覽器
rem Artia launcher for Windows (double-click to run)
chcp 65001 >nul
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto :no_node

node scripts\check-node-version.mjs
if errorlevel 1 goto :fail

if exist node_modules\ goto :build
echo 第一次執行：正在安裝需要的套件，要等幾分鐘… / First run: installing packages, this takes a few minutes...
rem --ignore-scripts：安裝只裝套件，不跑 postinstall 的 nuxt prepare（它會讀 site.config.json，設定有錯會被誤報成安裝失敗；建置時會再準備一次）
call npm ci --ignore-scripts
if errorlevel 1 goto :install_failed

:build
echo 正在建置網站… / Building the site...
call npm run build
if errorlevel 1 goto :build_failed

node scripts\start-local.mjs
if errorlevel 1 goto :fail
exit /b 0

:no_node
echo.
echo 找不到 Node.js。請到 https://nodejs.org 下載標示「LTS」的版本並安裝，裝好後再執行一次這個啟動檔。
echo Node.js was not found. Download the version marked "LTS" from https://nodejs.org , install it, then run this launcher again.
goto :fail

:install_failed
echo.
echo 安裝套件失敗，請看上面的訊息（常見原因：沒有網路）。
echo Installing packages failed; see the messages above - a common cause is no internet connection.
goto :fail

:build_failed
echo.
echo 建置失敗，請看上面的訊息（常見原因：site.config.json 有欄位寫錯）。
echo The build failed; see the messages above - a common cause is a mistake in site.config.json.
goto :fail

:fail
echo.
pause
exit /b 1
