<#
.SYNOPSIS
    Starts/Stops AZ-802 lab VMs by RAM-saving profile, or takes/reverts checkpoints across the lab.
.EXAMPLE
    .\04-Manage-Checkpoints.ps1 -Profile AD -Action Start
    .\04-Manage-Checkpoints.ps1 -Profile Storage -Action Start
    .\04-Manage-Checkpoints.ps1 -Profile Full -Action Snapshot -CheckpointName "01-AD-Ready"
    .\04-Manage-Checkpoints.ps1 -Profile Full -Action Revert -CheckpointName "01-AD-Ready"
    .\04-Manage-Checkpoints.ps1 -Profile Full -Action Stop
#>
#Requires -RunAsAdministrator
[CmdletBinding()]
param(
    [ValidateSet("AD", "Net", "Storage", "HyperV", "Hybrid", "Full")]
    [string]$Profile = "AD",

    [Parameter(Mandatory = $true)]
    [ValidateSet("Start", "Stop", "Snapshot", "Revert", "Status")]
    [string]$Action,

    [string]$CheckpointName = "01-AD-Ready"
)

$ErrorActionPreference = "Stop"

$profiles = @{
    AD      = @("DC01", "DC02", "MGMT01")
    Net     = @("DC01", "DC02", "MGMT01")
    Storage = @("DC01", "FS01", "MGMT01")
    HyperV  = @("DC01", "HV01", "MGMT01")
    Hybrid  = @("DC01", "FS01", "HV01", "MGMT01")
    Full    = @("DC01", "DC02", "FS01", "HV01", "MGMT01")
}

$targetVms = $profiles[$Profile]
$allVms = $profiles["Full"]

switch ($Action) {
    "Status" {
        Get-VM -Name $allVms -ErrorAction SilentlyContinue | Format-Table Name, State, CPUUsage, @{N='MemAssigned_GB';E={[math]::Round($_.MemoryAssigned/1GB,2)}}, Uptime -AutoSize
    }
    "Start" {
        Write-Host "Starting profile '$Profile': $($targetVms -join ', ')" -ForegroundColor Cyan
        # Boot DC01 first so AD/DNS is available early
        if ($targetVms -contains "DC01") {
            Start-VM -Name "DC01" -ErrorAction SilentlyContinue
            Start-Sleep -Seconds 5
        }
        foreach ($vm in ($targetVms | Where-Object { $_ -ne "DC01" })) {
            Start-VM -Name $vm -ErrorAction SilentlyContinue
        }
        Get-VM -Name $targetVms | Format-Table Name, State, @{N='StartRAM_GB';E={$_.MemoryStartup/1GB}} -AutoSize
    }
    "Stop" {
        Write-Host "Gracefully shutting down profile '$Profile': $($targetVms -join ', ')" -ForegroundColor Yellow
        Stop-VM -Name $targetVms -ErrorAction SilentlyContinue
        Get-VM -Name $targetVms | Format-Table Name, State -AutoSize
    }
    "Snapshot" {
        Write-Host "Creating checkpoint '$CheckpointName' on: $($targetVms -join ', ')" -ForegroundColor Green
        foreach ($vm in $targetVms) {
            Checkpoint-VM -Name $vm -SnapshotName $CheckpointName
            Write-Host "  [OK] $vm -> $CheckpointName" -ForegroundColor Green
        }
    }
    "Revert" {
        Write-Host "Reverting $($targetVms -join ', ') to checkpoint '$CheckpointName'..." -ForegroundColor Magenta
        foreach ($vm in $targetVms) {
            $snap = Get-VMSnapshot -VMName $vm -Name $CheckpointName -ErrorAction SilentlyContinue | Select-Object -Last 1
            if ($snap) {
                Restore-VMSnapshot -VMSnapshot $snap -Confirm:$false
                Write-Host "  [REVERTED] $vm -> $CheckpointName" -ForegroundColor Green
            } else {
                Write-Warning "  [SKIP] Checkpoint '$CheckpointName' not found on $vm."
            }
        }
    }
}
