@echo off
setlocal enabledelayedexpansion
title CatOS Launcher
cd /d "%~dp0"

set "choice=0"
set "resultfile=%temp%\catos_key.txt"

:menu
cls
echo.
echo        ==========================
echo             CatOS bootloader
echo        ==========================
echo.
if exist "bootlock.dat" (
    echo         STATUS: boot password set
) else (
    echo         STATUS: no boot password
)
echo.

set "i=0"
for %%O in ("Boot CatOS" "Repair" "Set Boot Password" "Remove Boot Password" "Lock Bootloader" "Cancel") do (
    if !i!==%choice% (
        echo           ^> %%~O
    ) else (
        echo             %%~O
    )
    set /a i+=1
)

echo.
echo        Use UP/DOWN arrows
echo        Press ENTER to select
echo.

del "%resultfile%" 2>nul

REM Use PowerShell to capture real keyboard input
powershell -NoProfile -ExecutionPolicy Bypass -Command "$Host.UI.RawUI.FlushInputBuffer(); while ($true) { $k = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown'); if ($k.VirtualKeyCode -eq 38) { 'UP'; break }; if ($k.VirtualKeyCode -eq 40) { 'DOWN'; break }; if ($k.VirtualKeyCode -eq 13) { 'ENTER'; break } }" > "%resultfile%"

set /p "key="<"%resultfile%"

del "%resultfile%" 2>nul

if /i "%key%"=="UP" (
    set /a choice-=1
    if !choice! LSS 0 set "choice=5"
    goto menu
)

if /i "%key%"=="DOWN" (
    set /a choice+=1
    if !choice! GTR 5 set "choice=0"
    goto menu
)

if /i "%key%"=="ENTER" goto select

goto menu

:select
if "%choice%"=="0" goto boot
if "%choice%"=="1" goto repair
if "%choice%"=="2" goto lock
if "%choice%"=="3" goto unlock
if "%choice%"=="4" goto relock
if "%choice%"=="5" exit /b
goto menu

REM ============================
REM   BOOT
REM ============================
:boot
if not exist "index.html" (
    echo.
    echo ERROR: index.html was not found.
    pause
    exit /b
)

if not exist "bootlock.dat" (
    start "" "index.html"
    exit /b
)

set "savedpw="
set /p "savedpw="<"bootlock.dat"
echo.
echo Boot password required to boot CatOS.
echo.
set "bootpw="
set /p "bootpw=Boot password: "
echo.
if not defined bootpw (
    echo No password entered.
    pause
    goto menu
)
if not "!bootpw!"=="!savedpw!" (
    echo        ACCESS DENIED - wrong password
    echo.
    pause
    goto menu
)
echo        Password accepted. Booting CatOS...
REM Open CatOS with bootok=1 so the browser page knows
REM the launcher already asked for the password.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$u = [Uri]::new((Join-Path (Get-Location) 'index.html')).AbsoluteUri + '?bootok=1'; Start-Process $u"
exit /b

REM ============================
REM   REPAIR
REM ============================
:repair
if exist "REPAIR\repair.html" (
    start "" "REPAIR\repair.html"
) else (
    cls
    echo.
    echo CatOS Repair
    echo.
    echo ERROR: Repair files not found.
    echo Expected location:
    echo %~dp0REPAIR\repair.html
    echo.
    echo The repair folder may not exist.
    pause
)
exit /b

REM ============================
REM   SET BOOT PASSWORD
REM ============================
:lock
echo.
if exist "bootlock.dat" (
    echo A boot password is already set.
    echo Use "Remove Boot Password" first to change it.
    echo.
    pause
    goto menu
)
set "newpw="
set /p "newpw=New boot password (letters/numbers): "
if not defined newpw (
    echo Password can't be empty.
    echo.
    pause
    goto menu
)
set "newpw2="
set /p "newpw2=Confirm password: "
if not "!newpw!"=="!newpw2!" (
    echo Passwords don't match. Try again.
    echo.
    pause
    goto menu
)
> "bootlock.dat" echo !newpw!
powershell -NoProfile -ExecutionPolicy Bypass -Command "$pw = (Get-Content -LiteralPath 'bootlock.dat' -Raw).Trim(); 'window.CATOS_BOOTLOCK = ' + (ConvertTo-Json -Compress @{ locked = $true; pw = $pw }) | Set-Content -LiteralPath 'bootlock.js' -Encoding UTF8"
echo.
echo        Boot password SET.
echo        The password is now needed before CatOS boots
echo        (both here and in the browser).
echo.
pause
goto menu

REM ============================
REM   REMOVE BOOT PASSWORD
REM ============================
:unlock
echo.
if not exist "bootlock.dat" (
    echo        No boot password is set.
    echo.
    pause
    goto menu
)
set "savedpw="
set /p "savedpw="<"bootlock.dat"
set "bootpw="
set /p "bootpw=Current boot password: "
if not defined bootpw (
    echo No password entered.
    echo.
    pause
    goto menu
)
if not "!bootpw!"=="!savedpw!" (
    echo        Wrong password. The boot password stays set.
    echo.
    pause
    goto menu
)
del "bootlock.dat" 2>nul
powershell -NoProfile -ExecutionPolicy Bypass -Command "'window.CATOS_BOOTLOCK = ' + (ConvertTo-Json -Compress @{ locked = $false; pw = '' }) | Set-Content -LiteralPath 'bootlock.js' -Encoding UTF8"
echo.
echo        Boot password REMOVED.
echo        CatOS can boot without a password again.
echo.
pause
goto menu

REM ============================
REM   LOCK BOOTLOADER (relock only)
REM   The bootloader can be relocked
REM   from here, but never unlocked.
REM   Unlocking happens in CatOS
REM   Settings > Developer Options.
REM ============================
:relock
echo.
echo Lock the CatOS bootloader?
echo.
echo (This only works while the bootloader is unlocked.
echo  If it is already locked, nothing happens.)
echo.
set "confirmrelock="
set /p "confirmrelock=Type Y to confirm: "
if /i not "!confirmrelock!"=="Y" (
    echo        Cancelled.
    echo.
    pause
    goto menu
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds(); 'window.CATOS_RELOCK = ' + $t + ';' | Set-Content -LiteralPath 'oemrelock.js' -Encoding UTF8"
echo.
echo        Bootloader will be LOCKED at the next CatOS boot.
echo        It can only be unlocked again from
echo        CatOS Settings ^> Developer Options.
echo.
pause
goto menu
