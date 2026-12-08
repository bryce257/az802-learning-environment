<#
.SYNOPSIS
    Creates isolated Hyper-V virtual switches and WinNAT for the AZ-802 Homelab.
.DESCRIPTION
    Creates:
      - AZ802-Internal (Internal vSwitch, Host GW 10.80.2.1/24 + WinNAT for clean Internet access)
      - AZ802-Branch   (Internal vSwitch, Host GW 10.80.3.1/24 for multi-site AD & routing labs)
      - Lab directory tree under D:\AZ802-Lab
    Completely isolated from your home LAN router DHCP!
#>
#Requires -RunAsAdministrator
[CmdletBinding()]
param(
    [string]$LabRoot = "D:\AZ802-Lab",
    [string]$InternalSwitchName = "AZ802-Internal",
    [string]$BranchSwitchName = "AZ802-Branch",
    [string]$NatName = "AZ802-NAT"
)

$ErrorActionPreference = "Stop"

Write-Host "Creating lab folder structure under $LabRoot..." -ForegroundColor Cyan
foreach ($dir in @("$LabRoot\ISO", "$LabRoot\Templates", "$LabRoot\VMs", "$LabRoot\Logs")) {
    if (-not (Test-Path $dir)) {
        New-Item -Path $dir -ItemType Directory -Force | Out-Null
    }
}

# 1. Create AZ802-Internal Switch
if (-not (Get-VMSwitch -Name $InternalSwitchName -ErrorAction SilentlyContinue)) {
    Write-Host "Creating Internal vSwitch '$InternalSwitchName'..." -ForegroundColor Green
    New-VMSwitch -Name $InternalSwitchName -SwitchType Internal | Out-Null
} else {
    Write-Host "vSwitch '$InternalSwitchName' already exists." -ForegroundColor Yellow
}

# Assign Host Gateway IP 10.80.2.1/24
$ifAlias = "vEthernet ($InternalSwitchName)"
$existingIp = Get-NetIPAddress -InterfaceAlias $ifAlias -IPAddress "10.80.2.1" -ErrorAction SilentlyContinue
if (-not $existingIp) {
    Write-Host "Assigning host gateway IP 10.80.2.1/24 to '$ifAlias'..." -ForegroundColor Green
    New-NetIPAddress -InterfaceAlias $ifAlias -IPAddress "10.80.2.1" -PrefixLength 24 | Out-Null
} else {
    Write-Host "Gateway IP 10.80.2.1/24 already configured on '$ifAlias'." -ForegroundColor Yellow
}

# Configure WinNAT for 10.80.2.0/24
$existingNat = Get-NetNat -Name $NatName -ErrorAction SilentlyContinue
if (-not $existingNat) {
    # Note: Windows supports one active WinNAT instance at a time unless using overlapping prefixes
    $otherNats = Get-NetNat -ErrorAction SilentlyContinue
    if ($otherNats) {
        Write-Warning "Existing NetNat detected ($($otherNats.Name -join ', ')). Windows allows only one NetNat object at a time."
        Write-Warning "Either remove the old NetNat or reuse its prefix. Skipping New-NetNat."
    } else {
        Write-Host "Creating WinNAT '$NatName' for 10.80.2.0/24..." -ForegroundColor Green
        New-NetNat -Name $NatName -InternalIPInterfaceAddressPrefix "10.80.2.0/24" | Out-Null
    }
} else {
    Write-Host "WinNAT '$NatName' already exists." -ForegroundColor Yellow
}

# 2. Create AZ802-Branch Switch (for Multi-Site AD, RRAS, DHCP Relay labs)
if (-not (Get-VMSwitch -Name $BranchSwitchName -ErrorAction SilentlyContinue)) {
    Write-Host "Creating Internal vSwitch '$BranchSwitchName'..." -ForegroundColor Green
    New-VMSwitch -Name $BranchSwitchName -SwitchType Internal | Out-Null
} else {
    Write-Host "vSwitch '$BranchSwitchName' already exists." -ForegroundColor Yellow
}

$branchAlias = "vEthernet ($BranchSwitchName)"
if (-not (Get-NetIPAddress -InterfaceAlias $branchAlias -IPAddress "10.80.3.1" -ErrorAction SilentlyContinue)) {
    New-NetIPAddress -InterfaceAlias $branchAlias -IPAddress "10.80.3.1" -PrefixLength 24 | Out-Null
}

Write-Host ""
Write-Host "Network setup complete! Verification:" -ForegroundColor Cyan
Get-VMSwitch AZ802* | Format-Table Name, SwitchType -AutoSize
Get-NetIPAddress -InterfaceAlias "vEthernet (AZ802*)" -AddressFamily IPv4 | Format-Table InterfaceAlias, IPAddress, PrefixLength -AutoSize
Get-NetNat | Format-Table Name, InternalIPInterfaceAddressPrefix -AutoSize
