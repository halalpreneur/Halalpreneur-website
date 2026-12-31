// Draws the member card: a matchbox label as big as an Instagram Story (1080 x 1920).
// The phone draws it by itself, so no picture is sent or kept on our server.
import { foundingMembers, type Member } from '../data/member';

export const ink = '#4A0D1A';
const clay = '#C2431C', yellow = '#FFC72E', cream = '#FFF3DC', pink = '#F6A5B4', violet = '#4A3A9C', deep = '#0B3A28', green = '#117A50';

// Six labels, like the colours of the businesses.
// paper = the whole card, line = text and border, disc = the round middle, heads = the match heads
export interface Look { name: string; paper: string; line: string; disc: string; number: string; sticks: string; heads: string; flame: string; band: string; bandText: string }
export const looks: Record<string, Look> = {
  red: { name: 'Clay', paper: clay, line: cream, disc: yellow, number: ink, sticks: cream, heads: ink, flame: yellow, band: ink, bandText: yellow },
  mus: { name: 'Yellow', paper: yellow, line: ink, disc: clay, number: cream, sticks: cream, heads: clay, flame: pink, band: ink, bandText: yellow },
  pnk: { name: 'Pink', paper: pink, line: ink, disc: green, number: cream, sticks: cream, heads: clay, flame: yellow, band: ink, bandText: pink },
  crm: { name: 'Cream', paper: cream, line: ink, disc: violet, number: yellow, sticks: yellow, heads: clay, flame: pink, band: clay, bandText: cream },
  blu: { name: 'Violet', paper: violet, line: cream, disc: pink, number: ink, sticks: cream, heads: clay, flame: yellow, band: yellow, bandText: ink },
  dee: { name: 'Green', paper: deep, line: pink, disc: clay, number: cream, sticks: cream, heads: yellow, flame: pink, band: pink, bandText: ink },
};
export const lookOf = (member: Member) => (looks[member.colour ?? ''] ? member.colour! : Object.keys(looks)[member.number % 6]);

const W = 1080, H = 1920;
const middle = { x: W / 2, y: 932 }; // the middle of the wheel
const matches = 32;
export const display = (size: number) => `400 ${size}px Rozha, Georgia, serif`;
export const plain = (size: number, weight = 700) => `${weight} ${size}px Anek, system-ui, sans-serif`;

/** The fonts must be on the phone before we draw, or the picture gets the wrong letters. */
export const fontsReady = () => Promise.all([document.fonts.load(display(40), 'A'), document.fonts.load(plain(40), 'A')]).catch(() => {});

type Font = (size: number) => string;

/** Three small tools for every picture that we draw. "width" = the width of the picture. */
export function tools(pen: CanvasRenderingContext2D, width: number) {
  // Old labels were printed one colour after the other, and the colours never sat exactly on the lines.
  // So every shape here gets its colour a little to the side of its outline.
  const print = (shape: Path2D, colour: string, line = 5, off = 5) => {
    pen.save();
    pen.translate(off, off - 1);
    pen.fillStyle = colour;
    pen.fill(shape);
    pen.restore();
    pen.strokeStyle = ink;
    pen.lineWidth = line;
    pen.stroke(shape);
  };
  // The biggest letters that still fit. A long name gets smaller ones
  const fit = (text: string, font: Font, size: number, widest = 850) => {
    pen.font = font(size);
    while (pen.measureText(text).width > widest && size > 30) pen.font = font((size -= 3));
    return size;
  };
  const write = (text: string, y: number, font: Font, size: number, colour: string, widest?: number) => {
    fit(text, font, size, widest);
    pen.fillStyle = colour;
    pen.fillText(text, width / 2, y);
  };
  return { print, fit, write };
}

