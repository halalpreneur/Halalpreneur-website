// Everything MAS can do with a business ( /admin/do ): approve, reject, notes, photos...
import type { APIRoute } from 'astro';
import { checks } from '../../data/checks';
import { clean, isRef } from '../../data/listing';
import { addNote, addPhoto, approve, deleteForEver, deleteNote, firstPhoto, readBusiness, removePhoto, setFeatured, setStatus, isPhotoPlace, notOnFriday } from '../../server/businesses';
import { goTo, plain, stopStrangers } from '../../server/login';
import { dropPacket, usePacket } from '../../server/more';
import { changePageLink } from '../../server/founder';
import { changeRateLink } from '../../server/ratings-admin';
import { readPhoto } from '../../server/photos';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const stop = await stopStrangers(request);
  if (stop) return stop;
  if (Number(request.headers.get('content-length')) > 1_000_000) return plain(413, 'This is too big.');

  const form = await request.formData();
  const text = (name: string, max = 1000) => clean(form.get(name), true).slice(0, max);
  const ref = text('ref');
  const b = isRef(ref) ? await readBusiness(ref) : null;
  if (!b) return plain(404, 'This business is not here any more.');
  const done = (what: string, place = '') => goTo(`/admin/${ref}?done=${what}${place}`);

  switch (text('action')) {
    case 'approve': {
      if (checks.some((c) => form.get(`ok-${c.key}`) !== 'yes')) return done('ticks', '#decide');
      if (text('when') === 'friday' && b.status !== 'approved') {
        await approve(b, true);
        return done('friday');
      }
      await approve(b);
      return done(b.status === 'approved' ? 'checked' : 'approved'); // b = how it was before
    }
    case 'fix': {
      const points = checks.filter((c) => form.get(`fix-${c.key}`) === 'yes').map((c) => c.fix);
      const all = [...points, text('words', 600)].filter(Boolean).map((point) => `- ${point}`).join('\n');
      if (!all) return done('empty', '#decide');
      await setStatus(b, 'needs a fix', all);
      return done('fix');
    }
    case 'not-friday':
      await notOnFriday(b);
      return done('not-friday', '#decide');
    case 'reject':
      await setStatus(b, 'rejected', text('words', 600));
      return done('rejected');
    case 'remove':
      await setStatus(b, 'removed');
      return done('removed');
    case 'feature':
    case 'unfeature':
      if (b.status !== 'approved') return done('not-live');
      await setFeatured(b, text('action') === 'feature');
      return done(text('action'));
    case 'delete':
      // Only after it was taken down, and only with the tick. There is no way back.
      if (!['removed', 'rejected'].includes(b.status) || form.get('sure') !== 'yes') return done('not-deleted');
      await deleteForEver(b);
      return goTo('/admin?done=deleted');
    case 'note':
      if (text('note')) await addNote(b, text('note'));
      return done('note', '#notes');
    case 'note-delete':
      await deleteNote(b, Number(form.get('id')));
      return done('note', '#notes');
    case 'more-use':
      return done((await usePacket(b)) ? 'more-used' : 'more-wrong', '#decide');
    case 'more-drop':
      await dropPacket(b);
      return done('more-dropped');
    case 'rate-link':
      await changeRateLink(b.id);
      return done('rate-link');
    case 'page-link':
      await changePageLink(b.id);
      return done('page-link', '#links');
    case 'photo-remove':
      await removePhoto(b, text('photo'));
      return done('photo', '#photos');
    case 'photo-first':
      await firstPhoto(b, text('photo'));
      return done('photo', '#photos');
    case 'photo-add': {
      const place = text('place');
      const photo = await readPhoto(form, 'photo');
      if (!isPhotoPlace(place) || typeof photo === 'string') return done('no-photo', '#photos');
      return done((await addPhoto(b, place, photo)) ? 'photo' : 'no-photo', '#photos');
    }
    default:
      return plain(400, 'I do not know this button.');
  }
};
