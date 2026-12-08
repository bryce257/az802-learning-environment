window.AZ802_DATA = window.AZ802_DATA || {};

window.AZ802_DATA.examMeta = {
  code: "AZ-802",
  title: "Administering Windows Server",
  credential: "Microsoft Certified: Windows Server Administrator Associate",
  replaces: "Consolidates retired exams AZ-800 & AZ-801 (retired Sept 30, 2026)",
  passingScore: 700,
  maxScore: 1000,
  durationMinutes: 120,
  defaultTargetDate: "2027-03-15",
  learnUrl: "https://learn.microsoft.com/en-us/credentials/certifications/exams/az-802/",
  studyGuideUrl: "https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-802"
};

window.AZ802_DATA.domains = [
  {
    id: "D1",
    code: "Domain 1",
    name: "Deploy and manage AD DS",
    weight: "20–25%",
    weightMid: 22.5,
    color: "#38bdf8",
    focus: "AD DS domain controllers, FSMO roles, RODCs, sites & replication, trusts, GPOs, hybrid identity (Entra Connect / Cloud Sync), gMSA & dMSA.",
    subSkills: [
      "Deploy & manage AD DS domain controllers (Core, Server Manager, PowerShell, IFM, RODC)",
      "Manage FSMO roles (transfer vs seize), Global Catalog, and metadata cleanup",
      "Configure multi-site, multi-domain, and multi-forest topology (sites, subnets, site links, trusts)",
      "Manage users, groups, OUs, delegation, Fine-Grained Password Policies (PSOs), gMSAs & Windows Server 2025 dMSAs",
      "Design and troubleshoot Group Policy Objects (LSDOU, WMI/security filtering, loopback, GPP)",
      "Implement hybrid identity with Microsoft Entra Connect Sync & Entra Cloud Sync"
    ]
  },
  {
    id: "D2",
    code: "Domain 2",
    name: "Manage Windows Server in a hybrid environment",
    weight: "10–15%",
    weightMid: 12.5,
    color: "#818cf8",
    focus: "Windows Admin Center, PowerShell Remoting & JEA, Azure Arc-enabled servers, Azure Update Manager, Windows Server 2025 Hotpatching.",
    subSkills: [
      "Administer Server Core & Desktop Experience remotely via Windows Admin Center (WAC) and PowerShell Remoting",
      "Implement Just Enough Administration (JEA) role capabilities and session configurations",
      "Onboard on-premises & multi-cloud servers to Azure Arc using azcmagent and service principals",
      "Manage Arc VM extensions, Azure Policy Guest Configuration, and RBAC governance",
      "Orchestrate OS patching with Azure Update Manager and Windows Server 2025 Hotpatching via Azure Arc"
    ]
  },
  {
    id: "D3",
    code: "Domain 3",
    name: "Manage virtual machines",
    weight: "10–15%",
    weightMid: 12.5,
    color: "#c084fc",
    focus: "Hyper-V hosts & VMs, VHDX & differencing disks, checkpoints, nested virtualization, vSwitches/SET, Failover Clustering & Live Migration, Azure Windows VMs.",
    subSkills: [
      "Configure Hyper-V hosts, Generation 2 VMs, Dynamic Memory, and nested virtualization",
      "Manage VHDX storage (fixed, dynamic, differencing, resize, checkpoints: standard vs production)",
      "Configure Hyper-V virtual switches (External, Internal, Private), VLAN tagging, and Switch Embedded Teaming (SET)",
      "Configure Live Migration, Storage Migration, Hyper-V Replica, and Failover Clustering",
      "Deploy & manage Azure IaaS Windows Server VMs (NSGs, Azure Bastion, JIT VM access, extensions)"
    ]
  },
  {
    id: "D4",
    code: "Domain 4",
    name: "Implement & manage on-prem & hybrid networking",
    weight: "10–15%",
    weightMid: 12.5,
    color: "#2dd4bf",
    focus: "DNS zones, forwarders, DNSSEC, DNS Policies, DHCP scopes & failover, IPAM, routing/VPN, hybrid DNS resolution with Azure Private DNS Resolver.",
    subSkills: [
      "Deploy and manage AD-integrated DNS zones, stub zones, conditional forwarders, and scavenging",
      "Configure DNS Policies (split-brain, geo-location), Response Rate Limiting, and DNSSEC",
      "Implement DHCP scopes, reservations, policies, and DHCP Failover (Load Balance vs Hot Standby)",
      "Deploy and administer IP Address Management (IPAM) for multi-server DNS/DHCP governance",
      "Configure hybrid name resolution (Azure Private DNS Resolver) and site-to-site / point-to-site VPN routing"
    ]
  },
  {
    id: "D5",
    code: "Domain 5",
    name: "Manage storage and file services",
    weight: "15–20%",
    weightMid: 17.5,
    color: "#34d399",
    focus: "Storage Spaces & S2D, ReFS, Data Deduplication, iSCSI, Storage Replica, SMB/NFS shares, SMB over QUIC, DFS-N/DFS-R, FSRM, Azure File Sync & Storage Migration Service.",
    subSkills: [
      "Configure disks, GPT volumes, ReFS/NTFS, Storage Spaces pools/tiers, and Storage Spaces Direct (S2D)",
      "Implement Data Deduplication, iSCSI Target/Initiator, and Storage Replica (sync vs async)",
      "Configure SMB/NFS file shares, NTFS vs Share effective permissions, Access-Based Enumeration, and SMB over QUIC",
      "Implement DFS Namespaces (DFS-N), DFS Replication (DFS-R), and File Server Resource Manager (FSRM quotas & screens)",
      "Implement Azure File Sync (cloud tiering, sync groups) and Storage Migration Service (SMS)"
    ]
  },
  {
    id: "D6",
    code: "Domain 6",
    name: "Secure Windows Server infrastructure",
    weight: "10–15%",
    weightMid: 12.5,
    color: "#fbbf24",
    focus: "Windows LAPS, Credential Guard, Application Control, Exploit Protection, OSConfig & Security Baselines, Windows Firewall/IPsec, Defender for Servers & Defender for Identity.",
    subSkills: [
      "Harden OS with Exploit Protection, Application Control for Business (WDAC), Credential Guard, and BitLocker",
      "Apply Windows Server security baselines via OSConfig and Security Compliance Toolkit (Policy Analyzer / LGPO)",
      "Deploy Windows LAPS (AD DS and Entra ID backed) for automated local administrator password rotation",
      "Configure Windows Defender Firewall rules and IPsec connection security rules",
      "Secure AD DS (Protected Users, Tiered Admin / PAWs, gMSA/dMSA, Kerberos armoring) and Microsoft Defender for Cloud / Identity"
    ]
  },
  {
    id: "D7",
    code: "Domain 7",
    name: "Monitor and troubleshoot Windows Server environments",
    weight: "15–20%",
    weightMid: 17.5,
    color: "#f87171",
    focus: "Performance Monitor, Resource Monitor, System Insights, Event Logs & WEC, Azure Monitor / AMA / VM Insights, troubleshooting AD, GPO, DNS/DHCP, Hyper-V, Storage & Updates.",
    subSkills: [
      "Monitor server baselines with Performance Monitor (Data Collector Sets), Resource Monitor, and System Insights",
      "Centralize logs with Event Viewer custom views and Windows Event Forwarding / Collector (WEC)",
      "Implement Azure Monitor Agent (AMA), Data Collection Rules (DCR), VM Insights, and KQL log queries",
      "Troubleshoot AD DS replication (repadmin/dcdiag), FSMO, SYSVOL/DFSR, and GPO processing (gpresult)",
      "Troubleshoot DNS/DHCP failures, Hyper-V VM startup/network errors, storage degradation, and update failures"
    ]
  }
];

