// The bazaar on the visitor's phone: members with a card see their extra, and their number goes into the order message.
import { addLine, whatsappLink } from '../data/order';
import { savedMember } from './invite';

const member = savedMember();
if (member) {
  for (const title of document.querySelectorAll<HTMLElement>('[data-perk-title]')) title.textContent = `Your extra, member no. ${member.number}:`;
  for (const link of document.querySelectorAll<HTMLElement>('[data-no-card]')) link.hidden = true;

  const offer = document.querySelector<HTMLElement>('[data-member-offer]')?.dataset.memberOffer;
  if (offer) {
    const line = `I am ummah member no. ${member.number}. Your extra for members: ${offer}`;
    // The order buttons of this shop. The ready message is in the link, or in data-message
    for (const button of document.querySelectorAll<HTMLAnchorElement>('[data-order]')) {
      const wa = button.href.startsWith('https://wa.me/');
      const url = wa ? new URL(button.href) : null;
      const message = button.dataset.message || url?.searchParams.get('text');
      if (!message) continue;
      const longer = addLine(message, line);
      if (button.dataset.message) button.dataset.message = longer;
      if (url) button.href = whatsappLink(url.pathname.slice(1), longer);
    }
  }
}
