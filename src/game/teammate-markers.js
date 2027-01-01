// Arrows to teammates outside of the screen
import * as PIXI from 'pixi.js';
import { getPlayerColor } from '../core/colors.js';
import { state } from '../core/state.js';

let teammateMarkers = [];

export function updateTeammateMarkers() {
	for (const playerId of Object.keys(state.helicopters)) {
		if (
			state.playerTeams[playerId] == state.localTeam &&
			!teammateMarkers.some((marker) => marker.playerId == playerId)
		) {
			teammateMarkers.push(createTeammateMarker(playerId));
		}
	}
	teammateMarkers = teammateMarkers.filter((marker) => {
		const helicopter = state.helicopters[marker.playerId];
		if (helicopter) {
			placeTeammateMarker(marker, helicopter.position);
			return true;
		}
		removeTeammateMarker(marker);
		return false;
	});
}

// An arrow and a name at the edge of the screen, for a teammate who is outside
function createTeammateMarker(playerId) {
	const marker = new PIXI.Sprite(state.textures.marker2);
	marker.width = state.playerRadius;
	marker.height = (marker.width / marker.texture.width) * marker.texture.height;
	marker.anchor.set(0.5);
	marker.tint = getPlayerColor(playerId);
	marker.playerId = playerId;
	state.overlayLayer.addChild(marker);
	const nameText = new PIXI.Text(state.playerNames[playerId] || '', {
		fontFamily: 'Arial',
		fontSize: Math.round(window.innerHeight / 60),
		fill: state.isDarkTheme ? 0xffffff : 0x000000,
		align: 'center',
	});
	nameText.anchor.set(0.5);
	nameText.scale.set(1 / state.world.scale.x);
	marker.playerText = nameText;
	state.overlayLayer.addChild(nameText);
	return marker;
}

function placeTeammateMarker(marker, position) {
	const { playerText } = marker;
	const screenPosition = state.world.localTransform.apply(
		position,
		new PIXI.Point(),
	);
	const isOnScreen =
		screenPosition.x >= 0 &&
		screenPosition.y >= 0 &&
		screenPosition.x <= window.innerWidth &&
		screenPosition.y <= window.innerHeight;
	if (isOnScreen) {
		marker.visible = false;
		playerText.visible = false;
		return;
	}
	const edge = projectToScreenEdge(screenPosition);
	if (!edge) {
		return;
	}
	marker.visible = true;
	playerText.visible = true;
	state.world.localTransform.applyInverse(
		new PIXI.Point(edge.x, edge.y),
		marker.position,
	);
	marker.rotation = Math.atan2(
		screenPosition.y - window.innerHeight / 2,
		screenPosition.x - window.innerWidth / 2,
	);
	const backX = Math.cos(marker.rotation + Math.PI);
	const backY = Math.sin(marker.rotation + Math.PI);
	switch (edge.side) {
		case ScreenSide.RIGHT:
			marker.x -= marker.width / 2;
			playerText.x = marker.x - marker.width / 2 - playerText.width / 2;
			playerText.y = marker.y + backY * marker.width * 1.2;
			break;
		case ScreenSide.LEFT:
			marker.x += marker.width / 2;
			playerText.x = marker.x + marker.width / 2 + playerText.width / 2;
			playerText.y = marker.y + backY * marker.width * 1.2;
			break;
		case ScreenSide.TOP:
			marker.y += marker.height / 2;
			playerText.x = marker.x + backX * marker.height * 1.2;
			playerText.y = marker.y + marker.height + playerText.height / 2;
			break;
		case ScreenSide.BOTTOM:
			marker.y -= marker.height / 2;
			playerText.x = marker.x + backX * marker.height * 1.2;
			playerText.y = marker.y - marker.height - playerText.height / 2;
			break;
	}
}

function removeTeammateMarker(marker) {
	state.overlayLayer.removeChild(marker.playerText);
	state.overlayLayer.removeChild(marker);
}

export function clearTeammateMarkers() {
	teammateMarkers.forEach(removeTeammateMarker);
	teammateMarkers = [];
	state.areTeammateMarkersShown = false;
}

const ScreenSide = { RIGHT: 0, TOP: 1, LEFT: 2, BOTTOM: 3 };

// Where the line from the middle of the screen to a point outside leaves the screen
function projectToScreenEdge(point) {
	const centerX = window.innerWidth / 2;
	const centerY = window.innerHeight / 2;
	const slope = (point.y - centerY) / (point.x - centerX);
	const edgeY = slope * centerX;
	const edgeX = centerY / slope;
	if (-centerY <= edgeY && edgeY <= centerY) {
		return point.x > centerX
			? { x: window.innerWidth, y: centerY + edgeY, side: ScreenSide.RIGHT }
			: { x: 0, y: centerY - edgeY, side: ScreenSide.LEFT };
	}
	if (-centerX <= edgeX && edgeX <= centerX) {
		return point.y > centerY
			? { x: centerX + edgeX, y: window.innerHeight, side: ScreenSide.BOTTOM }
			: { x: centerX - edgeX, y: 0, side: ScreenSide.TOP };
	}
	return null;
}
