<#
.SYNOPSIS
    Builds clean Sysprepped Windows Server 2025 parent VHDX images (Core & Desktop) on D:\AZ802-Lab\Templates.
.DESCRIPTION
    Uses DISM directly against install.wim inside your Windows Server 2025 Evaluation ISO to generate
    bootable Gen2 UEFI VHDXs WITHOUT needing to click through Windows Setup manually!
    Once generated, both VHDXs are marked Read-Only so all lab VMs can use fast Differencing Disks.
#>
#Requires -RunAsAdministrator
[CmdletBinding()]
param(
    [Parameter(Mandatory = $false)]
    [string]$IsoPath = "D:\AZ802-Lab\ISO\WS2025-Eval.iso",
    [string]$TemplateDir = "D:\AZ802-Lab\Templates",
    [uint64]$VhdSizeBytes = 60GB,
    [switch]$CoreOnly,
    [switch]$DesktopOnly
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $IsoPath)) {
    throw "ISO not found at '$IsoPath'. Download Windows Server 2025 Evaluation ISO first and pass -IsoPath."
}

New-Item -Path $TemplateDir -ItemType Directory -Force | Out-Null

function New-Gen2BaseVhdx {
    param(
        [string]$WimPath,
        [int]$ImageIndex,
        [string]$OutputVhdxPath
    )

    if (Test-Path $OutputVhdxPath) {
        Write-Host "Template already exists: $OutputVhdxPath (skipping)." -ForegroundColor Yellow
        return
    }

    Write-Host "Creating Gen2 UEFI VHDX: $OutputVhdxPath (WIM Index $ImageIndex)..." -ForegroundColor Cyan
    New-VHD -Path $OutputVhdxPath -SizeBytes $VhdSizeBytes -Dynamic | Out-Null
    $disk = Mount-VHD -Path $OutputVhdxPath -PassThru | Get-Disk

    try {
        Initialize-Disk -Number $disk.Number -PartitionStyle GPT | Out-Null

        # Create EFI System Partition (260 MB) + MSR (16 MB) + Windows OS Partition
        $efi = New-Partition -DiskNumber $disk.Number -Size 260MB -GptType "{c12a7328-f81f-11d2-ba4b-00a0c93ec93b}" -AssignDriveLetter
        Format-Volume -Partition $efi -FileSystem FAT32 -NewFileSystemLabel "System" -Confirm:$false | Out-Null

        New-Partition -DiskNumber $disk.Number -Size 16MB -GptType "{e3c9e316-0b5c-4db8-817d-f92df00215ae}" | Out-Null

        $win = New-Partition -DiskNumber $disk.Number -UseMaximumSize -AssignDriveLetter
        Format-Volume -Partition $win -FileSystem NTFS -NewFileSystemLabel "Windows" -Confirm:$false | Out-Null

        $winDrive = "$($win.DriveLetter):"
        $efiDrive = "$($efi.DriveLetter):"

        Write-Host "  Applying Windows Server 2025 image via DISM (this takes 3-6 minutes)..." -ForegroundColor Green
        Expand-WindowsImage -ImagePath $WimPath -Index $ImageIndex -ApplyPath "$winDrive\" | Out-Null

        Write-Host "  Writing UEFI boot files (bcdboot)..." -ForegroundColor Green
        & bcdboot "$winDrive\Windows" /s $efiDrive /f UEFI | Out-Null
        if ($LASTEXITCODE -ne 0) { throw "bcdboot failed with exit code $LASTEXITCODE" }
    }
    finally {
        Dismount-VHD -Path $OutputVhdxPath
    }

    # Mark Read-Only to protect parent image for Differencing Disks
    Set-ItemProperty -Path $OutputVhdxPath -Name IsReadOnly -Value $true
    Write-Host "  DONE & locked Read-Only: $OutputVhdxPath" -ForegroundColor Green
}

Write-Host "Mounting ISO: $IsoPath..." -ForegroundColor Cyan
$mount = Mount-DiskImage -ImagePath $IsoPath -PassThru
try {
    $isoDrive = ($mount | Get-Volume).DriveLetter + ":"
    $wimPath = "$isoDrive\sources\install.wim"
    if (-not (Test-Path $wimPath)) {
        throw "Could not locate install.wim at $wimPath"
    }

    $images = Get-WindowsImage -ImagePath $wimPath
    Write-Host "Available Editions inside ISO:" -ForegroundColor Cyan
    $images | Format-Table ImageIndex, ImageName -AutoSize

    # Prefer Standard Evaluation (Core = index without Desktop Experience, Desktop = with Desktop Experience)
    $coreImg = $images | Where-Object { $_.ImageName -match "Standard Evaluation$" -or ($_.ImageName -match "Standard" -and $_.ImageName -notmatch "Desktop") } | Select-Object -First 1
    $deskImg = $images | Where-Object { $_.ImageName -match "Standard.*Desktop Experience" } | Select-Object -First 1

    if (-not $coreImg) { $coreImg = $images | Select-Object -First 1 }
    if (-not $deskImg) { $deskImg = $images | Select-Object -Skip 1 -First 1 }

    if (-not $DesktopOnly) {
        New-Gen2BaseVhdx -WimPath $wimPath -ImageIndex $coreImg.ImageIndex -OutputVhdxPath "$TemplateDir\WS2025-Core-Base.vhdx"
    }
    if (-not $CoreOnly) {
        New-Gen2BaseVhdx -WimPath $wimPath -ImageIndex $deskImg.ImageIndex -OutputVhdxPath "$TemplateDir\WS2025-Desktop-Base.vhdx"
    }
}
finally {
    Dismount-DiskImage -ImagePath $IsoPath | Out-Null
}

Write-Host ""
Write-Host "Base templates ready! Next run: .\03-Deploy-LabVMs.ps1" -ForegroundColor Cyan
