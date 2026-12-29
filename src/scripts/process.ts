/*
  Runs the process section: five names on a line, one icon and one text at a time.

  It plays through once by itself while on screen, waits while someone is reading, and rests
  on the last step. Any choice (a click, a key, a swipe, pause) stops it for good. The line is
  also the clock: when it reaches the next dot, that step opens. With reduced motion nothing
  plays, and a chosen step simply appears.

  The names are ARIA tabs. The markup already has the first step chosen, so there is nothing
  to set up here beyond listening. Returns a teardown for `astro:before-swap`.
*/

import { makeStepField } from './stepfield';

/** Time on each step, in ms. */
const STEP = 5000;
/** How quickly the line catches up with where it should be, in ms. */
const CATCH_UP = 72;
/** While any of these is so, the clock waits. */
const READING = '.texts:hover, .text:focus-visible, .step:focus-visible';

export function runProcess(root: HTMLElement): () => void {
	const steps = [...root.querySelectorAll<HTMLButtonElement>('.step')];
	const texts = [...root.querySelectorAll<HTMLElement>('.text')];
	const fill = root.querySelector<HTMLElement>('.fill')!;
	const board = root.querySelector<HTMLElement>('.board')!;
	const play = root.querySelector<HTMLButtonElement>('.play')!;
	const last = steps.length - 1;
	const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const field = makeStepField(board.querySelector('canvas')!, { still });
	const off = new AbortController();
	const on = { signal: off.signal };

	let index = 0;
	let playing = true;
	let onScreen = false;
	let spent = 0;
	/** The line, in steps (1.5 is halfway from the second dot to the third). */
	let at = 0;
	let raf = 0;
	let then = 0;

	/** `way` is the side the new words come from: 1 the right, -1 the left. */
	function go(to: number, way = Math.sign(to - index)) {
		spent = 0;
		if (to !== index) {
			index = to;
			// All in one go, so there is exactly one text on every frame.
			steps.forEach((s, i) => {
				s.ariaSelected = String(i === to);
				s.tabIndex = i === to ? 0 : -1;
				s.classList.toggle('done', i < to);
			});
			texts.forEach((t, i) => {
				t.classList.toggle('on', i === to);
				t.classList.toggle('in', i === to);
			});
			texts[to].style.setProperty('--way', String(way));
			field.show(to);
		}
		wake();
	}

	function setPlaying(to: boolean) {
		playing = to;
		play.classList.toggle('playing', to);
		play.ariaLabel = to ? 'Pause' : 'Play';
		field.rest(!to);
		wake();
	}

	function pick(to: number, way?: number) {
		setPlaying(false);
		go(to, way);
	}

	function run(now: number) {
		raf = 0;
		const dt = then ? Math.min(100, now - then) : 0;
		then = now;
		const ticking = playing && onScreen && !still;
		if (ticking && !root.querySelector(READING)) {
			spent += dt;
			if (spent >= STEP) {
				if (index + 1 === last) setPlaying(false);
				go(index + 1, 1);
			}
		}
		const goal = index + spent / STEP;
		at = still || Math.abs(goal - at) < 0.002 ? goal : at + (goal - at) * (1 - Math.exp(-dt / CATCH_UP));
		fill.style.setProperty('--at', String(at / last));
		if (ticking || at !== goal) wake();
		else then = 0;
	}

	function wake() {
		if (!raf) raf = requestAnimationFrame(run);
	}

	const seen = new IntersectionObserver(
		([e]) => {
			onScreen = e.isIntersecting;
			wake();
		},
		{ threshold: 0.45 },
	);
	seen.observe(root);

	steps.forEach((s, i) => s.addEventListener('click', () => pick(i), on));
	root.querySelector('.steps')!.addEventListener(
		'keydown',
		(e) => {
			const to = { ArrowRight: (index + 1) % steps.length, ArrowLeft: (index + last) % steps.length, Home: 0, End: last }[
				(e as KeyboardEvent).key
			];
			if (to === undefined) return;
			e.preventDefault();
			pick(to);
			steps[to].focus();
		},
		on,
	);
	play.addEventListener(
		'click',
		() => {
			if (!playing && index === last) go(0);
			setPlaying(!playing);
		},
		on,
	);

	// A sideways swipe over the picture or the words is a choice too.
	const passive = { ...on, passive: true };
	[board, root.querySelector<HTMLElement>('.texts')!].forEach((el) => {
		let from: Touch | null = null;
		el.addEventListener(
			'touchstart',
			(e) => {
				from = e.touches[0];
				// A finger on the words is someone reading: a touch has no hover to wait on.
				if (el !== board) setPlaying(false);
			},
			passive,
		);
		el.addEventListener(
			'touchend',
			(e) => {
				if (!from) return;
				const dx = e.changedTouches[0].clientX - from.clientX;
				const dy = e.changedTouches[0].clientY - from.clientY;
				from = null;
				if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
				const way = dx < 0 ? 1 : -1;
				if (steps[index + way]) pick(index + way, way);
			},
			passive,
		);
	});

	// The dots make room for a real mouse; a finger has nothing to hover with.
	if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
		const point = (e: PointerEvent) => e.pointerType === 'mouse' && field.point({ x: e.clientX, y: e.clientY });
		board.addEventListener('pointermove', point, passive);
		board.addEventListener('pointerleave', () => field.point(null), on);
	}

	return () => {
		off.abort();
		seen.disconnect();
		cancelAnimationFrame(raf);
		field.destroy();
	};
}
