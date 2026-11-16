@echo off
rem Double click this to start the mail notifier.
rem It keeps running in this window. Close the window to stop it.
cd /d "%~dp0"
python mail_notifier.py run
echo.
echo The notifier stopped. Press any key to close.
pause >nul
