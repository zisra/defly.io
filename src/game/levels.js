// Levels and upgrades
import anime from 'animejs';
import { ClientMessage, MINUTE } from '../core/constants.js';
import { hideElement, showElement } from '../core/helpers.js';
import { state } from '../core/state.js';
import { createPacket } from '../network/messages.js';

let maxLevelReachedAt = 0;

export function handleLevel(view) {
	const previousLevel = state.playerLevel;
	state.playerLevel = view.getUint8(1);
	state.levelProgress = view.getFloat32(2);
	state.upgradePointsToSpend = view.getUint8(6);
	let totalUpgrades = 0;
	for (let i = 0; i < state.upgrades.length; i++) {
		state.upgrades[i] = view.getUint8(7 + i);
		totalUpgrades += state.upgrades[i];
		showSkillLevel(i, state.upgrades[i]);
		document.getElementById(`skill-plus-${i}`).style.display =
			state.upgradePointsToSpend == 0 ||
			state.upgrades[i] >= state.maxUpgrades[i]
				? 'none'
				: 'block';
		if (state.upgrades[i] != state.previousUpgrades[i]) {
			state.changedUpgradeIndices.push(i);
		}
		state.previousUpgrades[i] = state.upgrades[i];
	}
	document.getElementById('upgrade-points').innerHTML =
		state.upgradePointsToSpend;
	if (state.upgradePointsToSpend > 0) {
		showElement('upgrade-block');
		anime({
			targets: '#upgrade-block',
			easing: 'easeInQuad',
			left: '16px',
			duration: 250,
			complete: () => {
				if (state.upgradePointsToSpend <= 0) {
					document.getElementById('upgrade-block').style.left = '-264px';
					hideElement('upgrade-block');
				}
			},
		});
		if (totalUpgrades == 0) {
			askToRedoUpgrades();
		}
	}
	animateLevelBar(previousLevel);
	if (state.playerLevel > previousLevel && state.playerLevel >= 32) {
		showElement('hide-xp-block');
		maxLevelReachedAt = Date.now();
	} else if (previousLevel >= 32 && Date.now() - maxLevelReachedAt > MINUTE) {
		hideElement('xp-bar');
	}
}

// Fills the bar once for every level gained
function animateLevelBar(shownLevel) {
	const bar = document.getElementById('xp-value');
	const duration = 1000 / (state.playerLevel - shownLevel + 1);
	const getTargetProgress = () =>
		shownLevel == state.playerLevel ? state.levelProgress : 1;
	let targetProgress = getTargetProgress();
	const animateStep = () => {
		const animation = {
			targets: '#xp-value',
			width: [bar.style.width, `${targetProgress * 100}%`],
			easing: 'linear',
			duration,
		};
		if (shownLevel < state.playerLevel) {
			animation.complete = () => {
				if (shownLevel < state.playerLevel) {
					bar.style.width = '0%';
					shownLevel++;
					document.getElementById('level-value').innerHTML = shownLevel;
					targetProgress = getTargetProgress();
				}
				animateStep();
			};
		}
		anime(animation);
	};
	animateStep();
}

function showSkillLevel(index, level) {
	document.getElementById(`skill-bar-${index}`).innerHTML =
		'<span class="full"></span>'.repeat(level) +
		'<span></span>'.repeat(Math.max(0, state.maxUpgrades[index] - level));
}

export function upgrade(index, isRedo = false) {
	const upgradeBlock = document.getElementById('upgrade-block');
	if (upgradeBlock.classList.contains('ask-redo') && !isRedo) {
		answerRedoUpgrades(false);
	}
	if (state.upgradePointsToSpend <= 0) {
		setTimeout(hideUpgradeBlock, 300);
		return;
	}
	const packet = createPacket(ClientMessage.UPGRADE, 2);
	packet.setUint8(1, index);
	state.socket.send(packet.buffer);
	if (
		state.upgrades[index] < state.maxUpgrades[index] &&
		--state.upgradePointsToSpend <= 0
	) {
		anime({
			targets: '#upgrade-block',
			easing: 'easeInQuad',
			left: '-264px',
			duration: 250,
			complete: () => {
				if (state.upgradePointsToSpend <= 0) {
					hideUpgradeBlock();
				}
			},
		});
	}
	window.event?.preventDefault();
}

function hideUpgradeBlock() {
	document.getElementById('upgrade-block').style.left = '-264px';
	hideElement('upgrade-block');
}

// After a respawn: shows what the bars would look like with the same upgrades as last time.
function askToRedoUpgrades() {
	if (state.changedUpgradeIndices.length == 0) {
		return;
	}
	document.getElementById('upgrade-block').classList.add('ask-redo');
	const previewUpgrades = state.upgrades.map(() => 0);
	let pointsUsed = 0;
	for (const index of state.changedUpgradeIndices) {
		if (previewUpgrades[index] < state.maxUpgrades[index]) {
			previewUpgrades[index]++;
			pointsUsed++;
			if (pointsUsed >= state.upgradePointsToSpend) {
				break;
			}
		}
	}
	for (let i = 0; i < state.upgrades.length; i++) {
		hideElement(`skill-plus-${i}`);
		showSkillLevel(i, previewUpgrades[i]);
	}
}

export function answerRedoUpgrades(isAccepted) {
	const upgradeIndices = state.changedUpgradeIndices;
	state.changedUpgradeIndices = [];
	if (isAccepted) {
		for (const index of upgradeIndices) {
			upgrade(index, true);
		}
	} else if (state.upgradePointsToSpend > 0) {
		for (let i = 0; i < state.upgrades.length; i++) {
			document.getElementById(`skill-plus-${i}`).style.display =
				state.upgrades[i] >= state.maxUpgrades[i] ? 'none' : 'block';
			showSkillLevel(i, state.upgrades[i]);
		}
	}
	document.getElementById('upgrade-block').classList.remove('ask-redo');
}
