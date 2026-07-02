@echo off
chcp 65001 >nul
title Ecommerce Store - Servidor Local

cd /d "%~dp0"

echo.
echo  ========================================================
echo    ECOMMERCE STORE - Iniciando servidor local...
echo  ========================================================
echo.

REM Verificar que Node este instalado
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo  [ERROR] Node.js no esta instalado o no esta en el PATH.
    echo          Descargalo desde: https://nodejs.org
    echo.
    pause
    exit /b 1
)

REM Abrir el navegador a los 3 segundos (en segundo plano)
start "" cmd /c "timeout /t 3 /nobreak >nul && start """" http://localhost:3000"

REM Iniciar el servidor (se mantiene en primer plano)
echo  Servidor: http://localhost:3000
echo  Admin:    admin@gmail.com / admin123
echo .
echo  Presiona Ctrl+C para detener el servidor.
echo.

npm start

echo.
echo  El servidor se detuvo.
pause