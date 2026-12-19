@echo off
setlocal EnableDelayedExpansion

cd /d "%~dp0"
set "ROOT_DIR=%~dp0"
set "SEED_LOG=%TEMP%\educert_seed_output.txt"

echo ============================================================
echo   EduCert DApp - Local One-Click Launcher
echo ============================================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    pause
    exit /b 1
)

if not exist "%ROOT_DIR%contracts\node_modules" (
    echo [1/5] Installing contracts dependencies...
    pushd "%ROOT_DIR%contracts"
    call npm install
    if errorlevel 1 (
        echo [ERROR] Failed to install contracts dependencies.
        popd
        pause
        exit /b 1
    )
    popd
)

if not exist "%ROOT_DIR%frontend\node_modules" (
    echo [1/5] Installing frontend dependencies...
    pushd "%ROOT_DIR%frontend"
    call npm install
    if errorlevel 1 (
        echo [ERROR] Failed to install frontend dependencies.
        popd
        pause
        exit /b 1
    )
    popd
)

echo [2/5] Checking Hardhat local node on port 8545...
powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', 8545); $c.Close(); exit 0 } catch { exit 1 }" >nul 2>&1
if errorlevel 1 (
    echo Starting Hardhat local node in a new window...
    start "EduCert - Hardhat Node (31337)" cmd /k "cd /d "%ROOT_DIR%contracts" && npx hardhat node"

    echo Waiting for Hardhat node to be ready...
    powershell -NoProfile -Command "$ok = $false; for ($i = 0; $i -lt 30; $i++) { try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', 8545); $c.Close(); $ok = $true; break } catch { Start-Sleep -Seconds 1 } }; if (-not $ok) { exit 1 }"
    if errorlevel 1 (
        echo [ERROR] Timed out waiting for Hardhat node on http://127.0.0.1:8545
        pause
        exit /b 1
    )
    echo Hardhat node is ready.
) else (
    echo Hardhat node is already running on http://127.0.0.1:8545.
)

echo.
echo [3/5] Deploying contract and seeding local demo data...
pushd "%ROOT_DIR%contracts"
call npm run seed:local > "%SEED_LOG%" 2>&1
set "SEED_ERR=%ERRORLEVEL%"
popd

type "%SEED_LOG%"
if not "%SEED_ERR%"=="0" (
    echo.
    echo [ERROR] Failed to deploy/seed contract. See output above.
    del /f /q "%SEED_LOG%" >nul 2>&1
    pause
    exit /b 1
)

set "DEPLOYED_ADDR="
for /f "tokens=2 delims==" %%A in ('findstr /b "VITE_CONTRACT_ADDRESS=" "%SEED_LOG%"') do (
    set "DEPLOYED_ADDR=%%A"
)
del /f /q "%SEED_LOG%" >nul 2>&1

if not defined DEPLOYED_ADDR (
    set "DEPLOYED_ADDR=0x5FbDB2315678afecb367f032d93F642f64180aa3"
)

echo.
echo [4/5] Updating frontend\.env with contract address %DEPLOYED_ADDR%...
(
    echo VITE_CONTRACT_ADDRESS=%DEPLOYED_ADDR%
    echo VITE_CHAIN_ID=31337
    echo VITE_RPC_URL=http://127.0.0.1:8545
    echo VITE_START_BLOCK=0
) > "%ROOT_DIR%frontend\.env"

echo.
echo [5/5] Starting frontend dev server in a new window...
start "EduCert - Frontend (Vite)" cmd /k "cd /d "%ROOT_DIR%frontend" && npm run dev"

echo Waiting 3 seconds before opening browser...
timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo ============================================================
echo   EduCert DApp is running!
echo ============================================================
echo   Web App          : http://localhost:5173
echo   RPC Node         : http://127.0.0.1:8545 (Chain ID: 31337)
echo   Contract Address : %DEPLOYED_ADDR%
echo   Demo PDFs        : %ROOT_DIR%contracts\demo-pdfs\
echo.
echo   MetaMask Testnet Info (for /admin):
echo     - Network Name : Hardhat Localhost
echo     - RPC URL      : http://127.0.0.1:8545
echo     - Chain ID     : 31337
echo     - Symbol       : ETH
echo     - Import Account #0 private key from the Hardhat Node window
echo ============================================================
echo.
pause
endlocal
