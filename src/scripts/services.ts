/*
  Runs the services list: three names (ARIA tabs) and one panel showing the chosen one.

  Moving the mouse over a name, focusing it or tapping it chooses it, and it stays chosen.
  Only the chosen picture moves, and only while on screen. Returns a teardown for
  `astro:before-swap`.
*/

/** How long the mouse rests on a name before it counts, in ms, so passing over skips it. */
const REST = 70;
/** Where each loop starts when its name is chosen, in ms: the page and the pipeline open just
    as they begin to build, rather than arriving whole and then clearing. */
const START = [0, 1300, 800];

export function runServices(root: HTMLElement): () => void {
	const names = [...root.querySelectorAll<HTMLButtonElement>('.name')];
	const views = [...root.querySelectorAll<HTMLElement>('.view')];
	const pics = views.map((v) => v.querySelector<HTMLElement>('.sys')!);
	const off = new AbortController();
	const on = { signal: off.signal };
	let index = 0;
	let onScreen = false;
	let timer = 0;
	let waiting = -1;

	const play = () => pics.forEach((p, i) => p.classList.toggle('live', onScreen && i === index));

	function go(to: number) {
		cancel();
		if (to === index) return;
		index = to;
		names.forEach((n, i) => {
			n.ariaSelected = String(i === to);
			n.tabIndex = i === to ? 0 : -1;
		});
		views.forEach((v, i) => {
			v.classList.toggle('on', i === to);
			v.classList.toggle('after', i > to);
		});
		pics[to].getAnimations({ subtree: true }).forEach((a) => (a.currentTime = START[to]));
		play();
	}

	function cancel() {
		clearTimeout(timer);
		waiting = -1;
	}

	names.forEach((n, i) => {
		// Move, not enter: a page scrolling under a resting mouse must not switch anything.
		n.addEventListener(
			'pointermove',
			(e) => {
				if (e.pointerType !== 'mouse' || i === index || i === waiting) return;
				cancel();
				waiting = i;
				timer = window.setTimeout(() => go(i), REST);
			},
			on,
		);
		n.addEventListener('pointerleave', cancel, on);
		n.addEventListener('focus', () => go(i), on);
		n.addEventListener('click', () => go(i), on);
		n.addEventListener(
			'keydown',
			(e) => {
				const last = names.length - 1;
				const to = { ArrowDown: i === last ? 0 : i + 1, ArrowUp: i === 0 ? last : i - 1, Home: 0, End: last }[e.key];
				if (to === undefined) return;
				e.preventDefault();
				names[to].focus();
			},
			on,
		);
	});

	const seen = new IntersectionObserver(
		([e]) => {
			onScreen = e.isIntersecting;
			play();
		},
		{ threshold: 0.3 },
	);
	seen.observe(root.querySelector('.panel')!);

	return () => {
		cancel();
		off.abort();
		seen.disconnect();
	};
}
