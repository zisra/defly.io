// Distances, lines and angles, the shape of the map, and the grid to find what is near
import * as PIXI from 'pixi.js';
import { MapShape } from './constants.js';
import { clamp } from './helpers.js';
import { state } from './state.js';

// Vector math for the points of PIXI. What returns a point changes the point itself,
// except for cpy.
const vectorMethods = {
	// The distance to another point
	dst(other) {
		return Math.sqrt(this.dst2(other));
	},
	// The square of the distance, which is faster to get
	dst2(other) {
		return this.dst2XY(other.x, other.y);
	},
	dst2XY(x, y) {
		const deltaX = x - this.x;
		const deltaY = y - this.y;
		return deltaX * deltaX + deltaY * deltaY;
	},
	cpy() {
		return new PIXI.Point(this.x, this.y);
	},
	add(other) {
		this.x += other.x;
		this.y += other.y;
		return this;
	},
	sub(other) {
		this.x -= other.x;
		this.y -= other.y;
		return this;
	},
	scl(factor) {
		this.x *= factor;
		this.y *= factor;
		return this;
	},
	// Makes the length 1.
	nor() {
		const lengthSquared = this.dot(this);
		if (lengthSquared != 0 && lengthSquared != 1) {
			this.scl(1 / Math.sqrt(lengthSquared));
		}
		return this;
	},
	rotate90() {
		const { x } = this;
		this.x = -this.y;
		this.y = x;
		return this;
	},
	dot(other) {
		return this.x * other.x + this.y * other.y;
	},
};

Object.assign(PIXI.ObservablePoint.prototype, vectorMethods);
Object.assign(PIXI.Point.prototype, vectorMethods);

// Between 0 and a full turn
export function normalizeAngle(angle) {
	while (angle < Math.PI * 2) {
		angle += Math.PI * 2;
	}
	while (angle > Math.PI * 2) {
		angle -= Math.PI * 2;
	}
	return angle;
}

// Where the point of a line closest to another point is: 0 at its start, 1 at its end
export function projectOnLine(start, end, point) {
	const length = start.dst(end);
	return (
		((point.x - start.x) * (end.x - start.x) +
			(point.y - start.y) * (end.y - start.y)) /
		(length * length)
	);
}

export function getPointOnLine(start, end, fraction) {
	const direction = end.cpy().sub(start);
	return start.cpy().add(direction.scl(fraction));
}

function getClosestPointOnLine(start, end, point) {
	const fraction = projectOnLine(start, end, point);
	if (fraction < 0) {
		return start;
	}
	return fraction > 1 ? end : getPointOnLine(start, end, fraction);
}

// The direction from a circle to the line that it touches, or null if it does not
export function getCollisionNormal(start, end, center, radius) {
	const closest = getClosestPointOnLine(start, end, center);
	return closest.dst(center) < radius ? closest.cpy().sub(center).nor() : null;
}

// Positive on one side of a line, negative on the other
export function getSideOfLine(point, start, end) {
	return (
		(point.x - start.x) * (end.y - start.y) -
		(point.y - start.y) * (end.x - start.x)
	);
}

export function reflect(movement, normal) {
	return movement.cpy().sub(normal.cpy().scl(movement.dot(normal) * 2));
}

// Where a line from "start" to "end" enters a circle
export function getCircleSegmentIntersection(start, end, center, radius) {
	const deltaX = end.x - start.x;
	const deltaY = end.y - start.y;
	const centerX = center.x - start.x;
	const centerY = center.y - start.y;
	const lengthSquared = deltaX * deltaX + deltaY * deltaY;
	const projection = (deltaX * centerX + deltaY * centerY) / lengthSquared;
	const discriminant =
		projection * projection -
		(centerX * centerX + centerY * centerY - radius * radius) / lengthSquared;
	if (discriminant < 0) {
		return null;
	}
	const root = Math.sqrt(discriminant);
	const getPoint = (scale) =>
		new PIXI.Point(start.x - deltaX * scale, start.y - deltaY * scale);
	const point = getPoint(-projection + root);
	if (point.dst(start) <= start.dst(end)) {
		return point;
	}
	if (discriminant == 0) {
		console.error(
			'error getCircleSegmentIntersectionPoint',
			start,
			end,
			center,
			radius,
		);
		return null;
	}
	return getPoint(-projection - root);
}

