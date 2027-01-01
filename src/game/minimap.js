// The minimap
import { getOwnerColor, getPlayerColor, isTeamMode } from '../core/colors.js';
import {
	GameMode,
	LARGE_MINIMAP_SIZE,
	MAP_OWNER,
	MINIMAP_SIZE,
	MapShape,
} from '../core/constants.js';
import { isMobile } from '../core/device.js';
import { showElement, toCssColor } from '../core/helpers.js';
import { state } from '../core/state.js';
import { isAdminSpectator } from '../network/connection.js';
import { clones } from './helicopters.js';
import { dominantPlayerId } from './scores.js';

export function setUpMinimap() {
	const minimap = document.getElementById('minimap');
	const { width, height } = getMinimapSize(MINIMAP_SIZE);
	state.minimapCanvas.width = width;
	state.minimapCanvas.height = height;
	minimap.style.width = `${width}px`;
	minimap.style.height = `${height}px`;
	// Also cleared, as the map before may have had another shape.
	minimap.style.clipPath =
		state.mapShape == MapShape.HEXAGON
			? 'polygon(0 50%, 25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%)'
			: '';
	minimap.style.borderRadius = state.mapShape == MapShape.CIRCLE ? '50%' : '';
	if (state.gameMode == GameMode.DEFUSE) {
		let targetPositions = document.getElementById('minimap-target-positions');
		if (!targetPositions) {
			targetPositions = document.createElement('div');
			targetPositions.id = 'minimap-target-positions';
			minimap.insertBefore(
				targetPositions,
				document.getElementById('minimap-team-positions'),
			);
		}
		targetPositions.innerHTML = '';
	}
	resetMinimap();
	if (state.gameMode != GameMode.DUEL) {
		showElement('minimap');
	}
	if (isMobile) {
		minimap.style.right = 'unset';
		minimap.style.left = '4px';
		minimap.style.transformOrigin = 'bottom left';
		const chatButton = document.getElementById('chat-button');
		if (isTeamMode() && chatButton) {
			chatButton.style.display = 'inline-block';
		}
	}
}

function getMinimapSize(maxSize) {
	let width = maxSize;
	let height = maxSize;
	if (state.mapWidth > state.mapHeight) {
		height = Math.ceil((maxSize / state.mapWidth) * state.mapHeight);
	} else if (state.mapHeight > state.mapWidth) {
		width = Math.ceil((maxSize / state.mapHeight) * state.mapWidth);
	}
	return { width, height };
}

function resetMinimap() {
	const { width, height } = state.minimapCanvas;
	state.minimapImage = state.minimapCanvasContext.createImageData(
		width,
		height,
	);
	state.previousMinimapImage = state.minimapCanvasContext.createImageData(
		width,
		height,
	);
	state.minimapCanvasContext.putImageData(state.minimapImage, 0, 0);
}

// The whole minimap: rows of pixels of the local player, or of everybody
export function handleMinimap(view, hasOwners = false) {
	if (isAdminSpectator && hasOwners && state.isTourney) {
		const minimap = document.getElementById('minimap');
		const { width, height } = getMinimapSize(LARGE_MINIMAP_SIZE);
		state.minimapCanvas.width = width;
		state.minimapCanvas.height = height;
		if (state.mapHeight > state.mapWidth) {
			minimap.style.width = `${width}px`;
		}
		state.minimapCanvas.style.transformOrigin = 'top left';
		if (minimap.style.width != `${LARGE_MINIMAP_SIZE}px`) {
			state.minimapCanvas.style.transform = `scale(${MINIMAP_SIZE / LARGE_MINIMAP_SIZE})`;
		}
	}
	resetMinimap();
	const ownColor = getPlayerColor(state.localPlayerId);
	const hasWalls = state.mapWallTeams >= 1 || state.gameMode == GameMode.DEFUSE;
	const rowSize = hasOwners ? 7 : 3;
	for (let offset = 1; offset + rowSize <= view.byteLength; offset += rowSize) {
		let color = ownColor;
		if (hasOwners) {
			const owner = view.getInt32(offset);
			color = hasWalls && owner == MAP_OWNER ? 0x000000 : getOwnerColor(owner);
		}
		const y = view.getUint8(offset + rowSize - 3);
		const startX = view.getUint8(offset + rowSize - 2);
		const endX = view.getUint8(offset + rowSize - 1);
		for (
			let x = startX;
			x <= Math.min(endX, state.minimapImage.width - 1);
			x++
		) {
			setMinimapPixel(x, y, color, 255);
		}
	}
	clearTimeout(minimapDrawTimeout);
	minimapDrawTimeout = setTimeout(() => {
		state.minimapCanvasContext.putImageData(state.minimapImage, 0, 0);
	}, 100);
}

