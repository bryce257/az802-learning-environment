<#
.SYNOPSIS
    Automated offline validation script across AZ-802 Homelab Domains 1-7.
.DESCRIPTION
    Run from MGMT01 (domain-joined with RSAT) or any domain-joined admin box to audit
    AD DS, FSMO, Replication, DNS, DHCP Failover, Storage Spaces, Dedup, DFS, FSRM,
    Windows LAPS, Nested Hyper-V, and Azure Arc connectivity.
#>
[CmdletBinding()]
param(
    [string]$DomainController = "DC01",
    [string]$ReplicaDC = "DC02",
    [string]$FileServer = "FS01",
    [string]$HyperVHost = "HV01",
    [string]$DomainName = "corp.az802lab.local"
)

$ErrorActionPreference = "SilentlyContinue"
$results = [System.Collections.Generic.List[object]]::new()

function Add-Check {
    param([string]$Domain, [string]$Check, [bool]$Passed, [string]$Details)
    $status = if ($Passed) { "PASS" } else { "FAIL" }
    $color = if ($Passed) { "Green" } else { "Red" }
    Write-Host ("[{0}] {1,-10} | {2,-34} | {3}" -f $status, $Domain, $Check, $Details) -ForegroundColor $color
    $results.Add([PSCustomObject]@{ Status = $status; Domain = $Domain; Check = $Check; Details = $Details })
}

Write-Host "==================================================================================" -ForegroundColor Cyan
Write-Host "  AZ-802 Homelab Automated Multi-Domain Validator" -ForegroundColor Cyan
Write-Host "==================================================================================" -ForegroundColor Cyan

# D1: AD DS & Replication
$dcs = Invoke-Command -ComputerName $DomainController -ScriptBlock {
    Import-Module ActiveDirectory
    Get-ADDomainController -Filter * | Select-Object Name, IsGlobalCatalog
}
Add-Check "Domain 1" "AD DS Domain Controllers" ($dcs.Count -ge 2) "Found $($dcs.Count) DCs: $(($dcs.Name) -join ', ')"

$replFailures = Invoke-Command -ComputerName $DomainController -ScriptBlock {
    Import-Module ActiveDirectory
    (Get-ADReplicationFailure -Target $using:DomainName -Scope Forest).Count
}
Add-Check "Domain 1" "AD DS Replication Health" ($replFailures -eq 0) "Replication failures: $replFailures"

# D4: DNS & DHCP Failover
$dnsRes = Resolve-DnsName -Name $DomainName -Server $DomainController
Add-Check "Domain 4" "DNS Zone Resolution" ($null -ne $dnsRes) "Resolved $DomainName via $DomainController"

$failover = Invoke-Command -ComputerName $DomainController -ScriptBlock {
    Get-DhcpServerv4Failover | Select-Object Name, State, Mode
}
Add-Check "Domain 4" "DHCP Failover State" ($failover.State -eq "Normal") "State: $($failover.State) ($($failover.Mode))"

# D5: Storage Spaces, Dedup, DFS, FSRM
$storageCheck = Invoke-Command -ComputerName $FileServer -ScriptBlock {
    [PSCustomObject]@{
        PoolHealthy = ((Get-StoragePool -FriendlyName "LabStoragePool").HealthStatus -eq "Healthy")
        DedupOn     = ($null -ne (Get-DedupVolume -Volume "G:"))
        FsrmQuota   = ($null -ne (Get-FsrmQuota -Path "F:\Shares\Finance"))
        DfsRoot     = ($null -ne (Get-DfsnRoot -Path "\\$using:DomainName\Files"))
    }
}
Add-Check "Domain 5" "Storage Spaces Pool" ([bool]$storageCheck.PoolHealthy) "LabStoragePool Healthy = $($storageCheck.PoolHealthy)"
Add-Check "Domain 5" "Data Deduplication" ([bool]$storageCheck.DedupOn) "Volume G: Dedup Enabled = $($storageCheck.DedupOn)"
Add-Check "Domain 5" "DFS Namespace & FSRM" ([bool]($storageCheck.FsrmQuota -and $storageCheck.DfsRoot)) "DFS=$($storageCheck.DfsRoot), FSRM=$($storageCheck.FsrmQuota)"

# D6: Windows LAPS
$lapsCheck = Invoke-Command -ComputerName $DomainController -ScriptBlock {
    $p = Get-LapsADPassword -Identity $using:FileServer
    $null -ne $p.Password
}
Add-Check "Domain 6" "Windows LAPS Active" ([bool]$lapsCheck) "LAPS encrypted password present on $FileServer"

# D3: Nested Hyper-V
$hvCheck = Invoke-Command -ComputerName $HyperVHost -ScriptBlock {
    $svc = Get-Service vmms
    $vms = (Get-VM).Count
    [PSCustomObject]@{ Running = ($svc.Status -eq "Running"); VmCount = $vms }
}
Add-Check "Domain 3" "Nested Hyper-V Host ($HyperVHost)" ([bool]$hvCheck.Running) "vmms Running=$($hvCheck.Running), Nested VMs=$($hvCheck.VmCount)"

# D2/D7: Azure Arc & AMA
$arcCheck = Invoke-Command -ComputerName $FileServer -ScriptBlock {
    $himds = (Get-Service himds).Status
    $ama = (Get-Service AzureMonitorAgent).Status
    [PSCustomObject]@{ Arc = ($himds -eq "Running"); AMA = ($ama -eq "Running") }
}
Add-Check "Domain 2/7" "Azure Arc & Monitor Agent" ([bool]$arcCheck.Arc) "Arc(himds)=$($arcCheck.Arc), AMA=$($arcCheck.AMA)"

$passCount = ($results | Where-Object Status -eq "PASS").Count
Write-Host "==================================================================================" -ForegroundColor Cyan
Write-Host ("  Summary: {0} / {1} checks passed." -f $passCount, $results.Count) -ForegroundColor $(if ($passCount -eq $results.Count) { "Green" } else { "Yellow" })
Write-Host "==================================================================================" -ForegroundColor Cyan
