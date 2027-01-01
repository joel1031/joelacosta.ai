/** One of the shared timings in styles/global.css (`--t-in` and its neighbours), in ms. */
export function ms(name: string): number {
	const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	return parseFloat(v) * (v.endsWith('ms') ? 1 : 1000) || 0;
}