window.AZ802_DATA.hostSpecs = {
  os: "Windows 11 Pro (26H2, Build 26300)",
  cpu: "Intel Core i5-8500T @ 2.10 GHz (6 Cores / 6 Threads)",
  ramTotalGb: 32,
  ramRecommendedForLabGb: 16,
  labDrive: "D:\\",
  labDriveFreeGb: 930,
  hyperVStatus: "Installed & Ready",
  labRoot: "D:\\AZ802-Lab",
  domainName: "corp.az802lab.local",
  netbiosName: "CORP",
  subnets: [
    { name: "AZ802-Internal (HQ + NAT)", switchName: "AZ802-Internal", cidr: "10.80.2.0/24", gateway: "10.80.2.1", purpose: "Primary HQ subnet with WinNAT internet access for Windows Updates & Azure Arc" },
    { name: "AZ802-Branch (Site B)", switchName: "AZ802-Branch", cidr: "10.80.3.0/24", gateway: "10.80.3.1", purpose: "Isolated branch subnet for AD Sites/Subnets, RRAS routing, and DHCP Relay labs" }
  ],
  vms: [
    {
      name: "DC01",
      os: "Windows Server 2025 Core",
      ip: "10.80.2.10",
      vcpu: 2,
      ramStartupGb: 2,
      ramMaxGb: 3,
      disk: "Diff VHDX (60 GB max)",
      roles: "Primary DC (FSMO), AD-Integrated DNS, DHCP Primary, Windows LAPS",
      profiles: ["AD", "Net", "Storage", "HyperV", "Security", "Monitor", "Hybrid", "Full"]
    },
    {
      name: "DC02",
      os: "Windows Server 2025 Core",
      ip: "10.80.2.11",
      vcpu: 2,
      ramStartupGb: 2,
      ramMaxGb: 3,
      disk: "Diff VHDX (60 GB max)",
      roles: "Secondary DC / RODC Lab, DNS Secondary, DHCP Failover Partner, Entra Cloud Sync",
      profiles: ["AD", "Net", "Security", "Full"]
    },
    {
      name: "FS01",
      os: "Windows Server 2025 Core",
      ip: "10.80.2.20",
      vcpu: 2,
      ramStartupGb: 2,
      ramMaxGb: 3,
      disk: "Diff OS + 4x 20 GB Data VHDXs",
      roles: "Storage Spaces, Dedup, iSCSI, SMB/NFS, DFS-N/R, FSRM, SMB over QUIC, Azure File Sync",
      profiles: ["Storage", "Hybrid", "Monitor", "Full"]
    },
    {
      name: "HV01",
      os: "Windows Server 2025 Core",
      ip: "10.80.2.30",
      vcpu: 4,
      ramStartupGb: 4,
      ramMaxGb: 6,
      disk: "Diff OS + 80 GB VM-Store VHDX",
      roles: "Nested Hyper-V Host, vSwitches/SET, Gen2 VMs, Azure Arc & Hotpatching Target",
      profiles: ["HyperV", "Hybrid", "Full"]
    },
    {
      name: "MGMT01",
      os: "Windows Server 2025 Desktop",
      ip: "10.80.2.50",
      vcpu: 2,
      ramStartupGb: 3,
      ramMaxGb: 4,
      disk: "Diff VHDX (80 GB max)",
      roles: "Admin Jumpbox / PAW: Windows Admin Center, RSAT, GPMC, PerfMon, WEC, Azure CLI",
      profiles: ["AD", "Net", "Storage", "HyperV", "Security", "Monitor", "Hybrid", "Full"]
    }
  ]
};

