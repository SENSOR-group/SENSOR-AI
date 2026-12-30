import type {CyberReferenceDoc} from '../types';
import {sha256Hex} from './storage';

export const CYBER_REFERENCE_DOCS: CyberReferenceDoc[] = [
  {
    id: 'ref-networking',
    category: 'Networking',
    title: 'Networking, IP Addressing & OSI Essentials',
    summary: 'Core mental model for troubleshooting local networks, subnets, DNS resolution, and packet flow.',
    points: [
      'Private RFC1918 IPv4 blocks: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16.',
      'TCP provides ordered reliable streams (3-way handshake: SYN, SYN-ACK, ACK); UDP is connectionless and low-latency.',
      'DNS resolves domain names via A (IPv4), AAAA (IPv6), MX (mail), TXT (SPF/DKIM/DMARC), and CNAME records.',
      'Always verify local gateway, subnet mask, DNS resolver, and MTU when diagnosing dropped connectivity.',
    ],
    commands: [
      {cmd: 'ip addr show', desc: 'Inspect active network interfaces and local IP addresses'},
      {cmd: 'ip route', desc: 'Show kernel routing table and default gateway'},
      {cmd: 'dig example.com A +short', desc: 'Query DNS A records concisely'},
    ],
  },
  {
    id: 'ref-ports',
    category: 'Networking',
    title: 'Common Ports & Authorized Service Verification',
    summary: 'High-value TCP/UDP ports to inspect during defensive hardening of systems you own.',
    points: [
      '22/TCP (SSH): Prefer key-based auth, disable password/root login, enable fail2ban.',
      '53/TCP+UDP (DNS): Restrict zone transfers (AXFR) and validate DNSSEC where possible.',
      '80/TCP (HTTP) & 443/TCP (HTTPS): Enforce TLS 1.3 redirects and HSTS headers.',
      '445/TCP (SMB) & 3389/TCP (RDP): Never expose directly to the public internet.',
      '5432/TCP (PostgreSQL) & 27017/TCP (MongoDB): Bind strictly to localhost or private VPC interfaces.',
    ],
  },
  {
    id: 'ref-linux',
    category: 'Linux',
    title: 'Essential Linux Defensive Commands',
    summary: 'Safe daily inspection commands for auditing permissions, open sockets, processes, and logs.',
    commands: [
      {cmd: 'ss -tulpn', desc: 'List listening TCP/UDP sockets and owning processes'},
      {cmd: 'ps aux --sort=-%cpu | head -n 10', desc: 'Check top CPU-consuming processes'},
      {cmd: 'find / -perm -4000 2>/dev/null', desc: 'Audit SUID binaries on your local Linux host'},
      {cmd: 'journalctl -u ssh -n 50 --no-pager', desc: 'Review recent SSH daemon authentication logs'},
      {cmd: 'chmod 600 ~/.ssh/authorized_keys', desc: 'Lock down SSH key file permissions'},
    ],
    points: [
      'Principle of least privilege: Avoid running routine tasks or scripts as root.',
      'Verify script checksums (sha256sum) before executing downloaded tooling.',
    ],
  },
  {
    id: 'ref-nmap',
    category: 'Tools',
    title: 'Nmap Basics for Authorized Audits',
    summary: 'Use Nmap exclusively on networks and devices you own or have written authorization to test.',
    commands: [
      {cmd: 'nmap -sn 192.168.1.0/24', desc: 'Host discovery ping sweep across your local LAN'},
      {cmd: 'nmap -sV --top-ports 100 127.0.0.1', desc: 'Identify service versions on top 100 local ports'},
      {cmd: 'nmap --reason -p 22,80,443 <owned-host>', desc: 'Verify port state and packet response reason'},
    ],
    points: [
      'Always document scope, IP range, time window, and written permission before scanning.',
      'Close or firewall any unexpected listening port revealed by your baseline scan.',
    ],
  },
  {
    id: 'ref-wireshark',
    category: 'Tools',
    title: 'Wireshark Display Filters',
    summary: 'Quickly isolate DNS queries, TLS handshakes, HTTP anomalies, and retransmissions.',
    commands: [
      {cmd: 'dns.flags.response == 1', desc: 'Show DNS response packets only'},
      {cmd: 'tcp.flags.syn == 1 && tcp.flags.ack == 0', desc: 'Track new outbound/inbound TCP connection attempts'},
      {cmd: 'http.request.method == "POST"', desc: 'Inspect unencrypted HTTP POST requests on lab traffic'},
      {cmd: 'tls.handshake.type == 1', desc: 'Inspect TLS ClientHello and SNI hostnames'},
    ],
    points: [
      'Capture only traffic on interfaces you are authorized to monitor.',
      'Pair tcp.analysis.retransmission filters with MTU checks to diagnose slow links.',
    ],
  },
  {
    id: 'ref-ir',
    category: 'Incident Response',
    title: 'Incident Response Playbook (6 Phases)',
    summary: 'Structured defensive workflow when investigating suspicious device or server activity.',
    points: [
      '1. Preparation: Maintain offline backups, strong MFA, baseline port inventories, and encrypted vaults.',
      '2. Identification: Correlate timestamps across auth logs, DNS queries, and running processes.',
      '3. Containment: Isolate compromised endpoints from Wi-Fi/LAN without wiping volatile evidence.',
      '4. Eradication: Remove unauthorized persistence mechanisms, rotate exposed tokens, patch root causes.',
      '5. Recovery: Restore from verified clean backups and monitor closely for repeat indicators.',
      '6. Lessons Learned: Record root cause, detection gaps, and preventive hardening updates.',
    ],
  },
  {
    id: 'ref-malware',
    category: 'Defense',
    title: 'Malware Behavior & Android Hardening',
    summary: 'Key indicators of malicious Android apps and practical mobile defense practices.',
    points: [
      'Be cautious of apps requesting Accessibility Service, Notification Access, or Device Admin without clear need.',
      'Install APKs only from trusted signed sources and verify SHA-256 hashes for sideloaded builds.',
      'Watch for unusual background battery drain, unexpected outbound data spikes, or overlay prompts.',
      'Keep Google Play Protect enabled, OS security patches current, and private lock screen notifications masked.',
    ],
  },
];

