@echo off
REM Double-click to run the portfolio.
REM First start MySQL in the XAMPP Control Panel!
cd /d %~dp0
echo Starting Django at http://127.0.0.1:8000/  (Ctrl+C to stop)
echo Make sure MySQL is running in XAMPP.
python manage.py runserver
pause