window.AZ802_DATA.roadmap = [
  {
    week: 1,
    dates: "Dec 8 – Dec 14, 2026",
    phase: "Foundation & Homelab Bring-Up",
    domainIds: ["D1"],
    hours: "8–10 hrs",
    labs: ["LAB-00", "LAB-01"],
    goals: [
      "Download Windows Server 2025 Evaluation ISO (180-day free) and install PowerShell 7 + Azure CLI",
      "Run homelab scripts 00 through 03 to build Sysprepped Core/Desktop parent VHDXs and deploy the 5 VMs on D:\\AZ802-Lab",
      "Take clean '00-Clean-OS' checkpoints and refresh PowerShell Remoting, WinRM, and Server Core basics"
    ]
  },
  {
    week: 2,
    dates: "Dec 15 – Dec 21, 2026",
    phase: "Core AD DS & Domain Controllers",
    domainIds: ["D1"],
    hours: "8–10 hrs",
    labs: ["LAB-02", "LAB-03"],
    goals: [
      "Promote DC01 (new forest corp.az802lab.local) and DC02 (replica DC) purely via PowerShell",
      "Practice transferring & seizing FSMO roles, verifying Global Catalog, and staging an RODC",
      "Master AD DS Sites, Subnets, Site Links, and multi-site replication troubleshooting"
    ]
  },
  {
    week: 3,
    dates: "Dec 22 – Dec 28, 2026",
    phase: "AD DS Security Principals, GPOs & Hybrid Identity",
    domainIds: ["D1"],
    hours: "8–10 hrs",
    labs: ["LAB-04", "LAB-05"],
    goals: [
      "Automate OU design, AGDLP group nesting, delegation, Fine-Grained Password Policies (PSOs), gMSAs & dMSAs",
      "Build GPOs with WMI filters, security filtering, loopback processing, and inspect resultant set via gpresult",
      "Configure Microsoft Entra ID Free tenant + Entra Cloud Sync / Connect Sync concepts & PHS/PTA/SSO"
    ]
  },
  {
    week: 4,
    dates: "Dec 29, 2026 – Jan 4, 2027",
    phase: "Hybrid Management, WAC & Azure Arc",
    domainIds: ["D2"],
    hours: "8–10 hrs",
    labs: ["LAB-06", "LAB-07", "LAB-08"],
    goals: [
      "Install Windows Admin Center on MGMT01 and manage DC01/FS01/HV01 remotely",
      "Build a Just Enough Administration (JEA) endpoint restricting junior admins to DNS/service restarts",
      "Onboard HV01 and FS01 to Azure Arc, test Azure Update Manager & Windows Server 2025 Hotpatching"
    ]
  },
  {
    week: 5,
    dates: "Jan 5 – Jan 11, 2027",
    phase: "Hyper-V Virtualization & High Availability",
    domainIds: ["D3"],
    hours: "8–10 hrs",
    labs: ["LAB-09", "LAB-10", "LAB-11"],
    goals: [
      "Enable nested Hyper-V inside HV01; configure Gen2 VMs, differencing VHDXs, and production checkpoints",
      "Configure Virtual Switches, VLAN IDs, Switch Embedded Teaming (SET), and Live/Storage Migration concepts",
      "Deploy & lock down an Azure Windows Server VM with Azure Bastion, NSGs, and JIT access (then run Cleanup!)"
    ]
  },
  {
    week: 6,
    dates: "Jan 12 – Jan 18, 2027",
    phase: "On-Premises & Hybrid Networking",
    domainIds: ["D4"],
    hours: "8–10 hrs",
    labs: ["LAB-12", "LAB-13", "LAB-14"],
    goals: [
      "Configure AD-integrated DNS zones, conditional forwarders, aging/scavenging, DNSSEC, and split-brain DNS policies",
      "Implement DHCP Scopes, Reservations, and Active-Active Load Balance DHCP Failover between DC01 & DC02",
      "Practice IPAM architecture, RRAS routing between HQ and Branch subnets, and Azure Private DNS Resolver patterns"
    ]
  },
  {
    week: 7,
    dates: "Jan 19 – Jan 25, 2027",
    phase: "Midterm Review & Domain 1–4 Assessment",
    domainIds: ["D1", "D2", "D3", "D4"],
    hours: "6–8 hrs",
    labs: [],
    goals: [
      "Take Domain 1–4 practice quizzes in this portal (target >= 80% per domain)",
      "Review all missed questions and re-run any lab steps where you needed to look up syntax",
      "Checkpoint all VMs at '02-Core-Infra-Complete'"
    ]
  },
  {
    week: 8,
    dates: "Jan 26 – Feb 1, 2027",
    phase: "Enterprise Storage Technologies",
    domainIds: ["D5"],
    hours: "8–10 hrs",
    labs: ["LAB-15", "LAB-16"],
    goals: [
      "Build Storage Spaces pools & mirrored/parity virtual disks on FS01's 4 data disks; format ReFS & NTFS",
      "Enable and measure Data Deduplication; configure an iSCSI Target on FS01 and mount from MGMT01",
      "Understand Storage Spaces Direct (S2D) and Storage Replica (synchronous vs asynchronous) requirements"
    ]
  },
  {
    week: 9,
    dates: "Feb 2 – Feb 8, 2027",
    phase: "File Services, DFS, FSRM & Hybrid Files",
    domainIds: ["D5"],
    hours: "8–10 hrs",
    labs: ["LAB-17", "LAB-18"],
    goals: [
      "Master SMB/NTFS effective permissions, Access-Based Enumeration (ABE), SMB Encryption/Signing & SMB over QUIC",
      "Configure DFS Namespaces (domain-based), DFS Replication, and FSRM quotas & file screens",
      "Connect FS01 to Azure File Sync with cloud tiering (then clean up Azure resources safely)"
    ]
  },
  {
    week: 10,
    dates: "Feb 9 – Feb 15, 2027",
    phase: "Securing Windows Server & AD DS",
    domainIds: ["D6"],
    hours: "8–10 hrs",
    labs: ["LAB-19", "LAB-20"],
    goals: [
      "Deploy native Windows LAPS backed by AD DS; verify encrypted password rotation & audit events",
      "Configure OSConfig security baselines, Exploit Protection, Windows Firewall + IPsec rules, and Credential Guard",
      "Harden AD DS with Protected Users, Authentication Policies, gMSAs, and review Microsoft Defender for Servers/Identity"
    ]
  },
  {
    week: 11,
    dates: "Feb 16 – Feb 22, 2027",
    phase: "Monitoring, Logging & Cloud Insights",
    domainIds: ["D7"],
    hours: "8–10 hrs",
    labs: ["LAB-21", "LAB-22"],
    goals: [
      "Build Performance Monitor Data Collector Sets, baselines, and explore System Insights predictive forecasting",
      "Configure source-initiated Windows Event Forwarding (WEF) into MGMT01's Windows Event Collector (WEC)",
      "Deploy Azure Monitor Agent (AMA) + Data Collection Rules (DCR) on Arc-enabled servers and run KQL queries"
    ]
  },
  {
    week: 12,
    dates: "Feb 23 – Mar 1, 2027",
    phase: "Break-Fix Troubleshooting & Capstone",
    domainIds: ["D7", "D1", "D4", "D5"],
    hours: "10–12 hrs",
    labs: ["LAB-23", "LAB-24"],
    goals: [
      "Complete Break-Fix lab: intentionally break DNS, AD replication, GPO inheritance, and SMB permissions, then diagnose purely via CLI",
      "Complete End-to-End Hybrid Capstone linking AD DS + File Services + LAPS + Azure Arc + Azure Monitor",
      "Run full timed 120-minute Practice Exam Simulation (target >= 820/1000)"
    ]
  },
  {
    week: 13,
    dates: "Mar 2 – Mar 15, 2027",
    phase: "Final Exam Sprint & Microsoft Learn Practice",
    domainIds: ["D1", "D2", "D3", "D4", "D5", "D6", "D7"],
    hours: "8–10 hrs",
    labs: [],
    goals: [
      "Take Microsoft's free official AZ-802 Practice Assessment on Microsoft Learn twice",
      "Drill weakest 2 exam domains using the portal's 'Missed Questions' mode and Cheat Sheet",
      "Practice navigating Microsoft Learn documentation quickly (remember: AZ-802 exams include open-book Microsoft Learn tab!)",
      "Rest the evening before exam day -> Pass AZ-802!"
    ]
  }
];

