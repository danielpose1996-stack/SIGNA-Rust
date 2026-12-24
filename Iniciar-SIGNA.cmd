@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "package.json" (
  echo Falta package.json. Mantenga el iniciador en la carpeta de SIGNA-Rust.
  popd
  pause
  exit /b 1
)
call npm.cmd run tauri -- dev
set "result=%errorlevel%"
popd
if not "%result%"=="0" (
  echo SIGNA no pudo continuar. Consulte el error anterior.
  pause
)
exit /b %result%
