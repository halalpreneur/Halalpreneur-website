// Draws the founder kit: the Story picture, the poster, the labels for parcels and the badge.
// The phone of the founder draws them, from answers that are public anyway. They match the member card ( draw-card.ts ).
import { encode } from 'uqr';
import { band, display, ink, logo, looks, match, ourName, paper, plain, tools, twoLines, type Look } from './draw-card';

export interface Shop {
  name: string; line: string; city: string;
  colour: string; // red, mus, pnk, crm, blu or dee, like its label
  early: boolean; // one of the first 50
  buysNow: boolean; // false = still an idea, nobody can order yet
  link: string; // the address of its page
  qr: string; // the same, with a mark, so we can count how many people scanned
}
type Pen = CanvasRenderingContext2D;

function start(canvas: HTMLCanvasElement, w: number, h: number): Pen {
  canvas.width = w;
  canvas.height = h;
  const pen = canvas.getContext('2d')!;
  pen.lineJoin = pen.lineCap = 'round';
  pen.textAlign = 'center';
  return pen;
}

/** Cuts a text into lines that fit. The last line gets "…" when there is more. */
function lines(pen: Pen, text: string, widest: number, most: number): string[] {
  const found = [''];
  for (const word of text.split(' ')) {
    const longer = `${found.at(-1)} ${word}`.trim();
    if (pen.measureText(longer).width <= widest || !found.at(-1)) found[found.length - 1] = longer;
    else found.push(word);
  }
  if (found.length <= most) return found;
  return [...found.slice(0, most - 1), `${found[most - 1].replace(/[,.]$/, '')}…`];
}

/** The name in one or two lines, as big as it fits. Gives back where the next text can start. */
function bigName(pen: Pen, name: string, x: number, y: number, size: number, widest: number, colour: string): number {
  const { fit } = tools(pen, 0);
  const one = fit(name, display, size, widest);
  const rows = twoLines(name, one < size * 0.66);
  const letters = Math.min(...rows.map((row) => fit(row, display, rows.length > 1 ? size * 0.76 : size, widest)));
  pen.font = display(letters);
  pen.fillStyle = colour;
  rows.forEach((row, i) => pen.fillText(row, x, y + letters * 0.8 + i * letters * 1.06));
  return y + letters * (0.8 + (rows.length - 1) * 1.06);
}

/** The QR code: dark squares on white, with the empty border that a camera needs. */
function code(pen: Pen, text: string, x: number, y: number, size: number) {
  const { data, size: count } = encode(text, { ecc: 'M', border: 4 });
  const one = size / count;
  pen.fillStyle = '#fff';
  pen.fillRect(x, y, size, size);
  pen.fillStyle = ink;
  for (let row = 0; row < count; row++)
    for (let col = 0; col < count; col++)
      if (data[row][col]) {
        // Whole points only, so there are no thin white lines between the squares
        const left = Math.round(x + col * one), top = Math.round(y + row * one);
        pen.fillRect(left, top, Math.round(x + (col + 1) * one) - left, Math.round(y + (row + 1) * one) - top);
      }
}

/** Fills the shape with the photo, from its middle. */
function photoIn(pen: Pen, photo: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight);
  const pw = photo.naturalWidth * scale, ph = photo.naturalHeight * scale;
  pen.drawImage(photo, x + (w - pw) / 2, y + (h - ph) / 2, pw, ph);
}

