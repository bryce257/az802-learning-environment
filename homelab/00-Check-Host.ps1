<#
.SYNOPSIS
    Non-destructive host readiness check for the AZ-802 Hyper-V Homelab.
.DESCRIPTION
    Verifies OS edition, Hyper-V role/service status, RAM headroom, D:\ free space,
    recommended CLI tools (PowerShell 7, Azure CLI), and presence of Windows Server 2025 ISO.
#>
[CmdletBinding()]
param(
    [string]$LabRoot = "D:\AZ802-Lab",
    [string]$IsoPath = "D:\AZ802-Lab\ISO\WS2025-Eval.iso"
)

$ErrorActionPreference = "SilentlyContinue"
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  AZ-802 Homelab Host Readiness Check" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
Write-Host ("[Admin Privileges]  " + ($(if ($isAdmin) { "PASS (Elevated)" } else { "WARN (Run as Administrator before scripts 01-04)" }))) -ForegroundColor $(if ($isAdmin) { "Green" } else { "Yellow" })

$osReg = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
Write-Host ("[Operating System]  {0} ({1}, Build {2})" -f $osReg.ProductName, $osReg.DisplayVersion, $osReg.CurrentBuild) -ForegroundColor Green

Add-Type -AssemblyName Microsoft.VisualBasic
$ci = New-Object Microsoft.VisualBasic.Devices.ComputerInfo
$totalRam = [math]::Round($ci.TotalPhysicalMemory / 1GB, 1)
$availRam = [math]::Round($ci.AvailablePhysicalMemory / 1GB, 1)
$ramColor = if ($totalRam -ge 24) { "Green" } elseif ($totalRam -ge 16) { "Yellow" } else { "Red" }
Write-Host ("[Memory]            Total: {0} GB | Available: {1} GB" -f $totalRam, $availRam) -ForegroundColor $ramColor

$cpuName = (Get-ItemProperty 'HKLM:\HARDWARE\DESCRIPTION\System\CentralProcessor\0').ProcessorNameString
Write-Host ("[CPU]               {0} ({1} logical processors)" -f $cpuName.Trim(), [Environment]::ProcessorCount) -ForegroundColor Green

$driveRoot = Split-Path -Path $LabRoot -Qualifier
$drive = [System.IO.DriveInfo]::GetDrives() | Where-Object { $_.Name -eq "$driveRoot\" }
if ($drive) {
    $freeGb = [math]::Round($drive.AvailableFreeSpace / 1GB, 1)
    $diskColor = if ($freeGb -ge 150) { "Green" } elseif ($freeGb -ge 80) { "Yellow" } else { "Red" }
    Write-Host ("[Lab Drive $driveRoot]      Free: {0} GB / {1} GB" -f $freeGb, [math]::Round($drive.TotalSize / 1GB, 1)) -ForegroundColor $diskColor
} else {
    Write-Host "[Lab Drive $driveRoot]      FAIL: Drive not found!" -ForegroundColor Red
}

$hvMod = Get-Module -ListAvailable Hyper-V
$vmms = Get-Service vmms -ErrorAction SilentlyContinue
Write-Host ("[Hyper-V Module]    " + ($(if ($hvMod) { "PASS (Installed)" } else { "FAIL (Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All)" }))) -ForegroundColor $(if ($hvMod) { "Green" } else { "Red" })
Write-Host ("[Hyper-V Service]   " + ($(if ($vmms -and $vmms.Status -eq 'Running') { "PASS (vmms Running)" } else { "WARN (vmms not running or needs elevation to inspect)" }))) -ForegroundColor $(if ($vmms -and $vmms.Status -eq 'Running') { "Green" } else { "Yellow" })

$pwsh7 = Get-Command pwsh -ErrorAction SilentlyContinue
$azCli = Get-Command az -ErrorAction SilentlyContinue
Write-Host ("[PowerShell 7]      " + ($(if ($pwsh7) { "PASS" } else { "OPTIONAL: winget install Microsoft.PowerShell" }))) -ForegroundColor $(if ($pwsh7) { "Green" } else { "Yellow" })
Write-Host ("[Azure CLI]         " + ($(if ($azCli) { "PASS" } else { "OPTIONAL (Hybrid Labs): winget install Microsoft.AzureCLI" }))) -ForegroundColor $(if ($azCli) { "Green" } else { "Yellow" })

$isoExists = Test-Path $IsoPath
Write-Host ("[WS2025 Eval ISO]   " + ($(if ($isoExists) { "PASS ($IsoPath)" } else { "ACTION NEEDED: Download 180-day Eval ISO to $IsoPath" }))) -ForegroundColor $(if ($isoExists) { "Green" } else { "Yellow" })

if (-not $isoExists) {
    Write-Host ""
    Write-Host "Download Windows Server 2025 Evaluation ISO (free 180 days):" -ForegroundColor Cyan
    Write-Host "  https://www.microsoft.com/en-us/evalcenter/evaluate-windows-server-2025" -ForegroundColor White
    Write-Host "Save the ISO to: $IsoPath" -ForegroundColor White
}
Write-Host "==========================================================" -ForegroundColor Cyan
