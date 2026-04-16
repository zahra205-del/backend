# AI Face Service - Windows Setup (Reproducible)

This setup reproduces the currently validated local Face ID flow with real extraction.

Validated runtime:
- Python 3.11.x (tested: 3.11.9)
- Windows + PowerShell

## 1) Create and activate venv

From the project root:

```powershell
cd .\ai
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
```

## 2) Install dependencies

```powershell
python -m pip install -r requirements.txt
```

## 3) Run AI service

```powershell
python -m uvicorn main:app --host 127.0.0.1 --port 8001
```

## 4) Verify /health

In another PowerShell terminal:

```powershell
Invoke-RestMethod -Method Get -Uri http://127.0.0.1:8001/health
```

Expected core fields:
- status: ready
- provider: insightface:buffalo_l
- mode: real
- allow_fallback: false

## 5) Run backend (for API integration)

From the project root, in a separate terminal:

```powershell
cd .\backend
php artisan serve --host=127.0.0.1 --port=8081
```

Backend then calls the AI service on port 8001 (as configured in biometric config/env).

## Strict Face ID policy

Keep strict policy intact:
- No insecure fallback shortcut in production-like runs.
- If fallback provider appears while strict mode is active, enrollment/login must be blocked by backend policy.