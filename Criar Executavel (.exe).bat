@echo off
chcp 65001 >nul
title Criar Executavel (.exe) - RPG Game (Biel 3D)
cd /d "%~dp0"

set "CSC_EXE="
if exist "%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" (
  set "CSC_EXE=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
) else if exist "%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe" (
  set "CSC_EXE=%WINDIR%\Microsoft.NET\Framework\v4.0.30319\csc.exe"
)

if "%CSC_EXE%"=="" (
  echo [ERRO] Compilador .NET (csc.exe) nao encontrado neste Windows.
  echo Voce ainda pode abrir o jogo normalmente clicando duas vezes em Jogar.bat.
  pause
  exit /b 1
)

echo Gerando "RPG Game (Biel 3D).exe"...
"%CSC_EXE%" /nologo /target:winexe /optimize+ /out:"%~dp0RPG Game (Biel 3D).exe" /r:System.Windows.Forms.dll /r:System.Drawing.dll "%~dp0scripts\WindowsLauncher.cs"

if errorlevel 1 (
  echo.
  echo [ERRO] Nao foi possivel gerar o executavel .exe.
  pause
  exit /b 1
)

echo.
echo Executavel criado com sucesso: RPG Game (Biel 3D).exe
echo Agora basta clicar duas vezes nele para abrir o jogo!
echo.
choice /C SN /M "Deseja abrir o jogo agora?"
if not errorlevel 2 (
  start "" "%~dp0RPG Game (Biel 3D).exe"
)
