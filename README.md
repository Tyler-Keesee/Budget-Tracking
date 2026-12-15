# Budget-Tracking

## Windows 11 Quick Start (PowerShell)

This project is a **static website**, not a Python package. There is no `pip install`, `requirements.txt`, `venv`, or Node build step. Install [Git](https://git-scm.com/downloads/win) and Python 3 if missing, then open PowerShell. Run **each command individually** in the folder where you want the project downloaded:

```powershell
git --version
```

```powershell
python --version
```

```powershell
git clone https://github.com/Tyler-Keesee/Budget-Tracking.git
```

```powershell
Set-Location .\Budget-Tracking
```

```powershell
python -m http.server 8000
```

With the server running, open **http://localhost:8000/** in Edge or Chrome. Press **Ctrl+C** in PowerShell to stop it.

**What to expect / caveats:** This is a browser-only budget tracker. It has no server database; browser storage is local to the origin. PWA icon and manifest files are included. Exchange rates are fixed illustrative values, not live rates. Existing transaction amounts are retained in their stored currency; the currency selector only changes the display.

**Verification:** The HTTP server starting proves only that files are served; it does not prove every browser feature or third-party API is functioning. Open browser Developer Tools (F12) and check Console and Network for failures.

---

Help Save and Track Money

## Verified static PWA assets

The previously missing `favicon.png` and `manifest.json` references were repaired with a bundled SVG icon and an actual manifest. Clone and launch using the PowerShell commands above. PWA install support varies by browser/platform; the manifest and basic file checks are CI-verified, while actual install/offline support requires manual browser testing.

## Feature scope

The browser app supports local transaction tracking, date and text filters, monthly budget progress, savings calculations, local category charts, manual recurring templates, CSV export and browser printing (including Save as PDF where supported). Recurring templates do not initiate payments. No bank integration or cross-device synchronization is implemented.
