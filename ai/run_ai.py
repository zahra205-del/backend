#!/usr/bin/env python3
"""Fast start script for AI FastAPI server"""
import subprocess
import sys
import os

os.chdir(os.path.dirname(os.path.abspath(__file__)))

try:
    # Install requirements if needed
    print("Ensuring dependencies are installed...")
    subprocess.run([
        sys.executable, "-m", "pip", "install", "-q",
        "fastapi", "uvicorn[standard]", "numpy", 
        "opencv-python-headless", "onnxruntime", "insightface"
    ], check=False)
    
    # Start Uvicorn
    print("Starting FastAPI server on http://0.0.0.0:8001")
    subprocess.run([
        sys.executable, "-m", "uvicorn", "main:app",
        "--host", "0.0.0.0", "--port", "8001"
    ])
except Exception as e:
    print(f"Error: {e}")
    sys.exit(1)
