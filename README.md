# AZ-802 Complete Learning Environment & Local Hyper-V Homelab

A command-first, interactive study portal and automated local Hyper-V homelab kit built for **Microsoft Exam AZ-802: Administering Windows Server** (*Microsoft Certified: Windows Server Administrator Associate*, replacing retired exams AZ-800 & AZ-801).

Inspired by the structure and command-first philosophy of [AZ-104 Complete Learning Environment](https://jamonygr.github.io/az104-azure-administrator-labs/).

## What's Included

1. **Interactive Study Portal (`index.html`)** — 100% static HTML/CSS/JS (zero build step; opens directly or deploys to GitHub Pages):
   - **Dashboard & 13-Week March 2027 Roadmap** with target exam countdown and local progress tracking (`localStorage` + JSON export/import)
   - **Tailored Local Hyper-V Homelab Blueprint** with interactive RAM profile budget calculator (optimized for 32 GB RAM + 1 TB `D:\` drive)
   - **25 Guided Command-First Labs** mapped across all 7 official AZ-802 domains (20 completely `$0` local labs + 5 Azure Hybrid labs with cost-safety cleanup)
   - **56 Exam-Realistic Practice Questions & Timed Exam Simulator** with Microsoft 0–1000 scaled scoring (700 passing threshold), instant explanations, and Missed Question review
   - **Visual SVG Architecture Maps** (Local Hyper-V Topology, Windows Server 2025 + Azure Arc Control Plane, AD DS / GPO / Identity Security Pipeline)
   - **Searchable PowerShell Cheat Sheet & Break-Fix Runbooks**

2. **Hyper-V Homelab Automation Kit (`homelab/`)**:
   - `00-Check-Host.ps1` — Non-destructive host readiness check
   - `01-Setup-LabNetwork.ps1` — Creates isolated `AZ802-Internal` (WinNAT `10.80.2.0/24`) & `AZ802-Branch` (`10.80.3.0/24`) Hyper-V switches
   - `02-Build-BaseImage.ps1` — Converts Windows Server 2025 Eval ISO into Read-Only Gen2 UEFI parent VHDXs via DISM
   - `03-Deploy-LabVMs.ps1` — Provisions 5 Gen2 VMs (`DC01`, `DC02`, `FS01`, `HV01`, `MGMT01`) on `D:\AZ802-Lab` using Differencing Disks, vTPM, Nested Virtualization, and Storage Spaces disks
   - `04-Manage-Checkpoints.ps1` — Start/stop VMs by RAM-saving profile (`AD`, `Net`, `Storage`, `HyperV`, `Hybrid`, `Full`) and snapshot/revert checkpoints
   - `05-Validate-Lab.ps1` — Automated multi-domain health & completion validator
   - `Verify-Lab.ps1` — Per-lab PASS/FAIL automated grader (`.\Verify-Lab.ps1 -Lab LAB-01` .. `LAB-24`) using Hyper-V PowerShell Direct
   - `06-AzureHybrid-Cleanup.ps1` — Cost-safety teardown for Azure hybrid labs

## Quick Start

### Open the Study Portal
- **Option A (Simplest):** Double-click `index.html` in File Explorer to open directly in your browser.
- **Option B (Local Web Server):**
  ```powershell
  git clone https://github.com/bryce257/az802-learning-environment.git
  cd az802-learning-environment
  python -m http.server 8080
  # Open http://localhost:8080
  ```
- **Option C (Publish to GitHub Pages):** Push this folder to a GitHub repo and enable **Settings -> Pages -> Deploy from `main` branch (`/root`)**.

### Bootstrap Your Local Hyper-V Homelab
1. Download the free 180-day **Windows Server 2025 Evaluation ISO** from Microsoft Evaluation Center and save it to `D:\AZ802-Lab\ISO\WS2025-Eval.iso`.
2. Open **PowerShell as Administrator** (one-time: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`) and run:
   ```powershell
   cd .\homelab
   .\00-Check-Host.ps1
   .\01-Setup-LabNetwork.ps1
   .\02-Build-BaseImage.ps1 -IsoPath "D:\AZ802-Lab\ISO\WS2025-Eval.iso"
   .\03-Deploy-LabVMs.ps1
   ```