/** The paper, with the double line of a matchbox. */
export function paper(pen: CanvasRenderingContext2D, look: Look, w: number, h: number) {
  pen.fillStyle = look.paper;
  pen.fillRect(0, 0, w, h);
  pen.strokeStyle = look.line;
  pen.lineWidth = 7;
  pen.beginPath();
  pen.roundRect(40, 40, w - 80, h - 80, 22);
  pen.stroke();
  pen.lineWidth = 3;
  pen.beginPath();
  pen.roundRect(58, 58, w - 116, h - 116, 12);
  pen.stroke();
}

/** Our logo and our name in one line, with "x" in the middle. The logo is "size" high. */
export function ourName(pen: CanvasRenderingContext2D, x: number, y: number, size: number, colour: string) {
  const letters = size * 0.95, gap = size * 1.3;
  pen.save();
  pen.font = plain(letters, 800);
  const start = x - (pen.measureText('Halalpreneur').width + gap) / 2;
  logo(pen, start, y, size);
  pen.fillStyle = colour;
  pen.textAlign = 'left';
  pen.fillText('Halalpreneur', start + gap, y + size * 0.825);
  pen.restore();
}

/** "progress" goes from 0 to 1: first the matches come one by one, then the top one catches fire. */
export function drawCard(canvas: HTMLCanvasElement, member: Member, progress = 1) {
  canvas.width = W;
  canvas.height = H;
  const pen = canvas.getContext('2d')!;
  const look = looks[lookOf(member)];
  pen.lineJoin = pen.lineCap = 'round';
  pen.textAlign = 'center';

  const { print, fit, write } = tools(pen, W);
  paper(pen, look, W, H);

  // 2. Our name. Instagram covers the top 250 and the bottom 200 points, so nothing important is there
  ourName(pen, W / 2, 222, 80, look.line);

  // 3. The wheel of matches. The top one is this member's own, and it is lit
  const laid = Math.round(Math.min(1, progress / 0.7) * matches);
  const fire = Math.max(0, Math.min(1, (progress - 0.7) / 0.3));
  for (let i = matches - 1; i >= 0; i--) {
    if (i >= laid) continue;
    pen.save();
    pen.translate(middle.x, middle.y);
    pen.rotate((i / matches) * Math.PI * 2);
    match(pen, print, look, i === 0, fire);
    pen.restore();
  }

  // 4. The round middle with the number
  const circle = (r: number) => { const p = new Path2D(); p.arc(middle.x, middle.y, r, 0, Math.PI * 2); return p; };
  print(circle(262), look.disc, 7, 7);
  pen.strokeStyle = look.number;
  pen.lineWidth = 3;
  pen.stroke(circle(240));
  const number = member.number ? member.number.toLocaleString('en-IN') : '?';
  const founding = member.number > 0 && member.number <= foundingMembers;
  write(member.number ? 'Ummah member no.' : 'Ummah member', middle.y - 122, plain, 40, look.number, 350);
  write(number, middle.y + 26 + fit(number, display, 270, 410) * 0.34, display, 270, look.number, 410);

  // 5. The paper band over the wheel
  band(pen, print, look, founding ? 'Founding member' : member.number ? `Since ${member.year}` : 'Your card');

  // 6. Who it is
  const [first, second] = twoLines(member.name, fit(member.name, display, 116) < 78);
  if (second) {
    const size = Math.min(fit(first, display, 76), fit(second, display, 76));
    write(first, 1424, display, size, look.line);
    write(second, 1494, display, size, look.line);
  } else write(first, 1450, display, 116, look.line);
  write(member.city, second ? 1548 : 1518, plain, 44, look.line);

  // 7. Our line
  pen.strokeStyle = look.line;
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(W / 2 - 250, 1572);
  pen.lineTo(W / 2 + 250, 1572);
  pen.stroke();
  write('Buy from the ummah.', 1640, display, 54, look.line);
  write('Build the ummah.', 1702, display, 54, look.line);
  write('@halal_preneur1', 1806, plain, 38, look.line);
}

