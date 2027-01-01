// Runs the simulation at a fixed 60 Hz and draws as often as the screen allows.
// Based on mainloop.js.
export const MainLoop = (() => {
	const simulationTimestep = 1000 / 60;
	const fpsAlpha = 0.9;
	const fpsUpdateInterval = 1000;
	const maxUpdateSteps = 240;
	let frameDelta = 0;
	let lastFrameTime = 0;
	let fps = 60;
	let lastFpsUpdate = 0;
	let framesSinceLastFpsUpdate = 0;
	let isStarted = false;
	let frameRequest;

	let update;
	let draw;
	let end;

	function runFrame(timestamp) {
		frameRequest = requestAnimationFrame(runFrame);
		if (timestamp < lastFrameTime) {
			return;
		}
		frameDelta += timestamp - lastFrameTime;
		lastFrameTime = timestamp;

		if (timestamp > lastFpsUpdate + fpsUpdateInterval) {
			fps =
				(fpsAlpha * framesSinceLastFpsUpdate * 1000) /
					(timestamp - lastFpsUpdate) +
				(1 - fpsAlpha) * fps;
			lastFpsUpdate = timestamp;
			framesSinceLastFpsUpdate = 0;
		}
		framesSinceLastFpsUpdate++;
		let updateSteps = 0;
		let isPanicking = false;
		while (frameDelta >= simulationTimestep) {
			update(simulationTimestep);
			frameDelta -= simulationTimestep;
			updateSteps++;
			if (updateSteps >= maxUpdateSteps) {
				isPanicking = true;
				break;
			}
		}
		draw(frameDelta / simulationTimestep);
		end(fps, isPanicking);
	}

	return {
		setCallbacks(callbacks) {
			({ update, draw, end } = callbacks);
		},
		resetFrameDelta() {
			frameDelta = 0;
		},
		start() {
			if (isStarted) {
				return;
			}
			isStarted = true;
			frameRequest = requestAnimationFrame((timestamp) => {
				draw(1);
				lastFrameTime = timestamp;
				lastFpsUpdate = timestamp;
				framesSinceLastFpsUpdate = 0;
				frameRequest = requestAnimationFrame(runFrame);
			});
		},
		stop() {
			isStarted = false;
			cancelAnimationFrame(frameRequest);
		},
	};
})();
