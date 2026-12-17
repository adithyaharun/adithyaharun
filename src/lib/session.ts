const start = Date.now();
const events: { t: number; msg: string }[] = [];
const counts: Record<string, number> = {};

const stamp = (t: number) => `[${new Date(t - start).toISOString().slice(11, 19)}]`;

export const session = {
  log(msg: string) {
    events.push({ t: Date.now(), msg });
    if (events.length > 100) events.shift();
  },
  bump: (key: string) => (counts[key] = (counts[key] ?? 0) + 1),
  count: (key: string) => counts[key] ?? 0,
  uptime: () => stamp(Date.now()).slice(1, -1),
  syslog(): string[] {
    const now = stamp(Date.now());
    const lines = [`${stamp(start)} kernel: APRDTH-14 BOOT OK`, `${stamp(start)} sshd: SESSION OPENED FOR VISITOR`];
    lines.push(...events.slice(-14).map((e) => `${stamp(e.t)} ${e.msg}`));
    const profile = counts.profile ?? 0;
    const denied = counts.denied ?? 0;
    const cd = counts.cd ?? 0;
    if (profile > 1) lines.push(`${now} auditd: PROFILE.DOC OPENED ${profile}X. SUBJECT APPEARS INTERESTED.`);
    if (cd > 5) lines.push(`${now} auditd: SUBJECT BROWSED ${cd} FOLDER(S). SUBJECT IS CURIOUS.`);
    if (denied > 2) lines.push(`${now} auditd: ${denied} ACCESS DENIED EVENT(S). SUBJECT IS PERSISTENT.`);
    lines.push(`${now} auditd: SUBJECT IS READING SYSLOG. SUSPICIOUS.`);
    return lines;
  },
};
