<#
.SYNOPSIS
    Cost-safety teardown script for AZ-802 Azure Hybrid Labs.
.DESCRIPTION
    Disconnects local VMs from Azure Arc (if reachable) and deletes the dedicated
    Azure lab resource group (default: rg-az802-lab) so zero unexpected Azure charges accrue.
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [string]$ResourceGroupName = "rg-az802-lab",
    [string[]]$ArcVmNames = @("FS01", "HV01")
)

$ErrorActionPreference = "Continue"

Write-Host "==========================================================" -ForegroundColor Yellow
Write-Host "  AZ-802 Azure Hybrid Lab Cost-Safety Cleanup" -ForegroundColor Yellow
Write-Host "==========================================================" -ForegroundColor Yellow

# 1. Gracefully disconnect Azure Arc agent on reachable local VMs
foreach ($vm in $ArcVmNames) {
    if (Test-Connection -ComputerName $vm -Count 1 -Quiet) {
        Write-Host "Checking Azure Arc agent on $vm..." -ForegroundColor Cyan
        Invoke-Command -ComputerName $vm -ScriptBlock {
            $exe = "$env:ProgramW6432\AzureConnectedMachineAgent\azcmagent.exe"
            if (Test-Path $exe) {
                & $exe disconnect --force-local-only
            }
        } -ErrorAction SilentlyContinue
    }
}

# 2. Verify Azure CLI is installed & signed in
if (-not (Get-Command az -ErrorAction SilentlyContinue)) {
    Write-Warning "Azure CLI ('az') not installed on this host. Delete '$ResourceGroupName' manually in Azure Portal to avoid ongoing costs."
    return
}

$exists = az group exists --name $ResourceGroupName
if ($exists -eq "true") {
    if ($PSCmdlet.ShouldProcess($ResourceGroupName, "Delete Azure Resource Group and ALL hybrid lab resources inside it")) {
        Write-Host "Deleting Azure Resource Group '$ResourceGroupName' (async)..." -ForegroundColor Red
        az group delete --name $ResourceGroupName --yes --no-wait
        Write-Host "Deletion triggered! Verify completion with: az group exists -n $ResourceGroupName" -ForegroundColor Green
    }
} else {
    Write-Host "Resource Group '$ResourceGroupName' does not exist. Azure cost footprint = `$0." -ForegroundColor Green
}