export interface UrlAnalysisResult {
  url: string;
  riskLevel: 'Low' | 'Medium' | 'High';
  score: number;
  indicators: string[];
  recommendations: string[];
}

export function analyzeUrlLocally(rawInput: string): UrlAnalysisResult {
  const input = rawInput.trim();
  const indicators: string[] = [];
  const recommendations: string[] = [];
  let score = 0;

  let parsed: URL | null = null;
  try {
    parsed = new URL(input.startsWith('http') ? input : `https://${input}`);
  } catch {
    return {
      url: input,
      riskLevel: 'Medium',
      score: 45,
      indicators: ['Malformed or non-standard URL syntax detected.'],
      recommendations: ['Do not open this string in a browser. Verify the exact link source directly.'],
    };
  }

  const host = parsed.hostname.toLowerCase();
  const full = parsed.href.toLowerCase();

  if (parsed.protocol === 'http:') {
    score += 25;
    indicators.push('Uses unencrypted HTTP instead of HTTPS.');
    recommendations.push('Avoid entering passwords or personal data over plain HTTP.');
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    score += 35;
    indicators.push('Hostname is a raw IPv4 address rather than a registered domain.');
  }

  if (host.includes('xn--')) {
    score += 35;
    indicators.push('Uses Punycode (IDN) encoding, often abused for lookalike homograph domains.');
  }

  if (parsed.username || parsed.password || full.includes('@')) {
    score += 30;
    indicators.push('Contains an "@" credential prefix which can mask the real destination host.');
  }

  const suspiciousTlds = ['.zip', '.mov', '.tk', '.ml', '.ga', '.cf', '.gq', '.xyz', '.top', '.click', '.support', '.rest'];
  if (suspiciousTlds.some((tld) => host.endsWith(tld))) {
    score += 20;
    indicators.push(`Domain uses a frequently abused TLD (${host.slice(host.lastIndexOf('.'))}).`);
  }

  const subdomainCount = host.split('.').length - 2;
  if (subdomainCount >= 3) {
    score += 20;
    indicators.push(`Excessive subdomain depth (${subdomainCount} subdomains), often used to mimic trusted brands.`);
  }

  const lureTerms = ['login', 'verify', 'update-account', 'secure-bank', 'password', 'otp', 'suspended', 'wallet', 'claim', 'signin'];
  const matchedLures = lureTerms.filter((term) => full.includes(term));
  if (matchedLures.length > 0 && !['google.com', 'github.com', 'microsoft.com', 'apple.com'].includes(host)) {
    score += Math.min(30, matchedLures.length * 12);
    indicators.push(`Contains credential/urgency keywords: ${matchedLures.join(', ')}.`);
  }

  if (host.length > 40) {
    score += 12;
    indicators.push('Unusually long hostname increases visual spoofing risk.');
  }

  if (input.length > 140) {
    score += 10;
    indicators.push('Long query string may conceal redirect targets or tracking tokens.');
  }

  if (['paypa1', 'g00gle', 'arnazon', 'micr0soft', 'app1e', 'faceb00k', 'instagrarn', 'whatsap'].some((k) => host.includes(k))) {
    score += 45;
    indicators.push('Potential typosquatting / character-substitution brand impersonation detected.');
  }

  if (indicators.length === 0) {
    indicators.push('No obvious heuristic phishing, IP-host, or obfuscation indicators found locally.');
    recommendations.push('Still confirm the sender identity and certificate validity before submitting credentials.');
  } else {
    recommendations.push('Open the official site/app manually instead of clicking this link.');
    recommendations.push('Verify domain age and DNS records in a safe isolated environment.');
  }

  const cappedScore = Math.min(100, score);
  const riskLevel: 'Low' | 'Medium' | 'High' =
    cappedScore >= 50 ? 'High' : cappedScore >= 22 ? 'Medium' : 'Low';

  return {url: parsed.href, riskLevel, score: cappedScore, indicators, recommendations};
}

