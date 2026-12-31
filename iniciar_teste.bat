@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

echo ============================================================
echo   Portal Sebastiao Helbert - Ambiente de Teste Local (Vite)
echo ============================================================
echo.

cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo [ERRO] Node.js nao encontrado no PATH.
    echo Instale o Node.js LTS em https://nodejs.org/ e tente novamente.
    pause
    exit /b 1
)

if not exist "node_modules\" (
    echo [INFO] Pasta node_modules nao encontrada. Instalando dependencias...
    call npm install
    if errorlevel 1 (
        echo [ERRO] Falha ao instalar dependencias via npm install.
        pause
        exit /b 1
    )
    echo [OK] Dependencias instaladas com sucesso!
    echo.
) else (
    echo [OK] Dependencias ja instaladas em node_modules.
    echo.
)

echo [INFO] Iniciando servidor de desenvolvimento Vite...
echo [DICA] Pressione Ctrl+C para encerrar o servidor.
echo.

call npm run dev
if errorlevel 1 (
    echo.
    echo [ERRO] O servidor Vite encerrou com erro.
    pause
    exit /b 1
)

endlocal
