window.AZ802_DATA = window.AZ802_DATA || {};

window.AZ802_DATA.labs = [
  {
    id: "LAB-00",
    domain: "D1",
    title: "Homelab Bootstrap: Host Verification, WinNAT & Differencing Base Images",
    difficulty: "Foundation",
    duration: "45 min",
    vms: ["Windows 11 Host"],
    cost: "$0 Local Only",
    scenario: "Before deploying any Windows Server workloads, prepare your Windows 11 Pro machine (32 GB RAM, D:\\ 930 GB) with an isolated Hyper-V NAT network and Sysprepped Windows Server 2025 parent VHDXs so every future VM deploys in seconds.",
    objectives: [
      "Validate Hyper-V, CPU virtualization, RAM headroom, and D:\\ storage layout",
      "Create isolated AZ802-Internal (10.80.2.0/24) and AZ802-Branch (10.80.3.0/24) Hyper-V vSwitches with WinNAT",
      "Build Sysprepped WS2025-Core-Base.vhdx and WS2025-Desktop-Base.vhdx templates and deploy the 5 lab VMs"
    ],
    steps: [
      "Download Windows Server 2025 Evaluation ISO (180-day free trial) to D:\\AZ802-Lab\\ISO\\WS2025-Eval.iso.",
      "Run `homelab\\00-Check-Host.ps1` in an elevated PowerShell window to verify host prerequisites.",
      "Run `homelab\\01-Setup-LabNetwork.ps1` to create the isolated NAT network without touching your home LAN DHCP.",
      "Build your Sysprepped parent VHDX images with `homelab\\02-Build-BaseImage.ps1`.",
      "Deploy DC01, DC02, FS01, HV01, and MGMT01 using `homelab\\03-Deploy-LabVMs.ps1` and verify '00-Clean-OS' checkpoints."
    ],
    commands: `# Run in Elevated PowerShell on Windows 11 Host (from repo root)
cd .\\homelab
.\\00-Check-Host.ps1
.\\01-Setup-LabNetwork.ps1
.\\02-Build-BaseImage.ps1 -IsoPath "D:\\AZ802-Lab\\ISO\\WS2025-Eval.iso"
.\\03-Deploy-LabVMs.ps1`,
    verify: `Get-VMSwitch AZ802* | Format-Table Name, SwitchType
Get-NetNat | Format-Table Name, InternalIPInterfaceAddressPrefix
Get-VM DC01,DC02,FS01,HV01,MGMT01 | Format-Table Name, State, ProcessorCount, MemoryStartup`,
    resetTip: "Run `.\\04-Manage-Checkpoints.ps1 -Action Revert -CheckpointName '00-Clean-OS'` anytime to wipe lab state cleanly."
  },
  {
    id: "LAB-01",
    domain: "D1",
    title: "Server Core Fundamentals & PowerShell Remoting Bootstrap",
    difficulty: "Foundation",
    duration: "30 min",
    vms: ["DC01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Your hands-on skills are rusty and Server Core has no GUI. Practice configuring hostname, static IPv4, DNS, WinRM, and managing Server Core strictly from PowerShell and sconfig.",
    objectives: [
      "Configure static IP, subnet mask, gateway, and DNS using NetTCPIP cmdlets",
      "Rename computer, configure time zone, and enable PowerShell Remoting",
      "Manage DC01 remotely from MGMT01 using Invoke-Command and Enter-PSSession"
    ],
    steps: [
      "Boot DC01 and MGMT01 via `.\\04-Manage-Checkpoints.ps1 -Profile AD -Action Start`.",
      "Log in to DC01 console (use `sconfig` or launch `powershell`) and assign static IP 10.80.2.10/24, GW 10.80.2.1.",
      "Assign MGMT01 static IP 10.80.2.50/24, GW 10.80.2.1, DNS 10.80.2.10.",
      "Test connectivity and establish a remote PowerShell session from MGMT01 to DC01."
    ],
    commands: `# On DC01 (Server Core)
$ifIndex = (Get-NetAdapter | Select-Object -First 1).ifIndex
New-NetIPAddress -InterfaceIndex $ifIndex -IPAddress 10.80.2.10 -PrefixLength 24 -DefaultGateway 10.80.2.1
Set-DnsClientServerAddress -InterfaceIndex $ifIndex -ServerAddresses 10.80.2.10,1.1.1.1
Set-TimeZone -Id "Eastern Standard Time"
Rename-Computer -NewName "DC01" -Restart

# On MGMT01 (after DC01 reboots)
Test-NetConnection -ComputerName 10.80.2.10 -Port 5985
Set-Item WSMan:\\localhost\\Client\\TrustedHosts -Value "10.80.2.*" -Force
Invoke-Command -ComputerName 10.80.2.10 -Credential Administrator -ScriptBlock { hostname; Get-NetIPAddress -AddressFamily IPv4 }`,
    verify: `Invoke-Command -ComputerName 10.80.2.10 -Credential Administrator -ScriptBlock {
  [PSCustomObject]@{ Host=$env:COMPUTERNAME; IP=(Get-NetIPAddress -AddressFamily IPv4 | Where-Object IPAddress -like '10.*').IPAddress; WinRM=(Get-Service WinRM).Status }
}`,
    resetTip: "Take checkpoint '01-Base-IP' once DC01 and MGMT01 can ping 1.1.1.1 and talk over WinRM."
  },
  {
    id: "LAB-02",
    domain: "D1",
    title: "Deploy AD DS Forest, Replica DC & FSMO Role Management",
    difficulty: "Core Exam",
    duration: "50 min",
    vms: ["DC01", "DC02", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Build the core Active Directory forest `corp.az802lab.local` on DC01, promote DC02 as a fault-tolerant replica Domain Controller, and practice graceful FSMO role transfer.",
    objectives: [
      "Install AD-Domain-Services and promote DC01 as forest root DC + DNS + Global Catalog",
      "Join DC02 and promote it as an additional Domain Controller via PowerShell",
      "Verify AD replication and transfer PDC Emulator & RID Master roles to DC02 and back"
    ],
    commands: `# On DC01
Install-WindowsFeature -Name AD-Domain-Services, DNS -IncludeManagementTools
Install-ADDSForest -DomainName "corp.az802lab.local" -DomainNetbiosName "CORP" -InstallDns:$true -Force

# On DC02 (Static IP 10.80.2.11, DNS pointing to 10.80.2.10)
Install-WindowsFeature -Name AD-Domain-Services, DNS -IncludeManagementTools
$cred = Get-Credential CORP\\Administrator
Install-ADDSDomainController -DomainName "corp.az802lab.local" -Credential $cred -InstallDns:$true -Force

# Transfer PDC Emulator to DC02 and verify
Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole PDCEmulator -Confirm:$false
Get-ADDomain | Select-Object PDCEmulator, RIDMaster, InfrastructureMaster`,
    steps: [
      "Install AD DS and DNS roles on DC01 and promote forest `corp.az802lab.local`.",
      "Verify DC01 reboots cleanly and hosts all 5 FSMO roles + SYSVOL/NETLOGON shares.",
      "Configure DC02 static IP (10.80.2.11, DNS 10.80.2.10) and promote it as a replica DC.",
      "Join MGMT01, FS01, and HV01 to `corp.az802lab.local`.",
      "Transfer PDC Emulator role from DC01 to DC02, verify, then transfer it back to DC01."
    ],
    verify: `Get-ADDomainController -Filter * | Format-Table Name, IPv4Address, Site, IsGlobalCatalog, OperationMasterRoles
repadmin /replsummary
dcdiag /q`,
    resetTip: "Take a golden checkpoint named '01-AD-Ready' across ALL 5 VMs right after joining them to the domain!"
  },
  {
    id: "LAB-03",
    domain: "D1",
    title: "Multi-Site AD DS Topology, Subnets, Site Links & RODC Staging",
    difficulty: "Core Exam",
    duration: "45 min",
    vms: ["DC01", "DC02", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Your company opens a branch office (`10.80.3.0/24`) with low physical security and a metered WAN link. Configure AD Sites, Subnets, Site Links, Replication Schedule, and Password Replication Policies for an RODC.",
    objectives: [
      "Rename Default-First-Site-Name to HQ-Site and create Branch-Site",
      "Map subnets 10.80.2.0/24 and 10.80.3.0/24 to their respective AD sites",
      "Configure Site Link cost and replication interval (15 min) and test RODC Password Replication Policy (PRP)"
    ],
    steps: [
      "Rename Default-First-Site-Name to HQ-Site and create Branch-Site via PowerShell.",
      "Associate 10.80.2.0/24 with HQ-Site and 10.80.3.0/24 with Branch-Site.",
      "Create a custom Site Link 'HQ-to-Branch' with Cost 50 and ReplicationFrequencyInMinutes 15.",
      "Create an 'Allowed-Branch-Users' group and inspect RODC Password Replication Policy & staged RODC account creation."
    ],
    commands: `# Run on DC01 or MGMT01 (with RSAT AD module)
Get-ADReplicationSite -Identity "Default-First-Site-Name" | Rename-ADObject -NewName "HQ-Site"
New-ADReplicationSite -Name "Branch-Site"
New-ADReplicationSubnet -Name "10.80.2.0/24" -Site "HQ-Site"
New-ADReplicationSubnet -Name "10.80.3.0/24" -Site "Branch-Site"
New-ADReplicationSiteLink -Name "HQ-to-Branch" -SitesIncluded "HQ-Site","Branch-Site" -Cost 50 -ReplicationFrequencyInMinutes 15

# Stage an RODC computer account (exam favorite: Add-ADDSReadOnlyDomainControllerAccount)
Add-ADDSReadOnlyDomainControllerAccount -DomainControllerAccountName "RODC01" -DomainName "corp.az802lab.local" -SiteName "Branch-Site" -DelegatedAdministratorAccountName "CORP\\Domain Admins"`,
    verify: `Get-ADReplicationSite | Format-Table Name
Get-ADReplicationSubnet -Filter * | Format-Table Name, Site
Get-ADReplicationSiteLink -Filter * | Format-Table Name, Cost, ReplicationFrequencyInMinutes`,
    resetTip: "Remove the staged RODC account with `Remove-ADComputer -Identity RODC01` when done."
  },
  {
    id: "LAB-04",
    domain: "D1",
    title: "OU Structure, Fine-Grained Password Policies, gMSAs & Server 2025 dMSAs",
    difficulty: "Core Exam",
    duration: "45 min",
    vms: ["DC01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Design a clean tiered OU hierarchy, enforce stricter passwords for IT admins using PSOs without breaking standard users, and eliminate manual service-account password rotation using gMSAs and Windows Server 2025 dMSAs.",
    objectives: [
      "Create structured OUs (Tier0-Admins, Servers, Workstations, Finance, ServiceAccounts) with accidental-deletion protection",
      "Create a Fine-Grained Password Policy (PSO) applied to Tier0-Admins group and verify effective policy",
      "Initialize KDS Root Key and provision a Group Managed Service Account (gMSA) and review dMSA migration workflow"
    ],
    steps: [
      "Create OUs and test users/groups using PowerShell.",
      "Create a PSO 'PSO-Tier0Admins' requiring 16-char passwords and Precedence 10.",
      "Verify `Get-ADUserResultantPasswordPolicy` returns the PSO for an admin user and default policy for standard users.",
      "Create KDS Root Key (lab backdated by 10 hours) and deploy a gMSA tested on FS01/MGMT01."
    ],
    commands: `# Create OU Structure & Security Groups
@("Tier0-Admins","Servers","Workstations","Finance") | ForEach-Object {
  New-ADOrganizationalUnit -Name $_ -Path "DC=corp,DC=az802lab,DC=local" -ProtectedFromAccidentalDeletion $true
}
New-ADGroup -Name "Tier0-Admins-Grp" -GroupScope Global -GroupCategory Security -Path "OU=Tier0-Admins,DC=corp,DC=az802lab,DC=local"
New-ADUser -Name "Alice Admin" -SamAccountName "a.admin" -Path "OU=Tier0-Admins,DC=corp,DC=az802lab,DC=local" -AccountPassword (ConvertTo-SecureString "P@ssw0rd2027!Long" -AsPlainText -Force) -Enabled $true
Add-ADGroupMember -Identity "Tier0-Admins-Grp" -Members "a.admin"

# Fine-Grained Password Policy (PSO)
New-ADFineGrainedPasswordPolicy -Name "PSO-Tier0Admins" -Precedence 10 -MinPasswordLength 16 -ComplexityEnabled $true -LockoutThreshold 5 -LockoutDuration "00:30:00"
Add-ADFineGrainedPasswordPolicySubject -Identity "PSO-Tier0Admins" -Subjects "Tier0-Admins-Grp"

# KDS Root Key & gMSA
Add-KdsRootKey -EffectiveTime ((Get-Date).AddHours(-10))
New-ADServiceAccount -Name "gmsa-app01" -DNSHostName "gmsa-app01.corp.az802lab.local" -PrincipalsAllowedToRetrieveManagedPassword "Domain Computers"`,
    verify: `Get-ADUserResultantPasswordPolicy -Identity "a.admin" | Format-Table Name, MinPasswordLength, Precedence
Get-ADServiceAccount -Identity "gmsa-app01" | Format-Table Name, Enabled, DNSHostName`,
    resetTip: "Keep these OUs! Later labs (LAPS, GPO, FSRM) reuse `OU=Servers` and `OU=Finance`."
  },
  {
    id: "LAB-05",
    domain: "D1",
    title: "Group Policy Engineering: Filtering, WMI, Loopback & Hybrid Identity",
    difficulty: "Core Exam",
    duration: "50 min",
    vms: ["DC01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Configure domain-wide security banners, restrict a GPO strictly to Windows Server 2025 servers via WMI & security filtering, configure Loopback Processing for MGMT01 jumpbox, and trace GPO evaluation.",
    objectives: [
      "Create and link GPOs via PowerShell (`New-GPO`, `New-GPLink`, `Set-GPRegistryValue`)",
      "Apply Security Filtering properly (preserving Authenticated Users Read permission!)",
      "Verify effective GPO application with `gpresult` and review Entra Cloud Sync vs Entra Connect Sync design criteria"
    ],
    steps: [
      "Move MGMT01 and FS01 computer objects into `OU=Servers`.",
      "Create a GPO 'Baseline-Server-Banner' setting an interactive logon notice and link it to `OU=Servers`.",
      "Create a second GPO 'Jumpbox-Lockdown' configured with Security Filtering targeting only MGMT01.",
      "Run `gpupdate /force` and generate an HTML RSoP report on MGMT01 to verify applied vs denied GPOs."
    ],
    commands: `# Run on DC01 or MGMT01 (GPMC RSAT installed)
Get-ADComputer FS01,MGMT01,HV01 | Move-ADObject -TargetPath "OU=Servers,DC=corp,DC=az802lab,DC=local"

New-GPO -Name "Baseline-Server-Banner" | New-GPLink -Target "OU=Servers,DC=corp,DC=az802lab,DC=local" -LinkEnabled Yes
Set-GPRegistryValue -Name "Baseline-Server-Banner" -Key "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System" -ValueName "legalnoticecaption" -Type String -Value "AZ-802 Lab Authorized Access"
Set-GPRegistryValue -Name "Baseline-Server-Banner" -Key "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\System" -ValueName "legalnoticetext" -Type String -Value "Monitored Windows Server 2025 Homelab"

# Security Filtering best practice: remove Apply for Auth Users, keep Read, grant Apply to MGMT01$
New-GPO -Name "Jumpbox-Only-Policy" | New-GPLink -Target "OU=Servers,DC=corp,DC=az802lab,DC=local"
Set-GPPermission -Name "Jumpbox-Only-Policy" -TargetName "Authenticated Users" -TargetType Group -PermissionLevel GpoRead -Replace
Set-GPPermission -Name "Jumpbox-Only-Policy" -TargetName "MGMT01$" -TargetType Computer -PermissionLevel GpoApply`,
    verify: `# On MGMT01
gpupdate /force
gpresult /r /scope computer`,
    resetTip: "Notice why keeping `GpoRead` on Authenticated Users is an infamous real-world & exam gotcha (MS16-072): without computer-context Read permission, the GPO fails to apply!"
  },
  {
    id: "LAB-06",
    domain: "D2",
    title: "Windows Admin Center (WAC) & Remote Hybrid Server Management",
    difficulty: "Core Exam",
    duration: "40 min",
    vms: ["DC01", "FS01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Deploy Windows Admin Center in Gateway mode on MGMT01 so you can centrally manage Server Core nodes (DC01, FS01, HV01), inspect services, certificates, firewall rules, and view the live PowerShell scripts WAC generates.",
    objectives: [
      "Install Windows Admin Center (modernized gateway) on MGMT01",
      "Add DC01 and FS01 as managed servers using Kerberos delegation / domain credentials",
      "Use WAC's 'View PowerShell scripts' button to learn the underlying cmdlets behind every GUI action"
    ],
    steps: [
      "Download Windows Admin Center MSI onto MGMT01 and install on port 443 (self-signed cert for lab).",
      "Open `https://mgmt01.corp.az802lab.local` in Edge on MGMT01.",
      "Add DC01.corp.az802lab.local and FS01.corp.az802lab.local to the WAC connection list.",
      "Inspect Event Viewer, Storage, Services, and Firewall on FS01 through WAC and click the PowerShell script viewer icon."
    ],
    commands: `# Silent install Windows Admin Center on MGMT01 (after downloading MSI to C:\\Temp)
msiexec /i C:\\Temp\\WindowsAdminCenter.msi /qn /L*v C:\\Temp\\wac-install.log SME_PORT=443 SSL_CERTIFICATE_OPTION=generate

# Verify WAC service is listening
Get-Service ServerManagementGateway, WindowsAdminCenter -ErrorAction SilentlyContinue
Test-NetConnection -ComputerName localhost -Port 443`,
    verify: `Get-NetTCPConnection -LocalPort 443 -State Listen | Format-Table LocalAddress, LocalPort, OwningProcess`,
    resetTip: "WAC uses WinRM (5985/5986) under the hood—if a server fails to connect, always test `Test-WSMan <Server>` first."
  },
  {
    id: "LAB-07",
    domain: "D2",
    title: "Just Enough Administration (JEA): Least-Privilege PowerShell Endpoints",
    difficulty: "Core Exam",
    duration: "45 min",
    vms: ["DC01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Junior Helpdesk technicians need to restart the DNS service and inspect DNS zones on DC01, but must NOT be Domain Admins or run arbitrary commands. Implement a JEA constrained endpoint.",
    objectives: [
      "Author a Role Capability file (`.psrc`) allowing only safe DNS & service commands",
      "Author a Session Configuration file (`.pssc`) with `RunAsVirtualAccount = $true`",
      "Register the JEA endpoint and prove an unprivileged user can restart DNS but is blocked from `Stop-Computer` or `Get-ADUser`"
    ],
    steps: [
      "Create an AD group `DNS-Operators` and a standard test user `j.helpdesk` (NOT in Domain Admins).",
      "Create a module folder under `C:\\Program Files\\WindowsPowerShell\\Modules\\LabJEA\\RoleCapabilities` on DC01.",
      "Generate `DnsOps.psrc` and `DnsOps.pssc` and register the session configuration.",
      "Connect from MGMT01 using `Enter-PSSession -ComputerName DC01 -ConfigurationName DnsOps -Credential CORP\\j.helpdesk` and test allowed vs blocked commands."
    ],
    commands: `# On DC01
New-Item -Path "C:\\Program Files\\WindowsPowerShell\\Modules\\LabJEA\\RoleCapabilities" -ItemType Directory -Force
New-ModuleManifest -Path "C:\\Program Files\\WindowsPowerShell\\Modules\\LabJEA\\LabJEA.psd1"

New-PSRoleCapabilityFile -Path "C:\\Program Files\\WindowsPowerShell\\Modules\\LabJEA\\RoleCapabilities\\DnsOps.psrc" \`
  -VisibleCmdlets 'Get-Service', @{ Name = 'Restart-Service'; Parameters = @{ Name = 'Name'; ValidateSet = 'DNS' } }, 'Get-DnsServerZone'

New-PSSessionConfigurationFile -Path "C:\\Temp\\DnsOps.pssc" \`
  -SessionType RestrictedRemoteServer -RunAsVirtualAccount -TranscriptDirectory "C:\\Temp\\JEA-Logs" \`
  -RoleDefinitions @{ 'CORP\\DNS-Operators' = @{ RoleCapabilities = 'DnsOps' } }

Register-PSSessionConfiguration -Name 'DnsOps' -Path "C:\\Temp\\DnsOps.pssc" -Force`,
    verify: `# From MGMT01 as j.helpdesk
Invoke-Command -ComputerName DC01 -ConfigurationName DnsOps -Credential CORP\\j.helpdesk -ScriptBlock { Get-Command }
# Should ONLY list Get-Service, Restart-Service, Get-DnsServerZone, and core JEA proxy commands!`,
    resetTip: "Unregister cleanly anytime with `Unregister-PSSessionConfiguration -Name 'DnsOps' -Force`."
  },
  {
    id: "LAB-08",
    domain: "D2",
    title: "Azure Arc Onboarding, Azure Update Manager & Server 2025 Hotpatching",
    difficulty: "Hybrid Core",
    duration: "55 min",
    vms: ["HV01", "FS01"],
    cost: "Azure Free / ~$0 (Cleanup included)",
    scenario: "Bridge your local Hyper-V homelab to Azure! Onboard FS01 and HV01 to Azure Arc using `azcmagent`, govern them with tags & Azure Policy, and configure Azure Update Manager + Windows Server 2025 Hotpatching.",
    objectives: [
      "Create a dedicated `rg-az802-lab` resource group in Azure",
      "Install the Azure Connected Machine Agent (`azcmagent`) on FS01 and HV01",
      "Run an on-demand Update Assessment in Azure Update Manager and verify Hotpatching prerequisites (VBS)"
    ],
    steps: [
      "In Azure Portal (or Azure CLI), register providers `Microsoft.HybridCompute`, `Microsoft.GuestConfiguration`, and `Microsoft.HybridConnectivity`.",
      "Create resource group `rg-az802-lab` and generate an onboarding script (or use `azcmagent connect` with device login).",
      "On FS01, download and install `AzureConnectedMachineAgent.msi` and run `azcmagent connect`.",
      "In Azure Update Manager, run 'Check for updates', inspect available patches, and verify Hotpatching enrollment options for Windows Server 2025.",
      "Review `homelab\\06-AzureHybrid-Cleanup.ps1` so you know how to disconnect cleanly after Hybrid labs."
    ],
    commands: `# On FS01 (Internet via AZ802-Internal WinNAT)
Invoke-WebRequest -Uri "https://aka.ms/azcmagent-windows" -OutFile "C:\\Temp\\install_windows_azcmagent.ps1"
& C:\\Temp\\install_windows_azcmagent.ps1

# Connect interactively (device code login — no secret left in script!)
& "$env:ProgramW6432\\AzureConnectedMachineAgent\\azcmagent.exe" connect \`
  --resource-group "rg-az802-lab" \`
  --tenant-id "<YOUR_TENANT_ID>" \`
  --location "eastus" \`
  --subscription-id "<YOUR_SUBSCRIPTION_ID>" \`
  --tags "Environment=AZ802Lab,Role=FileServer"

# Check connection & VBS status (required for Server 2025 Hotpatching)
azcmagent show
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\\Microsoft\\Windows\\DeviceGuard | Select-Object VirtualizationBasedSecurityStatus`,
    verify: `azcmagent show | Select-String "Agent Status|Resource Name|Resource Group"
# Expected: Agent Status: Connected`,
    resetTip: "To disconnect without leaving stale Azure resources: `azcmagent disconnect` inside the VM, or run `homelab\\06-AzureHybrid-Cleanup.ps1`."
  },
  {
    id: "LAB-09",
    domain: "D3",
    title: "Nested Hyper-V Host, Generation 2 VMs, VHDX & Checkpoints",
    difficulty: "Core Exam",
    duration: "50 min",
    vms: ["DC01", "HV01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Practice Hyper-V Server administration inside a dedicated Windows Server 2025 Hyper-V host (`HV01`) without risking your Windows 11 laptop's host configuration!",
    objectives: [
      "Install the Hyper-V role inside nested host HV01 (enabled by our host deployment script)",
      "Create a Generation 2 nested VM with Dynamic Memory, Secure Boot, and differencing VHDX",
      "Compare Standard vs Production Checkpoints and online VHDX resize operations"
    ],
    steps: [
      "Verify nested virtualization is exposed to HV01 on the host (`Get-VMProcessor HV01 | fl ExposeVirtualizationExtensions`).",
      "Install Hyper-V role and management tools inside HV01 and reboot.",
      "Initialize HV01's 80 GB data disk as `V:\\` for VM storage and create an Internal vSwitch `Nested-Lab`.",
      "Create a Generation 2 VM `AppVM01`, configure Dynamic Memory (512 MB–1536 MB), resize its VHDX online, and create a Production Checkpoint."
    ],
    commands: `# Inside HV01
Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart

# After reboot, initialize 80 GB VM storage disk as V:
Get-Disk | Where-Object PartitionStyle -eq 'RAW' | Initialize-Disk -PartitionStyle GPT -PassThru | New-Partition -DriveLetter V -UseMaximumSize | Format-Volume -FileSystem ReFS -NewFileSystemLabel "VMStore" -Confirm:$false

# Configure Hyper-V defaults & nested VM
Set-VMHost -VirtualHardDiskPath "V:\\VHDs" -VirtualMachinePath "V:\\VMs"
New-VMSwitch -Name "Nested-Internal" -SwitchType Internal
New-VM -Name "AppVM01" -Generation 2 -MemoryStartupBytes 1GB -NewVHDPath "V:\\VHDs\\AppVM01.vhdx" -NewVHDSizeBytes 20GB -SwitchName "Nested-Internal"
Set-VMMemory -VMName "AppVM01" -DynamicMemoryEnabled $true -MinimumBytes 512MB -MaximumBytes 1536MB
Set-VM -Name "AppVM01" -CheckpointType ProductionOnly
Resize-VHD -Path "V:\\VHDs\\AppVM01.vhdx" -SizeBytes 30GB`,
    verify: `Get-VM -ComputerName HV01 | Format-Table Name, Generation, State, DynamicMemoryEnabled
Get-VHD -Path "V:\\VHDs\\AppVM01.vhdx" | Format-Table Path, VhdFormat, VhdType, Size`,
    resetTip: "Only run DC01 + HV01 + MGMT01 during Hyper-V labs (`-Profile HyperV`) so HV01 has a full 6 GB RAM headroom."
  },
  {
    id: "LAB-10",
    domain: "D3",
    title: "Hyper-V Virtual Networking: VLANs, SET, Live Migration & Clustering Concepts",
    difficulty: "Core Exam",
    duration: "45 min",
    vms: ["DC01", "HV01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Configure enterprise Hyper-V networking on HV01: multi-NIC Switch Embedded Teaming (SET), VLAN trunking/access modes, QoS bandwidth caps, and Live Migration Kerberos delegation settings.",
    objectives: [
      "Attach two synthetic NICs to HV01 and build a Switch Embedded Teaming (SET) vSwitch",
      "Configure VLAN tagging (`Set-VMNetworkAdapterVlan`) and MAC spoofing / DHCP Guard / Router Guard",
      "Enable and configure Live Migration authentication (Kerberos vs CredSSP) and inspect Failover Cluster validation rules"
    ],
    steps: [
      "On Windows 11 host, add a 2nd virtual NIC to HV01 attached to `AZ802-Branch` (so HV01 has multiple NICs to practice SET).",
      "Inside HV01, create a SET switch (`EnableEmbeddedTeaming $true`) and inspect `Get-VMSwitchTeam`.",
      "Configure `AppVM01` with VLAN ID 20, DHCP Guard ON, and Router Guard ON.",
      "Enable Live Migration on HV01 with Kerberos authentication and inspect SMB vs Compression performance options."
    ],
    commands: `# Inside HV01 (assuming Ethernet and Ethernet 2 exist)
# Note: Only bind secondary/lab NICs if testing SET so you don't drop your management IP!
Set-VMNetworkAdapterVlan -VMName "AppVM01" -Access -VlanId 20
Set-VMNetworkAdapter -VMName "AppVM01" -DhcpGuard On -RouterGuard On -MaximumBandwidth 500MB

# Configure Live Migration settings (exam favorite: Kerberos + SMB)
Enable-VMMigration
Set-VMHost -VirtualMachineMigrationAuthenticationType Kerberos -VirtualMachineMigrationPerformanceOption SMB -MaximumVirtualMachineMigrations 2`,
    verify: `Get-VMNetworkAdapterVlan -VMName "AppVM01"
Get-VMNetworkAdapter -VMName "AppVM01" | Select-Object Name, DhcpGuard, RouterGuard
Get-VMHost | Select-Object VirtualMachineMigrationEnabled, VirtualMachineMigrationAuthenticationType, VirtualMachineMigrationPerformanceOption`,
    resetTip: "Remember for AZ-802: SET requires identical NICs (same manufacturer/model) in production and supports RDMA/SR-IOV, unlike legacy LBFO teaming which is deprecated for Hyper-V switches."
  },
  {
    id: "LAB-11",
    domain: "D3",
    title: "Azure Windows Server IaaS VM: Bastion/JIT, Extensions & Disks",
    difficulty: "Hybrid Core",
    duration: "45 min",
    vms: ["MGMT01 (Azure CLI)"],
    cost: "Azure ~$0.15/hr (Cleanup immediately!)",
    scenario: "Deploy a hardened Windows Server 2025 VM in Azure using CLI—no public RDP port 3389 exposed—attach a managed data disk, configure a Custom Script Extension, and cleanly tear down afterward.",
    objectives: [
      "Deploy a Windows Server 2025 Azure VM with no public IP (or NSG blocking 3389)",
      "Attach and initialize a Managed Data Disk and run a PowerShell command via `az vm run-command`",
      "Verify Defender for Cloud JIT VM Access workflow and clean up the VM immediately to preserve Azure budget"
    ],
    steps: [
      "Sign in via `az login` and create resource group `rg-az802-vm-lab` in `eastus`.",
      "Deploy a `Standard_B2s` Windows Server 2025 Datacenter Azure Edition VM with `--public-ip-address \"\"` (no public exposure!).",
      "Attach a 32 GB Standard SSD managed disk and execute a remote PowerShell script using `az vm run-command invoke`.",
      "Delete the resource group immediately upon verification (`az group delete -n rg-az802-vm-lab --yes --no-wait`)."
    ],
    commands: `# Run on MGMT01 or Host with Azure CLI
az group create -n rg-az802-vm-lab -l eastus
az vm create -g rg-az802-vm-lab -n az-ws2025-01 \`
  --image MicrosoftWindowsServer:WindowsServer:2025-datacenter-azure-edition:latest \`
  --size Standard_B2s --admin-username labadmin --public-ip-address ""

az vm disk attach -g rg-az802-vm-lab --vm-name az-ws2025-01 --name data-disk-01 --size-gb 32 --sku StandardSSD_LRS --new

az vm run-command invoke -g rg-az802-vm-lab -n az-ws2025-01 --command-id RunPowerShellScript \`
  --scripts "Get-Disk | Format-Table Number, FriendlyName, Size, PartitionStyle"

# COST SAFETY CLEANUP!
az group delete -n rg-az802-vm-lab --yes --no-wait`,
    verify: `az group exists -n rg-az802-vm-lab
# Wait until cleanup returns 'false' so zero compute charges accrue!`,
    resetTip: "Always run `az group delete` as the final step of Azure VM labs; leaving a B2s VM running 24/7 costs ~$35/mo, while running it for 45 minutes costs ~$0.05!"
  },
  {
    id: "LAB-12",
    domain: "D4",
    title: "Advanced Windows DNS: Zones, Forwarders, Scavenging, DNSSEC & Policies",
    difficulty: "Core Exam",
    duration: "50 min",
    vms: ["DC01", "DC02", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Eliminate stale DNS records, enable cryptographic DNSSEC signing on a partner zone, and build a Split-Brain DNS Policy that returns different IP addresses depending on whether the query comes from HQ (`10.80.2.0/24`) or Branch (`10.80.3.0/24`).",
    objectives: [
      "Configure AD-integrated reverse lookup zone (`2.80.10.in-addr.arpa`) and aging/scavenging",
      "Create conditional forwarders and sign a test zone with DNSSEC",
      "Implement a DNS Client Subnet and Zone Scope Policy for Split-Brain resolution"
    ],
    steps: [
      "Create reverse lookup zone `10.80.2.0/24` replicated forest-wide and enable aging/scavenging on `corp.az802lab.local`.",
      "Create a secondary test zone `app.az802lab.local` and sign it with DNSSEC (`Invoke-DnsServerZoneSign`).",
      "Create a DNS Client Subnet `BranchSubnet` (`10.80.3.0/24`), a Zone Scope `BranchScope`, and a Query Resolution Policy.",
      "Test resolution from HQ vs simulated subnet and verify DNSSEC validation records (`RRSIG`, `DNSKEY`)."
    ],
    commands: `# On DC01
Add-DnsServerPrimaryZone -NetworkId "10.80.2.0/24" -ReplicationScope Forest
Set-DnsServerZoneAging -Name "corp.az802lab.local" -Aging $true -RefreshInterval 7.00:00:00 -NoRefreshInterval 7.00:00:00
Set-DnsServerScavenging -ScavengingState $true -ScavengingInterval 7.00:00:00

# Split-Brain / Geo DNS Policy example
Add-DnsServerPrimaryZone -Name "app.az802lab.local" -ReplicationScope Domain
Add-DnsServerResourceRecordA -ZoneName "app.az802lab.local" -Name "portal" -IPv4Address "10.80.2.80"
Add-DnsServerClientSubnet -Name "BranchSubnet" -IPv4Subnet "10.80.3.0/24"
Add-DnsServerZoneScope -ZoneName "app.az802lab.local" -Name "BranchScope"
Add-DnsServerResourceRecordA -ZoneName "app.az802lab.local" -Name "portal" -IPv4Address "10.80.3.80" -ZoneScope "BranchScope"
Add-DnsServerQueryResolutionPolicy -Name "BranchPolicy" -Action ALLOW -ClientSubnet "eq,BranchSubnet" -ZoneScope "BranchScope,1" -ZoneName "app.az802lab.local"`,
    verify: `Resolve-DnsName portal.app.az802lab.local -Server 10.80.2.10
Get-DnsServerQueryResolutionPolicy -ZoneName "app.az802lab.local" | Format-Table Name, Action, IsEnabled`,
    resetTip: "Remember for AZ-802: Aging must be enabled BOTH on the zone AND scavenging enabled on at least one DNS server (typically one DC to avoid redundant scavenging)."
  },
  {
    id: "LAB-13",
    domain: "D4",
    title: "High-Availability DHCP: Scopes, Policies & Active-Active Failover",
    difficulty: "Core Exam",
    duration: "45 min",
    vms: ["DC01", "DC02", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Deploy enterprise DHCP services across DC01 and DC02 with 50/50 Load-Balanced Failover so client leasing survives a domain controller outage without manual intervention.",
    objectives: [
      "Install and authorize DHCP Server role in Active Directory on DC01 and DC02",
      "Create IPv4 Scope `10.80.2.100–199`, exclusions, reservations, and scope options (GW, DNS, Domain)",
      "Configure Load-Balance DHCP Failover (MCLT, State Switchover, Shared Secret) and verify automatic scope replication"
    ],
    steps: [
      "Install DHCP role on both DC01 and DC02 and authorize both servers in AD DS.",
      "Create the `HQ-Clients` scope on DC01 with an exclusion range `10.80.2.100–10.80.2.110`.",
      "Configure DHCP Failover partnering DC01 with DC02 in 50/50 Load Balance mode.",
      "Verify DC02 automatically receives the scope, options, and failover relationship in 'Normal' state."
    ],
    commands: `# Install & Authorize DHCP on DC01 and DC02
Invoke-Command -ComputerName DC01,DC02 -ScriptBlock {
  Install-WindowsFeature -Name DHCP -IncludeManagementTools
  Set-ItemProperty -Path registry::HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\ServerManager\\Roles\\12 -Name ConfigurationState -Value 2
}
Add-DhcpServerInDC -DnsName "dc01.corp.az802lab.local" -IPAddress 10.80.2.10
Add-DhcpServerInDC -DnsName "dc02.corp.az802lab.local" -IPAddress 10.80.2.11

# Configure Scope & Failover on DC01
Add-DhcpServerv4Scope -ComputerName DC01 -Name "HQ-Clients" -StartRange 10.80.2.100 -EndRange 10.80.2.199 -SubnetMask 255.255.255.0 -State Active
Add-DhcpServerv4ExclusionRange -ComputerName DC01 -ScopeId 10.80.2.0 -StartRange 10.80.2.100 -EndRange 10.80.2.110
Set-DhcpServerv4OptionValue -ComputerName DC01 -ScopeId 10.80.2.0 -Router 10.80.2.1 -DnsServer 10.80.2.10,10.80.2.11 -DnsDomain "corp.az802lab.local"
Add-DhcpServerv4Failover -ComputerName DC01 -Name "DC01-DC02-LB" -PartnerServer DC02.corp.az802lab.local -ScopeId 10.80.2.0 -LoadBalancePercent 50 -MaxClientLeadTime 01:00:00 -SharedSecret "AZ802Failover!"`,
    verify: `Get-DhcpServerInDC
Get-DhcpServerv4Failover -ComputerName DC01 | Format-Table Name, PartnerServer, Mode, State, LoadBalancePercent
Get-DhcpServerv4Scope -ComputerName DC02 | Format-Table ScopeId, Name, State`,
    resetTip: "Key exam distinction: Load Balance (Active/Active) fits same-site subnets; Hot Standby (Active/Passive, default 5% standby reserve) fits hub-and-spoke branch offices."
  },
  {
    id: "LAB-14",
    domain: "D4",
    title: "IPAM Provisioning, RRAS Multi-Subnet Routing & Hybrid DNS Architecture",
    difficulty: "Core Exam",
    duration: "50 min",
    vms: ["DC01", "DC02", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Centralize DNS/DHCP visibility using IPAM on MGMT01 (GPO-based provisioning) and understand how on-premises networks route to branch subnets and resolve Azure Private DNS zones.",
    objectives: [
      "Install IPAM on MGMT01 (remember: never install IPAM on a Domain Controller!)",
      "Provision IPAM with GPO-based method (`Invoke-IpamGpoProvisioning`) and discover DC01/DC02 DNS & DHCP servers",
      "Design hybrid DNS forwarding with Azure Private DNS Resolver (Inbound/Outbound endpoints)"
    ],
    steps: [
      "Install IPAM feature on MGMT01 (member server, NOT a DC).",
      "Run `Invoke-IpamGpoProvisioning` to create the 3 required IPAM GPOs (DNS, DHCP, DC/NPS).",
      "Run server discovery in IPAM, mark DC01 and DC02 as 'Managed', and force GPO update on the DCs.",
      "Review IPAM IP address space tracking and audit logs, plus Azure Private DNS Resolver inbound/outbound flow."
    ],
    commands: `# Run on MGMT01 (Member Server)
Install-WindowsFeature -Name IPAM -IncludeManagementTools

# Configure GPO-based IPAM provisioning
Invoke-IpamGpoProvisioning -Domain "corp.az802lab.local" -GpoPrefixName "IPAM-LAB" -IpamServerFqdn "mgmt01.corp.az802lab.local" -Force

# Trigger Discovery
Add-IpamDiscoveryDomain -Name "corp.az802lab.local" -DiscoverDc $true -DiscoverDns $true -DiscoverDhcp $true
Invoke-IpamServerProvisioning -ProvisioningMethod Automatic -GpoPrefix "IPAM-LAB" -Force`,
    verify: `Get-IpamConfiguration
Get-GPO -All | Where-Object DisplayName -like "IPAM-LAB*" | Format-Table DisplayName, GpoStatus`,
    resetTip: "Exam gotcha: IPAM CANNOT be installed on a Domain Controller, and GPO-based provisioning creates exactly 3 GPOs (`<Prefix>_DHCP`, `<Prefix>_DNS`, `<Prefix>_DC_NPS`)."
  },
  {
    id: "LAB-15",
    domain: "D5",
    title: "Storage Spaces, ReFS/NTFS Volumes & Data Deduplication",
    difficulty: "Core Exam",
    duration: "45 min",
    vms: ["DC01", "FS01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "FS01 has four raw 20 GB virtual disks attached by our deployment script. Pool them with Storage Spaces, create a Two-Way Mirror ReFS volume and an NTFS volume, and benchmark Data Deduplication savings.",
    objectives: [
      "Inspect unallocated physical disks and build a Storage Pool using PowerShell",
      "Create a Mirrored ReFS virtual disk and a Parity/Mirror NTFS virtual disk",
      "Enable Data Deduplication on the NTFS/ReFS volume, generate duplicate files, and verify space savings"
    ],
    steps: [
      "Boot `-Profile Storage` (DC01, FS01, MGMT01).",
      "Inspect the 4 raw disks on FS01 (`Get-PhysicalDisk -CanPool $true`) and pool them into `LabStoragePool`.",
      "Create a 25 GB Two-Way Mirror ReFS volume (`F:`) and a 15 GB NTFS volume (`G:`) with Data Deduplication enabled.",
      "Generate several duplicate 200 MB test files, set `MinimumFileAgeDays 0` (for lab testing), run Optimization, and check savings rate."
    ],
    commands: `# Run on FS01
Install-WindowsFeature -Name FS-Data-Deduplication -IncludeManagementTools

$disks = Get-PhysicalDisk -CanPool $true
New-StoragePool -FriendlyName "LabStoragePool" -StorageSubsystemFriendlyName "Windows Storage*" -PhysicalDisks $disks

New-Volume -StoragePoolFriendlyName "LabStoragePool" -FriendlyName "MirrorReFS" -FileSystem ReFS -DriveLetter F -ResiliencySettingName Mirror -Size 25GB
New-Volume -StoragePoolFriendlyName "LabStoragePool" -FriendlyName "DedupData" -FileSystem NTFS -DriveLetter G -ResiliencySettingName Mirror -Size 15GB

# Enable Dedup & test immediately (MinimumFileAgeDays = 0 for lab!)
Enable-DedupVolume -Volume "G:" -UsageType Default
Set-DedupVolume -Volume "G:" -MinimumFileAgeDays 0

# Create duplicate sample files (5 copies of a 100MB file)
fsutil file createnew G:\\sample1.bin 104857600
2..5 | ForEach-Object { Copy-Item G:\\sample1.bin "G:\\sample$_.bin" }
Start-DedupJob -Volume "G:" -Type Optimization -Wait`,
    verify: `Get-StoragePool LabStoragePool | Format-Table FriendlyName, HealthStatus, Size, AllocatedSize
Get-DedupStatus -Volume "G:" | Format-Table Volume, SavedSpace, SavingsRate, OptimizedFilesCount`,
    resetTip: "Note: Data Deduplication supports both NTFS and ReFS in Windows Server 2025, and remember `MinimumFileAgeDays` defaults to 3 days in production!"
  },
  {
    id: "LAB-16",
    domain: "D5",
    title: "iSCSI Target/Initiator & Storage Replica / S2D Architecture",
    difficulty: "Core Exam",
    duration: "40 min",
    vms: ["DC01", "FS01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Expose block-level shared storage over IP from FS01 using the Windows iSCSI Target Server role and mount it on MGMT01 (a classic prerequisite for shared-disk Failover Clustering).",
    objectives: [
      "Install FS-iSCSITarget-Server on FS01 and create an iSCSI virtual disk",
      "Restrict target access by Initiator IQN (security best practice)",
      "Connect from MGMT01 using Microsoft iSCSI Initiator and format the remote block volume"
    ],
    steps: [
      "Install `FS-iSCSITarget-Server` on FS01.",
      "Capture MGMT01's iSCSI Initiator IQN (`(Get-InitiatorPort).NodeAddress`).",
      "Create an iSCSI Virtual Disk (`F:\\iSCSI\\SharedDisk01.vhdx`) and Target on FS01 mapped to MGMT01's IQN.",
      "Connect the portal from MGMT01, bring the new block disk online, and format it."
    ],
    commands: `# Step 1: On MGMT01, start iSCSI service & get IQN
Set-Service -Name MSiSCSI -StartupType Automatic
Start-Service -Name MSiSCSI
$iqn = (Get-InitiatorPort).NodeAddress
Write-Output "MGMT01 IQN: $iqn"

# Step 2: On FS01, create iSCSI Target & Virtual Disk (replace <MGMT01_IQN>)
Install-WindowsFeature -Name FS-iSCSITarget-Server -IncludeManagementTools
New-Item -Path "F:\\iSCSI" -ItemType Directory -Force
New-IscsiVirtualDisk -Path "F:\\iSCSI\\SharedDisk01.vhdx" -SizeBytes 5GB
New-IscsiServerTarget -TargetName "Target-Cluster01" -InitiatorIds "IQN:<MGMT01_IQN>"
Add-IscsiVirtualDiskTargetMapping -TargetName "Target-Cluster01" -Path "F:\\iSCSI\\SharedDisk01.vhdx"

# Step 3: On MGMT01, connect & mount
New-IscsiTargetPortal -TargetPortalAddress 10.80.2.20
Get-IscsiTarget | Connect-IscsiTarget -IsPersistent $true`,
    verify: `# On MGMT01
Get-IscsiSession | Format-Table TargetNodeAddress, IsPersistent, IsConnected
Get-Disk | Where-Object BusType -eq 'iSCSI' | Format-Table Number, FriendlyName, Size, OperationalStatus`,
    resetTip: "For AZ-802 exam: know Storage Replica prerequisites (GPT disks, identical partition sizes, separate Log & Data volumes, Synchronous = zero data loss <5 ms RTT vs Asynchronous)."
  },
  {
    id: "LAB-17",
    domain: "D5",
    title: "SMB Security, SMB over QUIC, DFS Namespaces/Replication & FSRM",
    difficulty: "Core Exam",
    duration: "55 min",
    vms: ["DC01", "FS01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Build a hardened enterprise file server on FS01 with Access-Based Enumeration, SMB Encryption, a unified DFS Namespace (`\\\\corp.az802lab.local\\Files`), and FSRM quotas/file screens blocking ransomware extensions.",
    objectives: [
      "Create SMB shares with ABE, SMB Encryption, and combined Share + NTFS effective permissions",
      "Deploy a Domain-based DFS Namespace (`\\\\corp.az802lab.local\\Files`) pointing to FS01 shares",
      "Configure FSRM hard storage quotas (500 MB) and File Screens blocking `.exe`, `.mp3`, and `.locked` extensions",
      "Review Windows Server 2025 SMB over QUIC configuration (UDP 443, TLS 1.3 certificate mapping)"
    ],
    steps: [
      "Install `FS-DFS-Namespace`, `FS-DFS-Replication`, and `FS-Resource-Manager` on FS01.",
      "Create `F:\\Shares\\Finance` and `F:\\Shares\\IT`, share them with ABE and SMB Encryption enabled.",
      "Create the domain-based DFS Namespace `\\\\corp.az802lab.local\\Files` and add folder targets.",
      "Apply a 500 MB hard quota and a file screen blocking `*.exe` and `*.locked` on `F:\\Shares\\Finance`, then test from MGMT01."
    ],
    commands: `# On FS01
Install-WindowsFeature -Name FS-DFS-Namespace, FS-DFS-Replication, FS-Resource-Manager -IncludeManagementTools

New-Item -Path "F:\\Shares\\Finance","F:\\Shares\\DFSRoot" -ItemType Directory -Force
New-SmbShare -Name "Finance" -Path "F:\\Shares\\Finance" -FullAccess "CORP\\Domain Admins" -ChangeAccess "CORP\\Authenticated Users" -FolderEnumerationMode AccessBased -EncryptData $true
New-SmbShare -Name "Files" -Path "F:\\Shares\\DFSRoot" -FullAccess "Everyone"

# Domain-based DFS Namespace
New-DfsnRoot -Path "\\\\corp.az802lab.local\\Files" -TargetPath "\\\\fs01.corp.az802lab.local\\Files" -Type DomainV2
New-DfsnFolder -Path "\\\\corp.az802lab.local\\Files\\Finance" -TargetPath "\\\\fs01.corp.az802lab.local\\Finance"

# FSRM Quota & Anti-Ransomware File Screen
New-FsrmQuota -Path "F:\\Shares\\Finance" -Size 500MB -SoftLimit:$false
New-FsrmFileGroup -Name "Blocked-Lab-Files" -IncludePattern @("*.exe","*.locked","*.mp3")
New-FsrmFileScreen -Path "F:\\Shares\\Finance" -IncludeGroup "Blocked-Lab-Files" -Active:$true`,
    verify: `Get-DfsnFolderTarget -Path "\\\\corp.az802lab.local\\Files\\Finance"
Get-FsrmQuota -Path "F:\\Shares\\Finance" | Format-Table Path, Size, Usage, SoftLimit
# On MGMT01: try creating a .locked file in \\\\corp.az802lab.local\\Files\\Finance -> should fail with Access Denied!`,
    resetTip: "Windows Server 2025 note: SMB signing is required by default for outbound connections, and SMB over QUIC (UDP 443) is now available on both Standard and Datacenter editions!"
  },
  {
    id: "LAB-18",
    domain: "D5",
    title: "Hybrid Storage: Azure File Sync, Cloud Tiering & Storage Migration Service",
    difficulty: "Hybrid Core",
    duration: "50 min",
    vms: ["FS01", "MGMT01"],
    cost: "Azure ~$0.10/day (Cleanup included)",
    scenario: "Extend FS01's on-premises file share into Azure Files using Azure File Sync with Cloud Tiering so hot files stay fast locally while cold files tier seamlessly to Azure.",
    objectives: [
      "Provision an Azure Storage Account, Azure File Share, and Storage Sync Service in `rg-az802-lab`",
      "Install the Azure File Sync agent on FS01 and register the server",
      "Create a Sync Group with Cloud Endpoint (Azure File Share) + Server Endpoint (`F:\\Shares\\HybridSync`) with Cloud Tiering enabled"
    ],
    steps: [
      "Create an Azure Storage Account (`staz802lab<rand>`) and Azure File Share (`finance-cloud`) in `rg-az802-lab`.",
      "Create an Azure Storage Sync Service (`sss-az802-lab`) in the same region.",
      "Install the Azure File Sync agent on FS01 and register FS01 with the Storage Sync Service.",
      "Create a Sync Group, add the Cloud Endpoint and Server Endpoint (`F:\\Shares\\HybridSync`, 80% free space policy), drop a file on FS01, and verify it appears in Azure Files within seconds.",
      "Clean up the Sync Group & Storage Account using `homelab\\06-AzureHybrid-Cleanup.ps1` once verified."
    ],
    commands: `# Create Azure resources (from MGMT01 or Host with Azure CLI)
$suffix = Get-Random -Minimum 1000 -Maximum 9999
$sa = "staz802lab$suffix"
az group create -n rg-az802-lab -l eastus
az storage account create -n $sa -g rg-az802-lab -l eastus --sku Standard_LRS
az storage share-rm create --storage-account $sa -g rg-az802-lab -n finance-cloud --quota 10

# On FS01: Create local sync folder & download Azure File Sync Agent
New-Item -Path "F:\\Shares\\HybridSync" -ItemType Directory -Force
"Synced from on-prem Windows Server 2025 Homelab!" | Out-File "F:\\Shares\\HybridSync\\readme.txt"
# Download latest StorageSyncAgent_WS2025.msi from https://aka.ms/afs/agent and register via ServerRegistration.exe`,
    verify: `# On FS01 after registration & Sync Group creation
Import-Module "C:\\Program Files\\Azure\\StorageSyncAgent\\StorageSync.Management.ServerCmdlets.dll"
Get-StorageSyncServer
# Verify readme.txt appears inside Azure Portal -> Storage Account -> File Shares -> finance-cloud`,
    resetTip: "Exam rule: A Sync Group has EXACTLY ONE Cloud Endpoint (Azure File Share) and one or more Server Endpoints. Always unregister server endpoints before deleting the Storage Sync Service."
  },
  {
    id: "LAB-19",
    domain: "D6",
    title: "Native Windows LAPS (AD DS Backed) & AD DS Hardening",
    difficulty: "Core Exam",
    duration: "45 min",
    vms: ["DC01", "FS01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Eliminate shared local Administrator passwords across your servers using native Windows LAPS encrypted inside Active Directory, and harden privileged accounts using Protected Users.",
    objectives: [
      "Extend AD schema with `Update-LapsADSchema` and delegate self-update permissions on `OU=Servers`",
      "Configure Windows LAPS via GPO (backup to AD, password encryption enabled, 16-char length, 30-day age)",
      "Verify encrypted password storage, retrieve password via `Get-LapsADPassword`, and add admin account to Protected Users"
    ],
    steps: [
      "On DC01 (as Schema Admin / Enterprise Admin), run `Update-LapsADSchema`.",
      "Delegate computer self-permission on `OU=Servers` using `Set-LapsADComputerSelfPermission`.",
      "Create and link a GPO 'Security-WindowsLAPS' configuring AD backup + encryption (`msLAPS-EncryptedPassword`).",
      "Run `gpupdate /force` on FS01, verify password rotation, and add `a.admin` to the built-in `Protected Users` group."
    ],
    commands: `# Run on DC01
Update-LapsADSchema
Set-LapsADComputerSelfPermission -Identity "OU=Servers,DC=corp,DC=az802lab,DC=local"
Set-LapsADReadPasswordPermission -Identity "OU=Servers,DC=corp,DC=az802lab,DC=local" -AllowedPrincipals "CORP\\Tier0-Admins-Grp"

# Configure LAPS policy via GPO registry keys (BackupDirectory=1 means Active Directory)
New-GPO -Name "Security-WindowsLAPS" | New-GPLink -Target "OU=Servers,DC=corp,DC=az802lab,DC=local"
Set-GPRegistryValue -Name "Security-WindowsLAPS" -Key "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\LAPS" -ValueName "BackupDirectory" -Type DWord -Value 1
Set-GPRegistryValue -Name "Security-WindowsLAPS" -Key "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\LAPS" -ValueName "PasswordComplexity" -Type DWord -Value 4
Set-GPRegistryValue -Name "Security-WindowsLAPS" -Key "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\LAPS" -ValueName "PasswordLength" -Type DWord -Value 16
Set-GPRegistryValue -Name "Security-WindowsLAPS" -Key "HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Policies\\LAPS" -ValueName "ADPasswordEncryptionEnabled" -Type DWord -Value 1

# Harden Tier0 admin with Protected Users (disables NTLM, DES/RC4, delegation, cached creds!)
Add-ADGroupMember -Identity "Protected Users" -Members "a.admin"`,
    verify: `# Trigger policy on FS01, then verify from DC01
Invoke-Command -ComputerName FS01 -ScriptBlock { gpupdate /force; Invoke-LapsPolicyProcessing }
Get-LapsADPassword -Identity "FS01" -AsPlainText | Format-List ComputerName, Account, Password, ExpirationTimestamp`,
    resetTip: "Remember for AZ-802: `msLAPS-EncryptedPassword` requires Domain Functional Level 2016+ and Windows Server 2025 native LAPS supports both AD DS and Microsoft Entra ID!"
  },
  {
    id: "LAB-20",
    domain: "D6",
    title: "OSConfig Security Baselines, Windows Firewall / IPsec & Defender for Servers",
    difficulty: "Core Exam",
    duration: "50 min",
    vms: ["DC01", "FS01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Harden FS01 against lateral movement using Windows Server 2025's built-in OSConfig security baselines, Windows Defender Firewall connection security rules (IPsec), Exploit Protection, and Credential Guard verification.",
    objectives: [
      "Audit and apply official Windows Server 2025 Member Server baselines using `Microsoft.OSConfig`",
      "Configure inbound Windows Firewall rules and an IPsec Connection Security Rule between MGMT01 and FS01",
      "Inspect Exploit Protection (`Get-ProcessMitigation`) and Credential Guard / VBS status"
    ],
    steps: [
      "Install or import the `Microsoft.OSConfig` PowerShell module on FS01.",
      "Inspect baseline drift against `SecurityBaseline/WS2025/MemberServer`.",
      "Create a scoped Windows Firewall rule restricting WinRM on FS01 strictly to MGMT01 (`10.80.2.50`).",
      "Configure a Computer-to-Computer IPsec Connection Security Rule (Request Inbound / Request Outbound) using Kerberos V5 between MGMT01 and FS01."
    ],
    commands: `# On FS01: Check Exploit Protection & VBS/Credential Guard
Get-ProcessMitigation -System
Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\\Microsoft\\Windows\\DeviceGuard | Select-Object SecurityServicesRunning, VirtualizationBasedSecurityStatus

# Scoped Firewall Rule
New-NetFirewallRule -DisplayName "Lab-Restrict-SMB-To-HQ" -Direction Inbound -Protocol TCP -LocalPort 445 -RemoteAddress 10.80.2.0/24 -Action Allow

# IPsec Connection Security Rule (Kerberos computer auth between MGMT01 & FS01)
$authProposal = New-NetIPsecAuthProposal -Machine -Kerberos
$phase1 = New-NetIPsecPhase1AuthSet -DisplayName "Lab-Kerb-Auth" -Proposal $authProposal
New-NetIPsecRule -DisplayName "Require-IPsec-MGMT-FS01" -LocalAddress 10.80.2.20 -RemoteAddress 10.80.2.50 -InboundSecurity Request -OutboundSecurity Request -Phase1AuthSet $phase1.InstanceID`,
    verify: `Get-NetIPsecRule -DisplayName "Require-IPsec-MGMT-FS01" | Format-Table DisplayName, Enabled, InboundSecurity, OutboundSecurity
Get-NetFirewallProfile | Format-Table Name, Enabled, DefaultInboundAction, DefaultOutboundAction`,
    resetTip: "Review Microsoft Defender for Cloud Plan 1 vs Plan 2 for AZ-802: Plan 2 adds JIT VM access, File Integrity Monitoring, Adaptive Application Controls, and 500 MB/day free Log Analytics ingestion."
  },
  {
    id: "LAB-21",
    domain: "D7",
    title: "Performance Baselines (PerfMon), System Insights & Windows Event Collector (WEC)",
    difficulty: "Core Exam",
    duration: "50 min",
    vms: ["DC01", "FS01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Build proactive server observability on-premises: create automated PerfMon Data Collector Sets, enable System Insights forecasting on FS01, and centralize Security/System logs onto MGMT01 via Source-Initiated Event Forwarding.",
    objectives: [
      "Create and start a Performance Monitor Data Collector Set via `logman`",
      "Install System Insights on FS01 and query predictive CPU/Storage capacity capabilities",
      "Configure Windows Event Collector (WEC) on MGMT01 and forward events from FS01 via GPO / WinRM"
    ],
    steps: [
      "On FS01, create a Data Collector Set `Lab-Baseline` capturing CPU, Memory, Disk Latency, and Network counters every 5 seconds.",
      "Install `System-Insights` on FS01 and inspect built-in forecasting models (`Get-InsightsCapability`).",
      "On MGMT01, run `wecutil qc /q` to initialize the Event Collector service.",
      "Configure a Source-Initiated Subscription collecting critical/error System & Security events from `Domain Computers`."
    ],
    commands: `# On FS01: Create PerfMon Data Collector Set via CLI (logman)
logman create counter Lab-Baseline -f bin -si 00:00:05 -o C:\\Temp\\FS01-Baseline.blg \`
  -c "\\Processor(_Total)\\% Processor Time" "\\Memory\\Available MBytes" "\\LogicalDisk(C:)\\Avg. Disk sec/Read" "\\LogicalDisk(C:)\\Avg. Disk sec/Write"
logman start Lab-Baseline
Start-Sleep -Seconds 15
logman stop Lab-Baseline

# Install System Insights on FS01
Install-WindowsFeature -Name System-Insights -IncludeManagementTools
Get-InsightsCapability | Format-Table Name, State

# On MGMT01: Enable Windows Event Collector
wecutil qc /q
Get-Service Wecsvc | Format-Table Name, Status, StartType`,
    verify: `Get-ChildItem C:\\Temp\\FS01-Baseline*.blg
Get-InsightsCapability -Name "CPU capacity forecasting"
wecutil es`,
    resetTip: "Exam distinction: Source-Initiated subscriptions scale to thousands of servers via GPO (`SubscriptionManager`), whereas Collector-Initiated requires manually listing every source computer."
  },
  {
    id: "LAB-22",
    domain: "D7",
    title: "Azure Monitor Agent (AMA), Data Collection Rules (DCR) & KQL Queries",
    difficulty: "Hybrid Core",
    duration: "50 min",
    vms: ["FS01", "HV01"],
    cost: "Azure Free Tier (<5 GB/mo)",
    scenario: "Extend monitoring to the cloud! Create a Log Analytics Workspace, attach a Data Collection Rule (DCR) to your Azure Arc-enabled servers to deploy Azure Monitor Agent (AMA), and write KQL queries to spot failing logins and disk bottlenecks.",
    objectives: [
      "Create a Log Analytics Workspace `law-az802-lab` in `rg-az802-lab`",
      "Create a Data Collection Rule (DCR) collecting Windows System/Security Events & Perf counters and associate it with Arc server FS01",
      "Run KQL queries (`Heartbeat`, `Event`, `Perf`) to analyze server health"
    ],
    steps: [
      "Ensure FS01 is connected to Azure Arc (from LAB-08).",
      "Create a Log Analytics Workspace in `rg-az802-lab` (Pay-As-You-Go; ingesting a few MB in a lab costs pennies).",
      "In Azure Monitor -> Data Collection Rules, create `dcr-az802-win` targeting FS01 with Windows Event Logs (System Error/Warning) + Performance Counters.",
      "Wait 5 minutes for AMA extension to install automatically on FS01, then run KQL queries in Log Analytics Logs blade."
    ],
    commands: `# Create Log Analytics Workspace via Azure CLI
az monitor log-analytics workspace create -g rg-az802-lab -n law-az802-lab -l eastus

# Sample KQL Queries to run in Azure Monitor -> Logs:
# 1) Check agent heartbeats
# Heartbeat | summarize LastHeartbeat = max(TimeGenerated) by Computer, Category, Version

# 2) Top Windows Error Events in last 24h
# Event | where TimeGenerated > ago(24h) and EventLevelName in ("Error","Critical") | summarize Count=count() by Computer, Source, EventID | sort by Count desc

# 3) Disk Free Space alert check
# Perf | where ObjectName == "LogicalDisk" and CounterName == "% Free Space" | summarize MinFreePct=min(CounterValue) by Computer, InstanceName`,
    verify: `# On FS01, confirm Azure Monitor Agent (AMA) extension & service are running
Get-Service AzureMonitorAgent | Format-Table Name, Status, StartType
azcmagent show | Select-String "Agent Status"`,
    resetTip: "Remember: Legacy MMA/Log Analytics Agent is retired — AZ-802 strictly tests Azure Monitor Agent (AMA) + Data Collection Rules (DCR)!"
  },
  {
    id: "LAB-23",
    domain: "D7",
    title: "Break-Fix Troubleshooting Drill: AD, DNS, GPO & SMB Failures",
    difficulty: "Exam Sim",
    duration: "60 min",
    vms: ["DC01", "DC02", "FS01", "MGMT01"],
    cost: "$0 Local Only",
    scenario: "Nothing builds exam muscle memory faster than breaking your lab on purpose and diagnosing it with command-line tools! Simulate 4 classic AZ-802 outage tickets and fix each systematically.",
    objectives: [
      "Ticket 1: Diagnose a broken DNS client setting on FS01 causing domain trust/auth failures",
      "Ticket 2: Diagnose a paused/blocked AD replication link between DC01 and DC02 using `repadmin`",
      "Ticket 3: Diagnose a GPO that stopped applying due to missing Authenticated Users Read permission",
      "Ticket 4: Diagnose an 'Access Denied' SMB share issue caused by conflicting Share vs NTFS permissions"
    ],
    steps: [
      "First, take a checkpoint named 'Pre-BreakFix' across DC01, DC02, FS01, MGMT01.",
      "Inject Fault 1: Change DC02's outbound replication flag (`repadmin /options DC02 +DISABLE_OUTBOUND_REPL`) and observe `repadmin /replsummary` error.",
      "Inject Fault 2: Remove `Authenticated Users` Read permission on `Baseline-Server-Banner` GPO and trace why `gpresult` drops it.",
      "Inject Fault 3: Set Share Permission = Read while NTFS = Modify on a test share, verify effective permission is Read (most restrictive wins!).",
      "Fix all faults using CLI, verify clean `dcdiag` & `repadmin`, then revert checkpoint if desired."
    ],
    commands: `# Inject Fault 1 (on DC01) -> Disable inbound replication on DC02
repadmin /options DC02 +DISABLE_INBOUND_REPL
repadmin /syncall DC02 /AdeP   # Observe failure!
# Diagnose & Fix:
repadmin /showrepl DC02
repadmin /options DC02 -DISABLE_INBOUND_REPL
repadmin /syncall DC02 /AdeP

# Check Secure Channel & Domain Trust on FS01
Test-ComputerSecureChannel -Verbose
# Repair if broken: Test-ComputerSecureChannel -Repair -Credential CORP\\Administrator

# Inspect Effective Share vs NTFS Access
Get-SmbShareAccess -Name "Finance"
(Get-Acl "F:\\Shares\\Finance").Access | Format-Table IdentityReference, FileSystemRights, AccessControlType`,
    verify: `repadmin /replsummary
dcdiag /test:Replications /test:DNS /s:DC01
Test-ComputerSecureChannel -Verbose`,
    resetTip: "Revert cleanly with `.\\04-Manage-Checkpoints.ps1 -Action Revert -CheckpointName 'Pre-BreakFix'`."
  },
  {
    id: "LAB-24",
    domain: "D7",
    title: "AZ-802 End-to-End Hybrid Capstone: Build, Secure, Monitor & Validate",
    difficulty: "Capstone",
    duration: "90 min",
    vms: ["DC01", "DC02", "FS01", "HV01", "MGMT01"],
    cost: "Azure Free / <$0.50 (Cleanup included)",
    scenario: "Final dress rehearsal before March 2027! Run all 5 VMs together (~14 GB RAM), verify end-to-end health across all 7 AZ-802 domains using our automated validator script, and safely tear down Azure hybrid test resources.",
    objectives: [
      "Validate AD DS health (2 DCs, healthy replication, DNS, DHCP Failover, Windows LAPS)",
      "Validate File Services (Storage Spaces mirror, Dedup, DFS Namespace, FSRM quota, ABE/Encrypted SMB)",
      "Validate Hybrid Operations (WAC, JEA, Azure Arc, Update Manager, Azure Monitor DCR)",
      "Execute `homelab\\05-Validate-Lab.ps1` and achieve 100% green checks across all domains"
    ],
    steps: [
      "Start all 5 VMs using `.\\04-Manage-Checkpoints.ps1 -Profile Full -Action Start` and confirm host RAM usage stays comfortable.",
      "Run `homelab\\05-Validate-Lab.ps1` from MGMT01 (or host) to audit AD DS, DNS, DHCP, Storage, DFS, FSRM, LAPS, Hyper-V, and Arc.",
      "Resolve any yellow/red findings until every domain check passes.",
      "Run `homelab\\06-AzureHybrid-Cleanup.ps1` to delete `rg-az802-lab` and guarantee $0 ongoing cloud spend."
    ],
    commands: `# Start full lab & run automated multi-domain validator (from repo root)
cd .\\homelab
.\\04-Manage-Checkpoints.ps1 -Profile Full -Action Start
.\\05-Validate-Lab.ps1 -DomainController DC01 -FileServer FS01 -HyperVHost HV01

# When finished with all hybrid labs, run Azure cost-safety cleanup:
.\\06-AzureHybrid-Cleanup.ps1 -ResourceGroupName "rg-az802-lab"`,
    verify: `# Target output from 05-Validate-Lab.ps1:
# [PASS] AD DS & FSMO | [PASS] AD Replication | [PASS] DNS & DHCP Failover
# [PASS] Storage Spaces & Dedup | [PASS] DFS & FSRM | [PASS] Windows LAPS
# [PASS] Nested Hyper-V | [PASS] Azure Arc Connected`,
    resetTip: "After passing the Capstone, switch into Timed Practice Exam Mode and target 820+ / 1000!"
  }
];
