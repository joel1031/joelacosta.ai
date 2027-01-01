/*
  The hover style of the whole site: a soft blue light that follows the mouse. The looks are in
  styles/hover-light.css; this file tells the light where it is, and puts .hl-on on what the
  mouse is over.

  Neighbours share one light, so moving between them it passes over rather than switching. It
  appears where the mouse comes in, trails it slightly, and fades where the mouse left.

  Only a real mouse counts, so nothing can stick on a touch screen. With reduced motion the
  CSS shows plain colour changes.
*/

import { ms } from './motion';

/** One light for each of `root`. It falls on a layer in each of `items`, named for its shape, or on the words in them. */
const LIGHTS: { root: string; items: [selector: string, shape: string][] }[] = [
	{ root: '.cta-book', items: [['.cta-book', 'btn']] },
	{ root: '#pricing .plans', items: [['.plan', 'card']] },
	{ root: '#about .panel', items: [['.panel', 'panel']] },
	{ root: '#faq .faq', items: [['.faq', 'box'], ['.item', 'row']] },
	{ root: '#about .names', items: [['.name', '']] },
	{ root: '#process .steps', items: [['.step', '']] },
];
/** How far the light trails the mouse, in ms. */
const TRAIL = 85;

let off: AbortController | undefined;

function stop() {
	off?.abort();
	document.querySelectorAll('.hl-fx').forEach((el) => el.remove());
	document.querySelectorAll('.hl-on').forEach((el) => el.classList.remove('hl-on'));
}

function shine(root: HTMLElement, items: [string, string][], signal: AbortSignal) {
	const on = { signal, passive: true };
	const fade = ms('--t-out');
	const falls: HTMLElement[] = [];
	// From the root's own corner, so scrolling never moves the light.
	let [x, y, tx, ty] = [0, 0, 0, 0];
	let inside = false;
	let left = -Infinity;
	let raf = 0;
	let then = 0;

	function place() {
		const r = root.getBoundingClientRect();
		const boxes = falls.map((el) => el.getBoundingClientRect());
		falls.forEach((el, i) => {
			el.style.setProperty('--x', `${(x + r.left - boxes[i].left).toFixed(1)}px`);
			el.style.setProperty('--y', `${(y + r.top - boxes[i].top).toFixed(1)}px`);
		});
	}
	function frame(now: number) {
		const k = 1 - Math.exp(-Math.max(0, Math.min(50, now - then)) / TRAIL);
		then = now;
		x += (tx - x) * k;
		y += (ty - y) * k;
		place();
		raf = !signal.aborted && Math.hypot(tx - x, ty - y) > 0.3 ? requestAnimationFrame(frame) : 0;
	}
	function follow(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		const r = root.getBoundingClientRect();
		[tx, ty] = [e.clientX - r.left, e.clientY - r.top];
		// Once it has gone out it starts where the mouse comes in; before that it carries on from where it is.
		if (!inside && performance.now() - left > fade) {
			[x, y] = [tx, ty];
			place();
		}
		inside = true;
		root.classList.add('hl-on');
		if (raf) return;
		then = performance.now();
		raf = requestAnimationFrame(frame);
	}
	root.addEventListener('pointerenter', follow, on);
	root.addEventListener('pointermove', follow, on);
	root.addEventListener(
		'pointerleave',
		() => {
			if (inside) left = performance.now();
			inside = false;
			root.classList.remove('hl-on');
		},
		on,
	);

	for (const [selector, shape] of items) {
		const els = root.matches(selector) ? [root] : [...root.querySelectorAll<HTMLElement>(selector)];
		els.forEach((el) => {
			if (shape) {
				const fx = document.createElement('span');
				fx.className = `hl-fx hl-${shape}`;
				fx.ariaHidden = 'true';
				el.append(fx);
				falls.push(fx);
			} else falls.push(el.querySelector<HTMLElement>('.words, .name')!);
			if (el === root) return;
			const over = (e: PointerEvent) => e.pointerType === 'mouse' && el.classList.add('hl-on');
			el.addEventListener('pointerenter', over, on);
			el.addEventListener('pointermove', over, on);
			el.addEventListener('pointerleave', () => el.classList.remove('hl-on'), on);
		});
	}
}

function start() {
	stop();
	off = new AbortController();
	for (const { root, items } of LIGHTS) {
		document.querySelectorAll<HTMLElement>(root).forEach((el) => shine(el, items, off!.signal));
	}
}

document.addEventListener('astro:before-swap', stop);
document.addEventListener('astro:page-load', start);
