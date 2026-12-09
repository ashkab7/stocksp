@echo off
start "StockSim backend" cmd /k "cd /d %~dp0backend && venv\Scripts\python.exe app.py"
start "StockSim frontend" cmd /k "cd /d %~dp0frontend && npm run dev"
