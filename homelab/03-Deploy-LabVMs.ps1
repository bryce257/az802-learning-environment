<#
.SYNOPSIS
    Deploys the 5 core AZ-802 Homelab VMs on D:\AZ802-Lab\VMs using fast Differencing VHDXs.
.DESCRIPTION
    Tailored for a 32 GB RAM / 6-core Intel i5-8500T / D:\ 930 GB host:
      - DC01   (WS2025 Core, 2 vCPU, 2-3 GB RAM)
      - DC02   (WS2025 Core, 2 vCPU, 2-3 GB RAM)
      - FS01   (WS2025 Core, 2 vCPU, 2-3 GB RAM + 4x 20 GB Storage Spaces Data VHDXs)
      - HV01   (WS2025 Core, 4 vCPU, 4-6 GB RAM + Nested Virtualization + 80 GB VM-Store VHDX)
      - MGMT01 (WS2025 Desktop, 2 vCPU, 3-4 GB RAM)
    Creates an initial '00-Clean-OS' checkpoint on every VM for instant resets.
#>
#Requires -RunAsAdministrator
[CmdletBinding()]
param(
    [string]$LabRoot = "D:\AZ802-Lab",
    [string]$SwitchName = "AZ802-Internal"
)

$ErrorActionPreference = "Stop"

$coreBase = "$LabRoot\Templates\WS2025-Core-Base.vhdx"
$deskBase = "$LabRoot\Templates\WS2025-Desktop-Base.vhdx"

if (-not (Test-Path $coreBase) -or -not (Test-Path $deskBase)) {
    throw "Missing base templates in $LabRoot\Templates. Run .\02-Build-BaseImage.ps1 first."
}
if (-not (Get-VMSwitch -Name $SwitchName -ErrorAction SilentlyContinue)) {
    throw "Hyper-V switch '$SwitchName' not found. Run .\01-Setup-LabNetwork.ps1 first."
}

$vmSpecs = @(
    @{ Name = "DC01";   Parent = $coreBase; vCPU = 2; MinRAM = 1GB; StartRAM = 2GB; MaxRAM = 3GB; NestedHV = $false; DataDisks = @() }
    @{ Name = "DC02";   Parent = $coreBase; vCPU = 2; MinRAM = 1GB; StartRAM = 2GB; MaxRAM = 3GB; NestedHV = $false; DataDisks = @() }
    @{ Name = "FS01";   Parent = $coreBase; vCPU = 2; MinRAM = 1GB; StartRAM = 2GB; MaxRAM = 3GB; NestedHV = $false; DataDisks = @(20GB, 20GB, 20GB, 20GB) }
    @{ Name = "HV01";   Parent = $coreBase; vCPU = 4; MinRAM = 4GB; StartRAM = 4GB; MaxRAM = 6GB; NestedHV = $true;  DataDisks = @(80GB) }
    @{ Name = "MGMT01"; Parent = $deskBase; vCPU = 2; MinRAM = 2GB; StartRAM = 3GB; MaxRAM = 4GB; NestedHV = $false; DataDisks = @() }
)

foreach ($spec in $vmSpecs) {
    $vmName = $spec.Name
    if (Get-VM -Name $vmName -ErrorAction SilentlyContinue) {
        Write-Host "VM '$vmName' already exists (skipping)." -ForegroundColor Yellow
        continue
    }

    $vmDir = "$LabRoot\VMs\$vmName"
    New-Item -Path $vmDir -ItemType Directory -Force | Out-Null
    $osVhd = "$vmDir\$vmName-OS.vhdx"

    Write-Host "Deploying $vmName (Gen2, $($spec.vCPU) vCPU, $($spec.StartRAM/1GB)-$($spec.MaxRAM/1GB) GB RAM)..." -ForegroundColor Green
    New-VHD -Path $osVhd -ParentPath $spec.Parent -Differencing | Out-Null

    New-VM -Name $vmName -Generation 2 -Path "$LabRoot\VMs" -VHDPath $osVhd -MemoryStartupBytes $spec.StartRAM -SwitchName $SwitchName | Out-Null

    # Nested Hyper-V hosts work best with static memory (Dynamic Memory disabled)
    if ($spec.NestedHV) {
        Set-VMMemory -VMName $vmName -DynamicMemoryEnabled $false
        Set-VMProcessor -VMName $vmName -Count $spec.vCPU -ExposeVirtualizationExtensions $true
        Set-VMNetworkAdapter -VMName $vmName -MacAddressSpoofing On
        Write-Host "  Enabled Nested Virtualization & MAC Spoofing on $vmName." -ForegroundColor Cyan
    } else {
        Set-VMMemory -VMName $vmName -DynamicMemoryEnabled $true -MinimumBytes $spec.MinRAM -StartupBytes $spec.StartRAM -MaximumBytes $spec.MaxRAM
        Set-VMProcessor -VMName $vmName -Count $spec.vCPU
    }

    # Enable vTPM (for BitLocker / Credential Guard / Windows Server 2025 VBS Hotpatching) & Production Checkpoints
    Set-VMKeyProtector -VMName $vmName -NewLocalKeyProtector | Out-Null
    Enable-VMTPM -VMName $vmName | Out-Null
    Set-VM -Name $vmName -CheckpointType Production -AutomaticStopAction ShutDown | Out-Null

    # Attach extra data VHDXs (Storage Spaces on FS01, VM Store on HV01)
    $diskIdx = 1
    foreach ($diskSize in $spec.DataDisks) {
        $dataPath = "$vmDir\$vmName-Data0$diskIdx.vhdx"
        New-VHD -Path $dataPath -SizeBytes $diskSize -Dynamic | Out-Null
        Add-VMHardDiskDrive -VMName $vmName -Path $dataPath | Out-Null
        Write-Host "  Attached Data Disk 0$diskIdx ($($diskSize/1GB) GB dynamic): $dataPath" -ForegroundColor Cyan
        $diskIdx++
    }

    Checkpoint-VM -Name $vmName -SnapshotName "00-Clean-OS"
    Write-Host "  Created clean baseline checkpoint '00-Clean-OS'." -ForegroundColor Green
}

Write-Host ""
Write-Host "All 5 AZ-802 Lab VMs deployed!" -ForegroundColor Cyan
Get-VM DC01,DC02,FS01,HV01,MGMT01 | Format-Table Name, State, ProcessorCount, @{N='StartRAM_GB';E={$_.MemoryStartup/1GB}}, Generation -AutoSize
Write-Host "Tip: Use .\04-Manage-Checkpoints.ps1 -Profile AD -Action Start to boot only the VMs you need." -ForegroundColor White