window.AZ802_DATA.cheatSheet = [
  {
    category: "AD DS & FSMO (Domain 1)",
    commands: [
      { label: "Check all 5 FSMO role holders", cmd: "Get-ADForest | Select-Object DomainNamingMaster, SchemaMaster\nGet-ADDomain | Select-Object PDCEmulator, RIDMaster, InfrastructureMaster" },
      { label: "Transfer all FSMO roles gracefully", cmd: "Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole SchemaMaster,DomainNamingMaster,PDCEmulator,RIDMaster,InfrastructureMaster" },
      { label: "Seize FSMO role (when owner is permanently dead)", cmd: "Move-ADDirectoryServerOperationMasterRole -Identity DC02 -OperationMasterRole PDCEmulator -Force" },
      { label: "Create Fine-Grained Password Policy (PSO)", cmd: "New-ADFineGrainedPasswordPolicy -Name 'Admins-PSO' -Precedence 10 -MinPasswordLength 16 -ComplexityEnabled $true -LockoutThreshold 5\nAdd-ADFineGrainedPasswordPolicySubject -Identity 'Admins-PSO' -Subjects 'Domain Admins'" },
      { label: "Create Group Managed Service Account (gMSA)", cmd: "Add-KdsRootKey -EffectiveTime ((Get-Date).AddHours(-10)) # Lab only!\nNew-ADServiceAccount -Name 'svc-web-gmsa' -DNSHostName 'svc-web-gmsa.corp.az802lab.local' -PrincipalsAllowedToRetrieveManagedPassword 'WebServers'" },
      { label: "Group Policy Resultant Set & Force Update", cmd: "gpupdate /force\ngpresult /h C:\\Temp\\gpreport.html /f\ngpresult /r /scope computer" }
    ]
  },
  {
    category: "Hybrid, JEA & Azure Arc (Domain 2)",
    commands: [
      { label: "Test & configure PowerShell Remoting", cmd: "Enable-PSRemoting -Force\nTest-WSMan -ComputerName FS01\nEnter-PSSession -ComputerName FS01" },
      { label: "Create & register JEA endpoint", cmd: "New-PSRoleCapabilityFile -Path .\\DnsOps.psrc -VisibleCmdlets 'Get-DnsServer*','Restart-Service'\nNew-PSSessionConfigurationFile -Path .\\DnsOps.pssc -SessionType RestrictedRemoteServer -RunAsVirtualAccount -RoleDefinitions @{'CORP\\DNS-Operators'=@{RoleCapabilities='DnsOps'}}\nRegister-PSSessionConfiguration -Name 'DnsOps' -Path .\\DnsOps.pssc -Force" },
      { label: "Check Azure Arc agent status & troubleshoot", cmd: "azcmagent show\nazcmagent check\nazcmagent logs -o C:\\Temp\\arc-logs.zip" },
      { label: "Check Windows Server 2025 Hotpatch eligibility", cmd: "Get-CimInstance -ClassName Win32_DeviceGuard -Namespace root\\Microsoft\\Windows\\DeviceGuard | Select-Object VirtualizationBasedSecurityStatus" }
    ]
  },
  {
    category: "Hyper-V & Virtualization (Domain 3)",
    commands: [
      { label: "Enable nested virtualization on a VM (run on host)", cmd: "Set-VMProcessor -VMName 'HV01' -ExposeVirtualizationExtensions $true\nSet-VMNetworkAdapter -VMName 'HV01' -MacAddressSpoofing On" },
      { label: "Create differencing VHDX from Sysprepped parent", cmd: "New-VHD -Path 'D:\\AZ802-Lab\\VMs\\DC01\\DC01.vhdx' -ParentPath 'D:\\AZ802-Lab\\Templates\\WS2025-Core-Base.vhdx' -Differencing" },
      { label: "Create Switch Embedded Teaming (SET) vSwitch", cmd: "New-VMSwitch -Name 'SET-Switch' -NetAdapterName 'NIC1','NIC2' -EnableEmbeddedTeaming $true -AllowManagementOS $true" },
      { label: "Manage Production Checkpoints", cmd: "Set-VM -Name 'DC01' -CheckpointType ProductionOnly\nCheckpoint-VM -Name 'DC01' -SnapshotName 'Pre-GPO-Lab'\nRestore-VMSnapshot -VMName 'DC01' -Name 'Pre-GPO-Lab' -Confirm:$false" }
    ]
  },
  {
    category: "DNS, DHCP & Networking (Domain 4)",
    commands: [
      { label: "DNS zone, conditional forwarder & diagnostics", cmd: "Get-DnsServerZone\nAdd-DnsServerConditionalForwarderZone -Name 'partner.local' -MasterServers 10.80.3.10 -ReplicationScope Forest\nResolve-DnsName -Name 'dc01.corp.az802lab.local' -Server 10.80.2.10" },
      { label: "Enable DNS aging/scavenging on a zone", cmd: "Set-DnsServerZoneAging -Name 'corp.az802lab.local' -Aging $true -RefreshInterval 7.00:00:00 -NoRefreshInterval 7.00:00:00" },
      { label: "Create DHCP scope & authorize in AD", cmd: "Add-DhcpServerInDC -DnsName 'dc01.corp.az802lab.local' -IPAddress 10.80.2.10\nAdd-DhcpServerv4Scope -Name 'HQ-Clients' -StartRange 10.80.2.100 -EndRange 10.80.2.199 -SubnetMask 255.255.255.0\nSet-DhcpServerv4OptionValue -ScopeId 10.80.2.0 -Router 10.80.2.1 -DnsServer 10.80.2.10,10.80.2.11 -DnsDomain 'corp.az802lab.local'" },
      { label: "Configure DHCP Failover (Load Balance)", cmd: "Add-DhcpServerv4Failover -ComputerName DC01 -Name 'HQ-Failover' -PartnerServer DC02 -ScopeId 10.80.2.0 -LoadBalancePercent 50 -SharedSecret 'AZ802LabSecret!'" }
    ]
  },
  {
    category: "Storage, SMB, DFS & FSRM (Domain 5)",
    commands: [
      { label: "Create Storage Pool + Mirrored ReFS Virtual Disk", cmd: "$disks = Get-PhysicalDisk -CanPool $true\nNew-StoragePool -FriendlyName 'LabPool' -StorageSubsystemFriendlyName 'Windows Storage*' -PhysicalDisks $disks\nNew-Volume -StoragePoolFriendlyName 'LabPool' -FriendlyName 'DataMirror' -FileSystem ReFS -DriveLetter F -ResiliencySettingName Mirror -Size 25GB" },
      { label: "Enable & inspect Data Deduplication", cmd: "Enable-DedupVolume -Volume 'F:' -UsageType Default\nStart-DedupJob -Volume 'F:' -Type Optimization\nGet-DedupStatus | Format-Table Volume, SavedSpace, SavingsRate" },
      { label: "Create SMB Share with ABE & Encryption", cmd: "New-SmbShare -Name 'Finance' -Path 'F:\\Shares\\Finance' -FullAccess 'CORP\\Domain Admins' -ChangeAccess 'CORP\\Finance-RW' -FolderEnumerationMode AccessBased -EncryptData $true" },
      { label: "Configure SMB over QUIC (Server 2025)", cmd: "New-SmbServerCertificateMapping -Name 'fs01.corp.az802lab.local' -Thumbprint '<CERT_THUMBPRINT>' -StoreName My\nSet-SmbServerConfiguration -EnableSMBQUIC $true -Force" }
    ]
  },
  {
    category: "Security & Windows LAPS (Domain 6)",
    commands: [
      { label: "Prepare AD Schema & verify Windows LAPS", cmd: "Update-LapsADSchema\nSet-LapsADComputerSelfPermission -Identity 'OU=Servers,DC=corp,DC=az802lab,DC=local'\nGet-LapsADPassword -Identity 'FS01' -AsPlainText" },
      { label: "Audit & apply OSConfig security baselines", cmd: "Get-OSConfigDesiredConfiguration -Scenario SecurityBaseline/WS2025/MemberServer\nSet-OSConfigDesiredConfiguration -Scenario SecurityBaseline/WS2025/MemberServer -Default" },
      { label: "Create Windows Firewall rule via PowerShell", cmd: "New-NetFirewallRule -DisplayName 'Allow-WinRM-Lab' -Direction Inbound -Protocol TCP -LocalPort 5985 -RemoteAddress 10.80.2.0/24 -Action Allow" }
    ]
  },
  {
    category: "Monitoring & Troubleshooting (Domain 7)",
    commands: [
      { label: "AD Replication & DC health triage", cmd: "repadmin /replsummary\nrepadmin /showrepl * /csv\ndcdiag /v /c /d /e /s:DC01\nGet-ADReplicationFailure -Target 'corp.az802lab.local' -Scope Forest" },
      { label: "Query critical System/Security events (last 24h)", cmd: "Get-WinEvent -FilterHashtable @{LogName='System'; Level=1,2; StartTime=(Get-Date).AddHours(-24)} | Select-Object TimeCreated, Id, ProviderName, Message -First 20" },
      { label: "Capture live PerfMon counters via PowerShell", cmd: "Get-Counter '\\Processor(_Total)\\% Processor Time','\\Memory\\Available MBytes','\\LogicalDisk(C:)\\Avg. Disk sec/Read' -SampleInterval 2 -MaxSamples 5" },
      { label: "KQL: Check Azure Arc / AMA heartbeat & disk space", cmd: "Heartbeat | summarize LastSeen=max(TimeGenerated) by Computer, OSType | where LastSeen < ago(15m)\nPerf | where ObjectName == 'LogicalDisk' and CounterName == '% Free Space' | summarize AvgFree=avg(CounterValue) by Computer, InstanceName" }
    ]
  }
];

