window.AZ802_DATA = window.AZ802_DATA || {};
window.AZ802_DATA.labGuides = window.AZ802_DATA.labGuides || {};

Object.assign(window.AZ802_DATA.labGuides, {
  "LAB-13": {
    summary: "A single DHCP server is a single point of failure — if it goes down, new clients get useless 169.254.x.x APIPA addresses. Windows Server DHCP Failover lets two DHCP servers share lease state continuously in either **Load Balance** mode (Active/Active for same-site subnets) or **Hot Standby** mode (Active/Passive for hub-and-spoke branch offices).",
    commandBreakdown: [
      { cmd: "Add-DhcpServerInDC", why: "Authorizes the DHCP server object in Active Directory (Enterprise Admin required) — an unauthorized Windows DHCP server refuses to hand out leases as rogue-DHCP protection." },
      { cmd: "Add-DhcpServerv4Scope + Add-DhcpServerv4ExclusionRange", why: "Creates the dynamic IP pool (`10.80.2.100–199`) and carves out static infrastructure IPs (`100–110`) so DHCP never hands them out." },
      { cmd: "Add-DhcpServerv4Failover -LoadBalancePercent 50 -MaxClientLeadTime 01:00:00", why: "Partners DC01 and DC02 in 50/50 Load Balance mode; MCLT (1 hour) is the temporary short lease duration a surviving partner grants during a communications-interrupted state." }
    ],
    interviewAngle: "Interviewers love asking about **MCLT (Maximum Client Lead Time)** and **Load Balance vs. Hot Standby**: Load Balance = two servers in the same site sharing load; Hot Standby = branch primary server + central datacenter backup server (holding a small standby reserve like 5%).",
    quiz: [
      {
        q: "What happens if DC01 and DC02 lose network contact with each other (Communications Interrupted state) during a DHCP Failover relationship?",
        options: [
          "Both servers immediately stop issuing any leases.",
          "Each server continues issuing leases from its own pool and extends existing leases for up to the MCLT duration until communication resumes or Partner Down state triggers.",
          "All existing clients immediately drop offline.",
          "DC02 automatically deletes the scope."
        ],
        answer: 1,
        explain: "MCLT prevents IP conflicts during a temporary network partition while keeping clients online."
      },
      {
        q: "What is the difference between a DHCP **Exclusion** and a DHCP **Reservation**?",
        options: [
          "An Exclusion removes a range of IPs from DHCP entirely (for manually configured static servers/printers); a Reservation permanently assigns one specific IP to a specific device's MAC address via DHCP.",
          "Exclusions apply to IPv6 and Reservations apply to IPv4.",
          "Reservations are deleted after 8 days.",
          "They are the exact same feature."
        ],
        answer: 0,
        explain: "Exclusions = DHCP never touches those IPs. Reservations = DHCP always hands the exact same IP + scope options to that MAC address."
      },
      {
        q: "Why did we run `Add-DhcpServerInDC` on both DC01 and DC02?",
        options: [
          "To add both servers to the local DHCP Users group.",
          "Domain-joined Windows DHCP servers refuse to service clients until authorized in Active Directory, preventing accidental rogue DHCP servers.",
          "To replicate DNS zones.",
          "To open UDP ports 67/68 in Windows Firewall."
        ],
        answer: 1,
        explain: "AD authorization is a built-in safety mechanism against unauthorized Windows DHCP instances."
      }
    ]
  },

  "LAB-14": {
    summary: "As organizations grow to dozens of DNS/DHCP servers across subnets and Azure VNets, spreadsheets break down. Windows Server IPAM centrally discovers, audits, and manages multi-server DNS/DHCP configurations from a dedicated member server. For hybrid Azure networks, Azure DNS Private Resolver replaces fragile IaaS DNS forwarder VMs with managed Inbound and Outbound endpoints.",
    commandBreakdown: [
      { cmd: "Install-WindowsFeature IPAM -IncludeManagementTools", why: "Installs IPAM on a domain-joined Member Server (MGMT01) — remember IPAM is NEVER supported on a Domain Controller." },
      { cmd: "Invoke-IpamGpoProvisioning -GpoPrefixName 'IPAM-LAB'", why: "Automatically creates the 3 required IPAM GPOs (`_DNS`, `_DHCP`, `_DC_NPS`) that grant MGMT01 secure audit/management rights on discovered servers." },
      { cmd: "Add-IpamDiscoveryDomain + Invoke-IpamServerProvisioning", why: "Defines which AD domains/roles to discover and switches IPAM into GPO-based provisioning mode." }
    ],
    interviewAngle: "In hybrid architecture interviews, know the exact direction of Azure DNS Private Resolver endpoints: **Inbound Endpoint** = lets ON-PREMISES DNS resolve Azure Private DNS zones; **Outbound Endpoint** (with Forwarding Ruleset) = lets AZURE VNets resolve on-premises AD DNS!",
    quiz: [
      {
        q: "How many GPOs does `Invoke-IpamGpoProvisioning` create to configure target servers automatically?",
        options: [
          "1 GPO for everything",
          "3 GPOs: `<Prefix>_DHCP`, `<Prefix>_DNS`, and `<Prefix>_DC_NPS`",
          "5 GPOs (one per FSMO role)",
          "0 — IPAM uses local registry edits only"
        ],
        answer: 1,
        explain: "GPO-based IPAM provisioning creates exactly 3 targeted GPOs with security filtering populated automatically as you mark servers 'Managed'."
      },
      {
        q: "You need on-premises users to resolve an Azure Storage Private Endpoint (`staz802.privatelink.file.core.windows.net`) over your VPN. Which Azure DNS Private Resolver endpoint do you point your on-premises Conditional Forwarder to?",
        options: [
          "Outbound Endpoint",
          "Inbound Endpoint",
          "Azure Front Door",
          "Azure Bastion"
        ],
        answer: 1,
        explain: "Think from Azure's perspective: traffic coming IN from on-premises hits the **Inbound Endpoint**; queries going OUT from Azure to on-prem use the **Outbound Endpoint**."
      },
      {
        q: "Why did we install IPAM on `MGMT01` instead of `DC01`?",
        options: [
          "DC01 doesn't have enough disk space.",
          "Microsoft explicitly does not support installing IPAM on a Domain Controller.",
          "IPAM requires Desktop Experience GUI to function.",
          "DC01 already runs DNS."
        ],
        answer: 1,
        explain: "IPAM must always run on a domain-joined member server, never on a Domain Controller."
      }
    ]
  },

  "LAB-15": {
    summary: "Storage Spaces replaces expensive proprietary hardware RAID cards with software-defined storage pools that aggregate raw disks into resilient virtual disks (Simple, Two-Way/Three-Way Mirror, or Parity). Adding Data Deduplication transparently breaks files into variable chunks and stores duplicate chunks only once — routinely saving 40–70% disk space on file servers and VDI/ISO shares.",
    commandBreakdown: [
      { cmd: "Get-PhysicalDisk -CanPool $true | New-StoragePool", why: "Collects uninitialized raw disks (our 4x20 GB VHDXs on FS01) into a unified software-defined pool." },
      { cmd: "New-Volume -ResiliencySettingName Mirror -FileSystem ReFS", why: "Creates a Two-Way Mirrored virtual disk + partition + formatted ReFS volume in a single modern PowerShell cmdlet." },
      { cmd: "Enable-DedupVolume + Set-DedupVolume -MinimumFileAgeDays 0", why: "Turns on Data Deduplication and drops the default 3-day aging timer to 0 so we can test optimization immediately in the lab." },
      { cmd: "Start-DedupJob -Type Optimization -Wait", why: "Runs the deduplication chunking engine right away instead of waiting for the overnight scheduled background job." }
    ],
    interviewAngle: "Interviewers test disk resiliency math: Two-Way Mirror needs >= 2 disks (tolerates 1 failure, 50% usable); Three-Way Mirror needs >= 5 disks (tolerates 2 failures, 33% usable); Single Parity needs >= 3 disks (tolerates 1 failure, best for archival/read-heavy workloads).",
    quiz: [
      {
        q: "What is the minimum number of physical disks required for a **Three-Way Mirror** virtual disk in Storage Spaces?",
        options: ["2 disks", "3 disks", "5 disks", "8 disks"],
        answer: 2,
        explain: "Exam favorite! Two-Way Mirror needs >= 2 disks, Single Parity needs >= 3 disks, and Three-Way Mirror needs >= 5 physical disks."
      },
      {
        q: "Why does Data Deduplication skip newly created files for 3 days by default (`MinimumFileAgeDays = 3`)?",
        options: [
          "Windows needs 3 days to verify NTFS permissions.",
          "To avoid wasting CPU/disk I/O deduplicating hot files that are actively being edited or deleted soon.",
          "Data Deduplication only runs on Fridays.",
          "Files must replicate via DFS-R first."
        ],
        answer: 1,
        explain: "Letting files 'cool' for 3 days prevents constant re-chunking of actively modified documents."
      },
      {
        q: "Can Data Deduplication be enabled on the Windows OS boot volume (`C:`)?",
        options: [
          "Yes, on Windows Server 2025.",
          "No — Data Deduplication is only supported on non-system data volumes (NTFS or ReFS).",
          "Only on Server Core.",
          "Only when BitLocker is disabled."
        ],
        answer: 1,
        explain: "System and boot volumes (`C:`) are never supported for Data Deduplication."
      }
    ]
  },

  "LAB-16": {
    summary: "Failover Clustering and multi-node virtualization historically needed expensive Fibre Channel SANs for shared block storage. Windows Server includes a built-in **iSCSI Target Server** role that serves VHDX files as raw SCSI block disks over standard TCP/IP (port 3260) — perfect for building shared storage labs and understanding MPIO, CHAP, and IQN access controls.",
    commandBreakdown: [
      { cmd: "(Get-InitiatorPort).NodeAddress", why: "Retrieves MGMT01's unique iSCSI Qualified Name (IQN) so FS01 can restrict block-disk access strictly to authorized initiators." },
      { cmd: "New-IscsiVirtualDisk + New-IscsiServerTarget + Add-IscsiVirtualDiskTargetMapping", why: "Creates the backing VHDX on FS01, defines a secured target ACLed to MGMT01's IQN, and maps the LUN." },
      { cmd: "New-IscsiTargetPortal + Connect-IscsiTarget -IsPersistent $true", why: "Discovers FS01 (10.80.2.20:3260) from MGMT01 and connects persistently so the remote block disk automatically reconnects after every reboot." }
    ],
    interviewAngle: "Be able to contrast the three enterprise storage HA technologies on AZ-802: **iSCSI** (block storage over IP), **Storage Spaces Direct / S2D** (hyperconverged local NVMe/SSD pooled across 2–16 cluster nodes via SMB3), and **Storage Replica** (block-level volume replication between sites: Sync = RPO 0 at <=5 ms RTT, Async = long-distance DR).",
    quiz: [
      {
        q: "What happens if you omit `-IsPersistent $true` when connecting an iSCSI Target on MGMT01?",
        options: [
          "The disk becomes Read-Only.",
          "The iSCSI volume disappears after MGMT01 reboots because the initiator will not automatically reconnect the target.",
          "The target uses UDP instead of TCP.",
          "The VHDX is deleted on FS01."
        ],
        answer: 1,
        explain: "Adding the target to Favorite Targets (`-IsPersistent $true`) ensures Windows reconnects the block disk automatically during boot."
      },
      {
        q: "Which network latency threshold is required for **Synchronous** Storage Replica (zero data loss / RPO = 0)?",
        options: [
          "<= 5 ms round-trip latency",
          "<= 100 ms round-trip latency",
          "<= 500 ms round-trip latency",
          "Latency does not matter for Synchronous mode"
        ],
        answer: 0,
        explain: "Because every write waits for commit acknowledgment from the remote site before returning to the application, Synchronous mode requires <= 5 ms RTT."
      },
      {
        q: "Which TCP port does iSCSI traffic use by default?",
        options: ["TCP 445", "TCP 1433", "TCP 3260", "TCP 5985"],
        answer: 2,
        explain: "iSCSI Targets listen on TCP port 3260 by default."
      }
    ]
  },

  "LAB-17": {
    summary: "Modern Windows file servers combine five layers: (1) **SMB + NTFS permissions** (most restrictive wins over network) + Access-Based Enumeration + SMB Encryption; (2) **DFS Namespaces** decoupling users from physical server names (`\\\\corp\\Files` instead of `\\\\FS01\\Finance`); (3) **FSRM** preventing disk exhaustion and blocking ransomware extensions; and (4) Windows Server 2025 **SMB over QUIC** (UDP 443 / TLS 1.3) for VPN-free secure remote file access.",
    commandBreakdown: [
      { cmd: "New-SmbShare -FolderEnumerationMode AccessBased -EncryptData $true", why: "Hides unauthorized folders from users (ABE) and encrypts SMB 3.x payloads end-to-end on the wire." },
      { cmd: "New-DfsnRoot -Type DomainV2 + New-DfsnFolder", why: "Creates an AD-integrated, fault-tolerant namespace (`\\\\corp.az802lab.local\\Files`) so you can migrate backend file servers later without breaking mapped drives." },
      { cmd: "New-FsrmQuota -SoftLimit:$false + New-FsrmFileScreen -Active:$true", why: "Hard Quota strictly blocks writes past 500 MB; Active File Screen strictly blocks saving forbidden file extensions like `*.exe` or `*.locked`." }
    ],
    interviewAngle: "Two guaranteed interview questions: (1) Share = Change, NTFS = Full Control -> Effective network permission? **Change** (most restrictive wins!). Best practice: Share = Authenticated Users Change (or Full), control granular access via NTFS! (2) Hard vs. Soft Quota and Active vs. Passive File Screen in FSRM (Soft/Passive only alert/log; Hard/Active actually block).",
    quiz: [
      {
        q: "What is the key difference between an **Active** FSRM File Screen and a **Passive** FSRM File Screen?",
        options: [
          "Active blocks users from saving matching extensions; Passive allows saving the file while still triggering email/event-log notifications (great for auditing before enforcement).",
          "Active runs on NTFS and Passive runs on ReFS.",
          "Passive deletes existing files automatically.",
          "Active requires Azure File Sync."
        ],
        answer: 0,
        explain: "Always test new file screens in Passive mode first in production to audit impact before switching to Active enforcement."
      },
      {
        q: "Why do enterprises map drives to `\\\\corp.az802lab.local\\Files\\Finance` (Domain-based DFS Namespace) instead of `\\\\FS01\\Finance`?",
        options: [
          "DFS Namespaces double SMB throughput.",
          "It abstracts away the physical server name, letting you add redundant targets or migrate to a new server without updating user shortcuts or scripts.",
          "Direct UNC paths don't support NTFS permissions.",
          "DFS automatically encrypts all files at rest."
        ],
        answer: 1,
        explain: "DFS-N gives a stable logical namespace backed by one or more physical SMB targets."
      },
      {
        q: "In Windows Server 2025, which transport protocol and port does **SMB over QUIC** use to eliminate VPN requirements?",
        options: ["TCP 445", "UDP 443 (with TLS 1.3)", "TCP 80", "UDP 137"],
        answer: 1,
        explain: "SMB over QUIC encapsulates SMB 3.1.1 inside a TLS 1.3 encrypted UDP 443 tunnel — bypassing ISP TCP 445 blocks securely."
      }
    ]
  },

  "LAB-18": {
    summary: "Azure File Sync turns your on-premises Windows file server (FS01) into a fast local cache of an Azure File Share. With **Cloud Tiering**, frequently used ('hot') files stay locally at LAN speed while older ('cold') files transparently tier to Azure Files as tiny reparse pointers — freeing local disk space while preserving full NTFS ACLs and instant recall on click.",
    commandBreakdown: [
      { cmd: "az storage account create + az storage share-rm create", why: "Provisions the cloud storage layer (Azure File Share) that becomes the single authoritative Cloud Endpoint." },
      { cmd: "StorageSyncAgent + ServerRegistration.exe", why: "Registers FS01 with your Azure Storage Sync Service so you can attach local folders (`F:\\Shares\\HybridSync`) as Server Endpoints." }
    ],
    interviewAngle: "Interviewers test Azure File Sync limits & DR benefits: (1) Exactly **1 Cloud Endpoint** per Sync Group, connected to 1..N Server Endpoints; (2) **Rapid DR**: if a branch file server burns down, install Windows Server + AFS agent on a new box, point it to the Sync Group, and the namespace & permissions appear in minutes while files stream on demand!",
    quiz: [
      {
        q: "With Azure File Sync **Cloud Tiering** configured for 80% Volume Free Space on `F:`, what happens when cold files are tiered to Azure?",
        options: [
          "The files are permanently deleted from local view and users must open Azure Portal to download them.",
          "Cold file data is evicted locally, leaving a tiny NTFS reparse stub in `F:\\Shares\\HybridSync`; when a user opens the file, AFS seamlessly recalls it on demand.",
          "The entire volume converts to Read-Only.",
          "NTFS permissions are stripped."
        ],
        answer: 1,
        explain: "Users see the exact same folder tree and NTFS permissions — tiered files recall transparently over HTTPS when accessed."
      },
      {
        q: "How many Cloud Endpoints (Azure File Shares) can belong to a single Azure File Sync **Sync Group**?",
        options: ["Exactly 1", "Up to 2 (Active/Passive)", "Up to 100", "Unlimited"],
        answer: 0,
        explain: "A Sync Group always has **exactly 1 Cloud Endpoint** and one or more Server Endpoints."
      },
      {
        q: "If you want to migrate files, NTFS ACLs, AND cut over the old file server's hostname and IP address from Windows Server 2012 R2 to Windows Server 2025, which tool is built for that?",
        options: [
          "Storage Migration Service (SMS)",
          "Data Deduplication",
          "Windows LAPS",
          "iSCSI Target Server"
        ],
        answer: 0,
        explain: "Storage Migration Service orchestrates inventory -> transfer -> identity cutover so legacy apps keep working with zero path rewrites."
      }
    ]
  },

  "LAB-19": {
    summary: "Shared local Administrator passwords across servers are the #1 lateral movement highway for ransomware (Pass-the-Hash). **Native Windows LAPS** (built right into Windows Server 2025/2022/11) gives every server a unique, auto-rotated local admin password encrypted directly inside AD DS (`msLAPS-EncryptedPassword`) or Entra ID. Pairing LAPS with the **Protected Users** group for Tier 0 admins shuts down NTLM relay, cached credential theft, and weak Kerberos ciphers.",
    commandBreakdown: [
      { cmd: "Update-LapsADSchema", why: "Extends the Active Directory schema with native Windows LAPS attributes (`msLAPS-EncryptedPassword`, expiration time, history)." },
      { cmd: "Set-LapsADComputerSelfPermission", why: "Grants computer accounts in `OU=Servers` permission to write their own rotated LAPS password back into AD." },
      { cmd: "ADPasswordEncryptionEnabled = 1 (via GPO)", why: "Encrypts the stored LAPS password inside AD using DPAPI-NG so even someone who intercepts NTDS.dit or LDAP traffic can't read plaintext passwords without authorized decryption rights." },
      { cmd: "Add-ADGroupMember -Identity 'Protected Users'", why: "Hardens privileged accounts by blocking NTLM, DES/RC4 Kerberos, CredSSP/delegation, and offline cached credentials." }
    ],
    interviewAngle: "Interviewers ask: 'How does Native Windows LAPS improve on legacy Microsoft LAPS?' Key points: built-in OS client (no extra MSI), **password encryption in AD**, password history, DSRM password backup for Domain Controllers, and Entra ID cloud backup support!",
    quiz: [
      {
        q: "What minimum Domain Functional Level (DFL) is required to enable **ADPasswordEncryptionEnabled** with Native Windows LAPS?",
        options: [
          "Windows Server 2008 R2",
          "Windows Server 2012 R2",
          "Windows Server 2016 or higher",
          "Only Windows Server 2025"
        ],
        answer: 2,
        explain: "Encrypted LAPS passwords use Active Directory DPAPI-NG, which requires DFL 2016 or higher."
      },
      {
        q: "What happens if an account in the `Protected Users` group tries to authenticate to a legacy app that ONLY supports NTLM?",
        options: [
          "It silently falls back to NTLM with a warning.",
          "Authentication FAILS because `Protected Users` strictly prohibits NTLM authentication.",
          "It prompts for Windows LAPS.",
          "It converts the password to AES-256."
        ],
        answer: 1,
        explain: "Always test before adding service accounts or legacy app users to `Protected Users` — it hard-blocks NTLM, RC4, delegation, and cached logons."
      },
      {
        q: "Which cmdlet retrieves a server's rotated Windows LAPS password from Active Directory for an authorized admin?",
        options: [
          "Get-ADUser -Properties Password",
          "Get-LapsADPassword -Identity 'FS01' -AsPlainText",
          "Show-LocalAdminSecret",
          "net user administrator /domain"
        ],
        answer: 1,
        explain: "`Get-LapsADPassword` automatically decrypts `msLAPS-EncryptedPassword` if the caller has authorized read/decryption rights."
      }
    ]
  },

  "LAB-20": {
    summary: "Defense-in-depth on Windows Server 2025 combines OS-level hardening (**OSConfig Security Baselines** with drift prevention, **Exploit Protection**, **Credential Guard / VBS** protecting LSASS from memory dumping), network micro-segmentation (**Windows Defender Firewall + IPsec Connection Security Rules**), and cloud threat detection (**Microsoft Defender for Servers Plan 1/2** and **Defender for Identity** on DCs).",
    commandBreakdown: [
      { cmd: "Get-ProcessMitigation -System", why: "Audits system-wide Exploit Protection mitigations (DEP, ASLR, CFG, SEHOP) that neutralize memory-corruption exploits." },
      { cmd: "Get-OSConfigDesiredConfiguration / Set-OSConfigDesiredConfiguration", why: "Windows Server 2025's native security baseline engine — applies hardened Microsoft settings and continuously remediates configuration drift." },
      { cmd: "New-NetIPsecRule -InboundSecurity Request -OutboundSecurity Request", why: "Builds an IPsec Connection Security Rule using computer Kerberos mutual authentication to secure host-to-host traffic transparently at Layer 3." }
    ],
    interviewAngle: "Be ready to explain what **Credential Guard** actually protects against: Pass-the-Hash and Mimikatz dumping NTLM/Kerberos secrets from `lsass.exe` memory — by isolating those secrets inside a VBS (Hyper-V isolated) secure container that even kernel-level malware cannot read.",
    quiz: [
      {
        q: "How does **Windows Defender Credential Guard** stop credential-dumping tools like Mimikatz?",
        options: [
          "It disables the Administrator account completely.",
          "It uses Virtualization-Based Security (VBS) to isolate NTLM hashes and Kerberos TGTs inside a separate hypervisor-protected container inaccessible to normal OS/LSASS memory.",
          "It blocks TCP port 445.",
          "It rotates passwords every 5 minutes."
        ],
        answer: 1,
        explain: "Even an attacker with `SYSTEM` privileges in the OS cannot read secrets isolated inside the VBS Virtual Trust Level 1 (VTL1) enclave."
      },
      {
        q: "In Windows Defender Firewall, what is the difference between a **Firewall Rule** and a **Connection Security Rule**?",
        options: [
          "Firewall Rules allow or block ports/programs; Connection Security Rules configure IPsec authentication/encryption between computers (they do NOT allow traffic by themselves).",
          "Connection Security Rules replace DNS.",
          "Firewall Rules only apply to outbound traffic.",
          "They are identical."
        ],
        answer: 0,
        explain: "Classic exam nuance: Connection Security Rules authenticate/encrypt traffic via IPsec, while Inbound/Outbound Firewall Rules still decide Allow vs. Block!"
      },
      {
        q: "Which Defender for Servers plan adds Just-in-Time (JIT) VM Access, File Integrity Monitoring (FIM), and 500 MB/day free Log Analytics ingestion per server?",
        options: [
          "Foundational CSPM (Free)",
          "Defender for Servers Plan 1",
          "Defender for Servers Plan 2",
          "Defender SmartScreen"
        ],
        answer: 2,
        explain: "Plan 1 gives Defender for Endpoint EDR; Plan 2 adds cloud-native JIT, FIM, Adaptive Application Controls, and 500 MB/day security log ingestion."
      }
    ]
  },

  "LAB-21": {
    summary: "You can't troubleshoot 'the server feels slow' without a normal performance baseline. On-premises Windows Server gives you three complementary tools: **Performance Monitor (`logman` / `.blg` Data Collector Sets)** for historical trend metrics, **System Insights** for local ML capacity forecasting (CPU/Storage exhaustion predictions with zero cloud dependency), and **Windows Event Collector (WEC)** for centralizing security/system logs across hundreds of servers.",
    commandBreakdown: [
      { cmd: "logman create counter Lab-Baseline -f bin -si 00:00:05 -c ...", why: "Creates a scheduled PerfMon Data Collector Set from the CLI capturing CPU, Available RAM, and Disk latency (`Avg. Disk sec/Read`) into a `.blg` file." },
      { cmd: "Install-WindowsFeature System-Insights + Get-InsightsCapability", why: "Enables local predictive analytics that forecast when CPU, Network, or Storage volumes will hit capacity." },
      { cmd: "wecutil qc /q", why: "Quick-configures the Windows Event Collector (`Wecsvc`) service on MGMT01 to receive forwarded events over WinRM." }
    ],
    interviewAngle: "Interviewers often ask: 'Which 4 PerfMon counters do you check first on a sluggish Windows Server?' Know them cold: `\\Processor(_Total)\\% Processor Time` (>85% sustained), `\\Memory\\Available MBytes` (<10% free), `\\LogicalDisk(*)\\Avg. Disk sec/Read & Write` (>0.020s / 20 ms), and `\\Network Interface(*)\\Output Queue Length`.",
    quiz: [
      {
        q: "You need to forward Security and System event logs from 500 domain servers onto MGMT01 automatically as new servers are provisioned. Which WEC subscription mode scales best?",
        options: [
          "Collector-Initiated (manually listing all 500 hostnames)",
          "Source-Initiated configured via GPO (`Configure target Subscription Manager`)",
          "Exporting `.evtx` files manually every night",
          "SNMP traps"
        ],
        answer: 1,
        explain: "Source-Initiated WEF lets any new server that receives the GPO automatically start pushing events to the collector without manual collector edits."
      },
      {
        q: "On a production file server, `\\LogicalDisk(F:)\\Avg. Disk sec/Read` averages **0.045** (45 ms) continuously. What does this indicate?",
        options: [
          "Healthy, fast SSD performance",
          "A significant storage I/O latency bottleneck (healthy SSD/SAN reads are typically < 10–15 ms, i.e., < 0.015)",
          "45% free disk space remaining",
          "CPU overheating"
        ],
        answer: 1,
        explain: "Because the counter is measured in seconds, `0.045` = 45 milliseconds — a clear disk latency bottleneck."
      },
      {
        q: "Does **System Insights** require connecting your Windows Server to an Azure Log Analytics Workspace?",
        options: [
          "Yes, it runs exclusively in Azure.",
          "No — System Insights runs predictive ML models completely locally on the Windows Server host.",
          "Yes, it requires Defender for Cloud Plan 2.",
          "Only for CPU forecasting."
        ],
        answer: 1,
        explain: "System Insights runs natively and offline inside Windows Server, accessible via PowerShell and Windows Admin Center."
      }
    ]
  },

  "LAB-22": {
    summary: "For hybrid fleets spanning Hyper-V and Azure, **Azure Monitor Agent (AMA)** paired with **Data Collection Rules (DCR)** is Microsoft's unified telemetry pipeline (completely replacing the retired MMA/OMS agent). DCRs let you specify *exactly* which Windows Event IDs (via XPath filters) and Perf counters get shipped to your Log Analytics Workspace — saving huge ingestion costs — and then query them across all servers in seconds using **KQL**.",
    commandBreakdown: [
      { cmd: "az monitor log-analytics workspace create", why: "Creates the central KQL-queryable telemetry repository in `rg-az802-lab`." },
      { cmd: "Data Collection Rule (DCR) -> Arc Machine Association", why: "Declares WHAT events/counters to collect and WHERE to send them; associating a DCR with an Arc server automatically deploys the AMA extension." },
      { cmd: "Heartbeat | summarize LastSeen=max(TimeGenerated) by Computer | where LastSeen < ago(15m)", why: "Classic KQL alerting query to detect servers whose monitoring agent stopped checking in." }
    ],
    interviewAngle: "If an interviewer asks 'Why did Microsoft replace MMA with Azure Monitor Agent (AMA)?', hit 3 points: (1) **Data Collection Rules (DCR)** filter noisy events BEFORE ingestion (lower cost), (2) Managed Identity auth instead of shared workspace keys, and (3) one unified agent for Azure Monitor, VM Insights, and Microsoft Sentinel.",
    quiz: [
      {
        q: "In Azure Monitor, what controls WHICH specific Windows Event Logs and Performance Counters the Azure Monitor Agent (AMA) collects from an Arc-enabled server?",
        options: [
          "The Log Analytics Workspace legacy 'Agents Configuration' blade",
          "A Data Collection Rule (DCR) associated with the server",
          "Windows Server Update Services",
          "The local hosts file"
        ],
        answer: 1,
        explain: "AMA collects NOTHING until at least one Data Collection Rule (DCR) is associated with the VM or Arc server."
      },
      {
        q: "In KQL, why must you run `summarize LastSeen = max(TimeGenerated) by Computer` BEFORE `where LastSeen < ago(15m)` when checking for offline servers?",
        options: [
          "Because filtering `TimeGenerated < ago(15m)` first would return EVERY server's old heartbeats from 20 minutes ago — including completely healthy online servers!",
          "Because `where` cannot compare dates in KQL.",
          "Because `Heartbeat` only stores offline servers.",
          "To sort results alphabetically."
        ],
        answer: 0,
        explain: "Classic KQL interview & exam trap! Always compute each computer's *latest* heartbeat first, then filter for stale ones."
      },
      {
        q: "Which Windows service confirms the modern Azure Monitor Agent is running on FS01?",
        options: ["HealthService (legacy MMA)", "AzureMonitorAgent", "Wecsvc", "W32Time"],
        answer: 1,
        explain: "`HealthService` was the retired MMA agent; the modern agent service is `AzureMonitorAgent`."
      }
    ]
  },

  "LAB-23": {
    summary: "Real-world sysadmin interviews and Domain 7 (15–20% of AZ-802!) aren't about clicking Next-Next-Finish — they're about staying calm when something breaks and isolating root cause methodically: check DNS & time first, verify secure channel & AD replication (`repadmin`/`dcdiag`), inspect effective RSoP (`gpresult`), and verify Share vs. NTFS intersections.",
    commandBreakdown: [
      { cmd: "repadmin /options DC02 +DISABLE_INBOUND_REPL (then -DISABLE_INBOUND_REPL)", why: "Safely simulates a broken AD replication link so you can see real `repadmin /showrepl` error output and verify recovery with `/syncall /AdeP`." },
      { cmd: "Test-ComputerSecureChannel -Repair -Credential CORP\\Administrator", why: "Instantly repairs a broken domain trust relationship on a member server without manually unjoining, rebooting, and rejoining the domain." },
      { cmd: "Get-SmbShareAccess + (Get-Acl).Access", why: "Displays both permission layers side-by-side so you can spot immediately when Share permissions cap NTFS permissions (or an explicit Deny overrides Allow)." }
    ],
    interviewAngle: "In a troubleshooting interview, narrate your **layered methodology** out loud: Layer 1/2/3 connectivity (`Test-NetConnection`) -> DNS (`Resolve-DnsName`) -> Time (`w32tm /monitor`) -> Auth/Trust (`Test-ComputerSecureChannel`) -> Service/Policy (`gpresult`, `repadmin`, `Get-WinEvent`). Structured thinking beats guessing every time!",
    quiz: [
      {
        q: "A user reports 'The trust relationship between this workstation and the primary domain failed' on FS01. What is the fastest CLI repair?",
        options: [
          "Reinstall Windows Server 2025.",
          "Run `Test-ComputerSecureChannel -Repair -Credential CORP\\Administrator` from a local admin session on FS01.",
          "Restart the DNS Server service on DC01.",
          "Run `gpupdate /force`."
        ],
        answer: 1,
        explain: "`Test-ComputerSecureChannel -Repair` resets the computer account's secure channel password cleanly without unjoining the domain."
      },
      {
        q: "Why does a 10-minute clock difference between FS01 and DC01 break Kerberos logins and AD replication?",
        options: [
          "DNS records expire after 10 minutes.",
          "Kerberos enforces a default maximum clock skew of **5 minutes** to prevent ticket replay attacks.",
          "SMB requires exact millisecond sync.",
          "Hyper-V pauses VMs with clock drift."
        ],
        answer: 1,
        explain: "Always check `w32tm /monitor` when seeing mysterious Kerberos/replication failures — >5 min drift breaks Kerberos completely."
      },
      {
        q: "In `repadmin /syncall DC02 /AdeP`, what do the flags `/A`, `/d`, `/e`, `/P` do?",
        options: [
          "Delete all replication links and rebuild the forest.",
          "Sync **A**ll naming contexts, identify servers by **d**istinguished name, cross **e**nterprise sites, and **P**ush changes outbound from DC02.",
          "Audit deleted objects only.",
          "Restart the NTDS service."
        ],
        answer: 1,
        explain: "`/AdeP` is the sysadmin's favorite push-sync shortcut when verifying an immediate AD change across sites."
      }
    ]
  },

  "LAB-24": {
    summary: "The Capstone validates your entire 5-VM hybrid infrastructure as one cohesive enterprise system — proving that AD DS, DNS/DHCP Failover, Storage Spaces/Dedup, DFS/FSRM, Windows LAPS, Nested Hyper-V, Azure Arc, and Azure Monitor all interoperate cleanly, followed by automated cost-safety cloud cleanup.",
    commandBreakdown: [
      { cmd: ".\\04-Manage-Checkpoints.ps1 -Profile Full -Action Start", why: "Boots DC01 first (so AD/DNS comes up cleanly), then brings up DC02, FS01, HV01, and MGMT01 together (~14 GB RAM on your 32 GB host)." },
      { cmd: ".\\05-Validate-Lab.ps1", why: "Runs machine-readable pass/fail assertions across all 7 AZ-802 domains via PowerShell Remoting — just like real infrastructure-as-code testing (Pester)." },
      { cmd: ".\\06-AzureHybrid-Cleanup.ps1 -ResourceGroupName rg-az802-lab", why: "Disconnects `azcmagent` cleanly and deletes `rg-az802-lab` so you never wake up to a surprise Azure bill." }
    ],
    interviewAngle: "Being able to say in an interview: 'I built a 5-VM Windows Server 2025 Hyper-V homelab automated in PowerShell with differencing disks, automated multi-domain validation scripts, Azure Arc integration, and cost-controlled teardown' is an absolute showstopper story.",
    quiz: [
      {
        q: "When starting the full 5-VM homelab from a powered-off state, why does `04-Manage-Checkpoints.ps1` boot `DC01` first before `FS01`, `HV01`, and `MGMT01`?",
        options: [
          "Hyper-V only allows booting 1 VM per minute.",
          "So Active Directory and DNS are online before member servers boot and attempt domain authentication, GPO refresh, and DFS/LAPS lookups.",
          "DC01 hosts the Hyper-V host's WinNAT switch.",
          "To save disk space."
        ],
        answer: 1,
        explain: "Bringing up a Domain Controller/DNS server first avoids slow member-server boot timeouts and Event Log dependency warnings."
      },
      {
        q: "Why should you run `azcmagent disconnect` BEFORE deleting the Azure Resource Group (or ensure cleanup runs cleanly)?",
        options: [
          "So the local `himds` agent cleanly clears its local managed identity/certificate state and stops retrying dead Azure endpoints.",
          "Azure blocks deleting a resource group containing Arc machines.",
          "Deleting the resource group deletes your local Hyper-V VM.",
          "It is required to renew your 180-day Windows evaluation license."
        ],
        answer: 0,
        explain: "Disconnecting locally keeps your homelab Event Logs clean and makes re-onboarding later effortless."
      },
      {
        q: "On Exam AZ-802, what is the passing scaled score and are you allowed to reference Microsoft Learn during the live exam?",
        options: [
          "800 / 1000, closed-book only",
          "700 / 1000, with built-in open-book access to Microsoft Learn inside the exam interface (for role-based exams, excluding Q&A/profile)",
          "600 / 1000, open internet Google search allowed",
          "900 / 1000, PowerShell ISE open"
        ],
        answer: 1,
        explain: "700/1000 passes! You DO get a built-in Microsoft Learn tab during the exam — practice fast searching, but don't waste exam time looking up basics you already master here."
      }
    ]
  }
});
