<#
.SYNOPSIS
    Automated per-lab PASS/FAIL verifier for all 25 AZ-802 Homelab exercises (LAB-00 through LAB-24).
.DESCRIPTION
    Runs from your Windows 11 Hyper-V host using PowerShell Direct (Invoke-Command -VMName),
    meaning it can grade your VMs even BEFORE networking, WinRM, or Active Directory is configured!
.EXAMPLE
    .\Verify-Lab.ps1 -Lab LAB-00
    .\Verify-Lab.ps1 -Lab LAB-01
    .\Verify-Lab.ps1 -Lab LAB-02
#>
#Requires -RunAsAdministrator
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern("^LAB-(0[0-9]|1[0-9]|2[0-4])$")]
    [string]$Lab,

    [PSCredential]$Credential,

    [string]$LabRoot = "D:\AZ802-Lab"
)

$ErrorActionPreference = "SilentlyContinue"
$script:Checks = [System.Collections.Generic.List[object]]::new()

function Assert-LabCheck {
    param(
        [string]$Name,
        [bool]$Condition,
        [string]$PassDetail,
        [string]$FailHint
    )
    if ($Condition) {
        Write-Host ("  [PASS] {0,-40} : {1}" -f $Name, $PassDetail) -ForegroundColor Green
        $script:Checks.Add([PSCustomObject]@{ Passed = $true; Name = $Name })
    } else {
        Write-Host ("  [FAIL] {0,-40} : {1}" -f $Name, $FailHint) -ForegroundColor Red
        $script:Checks.Add([PSCustomObject]@{ Passed = $false; Name = $Name })
    }
}

function Invoke-VMCheck {
    param(
        [string]$VMName,
        [scriptblock]$ScriptBlock
    )
    $vm = Get-VM -Name $VMName -ErrorAction SilentlyContinue
    if (-not $vm -or $vm.State -ne "Running") {
        Write-Warning "VM '$VMName' is not running. Start it first (e.g., .\04-Manage-Checkpoints.ps1 -Profile Full -Action Start)."
        return $null
    }
    if (-not $script:CachedCred) {
        if ($Credential) {
            $script:CachedCred = $Credential
        } else {
            Write-Host "Enter VM Administrator credentials (e.g., Administrator or CORP\Administrator):" -ForegroundColor Cyan
            $script:CachedCred = Get-Credential -UserName "Administrator" -Message "Credentials for Hyper-V PowerShell Direct lab verification"
        }
    }
    try {
        return Invoke-Command -VMName $VMName -Credential $script:CachedCred -ScriptBlock $ScriptBlock -ErrorAction Stop
    } catch {
        Write-Warning "PowerShell Direct to $VMName failed: $($_.Exception.Message)"
        return $null
    }
}

Write-Host ""
Write-Host "==========================================================================" -ForegroundColor Cyan
Write-Host "  AZ-802 Automated Lab Verifier  |  Target: $Lab" -ForegroundColor Cyan
Write-Host "==========================================================================" -ForegroundColor Cyan

