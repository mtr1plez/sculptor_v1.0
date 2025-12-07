@echo off
chcp 65001 >nul
title SculptorPro Launcher

echo.
echo ═══════════════════════════════════════════════
echo   🎬 SculptorPro - AI Video Essay Editor
echo ═══════════════════════════════════════════════
echo.

REM Проверка Python
python --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Python не найден! Установи Python 3.8+
    pause
    exit /b 1
)

echo ✅ Python найден
echo.

REM Проверка Flask
python -c "import flask" >nul 2>&1
if errorlevel 1 (
    echo ⚠️  Flask не установлен. Устанавливаю...
    pip install flask flask-cors
    echo.
)

REM Создание папки ui если не существует
if not exist "ui" (
    echo ⚠️  Папка ui не найдена!
    echo    Создай файл ui/index.html из артефакта
    pause
    exit /b 1
)

REM Проверка api/server.py
if not exist "api\server.py" (
    echo ⚠️  Файл api/server.py не найден!
    echo    Создай его из артефакта Flask Backend
    pause
    exit /b 1
)

echo 🚀 Запускаю серверы...
echo.

REM Запуск Flask API в отдельном окне
start "SculptorPro API" cmd /k "cd /d %~dp0 && python api/server.py"

REM Ждем 2 секунды пока API запустится
timeout /t 2 /nobreak >nul

REM Запуск UI в отдельном окне
start "SculptorPro UI" cmd /k "cd /d %~dp0ui && python -m http.server 8000"

REM Ждем 1 секунду
timeout /t 1 /nobreak >nul

echo.
echo ═══════════════════════════════════════════════
echo   ✅ SculptorPro запущен!
echo ═══════════════════════════════════════════════
echo.
echo 📡 API Server:  http://localhost:5000
echo 🌐 UI:          http://localhost:8000
echo.
echo 💡 Открываю браузер...
echo.

REM Открываем браузер
start http://localhost:8000

echo ═══════════════════════════════════════════════
echo.
echo Для остановки закрой оба окна:
echo   - SculptorPro API
echo   - SculptorPro UI
echo.
echo Нажми любую клавишу для выхода из лаунчера
echo (серверы продолжат работать в фоне)
pause >nul