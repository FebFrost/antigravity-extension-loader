@echo off
setlocal
pushd "%~dp0"
node patch.cjs build && node cli.cjs install && node patch.cjs install
if errorlevel 1 (echo Installation failed.) else (echo Installed. Start Antigravity normally.)
popd
pause
