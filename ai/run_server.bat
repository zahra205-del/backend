@echo off
REM Start FastAPI AI Server
cd /d "%~dp0"
python -m pip install -q fastapi uvicorn numpy opencv-python-headless onnxruntime insightface 2>nul
python -m uvicorn main:app --host 0.0.0.0 --port 8001 --reload