function isInside(point, bounds) {
	return (
		point.x >= bounds.minX &&
		point.x <= bounds.maxX &&
		point.y >= bounds.minY &&
		point.y <= bounds.maxY
	);
}

// Where the line from a point inside of a rectangle to one outside leaves it
function findExit(outside, inside, bounds) {
	let { x, y } = outside;
	const moveToX = (edgeX) => {
		const ratio = (edgeX - inside.x) / (x - inside.x);
		x = edgeX;
		y = (y - inside.y) * ratio + inside.y;
	};
	const moveToY = (edgeY) => {
		const ratio = (edgeY - inside.y) / (y - inside.y);
		y = edgeY;
		x = (x - inside.x) * ratio + inside.x;
	};
	if (x > bounds.maxX) {
		moveToX(bounds.maxX);
	} else if (x < bounds.minX) {
		moveToX(bounds.minX);
	}
	if (y > bounds.maxY) {
		moveToY(bounds.maxY);
	} else if (y < bounds.minY) {
		moveToY(bounds.minY);
	}
	return { x, y };
}

// Polygons are lists of coordinates: x, y, x, y, ...
export function clipPolygon(polygon, bounds) {
	const clipped = [];
	const count = polygon.length / 2;
	const getPoint = (i) => ({ x: polygon[i * 2], y: polygon[i * 2 + 1] });
	for (let i = 0; i < count; i++) {
		const point = getPoint(i);
		if (isInside(point, bounds)) {
			clipped.push(point.x, point.y);
			continue;
		}
		const insideNeighbors = [
			getPoint((i + count - 1) % count),
			getPoint((i + 1) % count),
		].filter((neighbor) => isInside(neighbor, bounds));
		for (const neighbor of insideNeighbors) {
			const exit = findExit(point, neighbor, bounds);
			clipped.push(exit.x, exit.y);
		}
		if (insideNeighbors.length == 0) {
			clipped.push(
				clamp(point.x, bounds.minX, bounds.maxX),
				clamp(point.y, bounds.minY, bounds.maxY),
			);
		}
	}
	return clipped;
}

// Divides the map into cells, to find what is near a position without looking at all.
// A cell is only created once something is in it: a large map has many thousands, and
// every respawn starts with new grids.
export class SpatialGrid {
	constructor(width, height, gridSize) {
		this.gridSize = gridSize;
		this.rowCount = Math.ceil((height + 1) / gridSize);
		const columnCount = Math.ceil((width + 1) / gridSize);
		this.grid = Array.from({ length: columnCount }, () => []);
	}

	toCell(value) {
		return Math.floor(value / this.gridSize);
	}

	// There is none outside of the map.
	getCell(column, row) {
		const cells = this.grid[column];
		if (row >= 0 && row < this.rowCount) {
			cells[row] ??= new Set();
		}
		return cells[row];
	}

	getCellAt(position) {
		return this.getCell(this.toCell(position.x), this.toCell(position.y));
	}

	getCellsOnLine(start, end) {
		return getCellsOnLine(
			this.toCell(start.x),
			this.toCell(start.y),
			this.toCell(end.x),
			this.toCell(end.y),
		).map(([column, row]) => this.getCell(column, row));
	}

	add(item, position) {
		this.getCellAt(position).add(item);
	}

	addLine(item, start, end) {
		for (const cell of this.getCellsOnLine(start, end)) {
			cell.add(item);
		}
	}

	remove(item, position) {
		this.getCellAt(position).delete(item);
	}

	removeLine(item, start, end) {
		for (const cell of this.getCellsOnLine(start, end)) {
			cell.delete(item);
		}
	}

	// Everything in the cell of a position and in those up to "range" cells around it
	getAllInRange(position, range) {
		const column = this.toCell(position.x);
		const row = this.toCell(position.y);
		if (range == 0) {
			return [...(this.grid[column]?.[row] ?? [])];
		}
		const found = new Set();
		for (let i = column - range; i <= column + range; i++) {
			for (let j = row - range; j <= row + range; j++) {
				for (const item of this.grid[i]?.[j] ?? []) {
					found.add(item);
				}
			}
		}
		return [...found];
	}
}

