@echo off
setlocal
pushd "%~dp0"
node patch.cjs rollback
popd
pause
