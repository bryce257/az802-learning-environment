window.AZ802_DATA = window.AZ802_DATA || {};
window.AZ802_DATA.labGuides = window.AZ802_DATA.labGuides || {};

Object.assign(window.AZ802_DATA.labGuides, {
  "LAB-00": {
    summary: "Instead of manually clicking through Windows Setup five times and risking rogue DHCP packets on your home router, enterprise admins standardize on two core virtualization patterns: isolated NAT networking and Sysprepped read-only parent images (Differencing VHDXs). DISM applies install.wim straight onto a GPT/UEFI disk, while WinNAT gives VMs clean outbound internet access without bridging to your physical LAN.",
    commandBreakdown: [
      { cmd: "New-VMSwitch -SwitchType Internal + New-NetNat", why: "Creates a private host-to-VM virtual switch and adds Network Address Translation on 10.80.2.0/24 so lab VMs reach Azure/Windows Update while keeping lab DHCP completely isolated from your home router." },
      { cmd: "Expand-WindowsImage + bcdboot /f UEFI", why: "Extracts Windows Server 2025 directly from install.wim onto a GPT VHDX and writes UEFI boot files — creating a clean Gen2 image in minutes with zero manual wizard clicks." },
      { cmd: "New-VHD -ParentPath ... -Differencing", why: "Links each VM's OS disk to a read-only parent VHDX so only changed blocks are stored per VM, cutting disk usage by ~75%." },
      { cmd: "Enable-VMTPM + Checkpoint-VM", why: "Adds a virtual TPM (required for BitLocker, Credential Guard, and WS2025 VBS Hotpatching) and snapshots a clean rollback point." }
    ],
    interviewAngle: "Interviewers love asking how you safely test destructive AD/DHCP changes without impacting production. Mentioning isolated virtual switches, immutable gold images (differencing/templates), and application-consistent checkpoints demonstrates operational maturity.",
    quiz: [
      {
        q: "Why did we use an Internal Hyper-V vSwitch + WinNAT (10.80.2.0/24) instead of an External vSwitch bridged to your home Wi-Fi/Ethernet?",
        options: [
          "External vSwitches do not support Windows Server 2025.",
          "It isolates lab DHCP and AD DNS from your home LAN while still allowing outbound internet access for Windows Updates and Azure Arc.",
          "WinNAT automatically installs Active Directory on DC01.",
          "Internal switches double VM network throughput compared to External switches."
        ],
        answer: 1,
        explain: "Bridging a lab DHCP server onto your home network can hand out rogue IPs to your phones/laptops. Internal + WinNAT keeps lab broadcasts strictly inside Hyper-V while still routing outbound traffic to Azure."
      },
      {
        q: "Why must the parent VHDX (`WS2025-Core-Base.vhdx`) be marked Read-Only before creating Differencing Disks?",
        options: [
          "To make Windows boot faster in BIOS mode.",
          "Because modifying a parent VHDX corrupts every child differencing disk that depends on its block offsets.",
          "Hyper-V refuses to start Gen2 VMs unless all disks are read-only.",
          "To enable SMB over QUIC automatically."
        ],
        answer: 1,
        explain: "Differencing disks only store deltas relative to the parent's exact block layout. Any write to the parent breaks the chain and corrupts all child VMs."
      },
      {
        q: "Why did `03-Deploy-LabVMs.ps1` enable a virtual TPM (`Enable-VMTPM`) on every lab VM?",
        options: [
          "vTPM is required for PowerShell Remoting.",
          "vTPM enables BitLocker, Windows Defender Credential Guard, and Virtualization-Based Security (VBS) prerequisites used in Windows Server 2025.",
          "vTPM replaces the need for Dynamic Memory.",
          "vTPM is required to join an Active Directory domain."
        ],
        answer: 1,
        explain: "Modern Windows Server 2025 security features — BitLocker, Credential Guard, and VBS/Hotpatching — rely on Gen2 UEFI + vTPM."
      }
    ]
  },

  "LAB-01": {
    summary: "Windows Server Core removes the local desktop GUI to dramatically shrink the attack surface, RAM footprint (~1.5 GB vs ~3+ GB), and patching reboots. In real enterprise environments, you rarely log onto a server's console — you assign a static IP, DNS, and hostname once, then manage it remotely via PowerShell Remoting (WinRM) or Windows Admin Center.",
    commandBreakdown: [
      { cmd: "$ifIndex = (Get-NetAdapter | Select-Object -First 1).ifIndex", why: "Finds the numeric InterfaceIndex of the VM's primary network adapter and saves it in a variable so subsequent IP/DNS cmdlets target the right NIC without hardcoding names." },
      { cmd: "New-NetIPAddress -IPAddress 10.80.2.10 -PrefixLength 24 -DefaultGateway 10.80.2.1", why: "Assigns a static IPv4 address (/24 = 255.255.255.0) and routes non-local traffic to the WinNAT host gateway (10.80.2.1)." },
      { cmd: "Set-DnsClientServerAddress -ServerAddresses 10.80.2.10,1.1.1.1", why: "Points the future DC to itself (primary) and a fallback public resolver (until AD DNS forwarders take over)." },
      { cmd: "Rename-Computer -NewName 'DC01' -Restart", why: "Sets the server hostname and immediately reboots — ALWAYS rename a server BEFORE promoting it to a Domain Controller." },
      { cmd: "Set-Item WSMan:\\localhost\\Client\\TrustedHosts", why: "Before servers join an AD domain, Kerberos isn't available yet; TrustedHosts lets WinRM authenticate over NTLM inside a workgroup." }
    ],
    interviewAngle: "In interviews, explain WHY Server Core is Microsoft's recommended default: smaller attack surface, fewer monthly security patches/reboots, and lower RAM/CPU overhead — and mention that you manage it remotely via WinRM/PowerShell, WAC, or Azure Arc.",
    quiz: [
      {
        q: "Why did we set `WSMan:\\localhost\\Client\\TrustedHosts` on MGMT01 before joining the Active Directory domain?",
        options: [
          "WinRM never works inside an Active Directory domain without TrustedHosts.",
          "In a workgroup (pre-domain), Kerberos cannot mutually authenticate the remote host, so WinRM blocks outbound HTTP connections unless the IP/host is explicitly trusted.",
          "TrustedHosts opens TCP port 3389 for RDP.",
          "TrustedHosts installs the Active Directory PowerShell module."
        ],
        answer: 1,
        explain: "Once both machines join the same AD domain and you connect by FQDN/hostname, Kerberos handles mutual authentication automatically and TrustedHosts is no longer needed."
      },
      {
        q: "Which default TCP port does HTTP PowerShell Remoting (WinRM) listen on, which we tested with `Test-NetConnection`?",
        options: ["TCP 22", "TCP 445", "TCP 3389", "TCP 5985"],
        answer: 3,
        explain: "WinRM listens on TCP 5985 (HTTP — still encrypted at the message layer when using Kerberos/NTLM!) and TCP 5986 (HTTPS)."
      },
      {
        q: "Why should you always run `Rename-Computer` BEFORE running `Install-ADDSForest`?",
        options: [
          "Renaming a Domain Controller after promotion is complex and risks breaking DNS SRV records, SPNs, and certificates.",
          "PowerShell blocks Install-ADDSForest on randomly generated WIN-* names.",
          "Server Core cannot reboot after AD DS is installed.",
          "Renaming deletes static IP addresses."
        ],
        answer: 0,
        explain: "While renaming a DC is technically possible with `netdom`, it's error-prone and avoided in production. Always set final hostname and static IP before promoting."
      }
    ]
  },

  "LAB-02": {
    summary: "Active Directory Domain Services (AD DS) is a multi-master directory database (NTDS.dit) replicated across Domain Controllers, EXCEPT for 5 special single-master tasks called FSMO roles (Schema Master, Domain Naming Master, PDC Emulator, RID Master, Infrastructure Master). Running at least two DCs ensures authentication, DNS, and SYSVOL survive any single server outage or reboot.",
    commandBreakdown: [
      { cmd: "Install-WindowsFeature AD-Domain-Services, DNS -IncludeManagementTools", why: "Installs the AD DS & DNS binaries and PowerShell modules — note this does NOT promote the server yet!" },
      { cmd: "Install-ADDSForest -DomainName 'corp.az802lab.local' -InstallDns:$true", why: "Creates the very first forest root domain, builds NTDS.dit & SYSVOL, installs AD-integrated DNS, and assigns all 5 FSMO roles to DC01." },
      { cmd: "Install-ADDSDomainController", why: "Promotes DC02 as a replica DC in the existing domain so AD DS and DNS are fault-tolerant." },
      { cmd: "Move-ADDirectoryServerOperationMasterRole", why: "Gracefully transfers FSMO roles while the current holder is online. Adding `-Force` SEIZES a role if the holder is permanently dead." },
      { cmd: "repadmin /replsummary & dcdiag /q", why: "Your go-to health verification commands: `/replsummary` checks replication deltas/errors across all DCs, and `dcdiag /q` prints only failures." }
    ],
    interviewAngle: "Expect two classic interview questions here: (1) Name the 5 FSMO roles (2 forest-wide: Schema, Domain Naming; 3 domain-wide: PDC Emulator, RID, Infrastructure) and explain what breaks if PDC Emulator goes down (time sync, password changes, account lockouts, GPO editing); (2) Transfer vs. Seize.",
    quiz: [
      {
        q: "Which 2 of the 5 FSMO roles exist ONLY ONCE per Active Directory Forest (rather than once per Domain)?",
        options: [
          "PDC Emulator and RID Master",
          "Schema Master and Domain Naming Master",
          "Infrastructure Master and PDC Emulator",
          "Global Catalog and RID Master"
        ],
        answer: 1,
        explain: "Forest-wide (2): Schema Master & Domain Naming Master. Domain-wide (3): PDC Emulator, RID Master, Infrastructure Master."
      },
      {
        q: "Before promoting DC02 as a replica Domain Controller, what MUST DC02's primary DNS server IP point to?",
        options: [
          "1.1.1.1 (Cloudflare public DNS)",
          "10.80.2.10 (DC01's IP, so DC02 can resolve corp.az802lab.local SRV records)",
          "127.0.0.1 exclusively",
          "10.80.2.1 (the NAT router)"
        ],
        answer: 1,
        explain: "To find the existing forest and replicate, DC02 must query an authoritative AD DNS server (DC01). After promotion, best practice is primary = partner DC (DC01), secondary = itself (127.0.0.1)."
      },
      {
        q: "If you seize the RID Master role onto DC02 because DC01 crashed, what MUST you never do afterwards?",
        options: [
          "Run `repadmin /replsummary`.",
          "Power the old DC01 back on and reconnect it to the network without wiping it first.",
          "Back up DC02's System State.",
          "Add a third Domain Controller."
        ],
        answer: 1,
        explain: "Reconnecting a seized FSMO holder (especially RID/Schema/Domain Naming) causes split-brain duplicate SIDs or schema corruption. Always perform metadata cleanup and wipe/rebuild the dead DC."
      }
    ]
  },

  "LAB-03": {
    summary: "AD DS Sites represent physical network locations connected by slower WAN links. Sites control TWO critical behaviors: (1) Client DC Locator — matching a workstation's IP subnet to a Site so it authenticates locally instead of crossing a WAN; and (2) Inter-site AD replication — compressed, scheduled replication over Site Links (default 180 min, minimum 15 min). Read-Only Domain Controllers (RODCs) add physical-theft protection for branch offices by keeping a read-only copy of NTDS.dit and caching ONLY approved users' passwords.",
    commandBreakdown: [
      { cmd: "New-ADReplicationSite & New-ADReplicationSubnet", why: "Defines physical locations (HQ-Site, Branch-Site) and binds IP CIDRs (10.80.2.0/24, 10.80.3.0/24) so clients locate their nearest DC." },
      { cmd: "New-ADReplicationSiteLink -Cost 50 -ReplicationFrequencyInMinutes 15", why: "Controls preferred WAN path (lower Cost wins) and how often inter-site changes replicate (15 min is the minimum interval)." },
      { cmd: "Add-ADDSReadOnlyDomainControllerAccount", why: "Pre-stages an RODC computer object in HQ so a local branch technician (non-Domain Admin) can attach and promote the branch server safely." }
    ],
    interviewAngle: "A very common interview troubleshooting scenario: 'Branch office users complain logins take 30 seconds and traverse the VPN to HQ even though there is a DC in the branch. Why?' Answer: The branch subnet isn't defined and linked to the branch AD Site!",
    quiz: [
      {
        q: "If two Site Links connect Site A and Site C (Link 1 has Cost 100, Link 2 has Cost 50), which link does the KCC prefer for AD replication?",
        options: [
          "Link 1 (higher cost = higher priority)",
          "Link 2 (lower cost = preferred path)",
          "Both equally at all times",
          "Neither; Cost only applies to DNS"
        ],
        answer: 1,
        explain: "Just like OSPF/routing metrics, lower AD Site Link Cost is preferred; higher-cost links act as backup paths."
      },
      {
        q: "How does intra-site replication (DCs in the same site) differ from inter-site replication (DCs in different sites)?",
        options: [
          "Intra-site is uncompressed and change-notification driven (~15 seconds); inter-site is compressed and runs on a schedule (default 180 min, min 15 min).",
          "Inter-site is uncompressed and instantaneous; intra-site runs once per day.",
          "Both are identical; Sites only affect DHCP.",
          "Inter-site only replicates DNS, not user accounts."
        ],
        answer: 0,
        explain: "Within a fast LAN (same site), DCs notify partners within ~15 seconds without compression CPU overhead. Across WANs (different sites), traffic is compressed and scheduled."
      },
      {
        q: "If a branch office RODC is physically stolen, why is the blast radius far smaller than stealing a writable DC?",
        options: [
          "RODCs don't contain any user objects at all.",
          "RODCs hold no Domain Admin password hashes (Denied PRP by default) and only cache credentials for explicitly allowed branch users, which can be immediately audited and reset.",
          "RODCs wipe their own hard drive whenever unplugged.",
          "RODCs use local workgroup accounts instead of Active Directory."
        ],
        answer: 1,
        explain: "RODCs enforce Password Replication Policies (PRP) that deny caching privileged accounts and record exactly which branch credentials were cached so you know exactly which accounts to reset."
      }
    ]
  },

  "LAB-04": {
    summary: "Organizational Units (OUs) exist for two reasons: delegating admin control and linking Group Policy Objects (GPOs). Because GPO-based password policies only work once per domain at the domain root, Fine-Grained Password Policies (PSOs) let you enforce stricter rules on Admins or Service Accounts by targeting security groups. Meanwhile, Group Managed Service Accounts (gMSAs) and Windows Server 2025 Delegated Managed Service Accounts (dMSAs) eliminate static, never-rotated service passwords that attackers love to Kerberoast.",
    commandBreakdown: [
      { cmd: "New-ADOrganizationalUnit -ProtectedFromAccidentalDeletion $true", why: "Creates OUs with an explicit Deny Delete ACL so an admin can't accidentally wipe an entire OU of servers." },
      { cmd: "New-ADFineGrainedPasswordPolicy -Precedence 10", why: "Creates a PSO; if multiple PSOs apply to a user, the LOWEST Precedence number wins (10 beats 20)." },
      { cmd: "Add-KdsRootKey -EffectiveTime ((Get-Date).AddHours(-10))", why: "Initializes the Key Distribution Service root key required by gMSAs/dMSAs. In production it waits 10 hours to replicate to all DCs; backdating by -10 hours lets you test immediately in a single-site lab." },
      { cmd: "New-ADServiceAccount -PrincipalsAllowedToRetrieveManagedPassword", why: "Creates a gMSA whose 240-byte random password auto-rotates every 30 days and can ONLY be retrieved by authorized computer accounts/groups." }
    ],
    interviewAngle: "Interviewers frequently ask: 'How do you stop Kerberoasting against service accounts?' Best answer: Replace human-managed service accounts with gMSAs (or Windows Server 2025 dMSAs) that use auto-rotated 240-byte random passwords and AES Kerberos encryption.",
    quiz: [
      {
        q: "User Alice is affected by two Fine-Grained Password Policies: PSO-A (Precedence 20, MinLength 12) and PSO-B (Precedence 10, MinLength 16). Which PSO wins?",
        options: [
          "PSO-A (higher number wins)",
          "PSO-B (lower Precedence number wins)",
          "Both merge to MinLength 14",
          "The Default Domain Policy overrides both PSOs"
        ],
        answer: 1,
        explain: "For PSOs, a directly linked user PSO beats a group PSO, and among group PSOs the LOWEST Precedence integer wins (10 beats 20)."
      },
      {
        q: "Why did we backdate `Add-KdsRootKey -EffectiveTime` by 10 hours in our lab?",
        options: [
          "Because Eastern Standard Time is 10 hours behind UTC.",
          "Normally AD waits 10 hours before activating a new KDS Root Key so all DCs finish replicating it; backdating lets a small lab create gMSAs immediately.",
          "gMSAs expire after 10 hours unless backdated.",
          "Windows Server 2025 requires KDS keys to be created in the past."
        ],
        answer: 1,
        explain: "Never backdate in a massive multi-site production forest (wait the 10 hours for full replication), but in a 1–2 DC lab it avoids waiting 10 hours."
      },
      {
        q: "Can a Fine-Grained Password Policy (PSO) be linked directly to an Organizational Unit (OU)?",
        options: [
          "Yes, just like a GPO.",
          "No — PSOs can ONLY be applied to Users or Global Security Groups.",
          "Yes, but only on Windows Server 2025.",
          "No — PSOs apply only to Computer accounts."
        ],
        answer: 1,
        explain: "Exam classic! Unlike GPOs (which link to Sites/Domains/OUs), PSOs apply strictly to Users or Global Security Groups."
      }
    ]
  },

  "LAB-05": {
    summary: "Group Policy Objects (GPOs) enforce consistent OS and user configurations across thousands of servers. GPOs evaluate in LSDOU order (Local -> Site -> Domain -> Parent OU -> Child OU), where the LAST applied setting wins unless an earlier GPO is marked 'Enforced' or a child OU sets 'Block Inheritance'. Security Filtering and WMI Filtering narrow which targets apply a GPO inside an OU.",
    commandBreakdown: [
      { cmd: "New-GPO | New-GPLink -Target 'OU=Servers,...'", why: "Creates a GPO container (AD + SYSVOL) and links it to the Servers OU in one pipeline." },
      { cmd: "Set-GPPermission -TargetName 'Authenticated Users' -PermissionLevel GpoRead -Replace", why: "CRITICAL security filtering pattern: removes 'Apply Group Policy' from Authenticated Users while KEEPING 'Read' so computer accounts can still fetch the GPO (MS16-072 requirement)." },
      { cmd: "gpupdate /force & gpresult /r /scope computer", why: "Forces immediate policy refresh and prints the exact Resultant Set of Policy (RSoP) showing Applied vs. Denied GPOs." }
    ],
    interviewAngle: "The #1 real-world GPO bug asked in interviews: 'I scoped a GPO to a specific security group and removed Authenticated Users, and now it won't apply at all!' Knowing that Computer accounts need Read permission on every GPO they process makes you look immediately battle-tested.",
    quiz: [
      {
        q: "A Domain-level GPO sets Password Lockout = 5 and is marked **Enforced**. A Child OU enables **Block Inheritance** and links a GPO setting Password Lockout = 10. Which setting wins?",
        options: [
          "10 (Child OU always wins)",
          "5 (Enforced overrides Block Inheritance and child OU conflicts)",
          "Neither applies; an error is logged",
          "The Local Security Policy wins"
        ],
        answer: 1,
        explain: "Enforced (formerly 'No Override') beats BOTH Block Inheritance and closer-OU conflicts."
      },
      {
        q: "When using Security Filtering to apply a Computer GPO ONLY to `MGMT01$`, what permission must remain on `Authenticated Users` (or `Domain Computers`)?",
        options: [
          "No permission at all (remove completely)",
          "Read permission (without Apply Group Policy)",
          "Edit Settings, Delete, Modify Security",
          "Full Control"
        ],
        answer: 1,
        explain: "Since security update MS16-072, Windows retrieves GPOs using the computer account's context. Without Read access for Authenticated Users or Domain Computers, GPO processing silently skips the GPO."
      },
      {
        q: "Which command generates a detailed HTML report showing every applied GPO, denied GPO, and winning registry setting on a server?",
        options: [
          "gpupdate /report",
          "gpresult /h C:\\Temp\\gpreport.html /f",
          "Get-GPO -Report",
          "dcdiag /test:GPO"
        ],
        answer: 1,
        explain: "`gpresult /h <file.html> /f` is the fastest way to inspect exact RSoP winning settings and filtering reasons."
      }
    ]
  },

  "LAB-06": {
    summary: "Windows Admin Center (WAC) is Microsoft's modern, browser-based replacement for legacy MMC snap-ins (Server Manager, Computer Management, Event Viewer, Disk Management) — built specifically to manage Server Core, Hyper-V clusters, and Azure Hybrid integrations remotely without installing an agent on target servers.",
    commandBreakdown: [
      { cmd: "msiexec /i WindowsAdminCenter.msi /qn SME_PORT=443 SSL_CERTIFICATE_OPTION=generate", why: "Installs WAC silently in Gateway mode on MGMT01 so any admin browser can connect over HTTPS (443)." },
      { cmd: "Get-NetTCPConnection -LocalPort 443 -State Listen", why: "Verifies the WAC web gateway is actively bound and listening on TCP 443." }
    ],
    interviewAngle: "Great interview bonus point: WAC includes a 'View PowerShell scripts' button (`>_`) that shows the exact WinRM PowerShell script WAC runs behind the scenes — proving WAC is simply a secure web front-end over PowerShell Remoting & WMI/CIM.",
    quiz: [
      {
        q: "Does Windows Admin Center require installing a proprietary agent on every managed Server Core node (like DC01 and FS01)?",
        options: [
          "Yes, you must install the WAC Agent MSI on every server.",
          "No — WAC communicates agentlessly over WinRM (Remote PowerShell & WMI/CIM on TCP 5985/5986).",
          "Yes, it requires the Azure Monitor Agent on every server.",
          "No — it communicates via RDP screen scraping."
        ],
        answer: 1,
        explain: "WAC is completely agentless on target servers; it uses native Windows WinRM/PowerShell Remoting and CIM."
      },
      {
        q: "When connecting from your browser to WAC on MGMT01, which then connects to FS01 using your Windows sign-in credentials, what AD configuration avoids credential prompts (double-hop)?",
        options: [
          "Disabling Windows Firewall on DC01",
          "Resource-Based Kerberos Constrained Delegation (RBCD) allowing MGMT01$ to delegate to FS01$",
          "Adding MGMT01 to Protected Users",
          "Enabling SMB 1.0"
        ],
        answer: 1,
        explain: "Because browser -> MGMT01 -> FS01 is a two-hop authentication chain, Kerberos Constrained Delegation lets MGMT01 pass your identity securely to managed servers."
      },
      {
        q: "What is the best place to install Windows Admin Center in Gateway mode?",
        options: [
          "Directly on the PDC Emulator Domain Controller",
          "On a dedicated domain-joined management jumpbox/server (like MGMT01)",
          "On every member server individually",
          "Inside an unjoined DMZ kiosk"
        ],
        answer: 1,
        explain: "Never install management web gateways on Domain Controllers (Tier 0). A dedicated member management server (MGMT01) keeps DCs hardened."
      }
    ]
  },

  "LAB-07": {
    summary: "Just Enough Administration (JEA) solves one of Windows administration's oldest security weaknesses: giving someone full local Administrator or Domain Admin rights just so they can restart a service or inspect DNS. JEA wraps a constrained PowerShell Remoting endpoint around a short allow-list of cmdlets/parameters and executes them under a temporary, ephemeral virtual admin account that vanishes when the session closes.",
    commandBreakdown: [
      { cmd: "New-PSRoleCapabilityFile (.psrc)", why: "Defines WHAT a user is allowed to run (e.g., `Get-Service`, `Get-DnsServerZone`, and `Restart-Service` restricted strictly to `-Name DNS`)." },
      { cmd: "New-PSSessionConfigurationFile (.pssc) -RunAsVirtualAccount", why: "Defines WHO gets which Role Capability (`CORP\\DNS-Operators -> DnsOps`), turns on full command transcripts, and runs commands under a temporary local virtual admin token." },
      { cmd: "Register-PSSessionConfiguration -Name 'DnsOps'", why: "Publishes the constrained WinRM endpoint so users connect with `-ConfigurationName DnsOps`." }
    ],
    interviewAngle: "If an interviewer asks how you implement Least Privilege / Zero Trust for Tier 1 Helpdesk on Windows Servers, explaining JEA (`.psrc` = what, `.pssc` = who + virtual account + transcript logging) will make you stand out immediately.",
    quiz: [
      {
        q: "In JEA, what is the exact difference between a `.psrc` file and a `.pssc` file?",
        options: [
          "`.psrc` defines Role Capabilities (WHAT commands/parameters are visible); `.pssc` defines Session Configuration (WHO maps to which roles + virtual account & logging).",
          "`.pssc` is for Server Core and `.psrc` is for Desktop Experience.",
          "`.psrc` stores encrypted passwords and `.pssc` stores firewall rules.",
          "They are interchangeable aliases."
        ],
        answer: 0,
        explain: "Easy mnemonic: `rc` = Role Capability (capabilities/commands); `sc` = Session Configuration (who connects & session rules)."
      },
      {
        q: "How can a non-admin user (`j.helpdesk`) successfully run `Restart-Service DNS` inside a JEA session without being in the Administrators group?",
        options: [
          "JEA temporarily adds the user permanently to Domain Admins.",
          "JEA executes approved commands using a one-time ephemeral virtual administrator account (`RunAsVirtualAccount`) that exists only for that session.",
          "JEA disables UAC across the entire server.",
          "The DNS service allows anonymous restarts by default."
        ],
        answer: 1,
        explain: "`RunAsVirtualAccount` grants admin privilege strictly inside the constrained session while keeping the user's actual AD account completely unprivileged."
      },
      {
        q: "What happens if `j.helpdesk` connects to the `DnsOps` JEA endpoint and tries to run `Restart-Service Spooler` or `Stop-Computer`?",
        options: [
          "It runs with a warning.",
          "It is immediately blocked because `Stop-Computer` isn't in VisibleCmdlets and `Restart-Service` has ValidateSet = 'DNS'.",
          "It prompts for Domain Admin credentials.",
          "It falls back to cmd.exe."
        ],
        answer: 1,
        explain: "JEA operates on strict default-deny allow-listing down to individual parameter values."
      }
    ]
  },

  "LAB-08": {
    summary: "Azure Arc is the cornerstone of Exam AZ-802's hybrid model: it projects your on-premises Hyper-V or physical Windows Servers into Azure Resource Manager (ARM) so you govern on-prem and cloud VMs identically with Azure RBAC, Tags, Azure Policy, Azure Update Manager, and Microsoft Defender. Windows Server 2025 makes this even bigger by enabling **Hotpatching via Azure Arc** — applying monthly security patches in memory without rebooting (only quarterly baseline reboots!).",
    commandBreakdown: [
      { cmd: "install_windows_azcmagent.ps1", why: "Installs the Azure Connected Machine Agent (`himds`, `GCArcService`, `ExtensionService`) on the server." },
      { cmd: "azcmagent connect --resource-group rg-az802-lab ...", why: "Registers the local server as a `Microsoft.HybridCompute/machines` ARM resource using outbound HTTPS (443) and provisions an Azure Managed Identity." },
      { cmd: "azcmagent show / azcmagent check", why: "Shows live heartbeat status and validates outbound TLS 443 reachability to every required Azure endpoint." },
      { cmd: "Win32_DeviceGuard -> VirtualizationBasedSecurityStatus", why: "Verifies VBS is running (value `2`), which is mandatory for Windows Server 2025 Hotpatching." }
    ],
    interviewAngle: "Interviewers ask: 'Does Azure Arc require opening inbound firewall ports or setting up a Site-to-Site VPN?' Answer: **No!** `azcmagent` initiates outbound-only TLS/HTTPS (TCP 443) connections to Azure (and also supports Azure Private Link if internet egress is restricted).",
    quiz: [
      {
        q: "Which firewall/network connectivity is required for an on-premises server to connect to Azure Arc?",
        options: [
          "Inbound TCP 3389 and TCP 5985 from Azure",
          "Outbound HTTPS (TCP 443) to Azure endpoints (or via Azure Arc Private Link Scope)",
          "An ExpressRoute circuit is mandatory",
          "Inbound TCP 445 (SMB)"
        ],
        answer: 1,
        explain: "Azure Arc uses outbound-only HTTPS (443) initiated by `azcmagent` — zero inbound firewall holes needed!"
      },
      {
        q: "With Windows Server 2025 Hotpatching enabled via Azure Arc + Azure Update Manager, roughly how often does a patched server still require a planned reboot?",
        options: [
          "Never again for the lifetime of the OS",
          "Once every quarter (4 planned baseline reboots per year instead of 12+)",
          "Every week",
          "Every single month"
        ],
        answer: 1,
        explain: "Hotpatch applies security updates in-memory during 8 months of the year, with quarterly baseline cumulative updates requiring a scheduled reboot."
      },
      {
        q: "Which OS security capability MUST be active on a Windows Server 2025 machine to enroll in Hotpatching?",
        options: [
          "Windows Server Update Services (WSUS)",
          "Virtualization-Based Security (VBS)",
          "Desktop Experience GUI",
          "SMB 1.0"
        ],
        answer: 1,
        explain: "VBS is a hard prerequisite for Windows Server 2025 Hotpatching (which is why our homelab enabled Gen2 + vTPM)."
      }
    ]
  },

  "LAB-09": {
    summary: "Nested virtualization lets you run a full Windows Server 2025 Hyper-V host (`HV01`) inside a VM so you can practice host-level Hyper-V cmdlets (`Set-VMHost`, `New-VMSwitch`, Gen2 VMs, online VHDX resizing, and Production Checkpoints) without risking your physical laptop's host configuration.",
    commandBreakdown: [
      { cmd: "Install-WindowsFeature Hyper-V -IncludeManagementTools -Restart", why: "Installs the Type-1 Hyper-V hypervisor and PowerShell module inside HV01." },
      { cmd: "Format-Volume -FileSystem ReFS", why: "ReFS is Microsoft's preferred filesystem for Hyper-V VM storage due to instant VHDX creation/merge (Block Cloning) and data integrity scrubbing." },
      { cmd: "Set-VM -CheckpointType ProductionOnly", why: "Enforces VSS-backed application-consistent checkpoints instead of memory-state Standard checkpoints (critical for AD/SQL/Exchange workloads)." },
      { cmd: "Resize-VHD -SizeBytes 30GB", why: "Expands a SCSI-attached VHDX online without shutting down the Gen2 VM (then extend the partition inside the guest OS)." }
    ],
    interviewAngle: "Be ready to explain Generation 1 vs. Generation 2 VMs (Gen2 = UEFI, Secure Boot, vTPM, SCSI boot, online VHDX resize) and Standard vs. Production Checkpoints (Production uses VSS inside guest OS -> safe for AD/databases).",
    quiz: [
      {
        q: "Why did our host deployment script disable Dynamic Memory on `HV01` (giving it static 4 GB RAM)?",
        options: [
          "Windows Server 2025 doesn't support Dynamic Memory.",
          "Nested Hyper-V hosts cannot reliably use Dynamic Memory on the outer host — static RAM allocation is required for nested virtualization stability.",
          "Dynamic Memory breaks PowerShell Remoting.",
          "Static RAM disables CPU virtualization."
        ],
        answer: 1,
        explain: "Microsoft requires disabling Dynamic Memory (or pinning startup = min = max) on any VM running nested Hyper-V."
      },
      {
        q: "Why is ReFS often chosen over NTFS for Hyper-V VM storage volumes (`V:\\`)?",
        options: [
          "ReFS supports booting Windows OS directly.",
          "ReFS Block Cloning makes creating fixed VHDXs and merging checkpoints almost instantaneous with minimal I/O overhead.",
          "ReFS compresses all VMs to 10% of their size automatically.",
          "NTFS does not support files larger than 4 GB."
        ],
        answer: 1,
        explain: "ReFS Block Cloning accelerates fixed VHDX allocation and checkpoint merges dramatically (note: Windows OS boot partition `C:` still requires NTFS)."
      },
      {
        q: "Can you resize a VHDX attached to a Generation 2 VM while the VM is running?",
        options: [
          "No, the VM must always be powered off.",
          "Yes — Gen2 VMs boot from a virtual SCSI controller, which supports online VHDX expansion (and shrinking to unallocated space).",
          "Only if it is a legacy `.vhd` file.",
          "Only on External vSwitches."
        ],
        answer: 1,
        explain: "Online VHDX resize requires SCSI (all Gen2 VM disks are SCSI) and `.vhdx` format."
      }
    ]
  },

  "LAB-10": {
    summary: "Enterprise Hyper-V hosts don't rely on a single network cable or legacy LBFO NIC Teaming. Windows Server 2025 standardizes on Switch Embedded Teaming (SET), VLAN segmentation, VM NIC security guards (DHCP Guard / Router Guard), and Kerberos + SMB Live Migration for zero-downtime host maintenance.",
    commandBreakdown: [
      { cmd: "New-VMSwitch -EnableEmbeddedTeaming $true", why: "Combines 1–8 identical physical NICs directly inside the Hyper-V virtual switch (SET), supporting RDMA and replacing deprecated LBFO teaming." },
      { cmd: "Set-VMNetworkAdapterVlan -Access -VlanId 20", why: "Tags all traffic from a VM NIC with 802.1Q VLAN 20 transparently without needing VLAN config inside the guest OS." },
      { cmd: "Set-VMNetworkAdapter -DhcpGuard On -RouterGuard On", why: "Blocks rogue DHCP offers and spoofed router advertisements originating from compromised/misconfigured guest VMs." },
      { cmd: "Set-VMHost -VirtualMachineMigrationAuthenticationType Kerberos -VirtualMachineMigrationPerformanceOption SMB", why: "Enables remote-initiated Live Migration (via Kerberos Constrained Delegation) using fast SMB Direct/Multichannel memory transfer." }
    ],
    interviewAngle: "If asked 'LBFO vs. SET on Windows Server Hyper-V?', state clearly: LBFO underneath a Hyper-V vSwitch is deprecated/unsupported; always use Switch Embedded Teaming (SET), which supports up to 8 identical NICs and works with RDMA/SDN.",
    quiz: [
      {
        q: "Which Live Migration performance option takes advantage of RDMA and SMB Multichannel for the fastest memory transfer between Hyper-V hosts?",
        options: ["TCP/IP", "Compression", "SMB", "FTP"],
        answer: 2,
        explain: "Hyper-V Live Migration offers 3 modes: TCP/IP (basic), Compression (great for 1–10 GbE), and SMB (fastest on 10+ GbE / RDMA / SMB Multichannel)."
      },
      {
        q: "Why would you choose Kerberos over CredSSP for Live Migration authentication?",
        options: [
          "Kerberos allows triggering Live Migration remotely from a management jumpbox (MGMT01) via Constrained Delegation; CredSSP requires logging directly into the source host.",
          "CredSSP does not encrypt passwords.",
          "Kerberos requires zero AD configuration.",
          "CredSSP only works on Linux hosts."
        ],
        answer: 0,
        explain: "Remote management from MGMT01/WAC requires Kerberos Constrained Delegation (`cifs` and `Microsoft Virtual System Migration Service`)."
      },
      {
        q: "What is the maximum number of identical physical network adapters supported in a single Switch Embedded Teaming (SET) team?",
        options: ["2", "4", "8", "32"],
        answer: 2,
        explain: "SET supports 1 to 8 identical physical adapters (same manufacturer, model, firmware, and driver)."
      }
    ]
  },

  "LAB-11": {
    summary: "Exam AZ-802 expects you to manage Windows Server not just on Hyper-V, but also as Azure IaaS VMs. The #1 cloud security rule for Windows VMs is NEVER exposing TCP 3389 (RDP) directly to the public internet — deploy with no Public IP, use Azure Bastion or Defender for Cloud Just-In-Time (JIT) access, attach Managed Data Disks for workloads, and automate guest tasks with `az vm run-command` or Custom Script Extensions.",
    commandBreakdown: [
      { cmd: "az vm create --public-ip-address \"\" --image ...2025-datacenter-azure-edition:latest", why: "Deploys a Windows Server 2025 Azure Edition VM with NO public IP address so port 3389 cannot be brute-forced from the internet." },
      { cmd: "az vm disk attach --sku StandardSSD_LRS --new", why: "Attaches a persistent Managed Data Disk (separate from the OS disk and ephemeral temp disk)." },
      { cmd: "az vm run-command invoke --command-id RunPowerShellScript", why: "Executes PowerShell inside the Azure VM through the Azure VM Agent even when the VM has NO public IP and no Bastion deployed!" },
      { cmd: "az group delete -n rg-az802-vm-lab --yes --no-wait", why: "Deletes the VM, OS/data disks, NIC, and VNet in one shot so zero compute or storage charges continue." }
    ],
    interviewAngle: "Interviewers ask: 'You locked yourself out of an Azure Windows VM by misconfiguring the Windows Firewall inside the guest OS, and RDP won't connect. How do you fix it?' Answer: Use Azure `Run Command` (`az vm run-command invoke`) or Azure Serial Console — both bypass the VM's network stack!",
    quiz: [
      {
        q: "Why did `az vm run-command invoke` succeed even though we created the Azure VM with `--public-ip-address \"\"` (no public IP)?",
        options: [
          "Azure temporarily assigns a public IP and opens port 3389.",
          "The Azure Windows VM Agent communicates outbound with the Azure fabric control plane to execute scripts without needing public network exposure.",
          "It connects over your home Hyper-V WinNAT switch.",
          "It uses ICMP ping tunnels."
        ],
        answer: 1,
        explain: "Run Command leverages the Azure VM Agent control channel, making it invaluable for zero-public-IP administration and firewall recovery."
      },
      {
        q: "If you shut down an Azure VM from inside Windows (`Stop-Computer`), does Microsoft stop billing you for compute?",
        options: [
          "Yes, immediately.",
          "No! Shutting down inside the OS leaves the VM in 'Stopped' state still holding Azure hardware; you must **Deallocate** (`az vm deallocate`) or delete the VM to stop compute billing.",
          "Only on Standard_B2s SKUs.",
          "Yes, after 5 minutes."
        ],
        answer: 1,
        explain: "Huge real-world & exam gotcha: 'Stopped' still bills compute; 'Stopped (Deallocated)' stops compute charges (only managed disk storage remains billed)."
      },
      {
        q: "What are the two Microsoft-recommended ways to allow RDP to an Azure Windows Server VM securely?",
        options: [
          "Open TCP 3389 to 0.0.0.0/0 with a complex password",
          "Azure Bastion (no public IP needed) OR Microsoft Defender for Cloud Just-in-Time (JIT) VM access (time-bound, IP-scoped NSG rule)",
          "Change RDP port from 3389 to 3390 on a public IP",
          "Disable Windows Defender Firewall"
        ],
        answer: 1,
        explain: "Security-by-obscurity (changing port numbers) fails automated scanners within minutes; Bastion or JIT + VPN/Private access is the enterprise standard."
      }
    ]
  },

  "LAB-12": {
    summary: "Active Directory literally stops functioning without healthy DNS. Beyond basic A/SRV records, AZ-802 tests enterprise DNS hygiene (Aging + Scavenging to purge dead records), cryptographic authenticity (DNSSEC), and intelligent traffic steering via DNS Policies (Split-Brain / Geo-location responses depending on the client's IP subnet).",
    commandBreakdown: [
      { cmd: "Add-DnsServerPrimaryZone -NetworkId '10.80.2.0/24' -ReplicationScope Forest", why: "Creates an AD-integrated Reverse Lookup Zone (PTR records) replicated safely across all DNS DCs." },
      { cmd: "Set-DnsServerZoneAging + Set-DnsServerScavenging", why: "Two-step stale-record cleanup: Aging stamps/tracks record timestamps on the zone; Scavenging (enabled on one DNS server) actually deletes expired records." },
      { cmd: "Add-DnsServerClientSubnet + Add-DnsServerZoneScope + Add-DnsServerQueryResolutionPolicy", why: "Implements Split-Brain DNS so Branch clients (`10.80.3.0/24`) resolve `portal.app.az802lab.local` to their local server (`10.80.3.80`) while HQ clients resolve to `10.80.2.80`." }
    ],
    interviewAngle: "Classic interview question: 'Why should you enable DNS Scavenging on only ONE Domain Controller instead of all 10 DCs?' Answer: Because AD-integrated zones replicate deletions everywhere anyway; enabling scavenging on all 10 creates unnecessary replication churn and harder audit troubleshooting.",
    quiz: [
      {
        q: "Why does DNS Aging have TWO separate intervals: `No-Refresh` (default 7 days) and `Refresh` (default 7 days)?",
        options: [
          "No-Refresh suppresses redundant AD replication of timestamp updates when healthy clients renew leases; Refresh opens a window for active clients to update their timestamp before scavenging deletes the record.",
          "No-Refresh is for IPv4 and Refresh is for IPv6.",
          "No-Refresh deletes records and Refresh restores them.",
          "They only apply to Conditional Forwarders."
        ],
        answer: 0,
        explain: "Without a No-Refresh interval, every single DHCP renewal would trigger an AD DNS replication write across all DCs."
      },
      {
        q: "How do Conditional Forwarders differ from Stub Zones?",
        options: [
          "Conditional Forwarders use a manually maintained list of target DNS server IPs; Stub Zones dynamically track the authoritative NS/SOA/A glue records of the target zone automatically.",
          "Stub Zones contain a full copy of every A record in the partner zone.",
          "Conditional Forwarders cannot be stored in Active Directory.",
          "Stub Zones encrypt DNS queries."
        ],
        answer: 0,
        explain: "If the partner domain adds or removes DNS servers frequently, a Stub Zone updates its NS list automatically without manual reconfiguration."
      },
      {
        q: "What is the order of components required to build a Split-Brain DNS Policy in Windows Server?",
        options: [
          "DNSSEC -> Reverse Zone -> Root Hint",
          "Client Subnet -> Zone Scope (with alternate record) -> Query Resolution Policy",
          "DHCP Scope -> IPAM -> Stub Zone",
          "Conditional Forwarder -> Scavenging -> Host File"
        ],
        answer: 1,
        explain: "Define WHO is asking (Client Subnet), WHAT alternate answer to return (Zone Scope), and the RULE tying them together (Query Resolution Policy)."
      }
    ]
  }
});
