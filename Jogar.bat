@echo off
chcp 65001 >nul
title RPG Game (Biel 3D) - Inicializador
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [AVISO] O Node.js nao foi encontrado neste PC.
  echo Ele e necessario uma unica vez para rodar o jogo localmente.
  echo.
  where winget >nul 2>nul
  if not errorlevel 1 (
    choice /C SN /M "Deseja instalar o Node.js LTS automaticamente agora?"
    if not errorlevel 2 (
      winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
      echo.
      echo Apos concluir a instalacao, feche e abra novamente o Jogar.bat.
      pause
      exit /b 0
    )
  )
  echo Abrindo a pagina oficial do Node.js...
  start "" "https://nodejs.org/"
  pause
  exit /b 1
)

if not exist "node_modules\tsx\dist\cli.mjs" (
  echo.
  echo Instalando dependencias do jogo (primeira execucao)...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo [ERRO] Falha ao instalar dependencias.
    pause
    exit /b 1
  )
)

node "%~dp0scripts\pc-launcher.mjs"
if errorlevel 1 (
  echo.
  echo [ERRO] O servidor do jogo foi encerrado com erro.
  pause
)