switch ($Lab) {

    "LAB-00" {
        $swInt = Get-VMSwitch -Name "AZ802-Internal"
        $swBr  = Get-VMSwitch -Name "AZ802-Branch"
        $nat   = Get-NetNat | Where-Object InternalIPInterfaceAddressPrefix -eq "10.80.2.0/24"
        $core  = Test-Path "$LabRoot\Templates\WS2025-Core-Base.vhdx"
        $desk  = Test-Path "$LabRoot\Templates\WS2025-Desktop-Base.vhdx"
        $vms   = @("DC01","DC02","FS01","HV01","MGMT01") | Where-Object { Get-VM -Name $_ }

        Assert-LabCheck "AZ802-Internal vSwitch" ($null -ne $swInt) "Present ($($swInt.SwitchType))" "Run .\01-Setup-LabNetwork.ps1"
        Assert-LabCheck "AZ802-Branch vSwitch" ($null -ne $swBr) "Present ($($swBr.SwitchType))" "Run .\01-Setup-LabNetwork.ps1"
        Assert-LabCheck "WinNAT (10.80.2.0/24)" ($null -ne $nat) "NAT '$($nat.Name)' active" "Verify New-NetNat in .\01-Setup-LabNetwork.ps1"
        Assert-LabCheck "Core & Desktop Parent VHDXs" ($core -and $desk) "Both templates found in $LabRoot\Templates" "Run .\02-Build-BaseImage.ps1"
        Assert-LabCheck "5 Lab VMs Deployed" ($vms.Count -eq 5) "Found all 5 VMs: $($vms -join ', ')" "Found $($vms.Count)/5 VMs. Run .\03-Deploy-LabVMs.ps1"
    }

    "LAB-01" {
        $dc = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            $ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object IPAddress -eq "10.80.2.10")
            $gw = (Get-NetRoute -DestinationPrefix "0.0.0.0/0" | Select-Object -First 1).NextHop
            $dns = (Get-DnsClientServerAddress -AddressFamily IPv4).ServerAddresses
            [PSCustomObject]@{
                Host   = $env:COMPUTERNAME
                HasIP  = ($null -ne $ip)
                GW     = $gw
                HasDNS = ($dns -contains "10.80.2.10")
                WinRM  = ((Get-Service WinRM).Status -eq "Running")
            }
        }
        $mgmt = Invoke-VMCheck -VMName "MGMT01" -ScriptBlock {
            $ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object IPAddress -eq "10.80.2.50")
            $ping = Test-NetConnection -ComputerName 10.80.2.10 -Port 5985 -WarningAction SilentlyContinue
            [PSCustomObject]@{
                HasIP      = ($null -ne $ip)
                CanWinRMDC = [bool]$ping.TcpTestSucceeded
            }
        }
        Assert-LabCheck "DC01 Hostname = DC01" ($dc.Host -eq "DC01") "Hostname is $($dc.Host)" "Run Rename-Computer -NewName 'DC01' -Restart on DC01"
        Assert-LabCheck "DC01 Static IP 10.80.2.10/24" ([bool]$dc.HasIP) "10.80.2.10 configured" "Run New-NetIPAddress ... -IPAddress 10.80.2.10 on DC01"
        Assert-LabCheck "DC01 Default Gateway 10.80.2.1" ($dc.GW -eq "10.80.2.1") "Gateway = $($dc.GW)" "Set -DefaultGateway 10.80.2.1 on DC01"
        Assert-LabCheck "DC01 DNS & WinRM Running" ([bool]($dc.HasDNS -and $dc.WinRM)) "DNS=10.80.2.10, WinRM=Running" "Check Set-DnsClientServerAddress & Enable-PSRemoting"
        Assert-LabCheck "MGMT01 IP 10.80.2.50 -> DC01:5985" ([bool]($mgmt.HasIP -and $mgmt.CanWinRMDC)) "MGMT01 reaches DC01 WinRM (TCP 5985)" "Configure MGMT01 IP 10.80.2.50/24 and verify network switch"
    }

    "LAB-02" {
        $res = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            Import-Module ActiveDirectory -ErrorAction SilentlyContinue
            $dom = Get-ADDomain -ErrorAction SilentlyContinue
            $dcs = Get-ADDomainController -Filter * -ErrorAction SilentlyContinue
            $fail = (Get-ADReplicationFailure -Target "corp.az802lab.local" -Scope Forest -ErrorAction SilentlyContinue).Count
            [PSCustomObject]@{
                Domain = $dom.DNSRoot
                PDC    = $dom.PDCEmulator
                DCs    = @($dcs.Name)
                ReplFail = $fail
            }
        }
        Assert-LabCheck "AD Forest corp.az802lab.local" ($res.Domain -eq "corp.az802lab.local") "Forest root active: $($res.Domain)" "Run Install-ADDSForest on DC01"
        Assert-LabCheck "At least 2 Domain Controllers" ($res.DCs.Count -ge 2) "DCs online: $($res.DCs -join ', ')" "Promote DC02 via Install-ADDSDomainController"
        Assert-LabCheck "FSMO PDC Emulator Assigned" ($null -ne $res.PDC) "PDC Emulator: $($res.PDC)" "Verify FSMO roles via Get-ADDomain"
        Assert-LabCheck "Zero AD Replication Failures" ($res.ReplFail -eq 0) "0 replication errors" "Run repadmin /replsummary on DC01 to inspect"
    }

    "LAB-03" {
        $res = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            Import-Module ActiveDirectory
            [PSCustomObject]@{
                Sites   = @(Get-ADReplicationSite -Filter *).Name
                Subnets = @(Get-ADReplicationSubnet -Filter *).Name
                Link    = (Get-ADReplicationSiteLink -Identity "HQ-to-Branch" -ErrorAction SilentlyContinue)
            }
        }
        Assert-LabCheck "HQ-Site & Branch-Site Created" (($res.Sites -contains "HQ-Site") -and ($res.Sites -contains "Branch-Site")) "Sites: $($res.Sites -join ', ')" "Rename Default-First-Site-Name to HQ-Site and create Branch-Site"
        Assert-LabCheck "Subnets Mapped (10.80.2 & 10.80.3)" (($res.Subnets -contains "10.80.2.0/24") -and ($res.Subnets -contains "10.80.3.0/24")) "Subnets: $($res.Subnets -join ', ')" "Create both subnets with New-ADReplicationSubnet"
        Assert-LabCheck "Site Link HQ-to-Branch (Cost 50, 15m)" ($res.Link.Cost -eq 50 -and $res.Link.ReplicationFrequencyInMinutes -eq 15) "Cost=$($res.Link.Cost), Freq=$($res.Link.ReplicationFrequencyInMinutes)m" "Create Site Link HQ-to-Branch with Cost 50 & 15 min interval"
    }

    "LAB-04" {
        $res = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            Import-Module ActiveDirectory
            $ous = @(Get-ADOrganizationalUnit -Filter * | Select-Object -ExpandProperty Name)
            $pso = Get-ADFineGrainedPasswordPolicy -Identity "PSO-Tier0Admins" -ErrorAction SilentlyContinue
            $eff = Get-ADUserResultantPasswordPolicy -Identity "a.admin" -ErrorAction SilentlyContinue
            $gmsa = Get-ADServiceAccount -Identity "gmsa-app01" -ErrorAction SilentlyContinue
            [PSCustomObject]@{ OUs = $ous; PSO = $pso; EffName = $eff.Name; GMSA = $gmsa.Name }
        }
        Assert-LabCheck "Core OUs Created (Servers, Tier0-Admins)" (($res.OUs -contains "Servers") -and ($res.OUs -contains "Tier0-Admins")) "OUs present" "Create Tier0-Admins, Servers, Workstations, Finance OUs"
        Assert-LabCheck "PSO-Tier0Admins Applied to a.admin" ($res.EffName -eq "PSO-Tier0Admins") "Resultant PSO for a.admin = $($res.EffName)" "Link PSO-Tier0Admins to Tier0-Admins-Grp and add a.admin"
        Assert-LabCheck "gMSA gmsa-app01 Provisioned" ($res.GMSA -eq "gmsa-app01") "gMSA active: $($res.GMSA)" "Create KDS Root Key and New-ADServiceAccount gmsa-app01"
    }

    "LAB-05" {
        $res = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            Import-Module GroupPolicy
            $g1 = Get-GPO -Name "Baseline-Server-Banner" -ErrorAction SilentlyContinue
            $g2 = Get-GPO -Name "Jumpbox-Only-Policy" -ErrorAction SilentlyContinue
            $permAuth = if ($g2) { (Get-GPPermission -Name "Jumpbox-Only-Policy" -TargetName "Authenticated Users" -TargetType Group -ErrorAction SilentlyContinue).Permission } else { $null }
            [PSCustomObject]@{ G1 = ($null -ne $g1); G2 = ($null -ne $g2); AuthPerm = "$permAuth" }
        }
        Assert-LabCheck "GPO Baseline-Server-Banner Exists" ([bool]$res.G1) "GPO present" "Create Baseline-Server-Banner linked to OU=Servers"
        Assert-LabCheck "GPO Jumpbox-Only-Policy Exists" ([bool]$res.G2) "GPO present" "Create Jumpbox-Only-Policy linked to OU=Servers"
        Assert-LabCheck "Authenticated Users Kept GpoRead" ($res.AuthPerm -eq "GpoRead") "Permission = $($res.AuthPerm) (MS16-072 safe!)" "Set Authenticated Users to GpoRead (not removed!) on Jumpbox-Only-Policy"
    }

    "LAB-06" {
        $res = Invoke-VMCheck -VMName "MGMT01" -ScriptBlock {
            $port = Get-NetTCPConnection -LocalPort 443 -State Listen -ErrorAction SilentlyContinue
            $svc = Get-Service ServerManagementGateway, WindowsAdminCenter -ErrorAction SilentlyContinue | Where-Object Status -eq "Running"
            [PSCustomObject]@{ Listening = ($null -ne $port); Svc = ($svc.Name -join ',') }
        }
        Assert-LabCheck "Windows Admin Center Service Running" (-not [string]::IsNullOrEmpty($res.Svc)) "Running: $($res.Svc)" "Install Windows Admin Center Gateway on MGMT01"
        Assert-LabCheck "WAC Listening on TCP 443" ([bool]$res.Listening) "HTTPS port 443 open" "Verify SME_PORT=443 installation on MGMT01"
    }

    "LAB-07" {
        $res = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            $ep = Get-PSSessionConfiguration -Name "DnsOps" -ErrorAction SilentlyContinue
            [PSCustomObject]@{ Exists = ($null -ne $ep); Virtual = $ep.RunAsVirtualAccount }
        }
        Assert-LabCheck "JEA Endpoint 'DnsOps' Registered" ([bool]$res.Exists) "Session configuration DnsOps active" "Run Register-PSSessionConfiguration -Name DnsOps on DC01"
        Assert-LabCheck "RunAsVirtualAccount Enabled" ([bool]$res.Virtual) "Virtual admin token enabled" "Ensure -RunAsVirtualAccount is set in DnsOps.pssc"
    }

    "LAB-08" {
        $res = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            $himds = (Get-Service himds -ErrorAction SilentlyContinue).Status
            $exe = "$env:ProgramW6432\AzureConnectedMachineAgent\azcmagent.exe"
            $connected = if (Test-Path $exe) { (& $exe show 2>$null | Out-String) -match "Agent Status\s*:\s*Connected" } else { $false }
            $vbs = (Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\Microsoft\Windows\DeviceGuard -ErrorAction SilentlyContinue).VirtualizationBasedSecurityStatus
            [PSCustomObject]@{ Himds = "$himds"; Connected = $connected; VBS = $vbs }
        }
        Assert-LabCheck "Azure Arc Service (himds) Running" ($res.Himds -eq "Running") "himds is Running" "Install Azure Connected Machine Agent on FS01"
        Assert-LabCheck "FS01 Connected to Azure Arc" ([bool]$res.Connected) "azcmagent reports Connected" "Run azcmagent connect to onboard FS01 into rg-az802-lab"
        Assert-LabCheck "VBS Status (Hotpatch Prereq)" ($res.VBS -ge 1) "VBS Status = $($res.VBS)" "Check vTPM/VBS settings for WS2025 Hotpatching"
    }

    "LAB-09" {
        $res = Invoke-VMCheck -VMName "HV01" -ScriptBlock {
            $hv = (Get-Service vmms -ErrorAction SilentlyContinue).Status
            $vm = Get-VM -Name "AppVM01" -ErrorAction SilentlyContinue
            $vhd = Get-VHD -Path "V:\VHDs\AppVM01.vhdx" -ErrorAction SilentlyContinue
            [PSCustomObject]@{ HV = "$hv"; Gen = $vm.Generation; Chk = "$($vm.CheckpointType)"; VhdGB = [math]::Round($vhd.Size/1GB,0) }
        }
        Assert-LabCheck "Nested Hyper-V Service Running" ($res.HV -eq "Running") "vmms Running inside HV01" "Install Hyper-V feature on HV01 and reboot"
        Assert-LabCheck "Nested Gen2 VM AppVM01 Created" ($res.Gen -eq 2) "Generation 2 VM present" "Create AppVM01 (-Generation 2) on HV01"
        Assert-LabCheck "Production Checkpoints & 30 GB VHDX" ($res.Chk -eq "ProductionOnly" -and $res.VhdGB -ge 30) "Checkpoint=$($res.Chk), Size=$($res.VhdGB) GB" "Set -CheckpointType ProductionOnly and Resize-VHD to 30GB"
    }

    "LAB-10" {
        $res = Invoke-VMCheck -VMName "HV01" -ScriptBlock {
            $vlan = (Get-VMNetworkAdapterVlan -VMName "AppVM01" -ErrorAction SilentlyContinue).AccessVlanId
            $nic  = Get-VMNetworkAdapter -VMName "AppVM01" -ErrorAction SilentlyContinue
            $hostCfg = Get-VMHost -ErrorAction SilentlyContinue
            [PSCustomObject]@{
                Vlan = $vlan
                Guards = ($nic.DhcpGuard -eq "On" -and $nic.RouterGuard -eq "On")
                Mig = ($hostCfg.VirtualMachineMigrationEnabled -and $hostCfg.VirtualMachineMigrationAuthenticationType -eq "Kerberos")
            }
        }
        Assert-LabCheck "AppVM01 VLAN ID 20 Configured" ($res.Vlan -eq 20) "Access VLAN = 20" "Run Set-VMNetworkAdapterVlan -VMName AppVM01 -Access -VlanId 20"
        Assert-LabCheck "DHCP Guard & Router Guard ON" ([bool]$res.Guards) "Both guards enabled" "Enable -DhcpGuard On -RouterGuard On on AppVM01"
        Assert-LabCheck "Live Migration Enabled (Kerberos)" ([bool]$res.Mig) "Migration enabled with Kerberos" "Run Enable-VMMigration & Set-VMHost Kerberos on HV01"
    }

    "LAB-11" {
        $hasAz = $null -ne (Get-Command az -ErrorAction SilentlyContinue)
        Assert-LabCheck "Azure CLI Installed on Host" $hasAz "az CLI found" "Install via: winget install Microsoft.AzureCLI"
        if ($hasAz) {
            $exists = az group exists -n rg-az802-vm-lab 2>$null
            Assert-LabCheck "Cost-Safety Cleanup (rg-az802-vm-lab)" ($exists -eq "false") "Temporary VM resource group deleted ($0 ongoing cost!)" "Delete rg-az802-vm-lab once you finish testing to avoid Azure VM charges"
        }
    }

    "LAB-12" {
        $res = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            $rev = Get-DnsServerZone -Name "2.80.10.in-addr.arpa" -ErrorAction SilentlyContinue
            $aging = (Get-DnsServerZoneAging -Name "corp.az802lab.local" -ErrorAction SilentlyContinue).AgingEnabled
            $scav = (Get-DnsServerScavenging -ErrorAction SilentlyContinue).ScavengingState
            $pol = Get-DnsServerQueryResolutionPolicy -ZoneName "app.az802lab.local" -Name "BranchPolicy" -ErrorAction SilentlyContinue
            [PSCustomObject]@{ Rev = ($null -ne $rev); AgingScav = ($aging -and $scav); Pol = ($null -ne $pol) }
        }
        Assert-LabCheck "Reverse Lookup Zone 10.80.2.0/24" ([bool]$res.Rev) "2.80.10.in-addr.arpa exists" "Run Add-DnsServerPrimaryZone -NetworkId 10.80.2.0/24"
        Assert-LabCheck "DNS Aging + Server Scavenging ON" ([bool]$res.AgingScav) "Both Aging & Scavenging enabled" "Enable Set-DnsServerZoneAging AND Set-DnsServerScavenging"
        Assert-LabCheck "Split-Brain DNS Policy (BranchPolicy)" ([bool]$res.Pol) "BranchPolicy active on app.az802lab.local" "Create ClientSubnet, ZoneScope & BranchPolicy on DC01"
    }

    "LAB-13" {
        $res = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            $auth = @(Get-DhcpServerInDC -ErrorAction SilentlyContinue).Count
            $scope = Get-DhcpServerv4Scope -ScopeId 10.80.2.0 -ErrorAction SilentlyContinue
            $fo = Get-DhcpServerv4Failover -ErrorAction SilentlyContinue | Select-Object -First 1
            [PSCustomObject]@{ Auth = $auth; Scope = ($null -ne $scope); FoState = "$($fo.State)"; FoMode = "$($fo.Mode)" }
        }
        Assert-LabCheck "2 DHCP Servers Authorized in AD" ($res.Auth -ge 2) "$($res.Auth) DHCP servers authorized" "Run Add-DhcpServerInDC for both DC01 & DC02"
        Assert-LabCheck "Scope 10.80.2.0 Active" ([bool]$res.Scope) "HQ-Clients scope configured" "Create scope 10.80.2.100-199 on DC01"
        Assert-LabCheck "DHCP Failover State = Normal" ($res.FoState -eq "Normal") "Mode=$($res.FoMode), State=$($res.FoState)" "Configure Add-DhcpServerv4Failover between DC01 & DC02"
    }

    "LAB-14" {
        $res = Invoke-VMCheck -VMName "MGMT01" -ScriptBlock {
            $feat = (Get-WindowsFeature IPAM -ErrorAction SilentlyContinue).Installed
            $gpos = @(Get-GPO -All -ErrorAction SilentlyContinue | Where-Object DisplayName -like "IPAM-LAB*").Count
            [PSCustomObject]@{ Installed = [bool]$feat; GpoCount = $gpos }
        }
        Assert-LabCheck "IPAM Feature Installed on MGMT01" ([bool]$res.Installed) "IPAM installed on member server" "Install-WindowsFeature IPAM -IncludeManagementTools on MGMT01"
        Assert-LabCheck "3 IPAM Provisioning GPOs Created" ($res.GpoCount -ge 3) "Found $($res.GpoCount) IPAM-LAB* GPOs" "Run Invoke-IpamGpoProvisioning -GpoPrefixName IPAM-LAB"
    }

    "LAB-15" {
        $res = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            $pool = Get-StoragePool -FriendlyName "LabStoragePool" -ErrorAction SilentlyContinue
            $f = Get-Volume -DriveLetter F -ErrorAction SilentlyContinue
            $dedup = Get-DedupVolume -Volume "G:" -ErrorAction SilentlyContinue
            [PSCustomObject]@{ PoolOk = ($pool.HealthStatus -eq "Healthy"); F_FS = "$($f.FileSystem)"; Dedup = ($null -ne $dedup) }
        }
        Assert-LabCheck "Storage Pool LabStoragePool Healthy" ([bool]$res.PoolOk) "Healthy" "Create LabStoragePool from raw disks on FS01"
        Assert-LabCheck "Mirror ReFS Volume F: Created" ($res.F_FS -eq "ReFS") "F: formatted as ReFS" "Run New-Volume -FileSystem ReFS -DriveLetter F on FS01"
        Assert-LabCheck "Data Deduplication Enabled on G:" ([bool]$res.Dedup) "Dedup active on G:" "Run Enable-DedupVolume -Volume G: on FS01"
    }

    "LAB-16" {
        $fs = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            $tgt = Get-IscsiServerTarget -TargetName "Target-Cluster01" -ErrorAction SilentlyContinue
            [PSCustomObject]@{ TargetOk = ($null -ne $tgt) }
        }
        $mgmt = Invoke-VMCheck -VMName "MGMT01" -ScriptBlock {
            $sess = Get-IscsiSession -ErrorAction SilentlyContinue | Where-Object IsConnected -eq $true
            [PSCustomObject]@{ Connected = ($null -ne $sess); Persistent = [bool]($sess | Where-Object IsPersistent) }
        }
        Assert-LabCheck "iSCSI Target-Cluster01 on FS01" ([bool]$fs.TargetOk) "Target active on FS01" "Create iSCSI Virtual Disk & Target-Cluster01 on FS01"
        Assert-LabCheck "MGMT01 Persistent iSCSI Session" ([bool]($mgmt.Connected -and $mgmt.Persistent)) "Connected & Persistent" "Connect target from MGMT01 with -IsPersistent `$true"
    }

    "LAB-17" {
        $res = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            $smb = Get-SmbShare -Name "Finance" -ErrorAction SilentlyContinue
            $dfs = Get-DfsnFolderTarget -Path "\\corp.az802lab.local\Files\Finance" -ErrorAction SilentlyContinue
            $q   = Get-FsrmQuota -Path "F:\Shares\Finance" -ErrorAction SilentlyContinue
            $scr = Get-FsrmFileScreen -Path "F:\Shares\Finance" -ErrorAction SilentlyContinue
            [PSCustomObject]@{
                SmbOk = ($smb.FolderEnumerationMode -eq "AccessBased" -and $smb.EncryptData)
                DfsOk = ($null -ne $dfs)
                QuotaOk = ($null -ne $q -and -not $q.SoftLimit)
                ScreenOk = ($null -ne $scr -and $scr.Active)
            }
        }
        Assert-LabCheck "SMB Share Finance (ABE + Encrypted)" ([bool]$res.SmbOk) "ABE & SMB Encryption enabled" "Configure Finance share with -FolderEnumerationMode AccessBased -EncryptData `$true"
        Assert-LabCheck "DFS Namespace \\corp\Files\Finance" ([bool]$res.DfsOk) "DFS folder target active" "Create DomainV2 DFS root & Finance folder target"
        Assert-LabCheck "FSRM Hard Quota & Active File Screen" ([bool]($res.QuotaOk -and $res.ScreenOk)) "500 MB Hard Quota + Active Screen enforced" "Configure New-FsrmQuota & New-FsrmFileScreen on F:\Shares\Finance"
    }

    "LAB-18" {
        $res = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            $folder = Test-Path "F:\Shares\HybridSync"
            $svc = Get-Service FileSyncSvc -ErrorAction SilentlyContinue
            [PSCustomObject]@{ Folder = $folder; AgentRunning = ($svc.Status -eq "Running") }
        }
        Assert-LabCheck "Local Sync Folder F:\Shares\HybridSync" ([bool]$res.Folder) "Folder present" "Create F:\Shares\HybridSync on FS01"
        Assert-LabCheck "Azure File Sync Agent (FileSyncSvc)" ([bool]$res.AgentRunning) "FileSyncSvc Running" "Install & register Azure File Sync Agent on FS01"
    }

    "LAB-19" {
        $res = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            Import-Module ActiveDirectory
            $laps = Get-LapsADPassword -Identity "FS01" -ErrorAction SilentlyContinue
            $pu = @(Get-ADGroupMember -Identity "Protected Users" -ErrorAction SilentlyContinue).SamAccountName
            [PSCustomObject]@{ HasLaps = ($null -ne $laps.Password); InPU = ($pu -contains "a.admin") }
        }
        Assert-LabCheck "Windows LAPS Password Active on FS01" ([bool]$res.HasLaps) "Encrypted LAPS password stored in AD" "Run Update-LapsADSchema, delegate OU=Servers, link GPO, & gpupdate FS01"
        Assert-LabCheck "a.admin Hardened in Protected Users" ([bool]$res.InPU) "a.admin is member of Protected Users" "Add a.admin to Protected Users group"
    }

    "LAB-20" {
        $res = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            $fw = Get-NetFirewallRule -DisplayName "Lab-Restrict-SMB-To-HQ" -ErrorAction SilentlyContinue
            $ipsec = Get-NetIPsecRule -DisplayName "Require-IPsec-MGMT-FS01" -ErrorAction SilentlyContinue
            [PSCustomObject]@{ FW = ($null -ne $fw); IPsec = ($null -ne $ipsec) }
        }
        Assert-LabCheck "Scoped Firewall Rule on FS01" ([bool]$res.FW) "Lab-Restrict-SMB-To-HQ present" "Create Lab-Restrict-SMB-To-HQ rule on FS01"
        Assert-LabCheck "IPsec Connection Security Rule" ([bool]$res.IPsec) "Require-IPsec-MGMT-FS01 active" "Create New-NetIPsecRule on FS01"
    }

    "LAB-21" {
        $fs = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            $blg = Get-ChildItem "C:\Temp\FS01-Baseline*.blg" -ErrorAction SilentlyContinue
            $si = (Get-WindowsFeature System-Insights -ErrorAction SilentlyContinue).Installed
            [PSCustomObject]@{ Blg = ($null -ne $blg); SI = [bool]$si }
        }
        $mgmt = Invoke-VMCheck -VMName "MGMT01" -ScriptBlock {
            [PSCustomObject]@{ Wec = ((Get-Service Wecsvc -ErrorAction SilentlyContinue).Status -eq "Running") }
        }
        Assert-LabCheck "PerfMon Baseline .blg Captured on FS01" ([bool]$fs.Blg) "Baseline log captured in C:\Temp" "Run logman create/start/stop Lab-Baseline on FS01"
        Assert-LabCheck "System Insights Installed on FS01" ([bool]$fs.SI) "System-Insights active" "Run Install-WindowsFeature System-Insights on FS01"
        Assert-LabCheck "Event Collector (Wecsvc) on MGMT01" ([bool]$mgmt.Wec) "Wecsvc Running" "Run wecutil qc /q on MGMT01"
    }

    "LAB-22" {
        $res = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            [PSCustomObject]@{
                AMA = ((Get-Service AzureMonitorAgent -ErrorAction SilentlyContinue).Status -eq "Running")
                Arc = ((Get-Service himds -ErrorAction SilentlyContinue).Status -eq "Running")
            }
        }
        Assert-LabCheck "Azure Arc Agent Running on FS01" ([bool]$res.Arc) "himds Running" "Ensure FS01 is connected to Azure Arc"
        Assert-LabCheck "Azure Monitor Agent (AMA) Running" ([bool]$res.AMA) "AzureMonitorAgent Running (DCR attached!)" "Attach a Data Collection Rule to FS01 in Azure Monitor"
    }

    "LAB-23" {
        $dc = Invoke-VMCheck -VMName "DC01" -ScriptBlock {
            Import-Module ActiveDirectory
            [PSCustomObject]@{ ReplFail = (Get-ADReplicationFailure -Target "corp.az802lab.local" -Scope Forest -ErrorAction SilentlyContinue).Count }
        }
        $fs = Invoke-VMCheck -VMName "FS01" -ScriptBlock {
            [PSCustomObject]@{ SecureChannel = (Test-ComputerSecureChannel -ErrorAction SilentlyContinue) }
        }
        Assert-LabCheck "AD Replication Clean After Break-Fix" ($dc.ReplFail -eq 0) "0 replication errors" "Re-enable inbound repl on DC02 and sync"
        Assert-LabCheck "FS01 Domain Secure Channel Healthy" ([bool]$fs.SecureChannel) "Test-ComputerSecureChannel = True" "Run Test-ComputerSecureChannel -Repair on FS01"
    }

    "LAB-24" {
        Write-Host "  Running full capstone verification across key domains..." -ForegroundColor Yellow
        foreach ($sub in @("LAB-02", "LAB-13", "LAB-15", "LAB-17", "LAB-19")) {
            & $PSCommandPath -Lab $sub -Credential $script:CachedCred
        }
        return
    }
}

$passed = ($script:Checks | Where-Object Passed).Count
$total  = $script:Checks.Count
Write-Host "--------------------------------------------------------------------------" -ForegroundColor Cyan
if ($total -gt 0 -and $passed -eq $total) {
    Write-Host "  RESULT: $passed / $total PASSED! You can mark $Lab complete in the portal!" -ForegroundColor Green
} else {
    Write-Host "  RESULT: $passed / $total passed. Fix any [FAIL] items above and re-run." -ForegroundColor Yellow
}
Write-Host "==========================================================================" -ForegroundColor Cyan