// Rows of pixels that now belong to a player. A negative owner is a player who died:
// their pixels are cleared, and flash before that if it was a teammate.
export function handlePlayerMinimap(view) {
	const owner = view.getInt32(1);
	const color = owner > 0 ? getOwnerColor(owner) : 0;
	const alpha = owner > 0 ? 255 : 0;
	const isOwnTeam =
		owner < 0 &&
		(-owner == state.localPlayerId ||
			(isTeamMode() && state.playerTeams[-owner] == state.localTeam));
	const shouldFlash = isOwnTeam && !isAdminSpectator;
	if (shouldFlash) {
		state.previousMinimapImage.data.set(state.minimapImage.data);
	}
	for (let offset = 5; offset + 3 <= view.byteLength; offset += 3) {
		const y = view.getUint8(offset);
		const startX = view.getUint8(offset + 1);
		const endX = view.getUint8(offset + 2);
		for (let x = startX; x <= endX; x++) {
			if (!state.areMinimapWallsProtected || !isMinimapWall(x, y)) {
				setMinimapPixel(x, y, color, alpha);
			}
		}
	}
	clearTimeout(minimapDrawTimeout);
	minimapDrawTimeout = setTimeout(() => {
		state.minimapCanvasContext.putImageData(state.minimapImage, 0, 0);
		clearInterval(minimapFlashInterval);
		if (shouldFlash) {
			flashMinimap();
		}
	}, 100);
}

function setMinimapPixel(x, y, color, alpha) {
	const { data, width } = state.minimapImage;
	const pixel = (y * width + x) * 4;
	data[pixel] = (color >> 16) & 0xff;
	data[pixel + 1] = (color >> 8) & 0xff;
	data[pixel + 2] = color & 0xff;
	data[pixel + 3] = alpha;
}

function isMinimapWall(x, y) {
	const { data, width } = state.minimapImage;
	const pixel = (y * width + x) * 4;
	return (
		data[pixel] == 0 &&
		data[pixel + 1] == 0 &&
		data[pixel + 2] == 0 &&
		data[pixel + 3] == 255
	);
}

let minimapDrawTimeout;
let minimapFlashInterval;

function flashMinimap() {
	let flashCount = 0;
	minimapFlashInterval = setInterval(() => {
		flashCount++;
		state.minimapCanvasContext.putImageData(
			flashCount % 2 == 0 ? state.minimapImage : state.previousMinimapImage,
			0,
			0,
		);
		if (flashCount >= 10) {
			clearInterval(minimapFlashInterval);
		}
	}, 250);
}

export function updateOwnMinimapMarker(target) {
	const marker = document.getElementById('minimap-position');
	if (!marker) {
		return;
	}
	if (target) {
		marker.style.display = 'block';
		marker.style.left = `${(target.x / state.mapWidth) * 100}%`;
		marker.style.top = `${(target.y / state.mapHeight) * 100}%`;
	} else {
		marker.style.display = 'none';
	}
}

const NEARBY_DISTANCE = 68;
let minimapMarkersUpdatedAt = 0;
let minimapMarkersHtml;

// Teammates, players nearby, and everybody for a player who has 80% of the map
export function updateMinimapMarkers(target) {
	const container = document.getElementById('minimap-team-positions');
	if (!container) {
		return;
	}
	if (state.areMinimapPlayersHidden) {
		if (container.innerHTML !== '') {
			container.innerHTML = '';
			minimapMarkersHtml = '';
		}
		return;
	}
	const now = Date.now();
	if (now - minimapMarkersUpdatedAt < 50) {
		return;
	}
	minimapMarkersUpdatedAt = now;
	const isDominant =
		dominantPlayerId != 0 && dominantPlayerId == state.localPlayerId;
	let html = '';
	for (const playerId in state.helicopters) {
		if (
			playerId == 'ghost' ||
			playerId == state.localPlayerId ||
			playerId == state.trackedPlayerId ||
			clones.has(+playerId)
		) {
			continue;
		}
		const { x, y } = state.helicopters[playerId];
		const isTeammate =
			isTeamMode() && state.playerTeams[playerId] == state.localTeam;
		const isNearby =
			target && Math.hypot(x - target.x, y - target.y) <= NEARBY_DISTANCE;
		if (isTeammate || isDominant || isNearby || isAdminSpectator) {
			const color =
				isDominant || (state.gameMode != GameMode.FFA && !isTeammate)
					? toCssColor(getPlayerColor(playerId))
					: 'gray';
			html += `<div class="minimap-position" style="left: ${(x / state.mapWidth) * 100}%; top: ${(y / state.mapHeight) * 100}%; background-color: ${color} !important;"></div>`;
		}
	}
	if (html !== minimapMarkersHtml) {
		container.innerHTML = html;
		minimapMarkersHtml = html;
	}
}