/** For the Instagram or WhatsApp Story, 1080 x 1920. */
export function drawStory(canvas: HTMLCanvasElement, shop: Shop, photo: HTMLImageElement | null) {
  const W = 1080, H = 1920;
  const pen = start(canvas, W, H);
  const look = looks[shop.colour];
  const { print, write } = tools(pen, W);
  paper(pen, look, W, H);
  // Instagram covers the top 250 and the bottom 200 points, so nothing important is there
  ourName(pen, W / 2, 222, 72, look.line);

  // The window with the photo, like on a matchbox
  const x = 160, y = 350, w = 760, h = 760, arch = 250;
  const frame = (grow: number) => {
    const p = new Path2D();
    p.moveTo(x - grow, y + h + grow);
    p.lineTo(x - grow, y + arch);
    p.ellipse(W / 2, y + arch, w / 2 + grow, arch + grow, 0, Math.PI, 0);
    p.lineTo(x + w + grow, y + h + grow);
    p.closePath();
    return p;
  };
  print(frame(26), look.disc, 6, 7);
  pen.save();
  pen.fillStyle = look.disc;
  pen.fill(frame(0));
  pen.clip(frame(0));
  if (photo) photoIn(pen, photo, x, y, w, h);
  else drawMatches(pen, print, look, W / 2, y + h * 0.62, 0.95);
  pen.restore();
  pen.strokeStyle = ink;
  pen.lineWidth = 5;
  pen.stroke(frame(0));
  band(pen, print, look, shop.early ? 'One of the first 50' : 'Muslim-owned', W, y + h - 50);

  const after = bigName(pen, shop.name, W / 2, 1234, 112, 860, look.line);
  pen.font = plain(42, 600);
  pen.fillStyle = look.line;
  const words = lines(pen, shop.line, 830, 2);
  words.forEach((row, i) => pen.fillText(row, W / 2, after + 76 + i * 52));
  pen.strokeStyle = look.line;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(W / 2 - 250, 1580);
  pen.lineTo(W / 2 + 250, 1580);
  pen.stroke();
  write(shop.buysNow ? 'See prices and order' : 'See our page', 1650, display, 58, look.line);
  write(shop.link.replace(/^https?:\/\//, ''), 1706, plain, 36, look.line, 860);
}

export interface BazaarPicture {
  name: string; // like "Ramadan and Eid Bazaar"
  stalls: string[]; // the names of the stalls
  when: string[]; // one or two short lines with the days
  link: string;
}

/** A string of little flags, like at a street market. */
function flags(pen: Pen, y: number, width: number, colour: string) {
  const inks = ['#FFC72E', '#F6A5B4', '#FFF3DC', '#C2431C', '#4A3A9C'];
  pen.strokeStyle = colour;
  pen.lineWidth = 5;
  pen.beginPath();
  pen.moveTo(60, y);
  pen.lineTo(width - 60, y);
  pen.stroke();
  for (let i = 0, x = 72; x + 60 <= width - 72; i++, x += 66) {
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + 60, y);
    pen.lineTo(x + 30, y + 58);
    pen.closePath();
    pen.fillStyle = inks[i % inks.length];
    pen.fill();
    pen.lineWidth = 3;
    pen.strokeStyle = ink;
    pen.stroke();
  }
}

/** The Story of the whole bazaar, 1080 x 1920. */
export function drawBazaar(canvas: HTMLCanvasElement, bazaar: BazaarPicture) {
  const W = 1080, H = 1920;
  const pen = start(canvas, W, H);
  const look = looks.blu;
  const { print, write } = tools(pen, W);
  paper(pen, look, W, H);
  ourName(pen, W / 2, 222, 72, look.line);
  flags(pen, 340, W, look.line);
  pen.font = display(120);
  const rows = lines(pen, bazaar.name, 880, 3);
  rows.forEach((row, i) => write(row, 550 + i * 132, display, 120, look.line, 900));

  // The stalls as small tickets, two in a row
  const top = 550 + rows.length * 132 - 40;
  const inks = ['mus', 'pnk', 'crm', 'red'];
  bazaar.stalls.slice(0, 8).forEach((stall, i) => {
    const one = looks[inks[(i + Math.floor(i / 2)) % inks.length]];
    const x = 120 + (i % 2) * 432, y = top + Math.floor(i / 2) * 128;
    const box = new Path2D();
    box.roundRect(x, y, 408, 106, 12);
    print(box, one.paper, 5, 7);
    const { fit } = tools(pen, W);
    fit(stall, display, 46, 370);
    pen.fillStyle = one.line;
    pen.fillText(stall, x + 204, y + 68);
  });
  band(pen, print, looks.mus, 'Order in time', W, 1390);
  bazaar.when.slice(0, 2).forEach((row, i) => write(row, 1588 + i * 56, plain, 44, look.line, 880));
  write('Buy from the ummah. Build the ummah.', 1730, display, 46, look.line, 880);
  write(bazaar.link.replace(/^https?:\/\//, ''), 1800, plain, 38, look.line, 860);
}

/** The Story of one shop in the bazaar: its photo, and until when to order. */
export function drawBazaarShop(canvas: HTMLCanvasElement, shop: Shop, photo: HTMLImageElement | null, stall: { bazaar: string; orderBy: string; offer: string }) {
  const W = 1080, H = 1920;
  const pen = start(canvas, W, H);
  const look = looks[shop.colour];
  const { print, write } = tools(pen, W);
  paper(pen, look, W, H);
  ourName(pen, W / 2, 222, 72, look.line);
  flags(pen, 316, W, look.line);
  write(stall.bazaar, 462, display, 70, look.line, 880);

  const x = 190, y = 500, w = 700, h = 620, arch = 230;
  const frame = (grow: number) => {
    const p = new Path2D();
    p.moveTo(x - grow, y + h + grow);
    p.lineTo(x - grow, y + arch);
    p.ellipse(W / 2, y + arch, w / 2 + grow, arch + grow, 0, Math.PI, 0);
    p.lineTo(x + w + grow, y + h + grow);
    p.closePath();
    return p;
  };
  print(frame(22), look.disc, 6, 7);
  pen.save();
  pen.fillStyle = look.disc;
  pen.fill(frame(0));
  pen.clip(frame(0));
  if (photo) photoIn(pen, photo, x, y, w, h);
  else drawMatches(pen, print, look, W / 2, y + h * 0.62, 0.85);
  pen.restore();
  pen.strokeStyle = ink;
  pen.lineWidth = 5;
  pen.stroke(frame(0));
  band(pen, print, look, stall.orderBy, W, y + h - 46);

  const after = bigName(pen, shop.name, W / 2, 1240, 104, 860, look.line);
  pen.font = plain(42, 600);
  pen.fillStyle = look.line;
  lines(pen, stall.offer || shop.line, 830, 2).forEach((row, i) => pen.fillText(row, W / 2, after + 74 + i * 52));
  write('Order directly from the founder', 1660, display, 52, look.line, 880);
  write(shop.link.replace(/^https?:\/\//, ''), 1730, plain, 36, look.line, 860);
}

/** Three matches, the middle one burns. For a business without a photo. */
function drawMatches(pen: Pen, print: Parameters<typeof match>[1], look: Look, x: number, y: number, size: number) {
  for (const turn of [-0.32, 0.32, 0]) {
    pen.save();
    pen.translate(x, y);
    pen.scale(size, size);
    pen.rotate(turn);
    pen.translate(0, 170);
    match(pen, print, look, turn === 0, 1);
    pen.restore();
  }
}

/** The poster for a shop window or a stall: one A4 page, ready to print. */
export function drawPoster(canvas: HTMLCanvasElement, shop: Shop) {
  const W = 1754, H = 2480; // A4 with 150 points for each inch
  const pen = start(canvas, W, H);
  const look = looks[shop.colour];
  const { print, write } = tools(pen, W);
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, W, H); // most printers can't print to the edge
  pen.save();
  pen.translate(40, 40);
  pen.scale((W - 80) / W, (H - 80) / H);
  paper(pen, look, W, H);
  write('Assalamu alaikum', 238, plain, 62, look.line);
  const after = bigName(pen, shop.name, W / 2, 292, 190, 1430, look.line);
  pen.font = plain(56, 600);
  pen.fillStyle = look.line;
  lines(pen, shop.line, 1380, 2).forEach((row, i) => pen.fillText(row, W / 2, after + 104 + i * 70));

  const size = 1010, x = (W - size) / 2, y = 850;
  const box = (grow: number) => { const p = new Path2D(); p.roundRect(x - grow, y - grow, size + grow * 2, size + grow * 2, 26); return p; };
  print(box(56), look.disc, 8, 9);
  pen.fillStyle = '#fff';
  pen.fill(box(8));
  code(pen, shop.qr, x, y, size);
  pen.strokeStyle = ink;
  pen.lineWidth = 6;
  pen.stroke(box(8));
  band(pen, print, look, 'Scan me', W, y + size + 4);

  write(shop.buysNow ? 'See our photos and prices, and order' : 'See our photos and our story', 2090, display, 84, look.line, 1480);
  write(shop.link.replace(/^https?:\/\//, ''), 2160, plain, 44, look.line, 1400);
  ourName(pen, W / 2, 2226, 92, look.line);
  write('Buy from the ummah. Build the ummah.', 2382, plain, 46, look.line);
  pen.restore();
}

/** Eight labels on one A4 page, to cut and put on parcels. Light paper, so the ink lasts. */
export function drawLabels(canvas: HTMLCanvasElement, shop: Shop) {
  const W = 1754, H = 2480;
  const pen = start(canvas, W, H);
  const { fit } = tools(pen, W);
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, W, H);
  const look = looks[shop.colour];
  const w = 797, h = 560, edge = 80;
  for (let i = 0; i < 8; i++) {
    const x = edge + (i % 2) * w, y = edge + 40 + Math.floor(i / 2) * h;
    pen.strokeStyle = '#8a8a8a';
    pen.lineWidth = 2;
    pen.setLineDash([10, 12]);
    pen.strokeRect(x, y, w, h); // cut here
    pen.setLineDash([]);
    pen.strokeStyle = ink;
    for (const [far, line] of [[22, 5], [34, 2]]) {
      pen.lineWidth = line;
      pen.strokeRect(x + far, y + far, w - far * 2, h - far * 2);
    }
    // On the left a strip in the colour of the business
    pen.fillStyle = look.paper;
    pen.fillRect(x + 36, y + 36, w - 72, 128);
    pen.fillStyle = look.line;
    fit(shop.name, display, 72, w - 130);
    pen.fillText(shop.name, x + w / 2, y + 124);
    const size = 300;
    code(pen, shop.qr, x + w - size - 44, y + 176, size);
    pen.fillStyle = ink;
    pen.textAlign = 'left';
    pen.font = display(50);
    ['JazakAllahu', 'khairan for', 'your order'].forEach((row, n) => pen.fillText(row, x + 62, y + 238 + n * 54));
    pen.font = plain(32, 600);
    ['Scan to order again, or', 'to show it to a friend.'].forEach((row, n) => pen.fillText(row, x + 62, y + 404 + n * 38));
    logo(pen, x + 62, y + 466, 44);
    pen.fillStyle = ink;
    pen.font = plain(30, 700);
    pen.fillText('Find us on Halalpreneur', x + 120, y + 499);
    pen.textAlign = 'center';
  }
}

/** The small badge for the founder's own website, catalogue or menu. Around it the picture is empty. */
export function drawBadge(canvas: HTMLCanvasElement, shop: Shop) {
  const W = 1000, H = 340;
  const pen = start(canvas, W, H);
  const look = looks[shop.colour];
  const box = (far: number, r: number) => { const p = new Path2D(); p.roundRect(far, far, W - far * 2, H - far * 2, r); return p; };
  pen.fillStyle = look.paper;
  pen.fill(box(4, 34));
  pen.strokeStyle = look.line;
  pen.lineWidth = 7;
  pen.stroke(box(20, 22));
  pen.lineWidth = 3;
  pen.stroke(box(35, 12));
  logo(pen, 78, 84, 172);
  pen.textAlign = 'left';
  pen.fillStyle = look.line;
  pen.font = plain(58, 700);
  pen.fillText('Find us on', 292, 142);
  tools(pen, W).fit('Halalpreneur', (n) => plain(n, 800), 108, 620);
  pen.fillText('Halalpreneur', 288, 240);
}

/** The Story of somebody who told us about a shop. It never says which shop. */
export function drawTip(canvas: HTMLCanvasElement, address: string) {
  const W = 1080, H = 1920;
  const pen = start(canvas, W, H);
  const look = looks.pnk;
  const { print, write } = tools(pen, W);
  paper(pen, look, W, H);
  ourName(pen, W / 2, 222, 80, look.line);
  const disc = new Path2D();
  disc.arc(W / 2, 730, 330, 0, Math.PI * 2);
  print(disc, look.disc, 7, 7);
  drawMatches(pen, print, look, W / 2, 800, 1);
  band(pen, print, look, 'Light the next match', W, 1010);
  write('I know a', 1280, display, 130, look.line);
  write('good shop.', 1404, display, 130, look.line);
  write('Do you?', 1536, display, 96, look.line);
  write('Tell us about a Muslim-owned shop you like:', 1626, plain, 40, look.line);
  write(address, 1684, plain, 44, look.line, 860);
}
