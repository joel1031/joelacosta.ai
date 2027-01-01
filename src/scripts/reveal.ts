/*
  How every homepage section arrives: `[data-lines]` headings and `[data-rise]` blocks fade in
  with a very small rise, once, as they come onto the screen. Within a section they follow
  each other closely, heading first. The look and the timings are in global.css (`.rise`).

  The faster the page moves, the further ahead this looks, so a section is never seen empty; a
  jump shows what it lands on at once. The hidden state is set here, not in CSS, so nothing
  stays invisible without JavaScript. Returns a teardown for `astro:before-swap`.
*/

import { ms } from './motion';

/** How far ahead to look, in ms of scrolling at the present speed, and at most, in screens. */
const AHEAD = 600;
const FURTHEST = 3;
/** Blocks this close in height, in px, belong to one row and arrive together. */
const ROW = 40;

export function reveal(root: ParentNode = document): () => void {
	if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
	const step = ms('--t-stagger');
	const off = new AbortController();
	/** When the next block of each section may start. */
	const turn = new Map<Element | null, number>();
	let waiting = [...root.querySelectorAll<HTMLElement>('[data-lines], [data-rise]')].filter(
		// What is on screen already stays as it is.
		(el) => el.getBoundingClientRect().top > innerHeight,
	);
	waiting.forEach((el) => el.classList.add('rise'));
	let y = scrollY;
	let then = performance.now();
	let raf = 0;

	const done = (el: HTMLElement) => {
		el.classList.remove('rise', 'in');
		el.style.removeProperty('--wait');
	};

	function check() {
		raf = 0;
		const now = performance.now();
		const moved = scrollY - y;
		const jumped = Math.abs(moved) > innerHeight * 0.9;
		const ahead = Math.min(innerHeight * FURTHEST, (Math.max(0, moved) / Math.max(16, now - then)) * AHEAD);
		y = scrollY;
		then = now;
		const tops = waiting.map((el) => el.getBoundingClientRect().top);
		const line = Math.max(-Infinity, ...tops.filter((t) => t < innerHeight * 0.97 + ahead)) + ROW;
		const due = waiting.filter((_, i) => tops[i] < line);
		if (!due.length) return;
		waiting = waiting.filter((el) => !due.includes(el));
		due.forEach((el) => {
			if (jumped) return done(el);
			const section = el.closest('section');
			// At speed nothing waits its turn.
			const at = ahead > innerHeight ? now : Math.max(now, turn.get(section) ?? 0);
			turn.set(section, at + step);
			el.style.setProperty('--wait', `${Math.round(at - now)}ms`);
			el.classList.add('in');
			el.addEventListener('transitionend', (e) => e.target === el && e.propertyName === 'opacity' && done(el), {
				signal: off.signal,
			});
		});
		if (!waiting.length) stop.abort();
	}

	const stop = new AbortController();
	const soon = () => (raf ||= requestAnimationFrame(check));
	addEventListener('scroll', soon, { passive: true, signal: stop.signal });
	addEventListener('resize', soon, { signal: stop.signal });

	return () => {
		stop.abort();
		off.abort();
		cancelAnimationFrame(raf);
	};
}
