/*
  The picture beside the process: one field of the hero's dots that regroups for each step.
  Five icons, a phone, a pencil on a ruler, a gear with a check, a rocket and rising bars, all
  in the hero's own stone, with blue for the work being done.

  Each picture is drawn small, once a frame, then read back and painted as dots, so it is
  always gently moving. On a change the dots themselves fly from the old picture into the
  new one. Dot sizes are continuous, never dithered: dithering a moving picture sparkles.
  Under a mouse the dots make a little room for it, and close up again when it goes.
*/

const W = 104;
const H = 78;
const FLIGHT = 465;
/** The left side leaves first by this much, so the change crosses the field. */
const LAG = 210;
/** The same, for a change that interrupts another. */
const QUICK_LAG = 60;
/** How far around the mouse dots move, and how far they go, in cells. */
const REACH = 15;
const PUSH = 2.4;

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];
interface Dot {
	x: number;
	y: number;
	r: number;
	c: RGB;
}

const ICE = '#d6eeff';
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (p: number) => 1 - (1 - p) ** 3;
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

/** Marble, or the same stone with the light in it, lit from the left. */
function stone(g: Ctx, x0: number, x1: number, lit = 0) {
	const grad = g.createLinearGradient(x0, 0, x1, 0);
	const mix = (a: RGB, b: RGB) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * lit)).join(',')})`;
	grad.addColorStop(0, mix([214, 207, 194], [190, 228, 255]));
	grad.addColorStop(1, mix([92, 86, 78], [62, 128, 236]));
	return grad;
}

/** The handset from lucide's "phone", on its 24-unit grid. */
const HANDSET =
	'M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384';

const PICTURES: ((g: Ctx, t: number) => void)[] = [
	// Discovery call: a phone, with the call coming out of it.
	(g, t) => {
		g.save();
		g.translate(14.5, 1.6);
		g.scale(3.12, 3.12);
		g.fillStyle = stone(g, 2, 26);
		g.fill(new Path2D(HANDSET));
		g.lineCap = 'round';
		g.lineWidth = 1.5;
		[4.6, 9].forEach((r, i) => {
			const k = 0.62 + 0.38 * Math.sin(t * 2.2 - i * 1.5 + 1);
			g.strokeStyle = `rgba(${Math.round(110 + 90 * k)},${Math.round(184 + 50 * k)},255,${0.55 + 0.45 * k})`;
			g.beginPath();
			g.arc(13, 11, r, -Math.PI / 2, 0);
			g.stroke();
		});
		g.restore();
	},
	// Design: a pencil crossed over a ruler.
	(g, t) => {
		g.save();
		g.translate(W / 2, H / 2);
		g.rotate(-Math.PI / 4);
		g.fillStyle = stone(g, -42, 58);
		g.beginPath();
		g.roundRect(-42, -8.5, 84, 17, 2);
		g.fill();
		g.fillStyle = '#000';
		for (let i = 0; i < 9; i++) g.fillRect(-36.9 + i * 9, -8.5, 1.8, i % 2 ? 6 : 9);
		g.rotate(Math.PI / 2);
		// A dark edge keeps the pencil clear of the ruler under it.
		g.fillRect(-32, -9.6, 64, 19.2);
		g.fillStyle = stone(g, -45, 45, 1);
		g.beginPath();
		g.roundRect(-45, -7, 11.5, 14, 3);
		g.rect(-31, -7, 59.5, 14);
		g.fill();
		g.fillStyle = 'rgba(0,0,0,.34)';
		g.fillRect(-31, -2.8, 59.5, 0.9);
		g.fillRect(-31, 1.9, 59.5, 0.9);
		// A light runs down the pencil to its point.
		const run = -50 + ((t * 22) % 130);
		const sheen = g.createLinearGradient(run - 14, 0, run + 14, 0);
		sheen.addColorStop(0, 'rgba(214,238,255,0)');
		sheen.addColorStop(0.5, 'rgba(214,238,255,.6)');
		sheen.addColorStop(1, 'rgba(214,238,255,0)');
		g.fillStyle = sheen;
		g.fillRect(-31, -7, 59.5, 14);
		g.fillStyle = ICE;
		g.beginPath();
		g.moveTo(30.5, -7);
		g.lineTo(45, 0);
		g.lineTo(30.5, 7);
		g.fill();
		g.restore();
	},
	// Build and testing: a gear slowly turning, and the check inside it.
	(g, t) => {
		g.save();
		g.translate(W / 2, H / 2);
		g.fillStyle = stone(g, -35, 48);
		g.beginPath();
		for (let i = 0; i < 8; i++) {
			const a = t * 0.12 + (i * Math.PI) / 4;
			for (const [r, d] of [[27, -0.27], [35, -0.17], [35, 0.17], [27, 0.27]]) {
				g.lineTo(Math.cos(a + d) * r, Math.sin(a + d) * r);
			}
		}
		g.closePath();
		g.fill();
		g.fillStyle = '#000';
		g.beginPath();
		g.arc(0, 0, 19.6, 0, 7);
		g.fill();
		g.strokeStyle = stone(g, -13, 20, 0.9 + 0.1 * Math.sin(t * 1.6));
		g.lineWidth = 6.6;
		g.lineCap = 'round';
		g.lineJoin = 'round';
		g.beginPath();
		g.moveTo(-10.3, 1);
		g.lineTo(-3, 8.3);
		g.lineTo(10.8, -7.3);
		g.stroke();
		g.restore();
	},
	// Launch: a rocket on its way, the flame flickering.
	(g, t) => {
		g.save();
		g.translate(W / 2 + 4, H / 2 - 4);
		g.rotate(Math.PI / 4);
		const burn = 0.5 + 0.3 * Math.sin(t * 5) + 0.2 * Math.sin(t * 8.3);
		g.fillStyle = stone(g, -9, 14, 1);
		g.beginPath();
		g.moveTo(-7.5, 24);
		g.quadraticCurveTo(-8, 33, 0, 38 + 5 * burn);
		g.quadraticCurveTo(8, 33, 7.5, 24);
		g.closePath();
		g.fill();
		g.fillStyle = stone(g, -26, 34);
		// Fins, then the body clear of them.
		for (const side of [-1, 1]) {
			g.beginPath();
			g.moveTo(side * 10, 0);
			g.lineTo(side * 23, 13);
			g.lineTo(side * 23, 27);
			g.lineTo(side * 10, 19);
			g.closePath();
			g.fill();
		}
		const body = () => {
			g.beginPath();
			g.moveTo(0, -40);
			g.bezierCurveTo(15, -29, 17, -6, 11, 20.5);
			g.lineTo(-11, 20.5);
			g.bezierCurveTo(-17, -6, -15, -29, 0, -40);
			g.closePath();
		};
		body();
		g.lineWidth = 3.6;
		g.strokeStyle = '#000';
		g.stroke();
		g.fill();
		g.fillStyle = '#000';
		g.beginPath();
		g.arc(0, -10, 7.4, 0, 7);
		g.fill();
		g.fillStyle = stone(g, -5, 9, 1);
		g.beginPath();
		g.arc(0, -10, 4.9, 0, 7);
		g.fill();
		g.restore();
	},
	// Ongoing improvement: three bars, each taller, and an arrow climbing over them.
	(g, t) => {
		g.fillStyle = stone(g, 16, 100);
		[19, 43, 67].forEach((x, i) => {
			g.beginPath();
			g.roundRect(x, 56 - i * 11, 17, 17 + i * 11, 2);
			g.fill();
		});
		g.lineCap = 'round';
		g.lineJoin = 'round';
		g.lineWidth = 6;
		// A light runs up the arrow to its head.
		const run = 10 + ((t * 26) % 130);
		const climb = g.createLinearGradient(run - 20, 0, run + 20, 0);
		climb.addColorStop(0, '#5da3f0');
		climb.addColorStop(0.5, ICE);
		climb.addColorStop(1, '#5da3f0');
		g.strokeStyle = climb;
		g.beginPath();
		g.moveTo(21, 43);
		g.lineTo(83, 10);
		g.moveTo(67, 7.5);
		g.lineTo(84, 9.5);
		g.lineTo(77.5, 25);
		g.stroke();
	},
];

/** A moment that shows each picture at its best, for when nothing may move. */
const POSE = [0.4, 0, 0, 0.4, 1.7];

export function makeStepField(canvas: HTMLCanvasElement, opts: { still?: boolean } = {}) {
	const g = canvas.getContext('2d')!;
	const src = document.createElement('canvas');
	src.width = W;
	src.height = H;
	const sg = src.getContext('2d', { willReadFrequently: true })!;
	const still = Boolean(opts.still);
	let current = 0;
	/** How far into its idle movement the picture is, in ms. It stands still while resting. */
	let clock = 0;
	let last = 0;
	let resting = false;
	let flight: { from: Dot[]; to: Dot[]; at: number; quick: boolean } | null = null;
	let shown: Dot[] = [];
	let visible = false;
	let raf = 0;
	/** The mouse, in cells: where it is, where the dots think it is, and how much they mind. */
	const mouse = { on: false, tx: 0, ty: 0, x: 0, y: 0, pull: 0 };

	/** The picture as dots: one for every cell that has something in it. */
	function read(i: number, t: number): Dot[] {
		sg.globalAlpha = 1;
		sg.fillStyle = '#000';
		sg.fillRect(0, 0, W, H);
		PICTURES[i](sg, t);
		const d = sg.getImageData(0, 0, W, H).data;
		const out: Dot[] = [];
		for (let x = 0; x < W; x++) {
			for (let y = 0; y < H; y++) {
				const o = (y * W + x) * 4;
				const l = Math.max(d[o], d[o + 1], d[o + 2]) / 255;
				if (l < 0.1) continue;
				// Size carries most of the light; the colour is lifted so small dots still read.
				const up = Math.min(1.5, 0.72 / l + 0.35);
				out.push({
					x: x + 0.5,
					y: y + 0.5,
					r: 0.43 * Math.sqrt(l),
					c: [d[o] * up, d[o + 1] * up, d[o + 2] * up],
				});
			}
		}
		return out;
	}

	function paint(dots: Dot[]) {
		const cell = canvas.width / W;
		g.clearRect(0, 0, canvas.width, canvas.height);
		const buckets = new Map<number, Path2D>();
		for (const dot of dots) {
			let { x, y } = dot;
			const { r, c } = dot;
			if (mouse.pull) {
				const dx = x - mouse.x;
				const dy = y - mouse.y;
				const d = Math.hypot(dx, dy);
				if (d < REACH) {
					// Strongest partway out and nothing at the centre or the rim, so no dot ever jumps.
					const k = d / REACH;
					const by = (mouse.pull * PUSH * 3.5 * (1 - k * k) ** 2) / REACH;
					x += dx * by;
					y += dy * by;
				}
			}
			const key = ((Math.min(255, c[0]) >> 3) << 10) | ((Math.min(255, c[1]) >> 3) << 5) | (Math.min(255, c[2]) >> 3);
			let p = buckets.get(key);
			if (!p) buckets.set(key, (p = new Path2D()));
			p.moveTo((x + r) * cell, y * cell);
			p.arc(x * cell, y * cell, r * cell, 0, Math.PI * 2);
		}
		buckets.forEach((p, key) => {
			g.fillStyle = `rgb(${((key >> 10) & 31) * 8.2},${((key >> 5) & 31) * 8.2},${(key & 31) * 8.2})`;
			g.fill(p);
		});
		shown = dots;
	}

	/** Pairs the two pictures up, band by band, so dots take short trips. */
	const band = (a: Dot, b: Dot) => Math.floor(a.x / 5) - Math.floor(b.x / 5) || a.y - b.y || a.x - b.x;

	function launch(i: number, now: number) {
		const from = shown.slice().sort(band);
		const to = read(i, 0).sort(band);
		const n = Math.max(from.length, to.length);
		const fill = (list: Dot[]) => Array.from({ length: n }, (_, k) => list[Math.floor((k * list.length) / n)]);
		// Dots already in the air turn for the new picture at once instead of easing off again.
		flight = { from: fill(from), to: fill(to), at: now, quick: flight !== null };
	}

	function fly(now: number) {
		const { from, to, at, quick } = flight!;
		const lag = quick ? QUICK_LAG : LAG;
		const curve = quick ? easeOut : ease;
		const dots: Dot[] = new Array(from.length);
		for (let k = 0; k < from.length; k++) {
			const a = from[k];
			const b = to[k];
			const e = curve(clamp((now - at - (a.x / W) * lag) / FLIGHT));
			// A slight arc, half of them each way, so the crowd opens and closes.
			const bow = Math.sin(e * Math.PI) * (k % 2 ? 0.16 : -0.16);
			dots[k] = {
				x: a.x + (b.x - a.x) * e - (b.y - a.y) * bow,
				y: a.y + (b.y - a.y) * e + (b.x - a.x) * bow,
				r: (a.r + (b.r - a.r) * e) * (1 - 0.3 * Math.sin(e * Math.PI)),
				c: [a.c[0] + (b.c[0] - a.c[0]) * e, a.c[1] + (b.c[1] - a.c[1]) * e, a.c[2] + (b.c[2] - a.c[2]) * e],
			};
		}
		paint(dots);
		if (now - at > FLIGHT + lag) {
			flight = null;
			clock = 0;
			// The picture itself takes over from the flown dots, also when it is about to rest.
			paint(read(current, 0));
		}
	}

	/** Moves the dots' idea of the mouse toward the real one. True while there is some way to go. */
	function follow(dt: number) {
		const goal = mouse.on ? 1 : 0;
		const near = 1 - Math.exp(-dt / 90);
		mouse.x += (mouse.tx - mouse.x) * near;
		mouse.y += (mouse.ty - mouse.y) * near;
		mouse.pull += (goal - mouse.pull) * (1 - Math.exp(-dt / 140));
		if (Math.abs(goal - mouse.pull) > 0.004) return true;
		mouse.pull = goal;
		return mouse.on && Math.hypot(mouse.tx - mouse.x, mouse.ty - mouse.y) > 0.05;
	}

	// Runs only while something is moving on screen: a flight, the idle movement or the mouse.
	function loop(now: number) {
		raf = 0;
		if (!visible || !canvas.width) return;
		const dt = Math.min(100, Math.max(0, now - last));
		last = now;
		const was = mouse.pull;
		const moving = follow(dt);
		if (flight) fly(now);
		else if (!resting) {
			clock += dt;
			paint(read(current, clock / 1000));
		} else if (moving || was !== mouse.pull) paint(shown);
		if (flight || !resting || moving) raf = requestAnimationFrame(loop);
	}

	function wake() {
		if (still || raf) return;
		last = performance.now();
		raf = requestAnimationFrame(loop);
	}

	const resize = new ResizeObserver(() => {
		const w = canvas.clientWidth;
		if (!w) return;
		const dpr = Math.min(2, devicePixelRatio || 1);
		canvas.width = Math.round(w * dpr);
		canvas.height = Math.round((canvas.width * H) / W);
		paint(shown.length ? shown : read(current, still ? POSE[current] : 0));
	});
	resize.observe(canvas);
	const seen = new IntersectionObserver(([e]) => {
		visible = e.isIntersecting;
		if (visible) wake();
	});
	seen.observe(canvas);

	return {
		show(i: number) {
			if (i === current) return;
			current = i;
			if (still) paint(read(i, POSE[i]));
			// Picked before the first paint: there is nothing to fly from, so it just appears.
			else if (shown.length) launch(i, performance.now());
			wake();
		},
		/** Holds the idle movement where it is. A change of picture still plays. */
		rest(on: boolean) {
			resting = on;
			wake();
		},
		/** The mouse over the picture, in screen pixels, or null once it has left. */
		point(at: { x: number; y: number } | null) {
			if (at) {
				const box = canvas.getBoundingClientRect();
				mouse.tx = ((at.x - box.left) / box.width) * W;
				mouse.ty = ((at.y - box.top) / box.height) * H;
				// Coming in fresh, it starts where the mouse is instead of sweeping across.
				if (!mouse.pull) [mouse.x, mouse.y] = [mouse.tx, mouse.ty];
			}
			mouse.on = at !== null;
			wake();
		},
		destroy() {
			cancelAnimationFrame(raf);
			resize.disconnect();
			seen.disconnect();
		},
	};
}