window.AZ802_DATA.runbooks = [
  {
    title: "AD DS Replication Failing (Lingering Objects / Tombstone / DNS)",
    symptoms: "Event ID 1311, 1865, 2042, or 'Access Denied / Target Principal Name is Incorrect' in repadmin.",
    steps: [
      "Run `repadmin /replsummary` and `repadmin /showrepl` to pinpoint the failing source/destination DC and exact error code.",
      "Verify DNS SRV & CNAME records: `Resolve-DnsName _ldap._tcp.dc._msdcs.corp.az802lab.local -Type SRV` and verify each DC's `<DSA-GUID>._msdcs` CNAME resolves.",
      "Check time skew (Kerberos fails at >5 min drift): `w32tm /monitor` and `w32tm /query /status`.",
      "Verify RPC/AD ports (TCP 135, 389, 445, 49152-65535) using `Test-NetConnection DC02 -Port 389`.",
      "If Event 2042 (exceeded tombstone lifetime), do NOT blindly override; demote/re-promote or follow strict lingering object cleanup."
    ]
  },
  {
    title: "Group Policy Not Applying to Target Server or User",
    symptoms: "Expected security settings, scripts, or drive maps are missing after login/reboot.",
    steps: [
      "Run `gpresult /r` (or `gpresult /h report.html /f`) on the target to see Applied vs Denied GPOs.",
      "Verify LSDOU precedence: Local -> Site -> Domain -> OU. Check for 'Block Inheritance' or 'Enforced' overrides.",
      "Inspect Security Filtering: Computer objects need Read + Apply Group Policy (remember Authenticated Users must have at least Read!).",
      "Check WMI filter evaluation and Loopback Processing mode (Replace vs Merge) for Computer-scoped User policies.",
      "Verify SYSVOL DFSR health (`dfsrdiag pollad` and check `\\\\corp.az802lab.local\\SYSVOL` accessibility)."
    ]
  },
  {
    title: "Hyper-V VM Cannot Reach Network or Internet",
    symptoms: "VM shows 'No Internet' or fails to ping gateway `10.80.2.1` or `DC01`.",
    steps: [
      "Confirm VM NIC is attached to `AZ802-Internal`: `Get-VMNetworkAdapter -VMName FS01`.",
      "Check VLAN mismatch: `Get-VMNetworkAdapterVlan -VMName FS01` (should be Untagged unless testing VLAN trunking).",
      "On Windows 11 host, verify `Get-NetIPAddress -InterfaceAlias 'vEthernet (AZ802-Internal)'` is `10.80.2.1/24` and `Get-NetNat` shows `AZ802-NAT` for `10.80.2.0/24`.",
      "Inside VM, confirm default gateway (`10.80.2.1`) and DNS (`10.80.2.10`) via `Get-NetIPConfiguration`."
    ]
  },
  {
    title: "Azure Arc Server Shows Disconnected or Hotpatch Fails",
    symptoms: "Arc portal shows Offline, or Azure Update Manager reports server ineligible for Hotpatch.",
    steps: [
      "Run `azcmagent show` and `azcmagent check` on the server to verify outbound HTTPS (TCP 443) to Azure endpoints.",
      "Verify the `himds` (Hybrid Instance Metadata Service) service is Running: `Get-Service himds, GCArcService, ExtensionService`.",
      "For Windows Server 2025 Hotpatching, confirm Virtualization-Based Security (VBS) is enabled and the server is running a supported baseline build.",
      "Check system clock accuracy (TLS token acquisition fails if clock drifts >5 minutes)."
    ]
  }
];
