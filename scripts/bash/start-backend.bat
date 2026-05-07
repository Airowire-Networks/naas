@echo off
echo Starting Django Backend Server...
cd /d "%~dp0backend"
py manage.py runserver 8000
pause