// "Mohammed Abdul Rahman Siddiqui" becomes "Mohammed Abdul" and "Rahman Siddiqui"
export function twoLines(name: string, isLong: boolean): string[] {
  const words = name.split(' ');
  if (!isLong || words.length < 2) return [name];
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  return cuts.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length))[0];
}

export type Print = (shape: Path2D, colour: string, line?: number, off?: number) => void;

// One match that points up. The wheel turns the paper for the next one.
export function match(pen: CanvasRenderingContext2D, print: Print, look: Look, lit: boolean, fire: number) {
  const end = lit ? 432 : 404; // how far it reaches
  const w = lit ? 26 : 18;
  const stick = new Path2D();
  stick.rect(-w / 2, -end, w, end - 200);
  print(stick, look.sticks, 4, 3);
  if (lit && fire) {
    pen.save();
    pen.translate(0, -end + 10);
    pen.scale(fire * 0.9, fire * 0.9);
    print(new Path2D('M0 -178C46 -128 74 -84 66 -34C58 18 28 40 0 40C-28 40 -58 18 -66 -34C-72 -76 -26 -96 0 -178Z'), look.flame, 6, 6);
    pen.fillStyle = cream;
    pen.fill(new Path2D('M2 -88C26 -58 38 -38 34 -10C30 16 14 26 0 26C-14 26 -30 14 -33 -10C-36 -36 -12 -48 2 -88Z'));
    pen.restore();
  }
  const head = new Path2D();
  const h = lit ? 64 : 50, hw = lit ? 44 : 32;
  head.roundRect(-hw / 2, -end - 6, hw, h, hw / 2);
  print(head, look.heads, 4, 3);
}

export function band(pen: CanvasRenderingContext2D, print: Print, look: Look, text: string, W = 1080, y = middle.y + 178) {
  const half = 330, h = 104, tail = 74;
  for (const side of [-1, 1]) {
    const x = (n: number) => W / 2 + side * n;
    const end = new Path2D(); // the end that goes behind, cut like a flag
    end.moveTo(x(half - 44), y + 30);
    end.lineTo(x(half + tail), y + 30);
    end.lineTo(x(half + tail - 36), y + 30 + h / 2);
    end.lineTo(x(half + tail), y + 30 + h);
    end.lineTo(x(half - 44), y + 30 + h);
    end.closePath();
    print(end, look.band, 5, 0);
    const fold = new Path2D();
    fold.moveTo(x(half), y + h);
    fold.lineTo(x(half - 44), y + h + 30);
    fold.lineTo(x(half - 44), y + h);
    fold.closePath();
    print(fold, look.paper, 5, 0);
  }
  const front = new Path2D();
  front.rect(W / 2 - half, y, half * 2, h);
  print(front, look.band, 5, 0);
  pen.strokeStyle = look.bandText;
  pen.lineWidth = 3;
  pen.strokeRect(W / 2 - half + 12, y + 12, half * 2 - 24, h - 24);
  pen.fillStyle = look.bandText;
  pen.font = display(62);
  pen.fillText(text, W / 2, y + h / 2 + 20);
}

// The same logo as in the header ( Logo.astro ), on its own deep green square, so it is clear on every label colour
const person = 'M12 25H33C38 37 38 50 47 50H53C62 50 62 37 67 25H88Q80 41 80 57Q80 73 88 89H67C62 77 62 64 53 64H47C38 64 38 77 33 89H12Q20 73 20 57Q20 41 12 25Z';
export function logo(pen: CanvasRenderingContext2D, x: number, y: number, size: number) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 100, size / 100);
  pen.fillStyle = '#0B3B36';
  pen.beginPath();
  pen.roundRect(0, 0, 100, 100, 18);
  pen.fill();
  pen.translate(10, 8); // the person is a little smaller than the square, and in its middle
  pen.scale(0.8, 0.8);
  pen.fillStyle = '#F7F3EA';
  pen.fill(new Path2D(person));
  pen.fillStyle = '#F2A33A';
  pen.beginPath();
  pen.arc(50, 28, 12, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
}
