# Old and new names in the client

Until commit `9e71eb2`, `src/scripts.js` had many short names from the minified original. This table leads from those to the names of today, to compare the file with older versions. The live script may use other short names again.

To see the old file: `git show 9e71eb2:src/scripts.js`. What is not in the table kept its name or is new: many functions were split into smaller ones.

Names inside of functions are not listed. Numbers became names, too: the types of packets are in `ServerMessage` and `ClientMessage`, the modes in `GameMode`, and so on, all at the top of the file.

| Old | Now | Section |
| --- | --- | --- |
| `$L` | `onBindingMouseDown` | Key bindings |
| `$P` | `endFrame` | Drawing |
| `$v` | `showBlast` | Effects |
| `$V` | `playerFriction` | State |
| `_` | `lineGrid` | State |
| `_c` | `onKeyUp` | Keyboard |
| `_D` | `show1v1Lobby` | Duels (1v1) |
| `_l` | `startPlaying` | Home page |
| `_L` | `isLoopClockwise` | Map editor (?map-editor) |
| `_v` | `handleZoneRemoved` | Dots, lines and zones |
| `_V` | `teamCount` | Colors and teams |
| `a` | `dotLayer` | State |
| `ac` | the parameter `touch` of `moveJoystickKnobTo` |  |
| `aD` | `clampToMap` | Geometry |
| `AD` | `sortLobbyBy` | Duels (1v1) |
| `Al` | `spawnFailures` | Messages between client and server |
| `aV` | `isColorBlindMode` | State |
| `Av` | `maxLevelReachedAt` | Levels and upgrades |
| `AV` | `teamColors` | Colors and teams |
| `Az` | `bulletRadius` | State |
| `b` | `moveJoystickBase` | State |
| `B` | `lineLayer` | State |
| `bc` | `isTurningRight` | Input |
| `bD` | `renderChatHistory` | Chat |
| `BD` | `answerRedoUpgrades` | Levels and upgrades |
| `bl` | `loadServerList` | Connection |
| `bL` | `editorSpawnAreas` | Map editor (?map-editor) |
| `Bl` | `shadeColor` | Helpers |
| `bv` | `selectTeam` | Teams |
| `BV` | `isTourney` | State |
| `bz` | `roundsWon` | State |
| `C` | `zoneLayer` | State |
| `cachedSkins` | `playerSkins` | State |
| `Cc` | `aimTouchStart` | Touch screen |
| `cD` | `textureDataUrls` | Skins |
| `CD` | `applyTheme` | Settings |
| `cl` | `assignedColors` | State |
| `cL` | `skinEditorRenderer` | Skin editor (?skin-editor) |
| `colorNamesNew` | `teamColorNames` | Colors and teams |
| `colors1` | `playerColors` | Colors and teams |
| `colors2` | `defaultTeamColors` | Colors and teams |
| `cP` | `bounceOffShield` | Bullets |
| `CP` | `isInterpolationEnabled` | Drawing |
| `cv` | `dominantPlayerId` | Scores |
| `cV` | `isMovingWithMouse` | State |
| `CV` | `isEpicTourney` | State |
| `cz` | `mouseY` | State |
| `D` | the parameter `sessionToken` of `connectToServer` |  |
| `dc` | `lastBuildAt` | Building |
| `Dc` | `clearTeammateMarkers` | Markers of teammates outside of the screen |
| `dD` | `hideFadeScreen` | Popups and short messages |
| `dl` | `showAlertPopup` | Popups and short messages |
| `dL` | `commandsByCode` | Key bindings |
| `Dl` | `superpowerDurations` | State |
| `DP` | `moveHelicopter` | Turns of the game |
| `dv` | `showAnnouncement` | Popups and short messages |
| `dV` | `lineThickness` | State |
| `Dv` | `randomInteger` | Helpers |
| `DV` | `visibleHeight` | State |
| `Dz` | `pendingServerUpdates` | State |
| `e` | `gameState` | State |
| `E` | `dotGrid` | State |
| `ec` | `normalizeAngle` | Geometry |
| `Ec` | `moveWithMouseToggleCount` | Input |
| `eD` | `confetti` | Effects |
| `ED` | `continueTo1v1Lobby` | Duels (1v1) |
| `el` | `recordPing` | Connection |
| `El` | `joinGame` | Connection |
| `EL` | `areDotsConnected` | Map editor (?map-editor) |
| `Ev` | `advanceBullet` | Bullets |
| `EV` | `lobbyPlayers` | State |
| `ez` | `mapHeight` | State |
| `f` | `deathTurn` | State |
| `F` | `textures` | State |
| `fc` | `onTouch` | Touch screen |
| `Fc` | `hasUnsentInput` | Input |
| `fD` | `buildErrors` | Popups and short messages |
| `FD` | `buildErrorBanner`, a `Banner` |  |
| `FL` | `bindingCommand` | Key bindings |
| `fv` | `handleMinimap` | Minimap |
| `fV` | `maxPlayerSpeed` | State |
| `Fv` | `removeDotIfUnused` | Dots, lines and zones |
| `FV` | `areMinimapWallsProtected` | State |
| `gc` | `spectateInDefuse` | Spectating |
| `Gc` | `gridVersion` | Drawing |
| `gD` | `createHelicopter` | Helicopters |
| `GD` | `lobbySortColumn` | Duels (1v1) |
| `generateColor` | `getPlayerColor` | Colors and teams |
| `generateColorWithTeams` | `getTeamColor` | Colors and teams |
| `getLocationWithBuildDistance` | `getBuildPosition` | Building |
| `getMap` | `getMapText` |  |
| `gL` | `renderEditorHelicopter` | Skin editor (?skin-editor) |
| `GL` | `readSharedLink` | Start of the page |
| `gP` | `isDotInZone` | Dots, lines and zones |
| `gv` | `handleLineAdded` | Dots, lines and zones |
| `gV` | `chatSize` | State |
| `Gv` | `spectateHintTimeout` | Spectating |
| `GV` | `playerSpriteScale` | State |
| `Gz` | `forcedSkins` | State |
| `h` | `renderer` | State |
| `H` | `aimJoystickBase` | State |
| `hc` | `sendAdminCommand` | Connection |
| `Hc` | `isBuildKeyDown` | Input |
| `hD` | `followLeaderInterval` | Teams |
| `HD` | `sendChatMessage` | Chat |
| `hl` | `getPixelsPerCm` |  |
| `HL` | `placeSpawnArea` | Map editor (?map-editor) |
| `hP` | `getScreenShake` |  |
| `HP` | `toCssColor` | Helpers |
| `Hv` | `showExplosion` | Effects |
| `HV` | `localPlayerId` | State |
| `Hz` | `isScreenShaking` | State |
| `Ic` | `showFloatingText` | Popups and short messages |
| `iD` | `shrink1v1Result` | Duels (1v1) |
| `ID` | `lobbySortKeys` | Duels (1v1) |
| `il` | `highlightGameMode` | Home page |
| `iL` | `addEditorZone` |  |
| `IP` | `selectedSkinTab` | Skin selector |
| `iv` | `unloadArea` | Dots, lines and zones |
| `iV` | `mapShape` | State |
| `Iv` | `minimapFlashInterval` | Minimap |
| `Iz` | `dotRadius` | State |
| `j` | `borderLayer` | State |
| `J` | `minimapImage` | State |
| `jc` | `moveTouchStart` | Touch screen |
| `Jc` | `onMouseDown` | The player is always in the middle of the screen. |
| `jD` | `updateMapGeometry` | Geometry |
| `JD` | `renderToasts` | Popups and short messages |
| `jl` | `pixelsPerCm` | A CSS centimeter, for controls that should have the size of a thumb |
| `jL` | `loadEditorSkin` | Skin editor (?skin-editor) |
| `JL` | `commandsByButton` | Key bindings |
| `Jv` | `formatPlayerName` | Colors and teams |
| `JV` | `roundState` | State |
| `K` | `inputState` | State |
| `kc` | `resizeView` | Drawing |
| `Kc` | `onMouseMove` | Mouse |
| `kD` | `lobbySortOrder` | Duels (1v1) |
| `KD` | `alertBanner`, a `Banner` |  |
| `keys` | `keyNames` | Key bindings |
| `KL` | `bindingSlot` | Key bindings |
| `kv` | `minimapDrawTimeout` | Minimap |
| `Kv` | `setMinimapPixel` |  |
| `kz` | `playerRadius` | State |
| `L` | `averagePing` | State |
| `lastPingSentAtMs` | `lastInputSentAt` | Input |
| `lc` | `areTeammateMarkersShown` | Markers of teammates outside of the screen |
| `lD` | `scratchCanvas` | Skins |
| `LD` | `tintCanvas` | Skins |
| `lengthOfLine` | `maxLineLength` | State |
| `LL` | `skinEditorImages` | Skin editor (?skin-editor) |
| `lP` | `getCircleSegmentIntersection` |  |
| `LP` | `bounceOffLine` | Bullets |
| `lv` | `renderRoundCountdown` | Defuse |
| `lV` | `visibleWidth` | State |
| `Lv` | `addDotShield` | Dots, lines and zones |
| `LV` | `isChatDisabled` | State |
| `lz` | `currentTurn` | State |
| `m` | `username` | State |
| `M` | `buildButton` | State |
| `mc` | `isAdminSpectator` | Connection |
| `Mc` | `endCommand` | Input |
| `mD` | `hexagonIntercepts` | Geometry |
| `MD` | `roundEndMessages` | Defuse |
| `mL` | `renderSkinEditor` | Skin editor (?skin-editor) |
| `ML` | `getLineAngleFrom` | Map editor (?map-editor) |
| `mP` | `getShakeOffset` | Drawing |
| `mv` | `findExit`, `clipPolygon` |  |
| `Mv` | `mapControlPercent` | Scores |
| `MV` | `localTeam` | State |
| `n` | `spectatePosition` | State |
| `N` | `hasRequestedPlay` | State |
| `nc` | `isOnBuildButton` | Touch screen |
| `nD` | `alertBanner`, a `Banner` |  |
| `ND` | `confettiInterval` | Effects |
| `nl` | `isMobileSafari` | Device |
| `nL` | `lastBindingSetAt` | Key bindings |
| `nv` | `resetMinimap` | Minimap |
| `nV` | `gridCellSize` | Constants |
| `Nz` | `viewWidth` | State |
| `o` | `bulletLayer` | State |
| `O` | `isLeavingServer` | State |
| `oc` | `lastTap` | Touch screen |
| `oD` | `lastServerMessageAt` | Messages between client and server |
| `OD` | `render1v1Lobby` | Duels (1v1) |
| `oL` | `getBindingName` | Key bindings |
| `Ol` | `handleMessage` | Messages between client and server |
| `opcode` | the parameter `sessionToken` of `connectToServer` |  |
| `ov` | `removeZone` | Dots, lines and zones |
| `oV` | `areMinimapPlayersHidden` | State |
| `Ov` | `renderSuperpowerLabel` | Superpowers |
| `ownPlayer` | `activeDot` | Dots, lines and zones |
| `Oz` | `mapWidth` | State |
| `p` | `overlayLayer` | State |
| `P` | `pingSentAt` | State |
| `pc` | the parameter `touch` of `moveJoystickKnobTo` |  |
| `Pc` | `buildDot` | Building |
| `pD` | `smoothPosition` | Helicopters |
| `PD` | `textureToDataUrl` | Skins |
| `pingServer` | `connectToServer` | Connection |
| `playerLine` | `previewLine` | State |
| `players` | `playerNames` | State |
| `possibleUpgrades` | `maxUpgrades` | State |
| `pP` | `lastDrawAt` | Drawing |
| `PP` | `bounceOffShield`, `bounceOffLine` |  |
| `pv` | `isDotOutOfView` | Dots, lines and zones |
| `Pv` | `handleDotAdded` | Dots, lines and zones |
| `PV` | `isDarkTheme` | State |
| `pz` | `zonesCaptured` | State |
| `Pz` | `mapWallTeams` | State |
| `q` | `socket` | State |
| `Q` | `levelProgress` | State |
| `qD` | `hexagonSlopes` | Geometry |
| `QD` | `showFadeScreen` | Popups and short messages |
| `qL` | `createRotorEditor` | Skin editor (?skin-editor) |
| `QL` | `setBinding` | Key bindings |
| `qP` | `updateGame` | Turns of the game |
| `qv` | `isInside` |  |
| `Qv` | `isDeathAnimationPlaying` | Deaths |
| `QV` | `playerHitboxScale` | State |
| `qz` | `gamesPlayed` | State |
| `r` | `aimJoystickKnob` | State |
| `R` | `controlsLayer` | State |
| `rc` | `startCommand` | Input |
| `rD` | `bombSpots` | Defuse |
| `RD` | `chatHistory` | Chat |
| `rL` | `getSquaredDistanceTo` |  |
| `Rl` | `startSessionTimeout` | Connection |
| `RL` | `nextEditorId` | Map editor (?map-editor) |
| `rv` | `formatPercent` | Helpers |
| `rV` | `localCloneId` | State |
| `Rv` | `hasWallTeam` | Teams |
| `rz` | `screenShakeStartedAt` | State |
| `Rz` | `kills` | State |
| `S` | `announcementLayer` | State |
| `sc` | `hasPendingBuild` | Building |
| `Sc` | `moveKeys` | Input |
| `sD` | `toasts` | Popups and short messages |
| `SD` | `recentChatMessages` | Chat |
| `skinEditorPreview` | `openSkinEditor` |  |
| `skinId` | `EDITOR_SKIN_ID` |  |
| `Sl` | `serverListTimeout` | Connection |
| `sv` | `removeTerritory` | Dots, lines and zones |
| `Sv` | `teamListTimeout` | Teams |
| `SV` | `isCreeperMode` | State |
| `t` | `gridLayer` | State |
| `T` | `playerLevel` | State |
| `tc` | `sendInput` | Input |
| `Tc` | `spectatePlayer` | Spectating |
| `tD` | `mapArea` | Geometry |
| `TD` | `lineTooLongCount` | Popups and short messages |
| `tl` | `getPixelsPerCm` |  |
| `tL` | `saveEditorSkin` | Skin editor (?skin-editor) |
| `TL` | `onBindingKeyDown` | Key bindings |
| `tP` | `hasConnectionIssue` | Drawing |
| `TP` | `isLowFrameRate` | Drawing |
| `tV` | `isKothMap` | State |
| `Tv` | `handleDotDestroyed` | Dots, lines and zones |
| `TV` | `playerAcceleration` | State |
| `u` | `mouseMoveCircle` | State |
| `U` | `world` | State |
| `uc` | `onKeyDown` | Keyboard |
| `uD` | `mapVoteCandidates` | Start of a game |
| `UD` | `playerListInterval` | Teams |
| `uL` | `getLinesOfDot` | Map editor (?map-editor) |
| `Ul` | `pixelRatio` | Device |
| `UL` | `closeSkinEditor` | Skin editor (?skin-editor) |
| `UP` | `lastCameraPosition` | Drawing |
| `updateZones` | `handleZoneBatch`, `handleZoneAdded` |  |
| `uv` | `advanceBullets` | Bullets |
| `uV` | `playerTeams` | State |
| `Uv` | `readZone` | Dots, lines and zones |
| `vc` | `projectToScreenEdge` | Markers of teammates outside of the screen |
| `Vc` | `teammateMarkers` | Markers of teammates outside of the screen |
| `vD` | `getScratchCanvas` | Skins |
| `VD` | `createLine` | Dots, lines and zones |
| `vl` | `superpowerCooldowns` | State |
| `vL` | `skinEditorInterval` | Skin editor (?skin-editor) |
| `vP` | `getSideOfLine` | Geometry |
| `VP` | `getCellsOnLine` | Geometry |
| `vv` | `isGameWon` | Scores |
| `vV` | `moveWithMouseEnabled` | State |
| `Vv` | `canChallengeSelectedPlayer` | Duels (1v1) |
| `vz` | `mouseX` | State |
| `Vz` | `serverTurn` | State |
| `w` | `tourneyCountdownInterval` | State |
| `Wc` | `requestRespawn` | Deaths |
| `wD` | `is1v1LobbyReady` | Duels (1v1) |
| `wL` | `startMapEditor` | Map editor (?map-editor) |
| `WL` | `importSkinImage` | Skin editor (?skin-editor) |
| `WP` | `moveEverything` |  |
| `wv` | `"…".repeat()` |  |
| `wV` | `viewCellSize` | Constants |
| `Wv` | `getDotTextureName` | Dots, lines and zones |
| `WV` | `isInfoLogDisabled` | State |
| `wz` | `previewDot` | State |
| `x` | `previousMinimapImage` | State |
| `X` | `moveJoystickKnob` | State |
| `xc` | `onMouseUp` | The player is always in the middle of the screen. |
| `Xc` | `updateMoveDirection` | Input |
| `xD` | `showToast` | Popups and short messages |
| `XD` | `addChatMessage` | Chat |
| `xL` | `updateCommandMaps` | Key bindings |
| `XL` | `placeBombSpot` | Map editor (?map-editor) |
| `xv` | `handlePlayerDeath` | Deaths |
| `xV` | `roundTimeLeft` | State |
| `Xv` | `requestTeamList` | Teams |
| `XV` | `helicopters` | State |
| `xz` | `wasKickedForInactivity` | State |
| `Xz` | `roundsPlayed` | State |
| `Y` | `nameLayer` | State |
| `yc` | `isTurningLeft` | Input |
| `Yc` | `lastTouchStart` | Touch screen |
| `yD` | `renderRecentChat` | Chat |
| `YD` | `applyPlayerUpdate` | Helicopters |
| `yl` | `serverListRetries` | Connection |
| `yL` | `editorBombSpots` | Map editor (?map-editor) |
| `YP` | `drawGame` | Drawing |
| `yv` | `requestedTeam` | Teams |
| `Yv` | `playShieldBlast` | Dots, lines and zones |
| `YV` | `hasRequestedTourney` | State |
| `yz` | `deaths` | State |
| `Yz` | `dotsDestroyed` | State |
| `z` | `sharedServer` | State |
| `Z` | `helicopterLayer` | State |
| `zc` | `recreateHelicopter` | Helicopters |
| `Zc` | `lastAimSentAt` | Input |
| `ZD` | `buildErrorBanner`, a `Banner` |  |
| `zl` | `hasCustomTeamNames` | Colors and teams |
| `zL` | `createSkinTab` | Skin selector |
| `ZL` | `bindingElement` | Key bindings |
| `zP` | `SpatialGrid` | Geometry |
| `zv` | `selected1v1PlayerId` | Duels (1v1) |
| `zV` | `viewHeight` | State |
| `Zv` | `createHealthBar` | Dots, lines and zones |
| `ZV` | `duelOpponentId` | State |
| `zz` | `quality` | State |

Gone without a replacement, as nothing read them or they never changed: `V`, `v`, `W`, `g`, `gz`, `gameTimeElapsed`, `sV`, `ml`, `pl`, `Yl`, `sl`, `Ml`, `ul`, `Bc`, `Rc`, `wc`, `Ac`, `Oc`, `jP`, `aP`, `BP`, `sL`.
