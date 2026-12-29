// What other parts of a page need to know about the invite ( Invite.astro ).
import type { Member } from '../data/member';

/** The card on this phone. Empty = this visitor is not a member yet. */
export function savedMember(): Member | null {
  try {
    const member = JSON.parse(localStorage.getItem('member') || 'null');
    return member?.number ? member : null;
  } catch {
    return null;
  }
}
export function saveMember(member: Member) {
  try {
    localStorage.setItem('member', JSON.stringify(member));
  } catch {}
}

/** Shows the invite of this page, when there is one. The invite itself decides if it is the right moment. */
export function askInvite(about: { one?: string; city?: string }) {
  document.getElementById('invite')?.dispatchEvent(new CustomEvent('invite', { detail: about }));
}
