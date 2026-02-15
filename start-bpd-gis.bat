@echo off
setlocal enabledelayedexpansion

REM Get the directory where this batch file is located
set "BASE_DIR=%~dp0"
REM Remove trailing backslash
set "BASE_DIR=%BASE_DIR:~0,-1%"

echo ========================================
echo BPD GIS Application Starter
echo ========================================
echo Base Directory: %BASE_DIR%
echo.

REM ---- Kill any existing process on port 3007 ----
echo [0/2] Freeing port 3007...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3007 " ^| findstr "LISTENING"') do (
    echo   Killing PID %%a on port 3007...
    taskkill /PID %%a /F >nul 2>&1
)
REM Small delay to let the OS release the port
timeout /t 2 /nobreak >nul
echo   Port 3007 is free.
echo.

REM Check and install backend dependencies
echo [1/2] Checking Backend Dependencies...
cd /d "%BASE_DIR%\backend"
if not exist "node_modules\" (
    echo Installing backend packages...
    call npm install
    if errorlevel 1 (
        echo ERROR: Failed to install backend dependencies
        pause
        exit /b 1
    )
) else (
    echo Backend dependencies already installed.
)

REM Start Backend (serves API + React frontend on port 3007)
echo.
echo [2/2] Starting BPD GIS Server (Port 3007)...
start "BPD GIS Server - Port 3007" cmd /k "cd /d "%BASE_DIR%\backend" && npm start"
timeout /t 3 /nobreak >nul

echo.
echo ========================================
echo BPD GIS Started Successfully!
echo ========================================
echo.
echo   Access: http://localhost:3007
echo.
echo   NOTE: MongoDB is NOT required.
echo         All data uses local files.
echo.
echo ========================================
echo.
echo Press any key to close this launcher...
pause >nul
