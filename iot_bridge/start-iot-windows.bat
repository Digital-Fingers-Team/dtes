@echo off
chcp 65001 >nul
title DT Edu — IoT Bridge Server
color 0A
echo.
echo  ============================================
echo    DT Edu Digital Twin — IoT Bridge Server
echo    تشغيل جسر الحساسات
echo  ============================================
echo.
echo  [1] تشغيل خادم الجسر المحلي فقط (iot_server.py — للاتصال عبر Wi-Fi)
echo  [2] تشغيل الجسر + قارئ USB Serial للحساسات (يتطلب pyserial وتوصيل ESP32)
echo.
set /p choice="اختر (1 أو 2): "

if "%choice%"=="2" goto run_full
:run_server
echo.
echo  تشغيل السيرفر على http://localhost:5000 ...
echo  اضغط Ctrl+C للإيقاف
echo.
cd /d "%~dp0"
python iot_server.py
pause
goto end

:run_full
echo.
echo  تشغيل السيرفر + جسر قراءة الحساسات عبر USB ...
echo  تأكد من توصيل ESP32 عبر USB أولاً
echo.
cd /d "%~dp0"
start "IoT Bridge" python iot_server.py
timeout /t 2 /nobreak >nul
python main.py
pause

:end
