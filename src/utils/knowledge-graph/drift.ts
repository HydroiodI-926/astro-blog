import type { Point } from "./layout";

// Offsets are in CSS pixels. Independent waves create a smooth, bounded
// path without changing the article layout or accumulating position error.
export function createDrift(amplitude: number, random = Math.random) {
	const phaseX = random() * 2 * Math.PI;
	const phaseY = random() * 2 * Math.PI;
	const speedX = 0.65 + random() * 0.5;
	const speedY = 0.7 + random() * 0.5;
	const offset: Point = { x: 0, y: 0 };
	let time = 0;
	return {
		offset,
		advance(seconds: number) {
			time += seconds;
			const range = amplitude * Math.min(1, time / 1.5);
			offset.x =
				range *
				(0.72 * Math.sin(phaseX + time * speedX) +
					0.28 * Math.sin(phaseY + time * 1.63));
			offset.y =
				range *
				(0.72 * Math.cos(phaseY + time * speedY) +
					0.28 * Math.cos(phaseX - time * 1.51));
		},
	};
}
