#!/bin/bash
# Start FastAPI AI Server
cd /c/Users/Hiba\ LOURINI/Downloads/prj_synthese/prj_synthese/ai

# Try to find python
PYTHON_CMD=""
if command -v python3 &> /dev/null; then
    PYTHON_CMD="python3"
elif command -v python &> /dev/null; then
    PYTHON_CMD="python"
else
    echo "Python not found!"
    exit 1
fi

# Install dependencies
echo "Installing Python dependencies..."
$PYTHON_CMD -m pip install -q fastapi uvicorn numpy opencv-python-headless onnxruntime insightface 2>/dev/null

# Start Uvicorn server
echo "Starting FastAPI server on port 8001..."
$PYTHON_CMD -m uvicorn main:app --host 0.0.0.0 --port 8001 --reload