// The cells that a line goes through, with Bresenham's algorithm
function getCellsOnLine(startX, startY, endX, endY) {
	const deltaX = Math.abs(endX - startX);
	const deltaY = Math.abs(endY - startY);
	const stepX = startX < endX ? 1 : -1;
	const stepY = startY < endY ? 1 : -1;
	const cells = [[startX, startY]];
	let x = startX;
	let y = startY;
	let error = 0;
	if (deltaX >= deltaY) {
		while (x != endX) {
			x += stepX;
			error += deltaY * 2;
			if (error > deltaX) {
				y += stepY;
				error -= deltaX * 2;
			}
			cells.push([x, y]);
		}
	} else {
		while (y != endY) {
			y += stepY;
			error += deltaX * 2;
			if (error > deltaY) {
				x += stepX;
				error -= deltaY * 2;
			}
			cells.push([x, y]);
		}
	}
	return cells;
}

// The map editor has no grids: it looks at everything.
export function getLinesNear(position, range) {
	return state.lineGrid
		? state.lineGrid.getAllInRange(position, range)
		: Object.values(state.lines);
}

export function getDotsNear(position, range) {
	return state.dotGrid
		? state.dotGrid.getAllInRange(position, range)
		: Object.values(state.dots);
}

// The four slanted sides of a hexagon, as y = slope * x + intercept:
// top right, bottom right, top left, bottom left
let hexagonSlopes;
let hexagonIntercepts;
export let mapArea = 0;

export function updateMapGeometry() {
	switch (state.mapShape) {
		case MapShape.HEXAGON:
			mapArea = ((Math.sqrt(3) * 3) / 2) * (state.mapWidth / 2) ** 2;
			break;
		case MapShape.CIRCLE:
			mapArea = (((Math.PI * state.mapWidth) / 2) * state.mapHeight) / 2;
			break;
		default:
			mapArea = state.mapWidth * state.mapHeight;
	}
	hexagonSlopes = [
		(state.mapHeight / state.mapWidth) * 2,
		(state.mapHeight / -state.mapWidth) * 2,
		(state.mapHeight / -state.mapWidth) * 2,
		(state.mapHeight / state.mapWidth) * 2,
	];
	hexagonIntercepts = [
		0 - ((hexagonSlopes[0] * 3) / 4) * state.mapWidth,
		state.mapHeight - ((hexagonSlopes[1] * 3) / 4) * state.mapWidth,
		0 - (hexagonSlopes[2] / 4) * state.mapWidth,
		state.mapHeight - (hexagonSlopes[3] / 4) * state.mapWidth,
	];
}

export function clampToMap(position) {
	if (state.mapShape == MapShape.CIRCLE) {
		if (
			position.dst2XY(state.mapWidth / 2, state.mapWidth / 2) >
			(state.mapWidth / 2) ** 2
		) {
			const angle = Math.atan2(
				position.y - state.mapHeight / 2,
				position.x - state.mapWidth / 2,
			);
			position.x = state.mapWidth / 2 + (Math.cos(angle) * state.mapWidth) / 2;
			position.y =
				state.mapHeight / 2 + (Math.sin(angle) * state.mapHeight) / 2;
		}
		return;
	}
	position.x = clamp(position.x, 0, state.mapWidth);
	position.y = clamp(position.y, 0, state.mapHeight);
	if (state.mapShape == MapShape.HEXAGON) {
		const isInUpperHalf = position.y < state.mapHeight / 2;
		const getSideX = (side) =>
			(position.y - hexagonIntercepts[side]) / hexagonSlopes[side];
		if (position.x > (state.mapWidth * 3) / 4) {
			position.x = Math.min(position.x, getSideX(isInUpperHalf ? 0 : 1));
		} else if (position.x < state.mapWidth / 4) {
			position.x = Math.max(position.x, getSideX(isInUpperHalf ? 2 : 3));
		}
	}
}