export interface LogAnalysisResult {
  lineCount: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  findings: Array<{severity: 'info' | 'warning' | 'critical'; title: string; detail: string}>;
  topIps: Array<{ip: string; count: number}>;
}

export function analyzeLogsLocally(rawLogs: string): LogAnalysisResult {
  const lines = rawLogs.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const ipCounts = new Map<string, number>();
  let failedLogins = 0;
  let sqliHits = 0;
  let xssHits = 0;
  let traversalHits = 0;
  let scanHits = 0;
  let rootAttempts = 0;

  const ipRegex = /\b(?:\d{1,3}\.){3}\d{1,3}\b/g;

  for (const line of lines) {
    const low = line.toLowerCase();
    const ips = line.match(ipRegex);
    if (ips) {
      for (const ip of ips) {
        ipCounts.set(ip, (ipCounts.get(ip) || 0) + 1);
      }
    }
    if (/(failed password|authentication failure|invalid user|401 unauthorized|403 forbidden)/.test(low)) {
      failedLogins++;
    }
    if (/(invalid user root|for root from|sudo:.*authentication failure)/.test(low)) {
      rootAttempts++;
    }
    if (/(union\s+select|or\s+1=1|sleep\(|drop\s+table|%27|%20or%20)/.test(low)) {
      sqliHits++;
    }
    if (/(<script|javascript:|onerror=|%3cscript)/.test(low)) {
      xssHits++;
    }
    if (/(\.\.\/|\.\.%2f|\/etc\/passwd|win\.ini)/.test(low)) {
      traversalHits++;
    }
    if (/(nmap|nikto|sqlmap|dirbuster|gobuster|masscan)/.test(low)) {
      scanHits++;
    }
  }

  const findings: LogAnalysisResult['findings'] = [];
  if (failedLogins >= 3) {
    findings.push({
      severity: failedLogins >= 8 ? 'critical' : 'warning',
      title: `Repeated authentication failures (${failedLogins} events)`,
      detail: 'Pattern consistent with brute-force or credential-stuffing activity. Review fail2ban rules and enforce key-based auth.',
    });
  }
  if (rootAttempts > 0) {
    findings.push({
      severity: 'warning',
      title: `Direct root/privileged login probes (${rootAttempts})`,
      detail: 'Disable PermitRootLogin in sshd_config and restrict administrative access to a VPN or bastion.',
    });
  }
  if (sqliHits > 0) {
    findings.push({
      severity: 'critical',
      title: `SQL injection probe signatures (${sqliHits})`,
      detail: 'Confirm all database queries use parameterized statements and enable WAF rule alerting.',
    });
  }
  if (xssHits > 0) {
    findings.push({
      severity: 'warning',
      title: `XSS payload patterns (${xssHits})`,
      detail: 'Ensure contextual output encoding and a strict Content-Security-Policy header.',
    });
  }
  if (traversalHits > 0) {
    findings.push({
      severity: 'critical',
      title: `Path traversal attempts (${traversalHits})`,
      detail: 'Canonicalize and whitelist file paths before disk reads; never pass raw user paths to the filesystem.',
    });
  }
  if (scanHits > 0) {
    findings.push({
      severity: 'info',
      title: `Automated scanner user-agents/markers (${scanHits})`,
      detail: 'Confirm whether this traffic belongs to an authorized audit window before escalating.',
    });
  }

  if (findings.length === 0) {
    findings.push({
      severity: 'info',
      title: 'No high-confidence attack signatures flagged',
      detail: 'Continue monitoring baseline volumes and verify unknown IP ranges against your authorized inventory.',
    });
  }

  const topIps = Array.from(ipCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([ip, count]) => ({ip, count}));

  const criticalCount = findings.filter((f) => f.severity === 'critical').length;
  const warningCount = findings.filter((f) => f.severity === 'warning').length;
  const riskLevel: 'Low' | 'Medium' | 'High' =
    criticalCount > 0 ? 'High' : warningCount > 0 ? 'Medium' : 'Low';

  return {lineCount: lines.length, riskLevel, findings, topIps};
}

export interface TerminalContext {
  ownerName: string;
  online: boolean;
  privateMode: boolean;
  injectionShield: boolean;
  biometricGate: boolean;
  notificationEnabled: boolean;
  batteryText: string;
}

export async function runCyberTerminalCommand(
  rawCmd: string,
  ctx: TerminalContext,
): Promise<{output: string; type: 'output' | 'warning' | 'success'; clear?: boolean}> {
  const trimmed = rawCmd.trim();
  const parts = trimmed.split(/\s+/);
  const cmd = (parts[0] || '').toLowerCase();
  const rest = trimmed.slice(cmd.length).trim();

  if (!cmd) return {output: '', type: 'output'};

  if (cmd === 'clear' || cmd === 'cls') {
    return {output: '', type: 'output', clear: true};
  }

  if (cmd === 'help') {
    return {
      type: 'output',
      output: [
        'SENSOR AI — Defensive Cyber Terminal (Authorized Local Use Only)',
        '',
        '  help                     Show available commands',
        '  whoami                   Show active owner & session posture',
        '  status                   Show local device security posture',
        '  scan local               Run safe browser/vault posture check',
        '  ports                    List common defensive ports & hardening tips',
        '  dns <domain>             Show DNS record inspection checklist',
        '  nmap <target>            Show safe authorized Nmap command syntax',
        '  hash <text>              Compute real SHA-256 digest (Web Crypto)',
        '  encode64 <text>          Encode text to Base64 locally',
        '  decode64 <b64>           Decode Base64 text locally',
        '  checkurl <url>           Run offline phishing heuristic check',
        '  incident                 Display 6-phase incident response summary',
        '  ref <topic>              Search offline docs (linux, nmap, dns, ir, malware)',
        '  clear                    Clear terminal output',
      ].join('\n'),
    };
  }

  if (cmd === 'whoami') {
    return {
      type: 'success',
      output: `owner: ${ctx.ownerName}\nrole: authorized-operator\nengine: SENSOR AI local offline core\nmode: ${ctx.online ? 'hybrid (online optional)' : 'offline-airgapped'}`,
    };
  }

  if (cmd === 'status') {
    return {
      type: 'output',
      output: [
        `[local-posture] battery:            ${ctx.batteryText}`,
        `[local-posture] transport:          ${location.protocol === 'https:' ? 'HTTPS encrypted' : 'HTTP local'}`,
        `[local-posture] crypto-subtle:      ${crypto?.subtle ? 'available (AES-GCM / SHA-256)' : 'unavailable'}`,
        `[local-posture] notification-read:  ${ctx.notificationEnabled ? 'enabled (user allowlist)' : 'disabled (default safe)'}`,
        `[local-posture] private-mode:       ${ctx.privateMode ? 'enabled' : 'disabled'}`,
        `[local-posture] injection-shield:   ${ctx.injectionShield ? 'enabled' : 'disabled'}`,
        `[local-posture] biometric-gate:     ${ctx.biometricGate ? 'enabled' : 'disabled'}`,
      ].join('\n'),
    };
  }

  if (cmd === 'scan' && rest.toLowerCase() === 'local') {
    const warnings: string[] = [];
    if (!ctx.privateMode) warnings.push('Private mode is OFF — sensitive notifications could be read aloud.');
    if (!ctx.injectionShield) warnings.push('Voice-command injection shield is OFF.');
    if (!ctx.biometricGate) warnings.push('Sensitive action confirmation gate is OFF.');
    if (warnings.length === 0) {
      return {
        type: 'success',
        output: 'Local posture scan complete: 0 configuration warnings.\nAll privacy guards, injection shielding, and encrypted export APIs are active.',
      };
    }
    return {
      type: 'warning',
      output: `Local posture scan found ${warnings.length} hardening recommendation(s):\n- ${warnings.join('\n- ')}`,
    };
  }

  if (cmd === 'ports') {
    return {
      type: 'output',
      output: [
        'PORT   PROTO  SERVICE     DEFENSIVE NOTE',
        '22     TCP    SSH         Use Ed25519 keys, disable password/root login',
        '53     UDP    DNS         Restrict recursion & disable open zone transfers',
        '80     TCP    HTTP        Redirect immediately to HTTPS (443)',
        '443    TCP    HTTPS       Enforce TLS 1.3 + HSTS + strong ciphers',
        '445    TCP    SMB         Block at internet perimeter firewall',
        '3389   TCP    RDP         Expose only behind VPN + MFA',
        '5432   TCP    PostgreSQL  Bind to 127.0.0.1 or private subnet',
      ].join('\n'),
    };
  }

  if (cmd === 'hash') {
    if (!rest) return {type: 'warning', output: 'Usage: hash <text to digest with SHA-256>'};
    const digest = await sha256Hex(rest);
    return {type: 'success', output: `SHA-256("${rest}")\n${digest}`};
  }

  if (cmd === 'encode64') {
    if (!rest) return {type: 'warning', output: 'Usage: encode64 <text>'};
    try {
      const encoded = btoa(unescape(encodeURIComponent(rest)));
      return {type: 'success', output: encoded};
    } catch {
      return {type: 'warning', output: 'Failed to encode input as Base64.'};
    }
  }

  if (cmd === 'decode64') {
    if (!rest) return {type: 'warning', output: 'Usage: decode64 <base64-string>'};
    try {
      const decoded = decodeURIComponent(escape(atob(rest.replace(/\s+/g, ''))));
      return {type: 'success', output: decoded};
    } catch {
      return {type: 'warning', output: 'Invalid Base64 input string.'};
    }
  }

  if (cmd === 'checkurl') {
    if (!rest) return {type: 'warning', output: 'Usage: checkurl <https://example.com>'};
    const res = analyzeUrlLocally(rest);
    return {
      type: res.riskLevel === 'High' ? 'warning' : 'output',
      output: [
        `URL: ${res.url}`,
        `Risk Level: ${res.riskLevel} (heuristic index: ${res.score}/100)`,
        'Indicators:',
        ...res.indicators.map((i) => `  - ${i}`),
        'Recommendation:',
        ...res.recommendations.map((r) => `  - ${r}`),
      ].join('\n'),
    };
  }

  if (cmd === 'dns') {
    const domain = rest || 'example.com';
    return {
      type: 'output',
      output: [
        `Offline DNS inspection guide for "${domain}" (run on your authorized Linux/Termux shell):`,
        `  dig ${domain} A +short       # IPv4 address`,
        `  dig ${domain} AAAA +short    # IPv6 address`,
        `  dig ${domain} MX +short      # Mail exchange records`,
        `  dig ${domain} TXT +short     # SPF / DMARC verification records`,
        `  dig _dmarc.${domain} TXT     # Email spoofing protection policy`,
      ].join('\n'),
    };
  }

  if (cmd === 'nmap') {
    const target = rest || '127.0.0.1';
    return {
      type: 'output',
      output: [
        `Authorized Audit Reference (only scan targets you own or have written consent for):`,
        `  nmap -sn ${target}                    # Safe host discovery`,
        `  nmap -sV --top-ports 100 ${target}    # Check running service versions`,
        `  nmap --reason -p 22,80,443 ${target}  # Inspect firewall response reasons`,
        `Note: Browser sandboxes cannot transmit raw ICMP/SYN packets directly.`,
      ].join('\n'),
    };
  }

  if (cmd === 'incident') {
    return {
      type: 'output',
      output: [
        'Incident Response Lifecycle:',
        '1. Prepare   -> Offline encrypted backups, MFA, baseline port map',
        '2. Identify  -> Correlate logs, DNS lookups, unexpected processes',
        '3. Contain   -> Disconnect affected host while preserving evidence',
        '4. Eradicate -> Remove persistence, patch vulnerability, rotate keys',
        '5. Recover   -> Restore clean snapshot & monitor closely',
        '6. Review    -> Document timeline & harden detection gaps',
      ].join('\n'),
    };
  }

  if (cmd === 'ref') {
    const q = rest.toLowerCase();
    const doc = CYBER_REFERENCE_DOCS.find(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q),
    );
    if (!doc) {
      return {
        type: 'warning',
        output: 'No matching offline reference found. Try: ref networking | ref linux | ref nmap | ref wireshark | ref incident | ref malware',
      };
    }
    return {
      type: 'output',
      output: [
        `${doc.title} (${doc.category})`,
        doc.summary,
        '',
        ...doc.points.map((p) => `  • ${p}`),
        ...(doc.commands ? ['', 'Commands:', ...doc.commands.map((c) => `  ${c.cmd}  —  ${c.desc}`)] : []),
      ].join('\n'),
    };
  }

  return {
    type: 'warning',
    output: `Unrecognized local command "${cmd}". Type "help" for available defensive tools.`,
  };
}
