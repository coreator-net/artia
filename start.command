#!/bin/sh
# Artia 啟動腳本（macOS：在 Finder 裡雙擊）
# 實際步驟在 start.sh；這裡只負責切到這個資料夾，出錯時讓視窗停住，看得到訊息
# Artia launcher for macOS (double-click in Finder). The steps live in start.sh.

cd "$(dirname "$0")" || exit 1
sh ./start.sh
status=$?
if [ "$status" -ne 0 ]; then
  echo ""
  printf '按 Enter 關閉這個視窗。/ Press Enter to close this window. '
  read -r _
fi
exit "$status"
