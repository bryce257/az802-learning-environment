window.AZ802_DATA = window.AZ802_DATA || {};

window.AZ802_DATA.questions = [
  // ===================== DOMAIN 1: AD DS (8 Qs) =====================
  {
    id: "Q-D1-01",
    domain: "D1",
    question: "Your primary Domain Controller (DC01), which held the PDC Emulator and RID Master roles, suffers an unrecoverable motherboard failure and cannot be powered back on. You need DC02 to take over those roles permanently. What should you do?",
    options: [
      "Run Move-ADDirectoryServerOperationMasterRole on DC02 without the -Force switch to transfer the roles cleanly.",
      "Run Move-ADDirectoryServerOperationMasterRole on DC02 with the -Force switch to seize the roles, then perform AD metadata cleanup for DC01.",
      "Promote a new DC with the exact same hostname DC01 to automatically reclaim the FSMO roles.",
      "Demote DC02 and restore System State from a 6-month-old backup of DC01."
    ],
    answer: 1,
    explanation: "When a FSMO role holder is permanently offline, you must SEIZE the roles using Move-ADDirectoryServerOperationMasterRole with -Force (or ntdsutil), never reconnect the dead DC, and perform metadata cleanup to remove DC01's orphaned NTDS records."
  },
  {
    id: "Q-D1-02",
    domain: "D1",
    question: "You deploy a Read-Only Domain Controller (RODC) at a branch office with limited physical security. Branch users complain they cannot authenticate when the WAN link to HQ goes down. What should you configure?",
    options: [
      "Add the branch users' security group to the RODC's Allowed RODC Password Replication Group and prepopulate their password cache.",
      "Add the branch users to the Protected Users group so their passwords cache locally.",
      "Promote the RODC to hold the Infrastructure Master FSMO role.",
      "Disable Kerberos TGT caching on the branch site link."
    ],
    answer: 0,
    explanation: "By default, RODCs do not cache user passwords. Adding the branch users' group to the RODC's Allowed Password Replication Policy (PRP) and prepopulating credentials enables local authentication during WAN outages."
  },
  {
    id: "Q-D1-03",
    domain: "D1",
    question: "You want IT administrators in the 'Tier0-Admins' global security group to require 16-character passwords while standard users remain on the 10-character Default Domain Policy. Both groups have users scattered across multiple OUs. What is the best solution?",
    options: [
      "Create a separate GPO linked to each OU containing IT administrators with a stricter Password Policy.",
      "Create a Fine-Grained Password Policy (Password Settings Object / PSO) and apply it to the Tier0-Admins security group.",
      "Raise the Forest Functional Level and edit the Local Security Policy on every domain controller.",
      "Configure a WMI filter on the Default Domain Policy targeting the Tier0-Admins group."
    ],
    answer: 1,
    explanation: "GPO-based domain password policies only apply at the domain root (one per domain). Fine-Grained Password Policies (PSOs) apply directly to users or global security groups regardless of OU placement."
  },
  {
    id: "Q-D1-04",
    domain: "D1",
    question: "You create a GPO linked to OU=Servers and use Security Filtering to apply it ONLY to a custom security group 'AppServers'. You remove 'Authenticated Users' completely from the Security Filtering tab. Afterwards, the GPO stops applying to any server in AppServers. Why?",
    options: [
      "GPOs linked to OUs cannot filter by security group; they require WMI filters.",
      "Since MS16-072, computer accounts retrieve GPOs in their own security context and require Read permission via 'Authenticated Users' or 'Domain Computers'.",
      "Security Filtering only works when the GPO is marked Enforced.",
      "AppServers must be a Domain Local group rather than a Global group."
    ],
    answer: 1,
    explanation: "Classic exam & real-world gotcha! Removing Authenticated Users strips Read access needed by the computer account to download the GPO. Always keep Read (not Apply) for 'Authenticated Users' or 'Domain Computers' on the Delegation tab."
  },
  {
    id: "Q-D1-05",
    domain: "D1",
    question: "You need an application service running across multiple web servers in different domains/forests to use an automatically rotated, strong password managed by Active Directory on Windows Server 2025. Which Windows Server 2025 feature addresses cross-domain/modern managed service accounts?",
    options: [
      "Standalone Managed Service Account (sMSA)",
      "Delegated / Distributed Managed Service Account (dMSA)",
      "Local System Account with Windows LAPS",
      "Protected Users built-in service template"
    ],
    answer: 1,
    explanation: "Windows Server 2025 introduces dMSAs (Delegated Managed Service Accounts), building on gMSAs to migrate legacy service accounts and restrict credential retrieval strictly to authorized machines via AD-managed keys."
  },
  {
    id: "Q-D1-06",
    domain: "D1",
    question: "A computer located in OU=Kiosks has user-configuration settings that MUST apply to whichever user logs into that kiosk, overriding normal user GPOs linked to the user's own OU. Which GPO feature should you enable on the Kiosk GPO?",
    options: [
      "Block Inheritance on OU=Kiosks",
      "Group Policy Loopback Processing Mode set to Replace",
      "Slow Link Detection disabled",
      "Enforced on the Default Domain Policy"
    ],
    answer: 1,
    explanation: "Loopback Processing in Replace mode discards the user's normal OU User Configuration GPOs and replaces them with the User Configuration settings from GPOs linked to the computer's OU."
  },
  {
    id: "Q-D1-07",
    domain: "D1",
    question: "You have two disconnected Active Directory forests (no forest trust) that must synchronize users into a single Microsoft Entra ID tenant with minimal on-premises server footprint and high availability. Which tool is best suited?",
    options: [
      "Microsoft Entra Cloud Sync with lightweight provisioning agents installed in each forest",
      "A single Microsoft Entra Connect Sync server using Staging Mode",
      "Active Directory Federation Services (AD FS) without synchronization",
      "Windows Admin Center Azure Hybrid Center"
    ],
    answer: 0,
    explanation: "Microsoft Entra Cloud Sync is Microsoft's cloud-orchestrated lightweight agent model designed specifically for disconnected multi-forest topologies and active-active HA without heavy SQL/sync server footprints."
  },
  {
    id: "Q-D1-08",
    domain: "D1",
    question: "In a multi-site AD DS topology, clients in Branch-Site (10.80.3.0/24) keep authenticating against DC01 in HQ-Site over a slow WAN link even though DC02 sits in Branch-Site. What is the most likely missing configuration?",
    options: [
      "DC02 is not the PDC Emulator.",
      "Subnet 10.80.3.0/24 has not been created in AD Sites and Services and associated with Branch-Site.",
      "The DEFAULTIPSITELINK cost is set to 100 instead of 0.",
      "Global Catalog is enabled on DC01."
    ],
    answer: 1,
    explanation: "Domain clients locate their closest DC by matching their IPv4 subnet to an AD Replication Subnet object. Without a matching subnet mapped to Branch-Site, clients fall back to random/HQ DCs."
  },

  // ===================== DOMAIN 2: HYBRID MANAGEMENT (8 Qs) =====================
  {
    id: "Q-D2-01",
    domain: "D2",
    question: "You want to manage 20 on-premises Windows Server 2025 Core machines from Azure Portal using Azure Policy Guest Configuration, Azure Update Manager, and Azure RBAC. Which agent must be installed on each server?",
    options: [
      "Azure Connected Machine Agent (azcmagent)",
      "Legacy Microsoft Monitoring Agent (MMA)",
      "Windows Admin Center Gateway service",
      "Azure File Sync Agent"
    ],
    answer: 0,
    explanation: "Azure Arc-enabled servers use the Azure Connected Machine Agent (azcmagent / himds service) to project on-premises and multi-cloud servers into Azure Resource Manager."
  },
  {
    id: "Q-D2-02",
    domain: "D2",
    question: "You onboard Windows Server 2025 Standard servers to Azure Arc and want to enable Hotpatching via Azure Update Manager to minimize monthly reboots. Which prerequisite must be met on each server?",
    options: [
      "Servers must be converted to Azure Datacenter: Azure Edition VMs in Azure IaaS.",
      "Virtualization-Based Security (VBS) must be enabled, and servers must be enrolled via Azure Arc + Azure Update Manager.",
      "Windows Server Update Services (WSUS) must be installed locally on every server.",
      "Servers must have Desktop Experience installed; Server Core does not support Hotpatching."
    ],
    answer: 1,
    explanation: "Windows Server 2025 brings Hotpatching to on-premises Standard and Datacenter servers via Azure Arc + Azure Update Manager, requiring Virtualization-Based Security (VBS) and quarterly baseline reboots."
  },
  {
    id: "Q-D2-03",
    domain: "D2",
    question: "Helpdesk technicians need to restart the Print Spooler and view Event Logs on FS01 remotely via PowerShell without being added to local Administrators. Which technology fulfills this requirement with virtual temporary admin tokens?",
    options: [
      "CredSSP delegation",
      "Just Enough Administration (JEA) configured with RunAsVirtualAccount",
      "Restricted Admin Mode for RDP",
      "PowerShell Implicit Remoting without a session configuration"
    ],
    answer: 1,
    explanation: "JEA uses a Role Capability file (.psrc) and Session Configuration file (.pssc) with RunAsVirtualAccount = $true so non-admin users can run ONLY approved cmdlets/parameters using an ephemeral virtual admin account."
  },
  {
    id: "Q-D2-04",
    domain: "D2",
    question: "When troubleshooting why an Azure Arc-enabled server shows 'Disconnected' in the Azure Portal, which command-line check on the server verifies outbound HTTPS connectivity and agent status?",
    options: [
      "azcmagent show and azcmagent check",
      "dcdiag /test:Connectivity",
      "Test-WSMan -ComputerName management.azure.com",
      "Get-AzConnectedMachine -LocalOnly"
    ],
    answer: 0,
    explanation: "`azcmagent show` displays the live connection state, resource ID, and last heartbeat, while `azcmagent check` tests required Azure endpoints over outbound TCP 443."
  },
  {
    id: "Q-D2-05",
    domain: "D2",
    question: "You deploy Windows Admin Center (WAC) in Gateway mode on MGMT01 to manage domain-joined Server Core nodes across your environment. Which protocol/ports does WAC use to communicate with the managed Windows Servers?",
    options: [
      "RDP (TCP 3389)",
      "WinRM / PowerShell Remoting (TCP 5985 HTTP or 5986 HTTPS) and WMI/CIM",
      "SNMPv3 (UDP 161)",
      "SSH exclusively (TCP 22)"
    ],
    answer: 1,
    explanation: "Windows Admin Center communicates with managed Windows servers over WinRM (Remote PowerShell & WMI/CIM over TCP 5985/5986) — no proprietary agent is required on target servers."
  },
  {
    id: "Q-D2-06",
    domain: "D2",
    question: "You need to onboard 150 on-premises Windows Servers to Azure Arc automatically via GPO/SCCM without prompting an administrator for interactive device-code login on each server. What identity should you use with `azcmagent connect`?",
    options: [
      "A Microsoft Entra Service Principal assigned the 'Azure Connected Machine Onboarding' role",
      "The on-premises Domain Administrator account",
      "A Global Administrator personal username and password in plaintext",
      "An Azure Storage Account SAS token"
    ],
    answer: 0,
    explanation: "At-scale unattended Azure Arc onboarding uses a least-privilege Microsoft Entra Service Principal granted the 'Azure Connected Machine Onboarding' RBAC role."
  },
  {
    id: "Q-D2-07",
    domain: "D2",
    question: "In Azure Update Manager, you configure a Maintenance Configuration schedule to patch 30 Arc-enabled Windows Servers every third Sunday at 02:00 AM with a 2-hour maintenance window and 'Reboot if required'. What happens if a patch finishes installing at 03:55 AM and needs a reboot?",
    options: [
      "Azure Update Manager immediately aborts all installed updates and rolls back the OS.",
      "If the remaining maintenance window is too short to safely complete a reboot, it may skip/mark the run as needing reboot or extend depending on reboot setting; you should size maintenance windows with buffer.",
      "Azure Update Manager powers off the VM until the next month.",
      "Hotpatching automatically triggers without VBS."
    ],
    answer: 1,
    explanation: "Azure Update Manager reserves time at the end of a maintenance window and does not start new patch installs if insufficient window remains; sizing windows realistically (e.g., 2–3 hrs) prevents incomplete cycles."
  },
  {
    id: "Q-D2-08",
    domain: "D2",
    question: "You run `Invoke-Command -ComputerName FS01 -ScriptBlock { Get-ChildItem \\\\DC01\\SYSVOL }` from MGMT01 and receive 'Access Denied' even though your account has permission on DC01. What is causing this?",
    options: [
      "WinRM is disabled on DC01.",
      "The Kerberos Double-Hop problem: FS01 cannot forward your delegated credentials to a third computer (DC01) unless Kerberos Constrained Delegation, JEA, or CredSSP is configured.",
      "SMB Signing blocks Invoke-Command.",
      "PowerShell Remoting cannot read UNC paths under any circumstance."
    ],
    answer: 1,
    explanation: "By default, Kerberos does not allow a remote session on Server B (FS01) to impersonate your user to Server C (DC01). Resource-based Kerberos Constrained Delegation (RBCD) or JEA is the recommended modern solution."
  },

  // ===================== DOMAIN 3: VIRTUAL MACHINES (8 Qs) =====================
  {
    id: "Q-D3-01",
    domain: "D3",
    question: "You want to install the Hyper-V role inside a Windows Server 2025 VM named HV01 running on a Windows 11/Server Hyper-V host. Which host-side PowerShell cmdlet is required before HV01 can run nested VMs?",
    options: [
      "Set-VM -Name HV01 -AutomaticStartAction Start",
      "Set-VMProcessor -VMName HV01 -ExposeVirtualizationExtensions $true",
      "Enable-VMMigration -ComputerName HV01",
      "Set-VMMemory -VMName HV01 -DynamicMemoryEnabled $true"
    ],
    answer: 1,
    explanation: "Nested virtualization requires exposing Intel VT-x / AMD-V extensions to the guest VM via `Set-VMProcessor -VMName HV01 -ExposeVirtualizationExtensions $true` (and MAC Address Spoofing if nested VMs need external/NAT networking)."
  },
  {
    id: "Q-D3-02",
    domain: "D3",
    question: "You are designing a Windows Server 2025 Hyper-V host with two 10 GbE physical NICs that support RDMA and must provide fault tolerance for VM traffic. Which teaming technology should you deploy?",
    options: [
      "Legacy LBFO NIC Teaming bound underneath an External Hyper-V vSwitch",
      "Switch Embedded Teaming (SET) created directly with New-VMSwitch -EnableEmbeddedTeaming $true",
      "Windows Network Load Balancing (NLB)",
      "Multipath I/O (MPIO)"
    ],
    answer: 1,
    explanation: "Switch Embedded Teaming (SET) is the modern Hyper-V standard (LBFO under Hyper-V vSwitch is deprecated/unsupported in modern Windows Server) and supports RDMA, VMMQ, and SDN."
  },
  {
    id: "Q-D3-03",
    domain: "D3",
    question: "You must take a checkpoint of a production Domain Controller VM running on Hyper-V prior to a risky configuration change. Which checkpoint type is supported and safe for Active Directory (avoiding USN rollback)?",
    options: [
      "Standard Checkpoint (captures memory state)",
      "Production Checkpoint (uses Volume Shadow Copy Service / VSS inside the guest OS and VM-GenerationID)",
      "Exporting the VM while it is paused",
      "Differencing disk snapshot with Integration Services disabled"
    ],
    answer: 1,
    explanation: "Production Checkpoints use VSS inside the guest OS to create an application-consistent backup point without saving raw memory state, and leverage VM-GenerationID so AD DS safely invalidates its InvocationID."
  },
  {
    id: "Q-D3-04",
    domain: "D3",
    question: "Which feature is ONLY available on Generation 2 Hyper-V VMs (and NOT Generation 1)?",
    options: [
      "Dynamic Memory",
      "UEFI Firmware, Secure Boot, vTPM (required for BitLocker/Credential Guard), and SCSI boot",
      "External Virtual Switches",
      "Dynamic VHDX disks"
    ],
    answer: 1,
    explanation: "Generation 2 VMs replace legacy BIOS/IDE emulation with UEFI, Secure Boot, virtual TPM (vTPM), PXE boot over synthetic NICs, and booting directly from SCSI VHDX disks."
  },
  {
    id: "Q-D3-05",
    domain: "D3",
    question: "You need to live-migrate a running VM between two non-clustered Hyper-V hosts (Shared-Nothing Live Migration) while connected remotely from MGMT01 using Hyper-V Manager without needing to log on directly to the host. Which authentication protocol should you configure?",
    options: [
      "CredSSP without delegation",
      "Kerberos with Constrained Delegation configured for cifs and Microsoft Virtual System Migration Service",
      "NTLM v1",
      "Basic HTTP authentication"
    ],
    answer: 1,
    explanation: "Kerberos Constrained Delegation allows initiating Live Migration from a remote management workstation (MGMT01), whereas CredSSP requires logging directly into the source Hyper-V host."
  },
  {
    id: "Q-D3-06",
    domain: "D3",
    question: "You deploy a Windows Server 2025 VM in Azure that must be administered via RDP by your IT team, WITHOUT assigning a Public IP address to the VM and WITHOUT opening port 3389 to the Internet. What should you deploy?",
    options: [
      "Azure Bastion in the virtual network's AzureBastionSubnet",
      "An Azure Load Balancer with a public NAT rule on port 3389",
      "Azure Front Door forwarding TCP 3389",
      "A Static Public IP with Basic SKU"
    ],
    answer: 0,
    explanation: "Azure Bastion provides TLS-encrypted browser/native-client RDP and SSH directly over private IPs inside the VNet, eliminating any need for Public IPs on your Windows Server VMs."
  },
  {
    id: "Q-D3-07",
    domain: "D3",
    question: "You want to prevent a rogue VM on your Hyper-V host from handing out unauthorized IP addresses or spoofing router advertisements on the corporate VLAN. Which VM Network Adapter security settings should you enable?",
    options: [
      "MAC Address Spoofing and Port Mirroring",
      "DHCP Guard and Router Guard",
      "SR-IOV and VMQ",
      "Protected Network only"
    ],
    answer: 1,
    explanation: "`Set-VMNetworkAdapter -DhcpGuard On -RouterGuard On` drops unauthorized DHCP server offers and IPv6/router advertisement packets originating from non-authorized guest VMs."
  },
  {
    id: "Q-D3-08",
    domain: "D3",
    question: "You want rapid lab VM provisioning using minimal disk space on D:\\ by sharing a single read-only Sysprepped Windows Server 2025 VHDX across 5 VMs. Which VHDX type should you create for each VM?",
    options: [
      "Fixed-size VHDX",
      "Differencing VHDX pointing to the read-only parent VHDX",
      "Pass-through physical disk",
      "VHD Set (.vhds)"
    ],
    answer: 1,
    explanation: "Differencing disks store only block-level changes relative to an immutable Sysprepped parent VHDX, cutting lab disk footprint by 75–85% and enabling near-instant VM creation."
  },

  // ===================== DOMAIN 4: NETWORKING (8 Qs) =====================
  {
    id: "Q-D4-01",
    domain: "D4",
    question: "You have an AD-integrated DNS zone `corp.az802lab.local` with stale A records left behind by decommissioned VMs. You enable Aging on the zone properties, but weeks later stale records are still not removed. What did you forget?",
    options: [
      "Converting the zone to a Primary non-AD-integrated zone",
      "Enabling automatic Scavenging on at least one DNS server (Set-DnsServerScavenging -ScavengingState $true)",
      "Disabling dynamic updates on the zone",
      "Creating a Reverse Lookup Zone"
    ],
    answer: 1,
    explanation: "DNS Aging and Scavenging is a two-part setting: you must enable Aging on the zone (No-Refresh + Refresh intervals) AND enable Scavenging on at least one DNS server (typically one DC)."
  },
  {
    id: "Q-D4-02",
    domain: "D4",
    question: "You want DNS queries for `portal.app.az802lab.local` from Branch Office clients (`10.80.3.0/24`) to resolve to `10.80.3.80`, while HQ clients (`10.80.2.0/24`) resolve to `10.80.2.80`. Which Windows Server DNS feature achieves this?",
    options: [
      "DNS Round Robin with Netmask Ordering disabled",
      "DNS Policies using a DNS Client Subnet, Zone Scope, and Query Resolution Policy",
      "A Stub Zone pointing to Branch",
      "DNSSEC Trust Anchors"
    ],
    answer: 1,
    explanation: "Windows Server DNS Policies combine Client Subnets + Zone Scopes + Query Resolution Policies to deliver split-brain and location-aware traffic management."
  },
  {
    id: "Q-D4-03",
    domain: "D4",
    question: "You configure DHCP Failover between DC01 and DC02 for an HQ subnet where both servers sit in the same datacenter and should actively share lease issuance equally. Which Failover Mode should you choose?",
    options: [
      "Hot Standby mode with 5% reserve",
      "Load Balance mode (50/50 split)",
      "Split-Scope 80/20 without failover",
      "DHCP Relay Agent mode"
    ],
    answer: 1,
    explanation: "Load Balance mode (Active/Active) is designed for two DHCP servers in the same site sharing client load. Hot Standby (Active/Passive) is preferred when a central datacenter DHCP server acts as backup for a branch office DHCP server."
  },
  {
    id: "Q-D4-04",
    domain: "D4",
    question: "You want to deploy Windows Server IPAM to centrally monitor and manage DNS and DHCP across 6 Domain Controllers. Which server placement rule MUST you follow?",
    options: [
      "Install IPAM on the PDC Emulator Domain Controller.",
      "Install IPAM on a domain-joined Member Server (never on a Domain Controller).",
      "Install IPAM on a standalone workgroup server outside the domain.",
      "Install IPAM only on servers running DHCP."
    ],
    answer: 1,
    explanation: "IPAM is strictly unsupported on Domain Controllers and should be installed on a dedicated domain-joined member server (such as MGMT01) using GPO-based or manual provisioning."
  },
  {
    id: "Q-D4-05",
    domain: "D4",
    question: "Your on-premises Windows DNS servers need to resolve Azure Private Endpoint FQDNs hosted in Azure Private DNS Zones (e.g., `privatelink.file.core.windows.net`) over a Site-to-Site VPN without deploying IaaS DNS forwarder VMs in Azure. What Azure service should you deploy?",
    options: [
      "Azure Public DNS Zone",
      "Azure DNS Private Resolver (with an Inbound Endpoint referenced by an on-premises Conditional Forwarder)",
      "Azure Traffic Manager",
      "Azure Front Door"
    ],
    answer: 1,
    explanation: "Azure DNS Private Resolver provides managed Inbound Endpoints (so on-prem DNS conditional forwarders can query Azure Private DNS Zones) and Outbound Endpoints (so Azure VNets can query on-prem AD DNS)."
  },
  {
    id: "Q-D4-06",
    domain: "D4",
    question: "You install the DHCP Server role on DC02, create a scope, and activate it, but the DHCP service refuses to lease IP addresses and logs a red warning. What step was missed?",
    options: [
      "Adding DC02 to the DHCP Users local group",
      "Authorizing the DHCP server in Active Directory (`Add-DhcpServerInDC`)",
      "Disabling DNS dynamic updates",
      "Adding a default gateway option 003"
    ],
    answer: 1,
    explanation: "Domain-joined Windows DHCP servers will not service clients until an Enterprise Admin authorizes the server in Active Directory using `Add-DhcpServerInDC`."
  },
  {
    id: "Q-D4-07",
    domain: "D4",
    question: "Clients in Branch-Site (`10.80.3.0/24`) need to obtain IP leases from the centralized DHCP server on DC01 (`10.80.2.10`). Because routers block DHCP broadcast packets (UDP 67/68), what must be configured on the router or RRAS server connecting the two subnets?",
    options: [
      "DNS Conditional Forwarder",
      "DHCP Relay Agent (IP Helper address) pointing to 10.80.2.10",
      "NAT Port Forwarding for TCP 445",
      "ARP Proxy"
    ],
    answer: 1,
    explanation: "A DHCP Relay Agent (IP Helper) intercepts subnet-local DHCP broadcasts (DHCPDISCOVER) and unicasts them to the remote DHCP server along with the GIADDR (gateway IP) so DHCP selects the matching scope."
  },
  {
    id: "Q-D4-08",
    domain: "D4",
    question: "What does DNSSEC protect against on a Windows Server DNS infrastructure?",
    options: [
      "Encrypting all DNS query payloads for user privacy (replacing DoH)",
      "DNS cache poisoning / spoofing by cryptographically signing zone records (RRSIG/DNSKEY) so resolvers can validate authenticity and integrity",
      "Stopping DDoS volumetric bandwidth floods without RRL",
      "Automatically scavenging expired DHCP leases"
    ],
    answer: 1,
    explanation: "DNSSEC provides origin authentication and data integrity via digital signatures (preventing spoofing/cache poisoning), NOT encryption (which is DoH/DoT)."
  },

  // ===================== DOMAIN 5: STORAGE & FILE SERVICES (8 Qs) =====================
  {
    id: "Q-D5-01",
    domain: "D5",
    question: "User Bob is a member of 'Finance-RW' which has Share permission = Change and NTFS permission = Read on `\\\\FS01\\Finance`. What is Bob's effective permission when accessing `\\\\FS01\\Finance` over the network?",
    options: [
      "Change (Share permission overrides NTFS)",
      "Read (when accessing over SMB, the MOST RESTRICTIVE intersection of Share and NTFS permissions applies)",
      "Full Control",
      "Access Denied"
    ],
    answer: 1,
    explanation: "Classic exam rule: Combine all Share permissions (cumulative, except Deny), combine all NTFS permissions (cumulative, except Deny), and then take the MOST RESTRICTIVE between Share and NTFS. Here: Change ∩ Read = Read."
  },
  {
    id: "Q-D5-02",
    domain: "D5",
    question: "Remote employees working from home need to securely mount file shares on a Windows Server 2025 Standard file server directly over the Internet WITHOUT a corporate VPN and WITHOUT opening TCP port 445 on the firewall. Which feature enables this?",
    options: [
      "SMB 1.0 over NetBIOS",
      "SMB over QUIC (UDP 443 with TLS 1.3 certificate authentication)",
      "NFS v4.1 over UDP 2049",
      "BranchCache in Hosted Cache mode"
    ],
    answer: 1,
    explanation: "Windows Server 2025 expands SMB over QUIC to both Standard and Datacenter editions, encapsulating SMB 3.1.1 inside a TLS 1.3 encrypted UDP 443 tunnel — VPN-free and immune to ISP TCP 445 blocks."
  },
  {
    id: "Q-D5-03",
    domain: "D5",
    question: "You want users browsing `\\\\FS01\\Shares` to ONLY see the subfolders they actually have NTFS Read permission to access, hiding confidential HR/Finance folders from unauthorized users. Which SMB share setting should you enable?",
    options: [
      "Continuous Availability",
      "Access-Based Enumeration (ABE)",
      "BranchCache",
      "SMB Direct (RDMA)"
    ],
    answer: 1,
    explanation: "Access-Based Enumeration (`-FolderEnumerationMode AccessBased`) hides files and folders from users who lack NTFS Read/List permissions on them."
  },
  {
    id: "Q-D5-04",
    domain: "D5",
    question: "You need to deploy Azure File Sync to synchronize `F:\\Shares\\Projects` across three branch file servers into a single Azure File Share (`projects-cloud`) with Cloud Tiering enabled. How should the Sync Group be structured?",
    options: [
      "3 Cloud Endpoints and 1 Server Endpoint",
      "1 Cloud Endpoint (the Azure File Share) and 3 Server Endpoints (one per branch file server)",
      "3 separate Storage Sync Services, one per branch",
      "1 Cloud Endpoint connected via DFS-R only"
    ],
    answer: 1,
    explanation: "Every Azure File Sync 'Sync Group' contains EXACTLY ONE Cloud Endpoint (Azure File Share) and one or more Server Endpoints (local Windows Server folders) that sync through it."
  },
  {
    id: "Q-D5-05",
    domain: "D5",
    question: "You want to prevent users from saving `.mp3`, `.exe`, or ransomware `.locked` files into `F:\\Shares\\Finance` AND cap each user's home folder at 2 GB with an email warning at 85%. Which Windows Server role should you configure?",
    options: [
      "Storage Replica",
      "File Server Resource Manager (FSRM) — File Screening and Quotas",
      "Data Deduplication",
      "Windows Server Backup"
    ],
    answer: 1,
    explanation: "FSRM provides Active/Passive File Screens (blocking unwanted file extensions) and Hard/Soft Quotas with automated email/script/event thresholds."
  },
  {
    id: "Q-D5-06",
    domain: "D5",
    question: "You need zero-data-loss (RPO = 0) block-level volume replication between two Windows Server 2025 datacenter nodes connected over a 2 ms RTT fiber link. Which technology and mode should you deploy?",
    options: [
      "DFS Replication (DFS-R)",
      "Storage Replica in Synchronous mode (with dedicated Log and Data GPT volumes of identical size)",
      "Storage Replica in Asynchronous mode",
      "Azure File Sync with Cloud Tiering"
    ],
    answer: 1,
    explanation: "Storage Replica in Synchronous mode guarantees RPO = 0 (writes acknowledge only after committed on both sides) and requires <= 5 ms round-trip latency and identical GPT Data/Log volumes."
  },
  {
    id: "Q-D5-07",
    domain: "D5",
    question: "You are retiring an aging Windows Server 2012 R2 file server with 40 SMB shares, complex NTFS ACLs, and hardcoded client paths. You want to migrate the files, permissions, shares, AND cut over the old server's hostname/IP to a new Windows Server 2025 host with minimal disruption. Which tool is purpose-built for this?",
    options: [
      "Storage Migration Service (SMS) via Windows Admin Center",
      "XCOPY /E /H",
      "DiskPart Extend",
      "Azure Migrate Server Assessment only"
    ],
    answer: 0,
    explanation: "Storage Migration Service (SMS) inventories legacy file servers, transfers files + NTFS/share permissions, and performs identity cutover (moving the old hostname/IP onto the new server)."
  },
  {
    id: "Q-D5-08",
    domain: "D5",
    question: "You enable Data Deduplication on volume `G:` on FS01 and copy 10 identical 500 MB ISO files into `G:\\ISOs`. You immediately run `Start-DedupJob -Volume G: -Type Optimization`, but 0 files are optimized. Why?",
    options: [
      "Data Deduplication cannot optimize files larger than 100 MB.",
      "The default `MinimumFileAgeDays` is 3 days, so brand-new files are skipped until they age (unless lowered to 0 for testing).",
      "NTFS does not support Data Deduplication.",
      "Volume G: must be offline during optimization."
    ],
    answer: 1,
    explanation: "By default, Windows Data Deduplication skips files modified within the last 3 days (`MinimumFileAgeDays = 3`) to avoid thrashing hot active files."
  },

  // ===================== DOMAIN 6: SECURITY (8 Qs) =====================
  {
    id: "Q-D6-01",
    domain: "D6",
    question: "You want every domain-joined Windows Server 2025 member server to automatically rotate its local Administrator password every 30 days and store the encrypted password directly inside Active Directory without deploying legacy third-party DLLs. What should you deploy?",
    options: [
      "Group Policy Preferences (cPassword) Local Users and Groups",
      "Native Windows LAPS (Update-LapsADSchema + ADPasswordEncryptionEnabled = 1 via GPO)",
      "gMSA assigned as the local built-in Administrator",
      "Credential Manager roaming profiles"
    ],
    answer: 1,
    explanation: "Native Windows LAPS is built directly into Windows Server 2025/2022/11, supports encrypted password storage in AD DS (`msLAPS-EncryptedPassword`) or Entra ID, and replaces deprecated GPP passwords."
  },
  {
    id: "Q-D6-02",
    domain: "D6",
    question: "You add your Domain Admin account `a.admin` to the built-in AD DS `Protected Users` security group. Which security hardening effect happens automatically?",
    options: [
      "The account is blocked from authenticating with NTLM, DES/RC4 Kerberos encryption, credential delegation, and cached offline logons; Kerberos TGT lifetime is capped at 4 hours.",
      "The account's password never expires.",
      "The account is automatically granted local admin rights on all workstations.",
      "The account can only authenticate via LDAP simple bind."
    ],
    answer: 0,
    explanation: "Members of `Protected Users` cannot use NTLM, weak Kerberos ciphers, CredSSP/delegation, or cached logons — dramatically reducing pass-the-hash and credential theft risk."
  },
  {
    id: "Q-D6-03",
    domain: "D6",
    question: "Which security technology uses Virtualization-Based Security (VBS) to isolate LSASS secrets (NTLM hashes and Kerberos TGTs) inside a hardware-isolated container so Mimikatz/credential-dumping tools cannot extract them from memory?",
    options: [
      "BitLocker Drive Encryption",
      "Windows Defender Credential Guard",
      "Windows Firewall Connection Security Rules",
      "File Server Resource Manager"
    ],
    answer: 1,
    explanation: "Credential Guard leverages VBS (Hyper-V isolated secure kernel) to keep NTLM hashes and Kerberos TGTs out of standard OS memory where LSASS dumpers operate. On Windows Server 2025 it is supported/enabled by default on capable hardware."
  },
  {
    id: "Q-D6-04",
    domain: "D6",
    question: "You want to apply and continuously prevent drift from Microsoft's recommended Windows Server 2025 security baseline on Server Core nodes using native PowerShell cmdlets (`Set-OSConfigDesiredConfiguration`). Which tool provides this?",
    options: [
      "Microsoft.OSConfig module",
      "sconfig.cmd option 10",
      "Disk Cleanup",
      "Windows Admin Center Performance Monitor"
    ],
    answer: 0,
    explanation: "Windows Server 2025 introduces built-in `OSConfig` security baselines (`Get-OSConfigDesiredConfiguration` / `Set-OSConfigDesiredConfiguration`) with automated drift remediation alongside the Security Compliance Toolkit (Policy Analyzer / LGPO)."
  },
  {
    id: "Q-D6-05",
    domain: "D6",
    question: "You want to restrict your file server FS01 so that ONLY signed, IT-approved binaries and scripts can execute on the OS, blocking unknown zero-day ransomware executables even if launched by an administrator. Which Windows security feature enforces this?",
    options: [
      "Windows Defender Firewall Inbound Rules",
      "Application Control for Business (formerly Windows Defender Application Control / WDAC)",
      "BitLocker Network Unlock",
      "SMB Signing"
    ],
    answer: 1,
    explanation: "Application Control for Business (WDAC) enforces kernel- and user-mode code integrity policies using certificates/hashes so unauthorized binaries cannot run — even under admin privileges."
  },
  {
    id: "Q-D6-06",
    domain: "D6",
    question: "You want to detect Pass-the-Ticket, Golden Ticket, DCSync, and Kerberoasting attacks targeting your on-premises Active Directory Domain Controllers in real time. Which Microsoft cloud security service should you deploy onto your DCs?",
    options: [
      "Microsoft Defender for Identity (sensor installed directly on Domain Controllers)",
      "Azure DDoS Protection Standard",
      "Azure Application Gateway WAF",
      "Windows Defender SmartScreen"
    ],
    answer: 0,
    explanation: "Microsoft Defender for Identity runs a lightweight sensor directly on Domain Controllers (and AD FS/AD CS servers) to inspect AD traffic and security events for Golden Ticket, DCSync, Kerberoasting, and reconnaissance."
  },
  {
    id: "Q-D6-07",
    domain: "D6",
    question: "You enable Microsoft Defender for Servers on your Azure subscription containing Arc-enabled Windows Servers. You need Just-in-Time (JIT) VM access, File Integrity Monitoring (FIM), and 500 MB/day free security log ingestion per server. Which Defender for Servers tier is required?",
    options: [
      "Defender for Cloud Foundational CSPM (Free)",
      "Defender for Servers Plan 1",
      "Defender for Servers Plan 2",
      "Azure Update Manager Basic"
    ],
    answer: 2,
    explanation: "Defender for Servers Plan 2 includes Defender for Endpoint PLUS cloud-native extras: JIT VM access, File Integrity Monitoring, Adaptive Application Controls, and 500 MB/node/day Log Analytics allowance."
  },
  {
    id: "Q-D6-08",
    domain: "D6",
    question: "You need to ensure all network traffic between MGMT01 and FS01 is mutually authenticated by machine Kerberos certificates and encrypted at the IP layer regardless of application protocol. What should you configure in Windows Defender Firewall?",
    options: [
      "An Inbound Port Allow rule on TCP 443",
      "A Connection Security Rule (IPsec) configured with Computer Kerberos authentication and Require Encryption",
      "Disabling the Domain Firewall Profile",
      "DNSSEC on the local hosts file"
    ],
    answer: 1,
    explanation: "Windows Defender Firewall Connection Security Rules configure IPsec authentication and encryption (AH/ESP) transparently between hosts at the IP layer."
  },

  // ===================== DOMAIN 7: MONITOR & TROUBLESHOOT (8 Qs) =====================
  {
    id: "Q-D7-01",
    domain: "D7",
    question: "You need to collect Windows Security and System event logs plus CPU/Memory performance counters from 40 Azure Arc-enabled Windows Servers into an Azure Log Analytics Workspace using the current, supported Microsoft architecture. What should you deploy?",
    options: [
      "Legacy Log Analytics Agent (MMA / OMS) configured with Workspace ID & Key",
      "Azure Monitor Agent (AMA) paired with a Data Collection Rule (DCR) associated with the Arc servers",
      "Azure Diagnostics Extension (WAD) only",
      "PerfMon emailing .blg files to Azure Blob Storage"
    ],
    answer: 1,
    explanation: "Azure Monitor Agent (AMA) + Data Collection Rules (DCR) replaced the retired MMA/OMS agent, giving granular per-server/per-event filtering and multi-homing support."
  },
  {
    id: "Q-D7-02",
    domain: "D7",
    question: "You want to centralize critical event logs from 300 domain-joined Windows Servers onto MGMT01 on-premises WITHOUT manually adding all 300 server hostnames to the collector configuration. Which Windows Event Collector (WEC) subscription type should you use?",
    options: [
      "Collector-Initiated Subscription",
      "Source-Initiated Subscription configured via Group Policy (SubscriptionManager setting)",
      "Event Viewer 'Attach Task to This Event'",
      "Syslog over UDP 514"
    ],
    answer: 1,
    explanation: "Source-Initiated Windows Event Forwarding (WEF) lets domain computers push events automatically to the WEC server based on a GPO `SubscriptionManager` URI — ideal for dynamic/large fleets."
  },
  {
    id: "Q-D7-03",
    domain: "D7",
    question: "You suspect disk storage latency is causing database slowdowns on FS01. Which Performance Monitor counter best measures raw I/O latency per disk read operation (where >20–25 ms sustained indicates a bottleneck)?",
    options: [
      "\\Memory\\Pages/sec",
      "\\LogicalDisk(F:)\\Avg. Disk sec/Read",
      "\\Processor(_Total)\\% Idle Time",
      "\\Network Interface(*)\\Bytes Total/sec"
    ],
    answer: 1,
    explanation: "`Avg. Disk sec/Read` and `Avg. Disk sec/Write` directly measure storage response time in seconds (e.g., 0.005 = 5 ms healthy SSD; >0.025 = 25 ms+ disk bottleneck)."
  },
  {
    id: "Q-D7-04",
    domain: "D7",
    question: "A member server FS01 reports 'The trust relationship between this workstation and the primary domain failed' when domain users attempt to sign in. What is the fastest non-destructive PowerShell cmdlet to fix this without re-imaging or unjoining/rejoining manually?",
    options: [
      "dcpromo /forceremoval",
      "Test-ComputerSecureChannel -Repair -Credential CORP\\Administrator",
      "Reset-ADServiceAccountPassword",
      "Clear-DnsServerCache"
    ],
    answer: 1,
    explanation: "`Test-ComputerSecureChannel -Repair -Credential <DomainAdmin>` resets the computer account's secure channel password directly with the Domain Controller without needing a full unjoin/rejoin reboot cycle."
  },
  {
    id: "Q-D7-05",
    domain: "D7",
    question: "You want to use built-in machine learning directly on a standalone Windows Server 2025 host (no Azure connectivity required) to forecast when storage volumes or CPU capacity will run out over the next 30 days. Which Windows Server feature does this?",
    options: [
      "System Insights",
      "Resource Monitor",
      "Task Manager App History",
      "Reliability Monitor"
    ],
    answer: 0,
    explanation: "System Insights brings local predictive analytics directly to Windows Server (CPU, Networking, Total Storage, and Volume capacity forecasting) accessible via PowerShell (`Get-InsightsCapability`) and Windows Admin Center."
  },
  {
    id: "Q-D7-06",
    domain: "D7",
    question: "AD DS replication between DC01 and DC02 fails with error 8614 ('The Active Directory Domain Services cannot replicate with this server because the time since the last replication with this server has exceeded the tombstone lifetime'). Why did this happen and what is the safest resolution?",
    options: [
      "DC02's DNS forwarder expired; restart the DNS Server service.",
      "DC02 was offline longer than the forest tombstone lifetime (typically 180 days) and may hold lingering objects; demote/rebuild DC02 cleanly instead of forcing replication.",
      "DC01 ran out of DHCP leases; expand the scope.",
      "Disable Windows Firewall on TCP 80."
    ],
    answer: 1,
    explanation: "Exceeding tombstone lifetime risks re-animating deleted objects (lingering objects). The safest Microsoft-recommended fix is demoting (or metadata-cleaning) and re-promoting the stale DC."
  },
  {
    id: "Q-D7-07",
    domain: "D7",
    question: "Which command generates a complete HTML Resultant Set of Policy (RSoP) report showing applied GPOs, denied GPOs, WMI filter outcomes, and winning settings on a server?",
    options: [
      "gpupdate /sync",
      "gpresult /h C:\\Temp\\gpreport.html /f",
      "Get-GPO -All",
      "dcdiag /test:NetLogons"
    ],
    answer: 1,
    explanation: "`gpresult /h <path.html> /f` outputs the richest diagnostic report of exactly which Computer and User GPOs won, which were filtered/denied, and why."
  },
  {
    id: "Q-D7-08",
    domain: "D7",
    question: "In an Azure Log Analytics Workspace receiving data from your Arc-enabled Windows Servers, which KQL query identifies servers that have NOT sent a heartbeat in the last 15 minutes?",
    options: [
      "Heartbeat | summarize LastSeen = max(TimeGenerated) by Computer | where LastSeen < ago(15m)",
      "Heartbeat | where TimeGenerated > ago(15m) | count",
      "Perf | summarize avg(CounterValue) by Computer",
      "Event | where EventID == 4624 | top 10 by TimeGenerated"
    ],
    answer: 0,
    explanation: "Grouping (`summarize LastSeen = max(TimeGenerated) by Computer`) first finds each server's most recent heartbeat, and then `where LastSeen < ago(15m)` isolates offline/stalled agents!"
  }
];
