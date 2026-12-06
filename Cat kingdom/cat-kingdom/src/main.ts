import Phaser from 'phaser';
import { RoomScene, gameEvents } from './game/scenes/RoomScene';
import type { GameSave, MathTask, SceneMode } from './types/GameTypes';
import { loadSave, saveGame, getLocalDateKey, isBowlFilled, resetSave } from './systems/SaveManager';
import { generateTask } from './math/MathProblemManager';
import { validateAnswer } from './math/AnswerValidator';
import { goldForStreak, levelForCorrectAnswers } from './systems/RewardSystem';
import { TOPICS } from './data/topics';
import { UPGRADES, upgradeCost } from './data/upgrades';
import { INVENTORY_ITEMS } from './data/items';
import { DECORATIONS } from './data/decorations';
import { craftDecoration, getCraftStatus } from './systems/DecorationSystem';
import './styles/main.css';

const modalRoot = document.querySelector<HTMLDivElement>('#modal-root')!;
const toastRoot = document.querySelector<HTMLDivElement>('#toast-root')!;
const goldValue = document.querySelector<HTMLElement>('#gold-value')!;
const levelValue = document.querySelector<HTMLElement>('#level-value')!;
const sceneHud = document.querySelector<HTMLDivElement>('#scene-hud')!;
const advisorMessage = document.querySelector<HTMLElement>('#advisor-message')!;
const sceneCaption = document.querySelector<HTMLElement>('#scene-caption')!;

let save: GameSave = loadSave(window.localStorage);
let scene: RoomScene | undefined;
let gameStarted = false;
let paused = true;
let mode: SceneMode = 'room';
let currentTask: MathTask | null = null;
let activeModal: 'main' | 'pause' | 'settings' | 'tasks' | 'shop' | 'character' | 'decorations' | '' = '';
let settingsOrigin: 'menu' | 'paused' | 'game' = 'game';
let taskSolved = false;
let selectedChoice = '';
let huntHealth = save.stats.health;
let huntStamina = save.stats.stamina * 10;
let huntStaminaMax = save.stats.stamina * 10;
let currentHuntCaught = 0;
let activePlayMs = 0;
let lastTick = Date.now();
let threeHourWarningShown = false;
let advisorMessages: string[] = [];
let advisorIndex = 0;
let lastAdvisorRotate = 0;
let toastTimer: number | undefined;

const phaserGame = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-canvas',
  backgroundColor: '#efe3d0',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: 1100,
    height: 680,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  render: { antialias: true, pixelArt: false },
  scene: [RoomScene]
});

phaserGame.events.once('ready', () => {
  scene = phaserGame.scene.getScene('RoomScene') as RoomScene;
  scene.setBowlFilled(isBowlFilled(save));
  scene.setCatStats(save.stats);
  scene.setCatName(save.catName);
  scene.setPlacedDecorations(save.placedDecorations);
  renderResources();
  renderSceneHud();
  showMainMenu();
});

function persist(): void {
  const ok = saveGame(window.localStorage, save);
  if (!ok) toast('Speichern fehlgeschlagen. Prüfe bitte den Speicherplatz deines Browsers.', 'error');
  renderResources();
}

function renderResources(): void {
  goldValue.textContent = String(save.gold);
  levelValue.textContent = String(save.level);
}

function toast(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
  toastRoot.innerHTML = `<div class="toast ${type}">${message}</div>`;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toastRoot.innerHTML = ''; }, 2600);
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
}

function updateSceneMood(mood: 'idle' | 'happy' | 'eating' | 'sleeping' | 'hurt' | 'walking' | 'attacking'): void {
  scene?.playMood(mood);
}

function showMainMenu(): void {
  activeModal = 'main';
  paused = true;
  scene?.scene.pause();
  const hasSave = Boolean(window.localStorage.getItem('cat-kingdom-save'));
  modalRoot.innerHTML = `
    <div class="screen-overlay menu-overlay">
      <section class="main-menu panel-card">
        <div class="crest crest-cat" role="img" aria-label="Deine Katze" style="background-image:url('${import.meta.env.BASE_URL}assets/cat/cat-idle.png')"></div>
        <p class="eyebrow">Ein Reich. Eine Katze. Unzählige Aufgaben.</p>
        <h1>Cat Kingdom</h1>
        <p class="menu-subtitle">Willkommen in deinem kleinen Katzenreich.</p>
        <div class="menu-actions">
          <button class="button primary large" data-action="start">${hasSave ? 'Weiter spielen' : 'Spiel starten'}</button>
          <button class="button secondary large" data-action="settings">Einstellungen</button>
          <button class="button ghost" data-action="reset">Spielstand zurücksetzen</button>
        </div>
        <p class="menu-footnote">Dein Fortschritt wird lokal in diesem Browser gespeichert.</p>
      </section>
    </div>`;
  renderSceneHud();
}

function showPauseMenu(): void {
  activeModal = 'pause';
  paused = true;
  scene?.scene.pause();
  modalRoot.innerHTML = `
    <div class="screen-overlay">
      <section class="dialog panel-card compact-dialog">
        <p class="eyebrow">Das Reich ruht</p><h2>Pause</h2>
        <p class="muted">Dein Spielstand bleibt an dieser Stelle erhalten.</p>
        <div class="menu-actions">
          <button class="button primary" data-action="resume">Fortsetzen</button>
          <button class="button secondary" data-action="settings">Einstellungen</button>
          <button class="button ghost" data-action="main-menu">Zum Hauptmenü</button>
        </div>
      </section>
    </div>`;
}

function startGame(): void {
  gameStarted = true;
  paused = false;
  modalRoot.innerHTML = '';
  activeModal = '';
  scene?.scene.resume();
  scene?.setMode(mode);
  scene?.setBowlFilled(isBowlFilled(save));
  scene?.setCatStats(save.stats);
  scene?.setCatName(save.catName);
  if (mode === 'room') sceneCaption.textContent = 'Dein kleines Reich · Möbel antippen';
  renderSceneHud();
  lastTick = Date.now();
  updateAdvisor(true);
}

function resumeGame(): void {
  paused = false;
  gameStarted = true;
  modalRoot.innerHTML = '';
  activeModal = '';
  scene?.scene.resume();
  lastTick = Date.now();
}

function pauseGame(): void {
  if (!gameStarted) return;
  showPauseMenu();
}

function openSettings(from: 'menu' | 'paused' | 'game' = 'game'): void {
  activeModal = 'settings';
  settingsOrigin = from;
  if (from === 'game') scene?.scene.pause();
  const options = TOPICS.map((topic) => `
    <label class="topic-option">
      <input type="checkbox" name="topic" value="${topic.id}" ${save.selectedTopics.includes(topic.id) ? 'checked' : ''}>
      <span><strong>${topic.label}</strong><small>${topic.description}</small></span>
    </label>`).join('');
  modalRoot.innerHTML = `
    <div class="screen-overlay">
      <section class="dialog panel-card settings-dialog">
        <div class="dialog-heading"><div><p class="eyebrow">Persönliche Anpassung</p><h2>Einstellungen</h2></div><button class="icon-button" data-action="close" aria-label="Schließen">×</button></div>
        <label class="field-label" for="cat-name">Name deiner Katze</label>
        <input id="cat-name" class="text-input" maxlength="20" value="${escapeHtml(save.catName)}" placeholder="Name der Katze">
        <div class="section-heading"><h3>Mathematische Aufgabenpakete</h3><span class="mini-tag">Analysis</span></div>
        <p class="muted small">Wähle die Themen, aus denen Aufgaben generiert werden sollen.</p>
        <div class="topic-list"><h4>Polynomfunktionen</h4>${options}</div>
        <div class="future-topics">
          <strong>Weitere Bereiche – vorbereitet für spätere Updates</strong>
          <div class="future-chips"><span>Stochastik</span><span>Vektorrechnung</span><span>Lineare Funktionen</span><span>Dreisatz</span></div>
        </div>
        <div class="dialog-actions"><button class="button secondary" data-action="close">Abbrechen</button><button class="button primary" data-action="save-settings" data-origin="${from}">Einstellungen speichern</button></div>
      </section>
    </div>`;
}

function openTasks(): void {
  if (!gameStarted) startGame();
  activeModal = 'tasks';
  scene?.scene.pause();
  if (save.selectedTopics.length === 0) {
    modalRoot.innerHTML = `<div class="screen-overlay"><section class="dialog panel-card"><h2>Keine Themen ausgewählt</h2><p>Aktiviere zuerst mindestens ein Aufgabenpaket in den Einstellungen.</p><div class="dialog-actions"><button class="button secondary" data-action="close">Schließen</button><button class="button primary" data-action="settings">Einstellungen öffnen</button></div></section></div>`;
    return;
  }
  currentTask = generateTask(save.selectedTopics);
  taskSolved = false;
  selectedChoice = '';
  renderTaskModal();
}

function renderTaskModal(feedback = ''): void {
  if (!currentTask) return;
  const task = currentTask;
  const visual = task.visual ? `<div class="task-visual">${task.visual}</div>` : '';
  const answerArea = task.answerKind === 'choice'
    ? `<div class="choice-list">${(task.choices ?? []).map((choice) => `<button class="choice-button ${selectedChoice === choice.value ? 'selected' : ''}" data-choice="${escapeHtml(choice.value)}" ${taskSolved ? 'disabled' : ''}>${escapeHtml(choice.label)}</button>`).join('')}</div>`
    : `<input class="text-input answer-input" id="task-answer" autocomplete="off" placeholder="${escapeHtml(task.placeholder ?? 'Deine Antwort')}" ${taskSolved ? 'disabled' : ''}>`;
  modalRoot.innerHTML = `
    <div class="screen-overlay">
      <section class="dialog panel-card task-dialog">
        <div class="dialog-heading"><div><p class="eyebrow">Mathematische Herausforderung</p><h2>Aufgabe lösen</h2></div><button class="icon-button" data-action="close" aria-label="Schließen">×</button></div>
        <div class="task-meta"><span>${escapeHtml(task.topicLabel)}</span><span>Schwierigkeit ${'★'.repeat(task.difficulty)}${'☆'.repeat(3 - task.difficulty)}</span><span>Streak: ${save.streak}</span></div>
        <div class="task-prompt">${task.prompt}</div>
        ${visual}
        ${answerArea}
        ${feedback}
        <div class="dialog-actions">
          <button class="button secondary" data-action="close">Zurück</button>
          ${taskSolved
            ? '<button class="button primary" data-action="next-task">Nächste Aufgabe</button>'
            : '<button class="button primary" data-action="submit-answer">Antwort prüfen</button>'}
        </div>
        <p class="task-reward">✦ Richtige Antwort bringt bis zu <strong>10 Gold</strong>. Jede zweite richtige Antwort erhöht den Bonus.</p>
      </section>
    </div>`;
    if (!taskSolved && task.answerKind !== 'choice') {
      document.querySelector<HTMLInputElement>('#task-answer')?.focus();
    }
}

function submitTaskAnswer(): void {
  if (!currentTask || taskSolved) return;
  const rawAnswer = currentTask.answerKind === 'choice'
    ? selectedChoice
    : document.querySelector<HTMLInputElement>('#task-answer')?.value ?? '';
  if (!rawAnswer.trim()) {
    toast('Wähle oder gib zuerst eine Antwort ein.', 'info');
    return;
  }
  save.totalAttempted += 1;
  const correct = validateAnswer(currentTask, rawAnswer);
  let feedback: string;
  if (correct) {
    save.streak += 1;
    save.totalCorrect += 1;
    const reward = goldForStreak(save.streak);
    save.gold += reward;
    const previousLevel = save.level;
    save.level = levelForCorrectAnswers(save.totalCorrect);
    feedback = `<div class="feedback success"><strong>Sehr gut! +${reward} Gold</strong><p>${currentTask.explanation}</p>${save.level > previousLevel ? '<p class="level-up">✦ Levelaufstieg! Deine Katze wird stärker.</p>' : ''}</div>`;
    updateSceneMood('happy');
    if (save.level > previousLevel) toast(`Levelaufstieg! Du bist jetzt Level ${save.level}.`, 'success');
  } else {
    save.streak = 0;
    feedback = `<div class="feedback error"><strong>Das war leider nicht richtig.</strong><p>${currentTask.explanation}</p><small>Der Aufgaben-Streak wurde zurückgesetzt.</small></div>`;
    updateSceneMood('idle');
  }
  taskSolved = true;
  persist();
  renderTaskModal(feedback);
}

function openShop(): void {
  activeModal = 'shop';
  scene?.scene.pause();
  const filled = isBowlFilled(save);
  const inventoryRows = Object.values(INVENTORY_ITEMS).map((item) => {
    const count = save.inventory[item.id] ?? 0;
    return `<div class="inventory-item"><span class="inventory-icon">${item.icon}</span><div><strong>${item.label}</strong><small>${item.description}</small></div><b>× ${count}</b></div>`;
  }).join('');
  const totalItems = Object.values(save.inventory).reduce((sum, count) => sum + count, 0);
  modalRoot.innerHTML = `
    <div class="screen-overlay"><section class="dialog panel-card compact-dialog shop-dialog">
      <div class="dialog-heading"><div><p class="eyebrow">Versorgung des Hofes</p><h2>Der kleine Shop</h2></div><button class="icon-button" data-action="close">×</button></div>
      <div class="shop-item"><div class="item-art">🥣</div><div class="item-details"><strong>Eine Schale Katzenfutter</strong><p>Füllt den Napf deiner Katze für den heutigen Tag.</p><small>Preis: 2 Gold</small></div><div class="item-action"><button class="button primary" data-action="buy-food" ${filled || save.gold < 2 ? 'disabled' : ''}>${filled ? 'Napf gefüllt' : 'Kaufen · 2 Gold'}</button></div></div>
      <p class="status-note">${filled ? 'Der Napf ist heute bereits gefüllt. Morgen hat deine Katze wieder Hunger.' : 'Der Napf ist leer. Deine Katze wartet auf eine Mahlzeit.'}</p>
      <div class="section-heading"><h3>Funde im Rucksack</h3><span class="mini-tag">${totalItems} Gegenstände</span></div>
      <div class="inventory-list">${inventoryRows}</div>
      <div class="section-heading"><h3>Dein Zimmer</h3><span class="mini-tag">${save.decorations.length} Designs</span></div>
      <p class="status-note">Verwandle dein Zimmer in ein gemütliches Katzenreich. Parkfunde werden zum Herstellen von Möbeln gebraucht.</p>
      <button class="button secondary wide-button" data-action="decorations">✿ Zimmer einrichten</button>
      <div class="dialog-actions"><button class="button secondary" data-action="close">Schließen</button></div>
    </section></div>`;
}


function openDecorations(): void {
  activeModal = 'decorations';
  scene?.scene.pause();
  const rows = Object.values(DECORATIONS).map((item) => {
    const status = getCraftStatus(save, item);
    const materialText = Object.entries(item.materials).map(([id, amount]) => {
      const material = INVENTORY_ITEMS[id];
      const have = save.inventory[id] ?? 0;
      return `${material?.icon ?? '◆'} ${material?.label ?? id}: ${have}/${amount}`;
    }).join(' · ');
    const ownedText = status.placed
      ? '<span class="decor-status placed">Im Zimmer · zum Verschieben ziehen</span>'
      : status.owned
        ? '<span class="decor-status owned">Freigeschaltet</span>'
        : `<span class="decor-requirements">${materialText || 'Keine Materialien nötig'} · ${item.goldCost} Gold</span>`;
    const action = status.placed
      ? `<button class="button small secondary" data-action="store-decoration" data-decoration="${item.id}">Einlagern</button>`
      : status.owned
        ? `<button class="button small primary" data-action="place-decoration" data-decoration="${item.id}">Platzieren</button>`
        : `<button class="button small ${status.canCraft ? 'primary' : 'secondary'}" data-action="craft-decoration" data-decoration="${item.id}" ${status.canCraft ? '' : 'disabled'}>Herstellen · ${item.goldCost} Gold</button>`;
    return `<article class="decor-card"><div class="decor-icon">${item.icon}</div><div class="decor-copy"><strong>${item.label}</strong><p>${item.description}</p>${ownedText}</div><div class="decor-action">${action}</div></article>`;
  }).join('');
  modalRoot.innerHTML = `
    <div class="screen-overlay"><section class="dialog panel-card decorations-dialog">
      <div class="dialog-heading"><div><p class="eyebrow">Ein Zuhause für deine Samtpfote</p><h2>Zimmerwerkstatt</h2></div><button class="icon-button" data-action="close" aria-label="Schließen">×</button></div>
      <p class="muted small">Stelle Möbel aus deinen Parkfunden her. Wähle „Platzieren“ und tippe anschließend auf eine freie Stelle im Zimmer. Vorhandene Möbel kannst du mit der Maus oder dem Finger verschieben. Tippe ein aufgestelltes Möbelstück an, damit deine Katze damit interagiert. Sie sucht sich auch gelegentlich selbst eine Beschäftigung.</p>
      <div class="decor-grid">${rows}</div>
      <div class="decor-tip">✦ Tipp: Der Sonnenweber-Teppich gehört dir bereits. Ziehe ihn an einen gemütlichen Platz!</div>
      <div class="dialog-actions"><button class="button secondary" data-action="close">Schließen</button></div>
    </section></div>`;
}

function openCharacter(): void {
  activeModal = 'character';
  scene?.scene.pause();
  const rows = UPGRADES.map((upgrade) => {
    const current = save.stats[upgrade.id];
    const cost = upgradeCost(upgrade.baseCost, current);
    const displayValue = upgrade.id === 'attackSpeed' || upgrade.id === 'movementSpeed' ? `${current.toFixed(2)}×` : String(current);
    return `<div class="upgrade-row"><div class="upgrade-icon">${upgrade.id === 'health' ? '♥' : upgrade.id === 'strength' ? '⚔' : upgrade.id === 'stamina' ? 'ϟ' : upgrade.id === 'attackSpeed' ? '➶' : '➤'}</div><div class="upgrade-copy"><strong>${upgrade.label}</strong><small>${upgrade.description}</small><span>Aktueller Wert: ${displayValue}</span></div><button class="button small primary" data-upgrade="${upgrade.id}" ${save.gold < cost ? 'disabled' : ''}>+ Verbessern · ${cost} Gold</button></div>`;
  }).join('');
  modalRoot.innerHTML = `
    <div class="screen-overlay"><section class="dialog panel-card character-dialog">
      <div class="dialog-heading"><div><p class="eyebrow">Katzenentwicklung</p><h2>${escapeHtml(save.catName)} · Level ${save.level}</h2></div><button class="icon-button" data-action="close">×</button></div>
      <div class="character-summary"><span>♥ ${save.stats.health} Leben</span><span>⚔ ${save.stats.strength} Stärke</span><span>🐾 ${save.caughtMice} gefangene Mäuse</span></div>
      <div class="upgrade-list">${rows}</div>
      <p class="status-note">Verbesserungen wirken sich auf die Jagd aus. Die Kosten steigen mit jedem Upgrade.</p>
      <div class="dialog-actions"><button class="button secondary" data-action="close">Schließen</button></div>
    </section></div>`;
}

function huntHudMarkup(): string {
  const healthRatio = Math.max(0, Math.min(100, huntHealth / Math.max(1, save.stats.health) * 100));
  const staminaRatio = Math.max(0, Math.min(100, huntStamina / Math.max(1, huntStaminaMax) * 100));
  return `<div class="hunt-hud">
    <div class="hunt-instructions"><strong>🐾 ${currentHuntCaught} gefangen</strong><small>WASD / Pfeile · Antippen zum Laufen · Shift sprintet</small></div>
    <div class="hunt-bars">
      <div class="hunt-bar-row"><span id="hunt-health-label">♥ ${huntHealth}/${save.stats.health}</span><div class="hunt-bar health"><i id="hunt-health-fill" style="width:${healthRatio}%"></i></div></div>
      <div class="hunt-bar-row"><span id="hunt-stamina-label">ϟ ${Math.round(huntStamina)}/${huntStaminaMax}</span><div class="hunt-bar stamina"><i id="hunt-stamina-fill" style="width:${staminaRatio}%"></i></div></div>
    </div>
    <button class="button small light" data-action="leave-hunt">Zurück ins Zimmer</button>
  </div>`;
}

function updateHuntHud(): void {
  const healthLabel = document.querySelector<HTMLElement>('#hunt-health-label');
  const staminaLabel = document.querySelector<HTMLElement>('#hunt-stamina-label');
  const healthFill = document.querySelector<HTMLElement>('#hunt-health-fill');
  const staminaFill = document.querySelector<HTMLElement>('#hunt-stamina-fill');
  const caughtLabel = document.querySelector<HTMLElement>('.hunt-instructions strong');
  if (healthLabel) healthLabel.textContent = `♥ ${huntHealth}/${save.stats.health}`;
  if (staminaLabel) staminaLabel.textContent = `ϟ ${Math.round(huntStamina)}/${huntStaminaMax}`;
  if (healthFill) healthFill.style.width = `${Math.max(0, huntHealth / Math.max(1, save.stats.health) * 100)}%`;
  if (staminaFill) staminaFill.style.width = `${Math.max(0, huntStamina / Math.max(1, huntStaminaMax) * 100)}%`;
  if (caughtLabel) caughtLabel.textContent = `🐾 ${currentHuntCaught} gefangen`;
}

function setMode(nextMode: SceneMode): void {
  mode = nextMode;
  scene?.setMode(nextMode);
  if (nextMode === 'hunt') {
    huntHealth = save.stats.health;
    huntStaminaMax = save.stats.stamina * 10;
    huntStamina = huntStaminaMax;
    currentHuntCaught = 0;
    sceneCaption.textContent = 'Stadtpark · Auf Mäusejagd';
    sceneHud.innerHTML = huntHudMarkup();
  } else {
    sceneCaption.textContent = 'Dein kleines Reich · Möbel antippen';
    sceneHud.innerHTML = '';
  }
}

function renderSceneHud(): void {
  if (!gameStarted || paused) {
    sceneHud.innerHTML = '';
    return;
  }
  if (mode === 'hunt') sceneHud.innerHTML = huntHudMarkup();
  else sceneHud.innerHTML = '';
}

function buyFood(): void {
  if (isBowlFilled(save)) return;
  if (save.gold < 2) {
    toast('Du hast nicht genug Gold.', 'error');
    return;
  }
  save.gold -= 2;
  save.bowl.lastFedDate = getLocalDateKey();
  persist();
  scene?.setBowlFilled(true);
  updateSceneMood('eating');
  toast(`${save.catName} freut sich über das Futter!`, 'success');
  openShop();
  updateAdvisor(true);
}

function upgradeStat(id: string): void {
  const upgrade = UPGRADES.find((item) => item.id === id);
  if (!upgrade) return;
  const currentValue = save.stats[upgrade.id];
  const cost = upgradeCost(upgrade.baseCost, currentValue);
  if (save.gold < cost) {
    toast('Nicht genug Gold für dieses Upgrade.', 'error');
    return;
  }
  save.gold -= cost;
  save.stats[upgrade.id] += upgrade.amount;
  if (upgrade.id === 'health') huntHealth += upgrade.amount;
  scene?.setCatStats(save.stats);
  persist();
  openCharacter();
  toast(`${upgrade.label} verbessert!`, 'success');
}

function returnFromSettings(): void {
  if (settingsOrigin === 'menu') {
    showMainMenu();
  } else if (settingsOrigin === 'paused') {
    showPauseMenu();
  } else {
    activeModal = '';
    modalRoot.innerHTML = '';
    if (gameStarted && !paused) scene?.scene.resume();
  }
}

function saveSettings(): void {
  const input = document.querySelector<HTMLInputElement>('#cat-name');
  const name = input?.value.trim().slice(0, 20);
  const selected = [...document.querySelectorAll<HTMLInputElement>('input[name="topic"]:checked')].map((element) => element.value);
  if (name) save.catName = name;
  scene?.setCatName(save.catName);
  if (selected.length === 0) {
    toast('Bitte wähle mindestens ein Aufgabenpaket aus.', 'error');
    return;
  }
  save.selectedTopics = selected;
  persist();
  toast('Einstellungen gespeichert.', 'success');
  returnFromSettings();
}

function updateAdvisor(force = false): void {
  const now = new Date();
  const messages: string[] = [];
  if (!isBowlFilled(save, now)) messages.push('Die Katze hungert, Sire!');
  if (now.getMonth() === 11 && now.getDate() >= 23 && now.getDate() <= 28) messages.push('Frohe Weihnachten, mein Lehnsherr!');
  if (activePlayMs >= 3 * 60 * 60 * 1000 && !threeHourWarningShown) {
    messages.push('Ihr spielt schon sehr lange, Sire – wie wäre es mit einer Pause?');
    threeHourWarningShown = true;
  }
  if (now.getHours() >= 0 && now.getHours() < 3) messages.push('Solltet Ihr nicht langsam ins Bett gehen, Mylord?');
  if (messages.length === 0) messages.push(`Willkommen zurück, ${save.catName}! Möge Euer Reich gedeihen.`);
  const changed = messages.join('|') !== advisorMessages.join('|');
  advisorMessages = messages;
  if (force || changed) advisorIndex = 0;
  advisorMessage.textContent = advisorMessages[advisorIndex % advisorMessages.length]!;
}

function handleMouseCaught(event: { gold?: number; kind?: string; name?: string; dropId?: string | null }): void {
  const reward = Math.max(1, Math.min(3, Math.floor(event.gold ?? 1)));
  save.caughtMice += 1;
  save.gold += reward;
  let dropMessage = '';
  if (event.dropId && INVENTORY_ITEMS[event.dropId]) {
    save.inventory[event.dropId] = (save.inventory[event.dropId] ?? 0) + 1;
    dropMessage = ` · Fund: ${INVENTORY_ITEMS[event.dropId].label}`;
  }
  persist();
  const mouseName = event.name ?? 'Maus';
  toast(`${mouseName} gefangen! +${reward} Gold${dropMessage}`, 'success');
}

function handleCatHurt(event: { damage: number; source?: string }): void {
  huntHealth = Math.max(0, huntHealth - event.damage);
  updateSceneMood('hurt');
  updateHuntHud();
  if (huntHealth <= 0) {
    toast(`${save.catName} ist erschöpft und kehrt ins Zimmer zurück.`, 'error');
    setMode('room');
    renderSceneHud();
  }
}

function handleHuntStatus(event: { stamina: number; staminaMax: number; caught: number }): void {
  huntStamina = event.stamina;
  huntStaminaMax = event.staminaMax;
  currentHuntCaught = event.caught;
  updateHuntHud();
}

gameEvents.on('decoration-placed', (event: { id: string; position: { x: number; y: number } }) => {
  sceneHud.innerHTML = '';
  save.placedDecorations[event.id] = event.position;
  persist();
  const item = DECORATIONS[event.id];
  if (item) toast(`${item.label} wurde aufgestellt. ${item.catReaction}`, 'success');
  updateSceneMood('happy');
});
gameEvents.on('decoration-moved', (event: { id: string; position: { x: number; y: number } }) => {
  save.placedDecorations[event.id] = event.position;
  persist();
});
gameEvents.on('mouse-caught', handleMouseCaught);
gameEvents.on('cat-hurt', handleCatHurt);
gameEvents.on('hunt-status', handleHuntStatus);
gameEvents.on('cat-activity', (event: { id: string; message: string; automatic: boolean }) => {
  advisorMessage.textContent = event.message;
  lastAdvisorRotate = Date.now();
  if (!event.automatic) toast(event.message, 'success');
});

document.addEventListener('click', (event) => {
  const target = event.target as HTMLElement;
  const panelButton = target.closest<HTMLElement>('[data-panel]');
  if (panelButton) {
    const panel = panelButton.dataset.panel;
    if (!gameStarted) startGame();
    if (panel === 'tasks') openTasks();
    if (panel === 'shop') openShop();
    if (panel === 'character') openCharacter();
    if (panel === 'hunt') {
      setMode('hunt');
      renderSceneHud();
    }
    return;
  }

  const choice = target.closest<HTMLElement>('[data-choice]');
  if (choice && !taskSolved) {
    selectedChoice = choice.dataset.choice ?? '';
    renderTaskModal();
    return;
  }

  const upgrade = target.closest<HTMLElement>('[data-upgrade]');
  if (upgrade) {
    upgradeStat(upgrade.dataset.upgrade ?? '');
    return;
  }

  const actionElement = target.closest<HTMLElement>('[data-action]');
  if (!actionElement) return;
  const action = actionElement.dataset.action;
  switch (action) {
    case 'start': startGame(); break;
    case 'resume': resumeGame(); break;
    case 'settings': openSettings(!gameStarted ? 'menu' : paused ? 'paused' : 'game'); break;
    case 'save-settings': saveSettings(); break;
    case 'close':
      if (activeModal === 'settings') returnFromSettings();
      else {
        activeModal = '';
        modalRoot.innerHTML = '';
        if (gameStarted && !paused) scene?.scene.resume();
      }
      break;
    case 'main-menu': showMainMenu(); break;
    case 'reset': {
      if (window.confirm('Möchtest du wirklich den gesamten lokalen Spielstand löschen?')) {
        save = resetSave(window.localStorage);
        huntHealth = save.stats.health;
        huntStamina = save.stats.stamina * 10;
        huntStaminaMax = huntStamina;
        currentHuntCaught = 0;
        scene?.setBowlFilled(false);
        scene?.setCatStats(save.stats);
        scene?.setPlacedDecorations(save.placedDecorations);
        setMode('room');
        showMainMenu();
        renderResources();
        toast('Ein neuer Spielstand wurde angelegt.', 'success');
      }
      break;
    }
    case 'submit-answer': submitTaskAnswer(); break;
    case 'next-task': openTasks(); break;
    case 'buy-food': buyFood(); break;
    case 'decorations': openDecorations(); break;
    case 'craft-decoration': {
      const decorationId = actionElement.dataset.decoration ?? '';
      const result = craftDecoration(save, decorationId);
      if (!result.ok) {
        const messages = { unknown: 'Dieses Möbelstück ist unbekannt.', owned: 'Dieses Möbelstück besitzt du bereits.', gold: 'Dir fehlt noch Gold.', materials: 'Dir fehlen noch Parkfunde für dieses Möbelstück.' };
        toast(messages[result.reason], 'error');
        break;
      }
      save = result.save;
      persist();
      openDecorations();
      const item = DECORATIONS[decorationId];
      toast(`${item?.label ?? 'Möbelstück'} hergestellt!`, 'success');
      break;
    }
    case 'place-decoration': {
      const decorationId = actionElement.dataset.decoration ?? '';
      if (!save.decorations.includes(decorationId)) break;
      if (mode === 'hunt') {
        setMode('room');
        renderSceneHud();
      }
      activeModal = '';
      modalRoot.innerHTML = '';
      scene?.scene.resume();
      scene?.beginDecorationPlacement(decorationId);
      sceneHud.innerHTML = '<div class="placement-hud"><strong>✿ Möbel platzieren</strong><span>Tippe auf eine freie Stelle im Zimmer.</span><button class="button small light" data-action="cancel-placement">Abbrechen</button></div>';
      toast('Tippe auf den Boden, um das Möbelstück aufzustellen.', 'info');
      break;
    }
    case 'cancel-placement': {
      scene?.cancelDecorationPlacement();
      sceneHud.innerHTML = '';
      toast('Platzierung abgebrochen.', 'info');
      break;
    }
    case 'store-decoration': {
      const decorationId = actionElement.dataset.decoration ?? '';
      scene?.removeDecoration(decorationId);
      delete save.placedDecorations[decorationId];
      persist();
      openDecorations();
      toast('Möbelstück wurde eingelagert.', 'success');
      break;
    }
    case 'leave-hunt': setMode('room'); renderSceneHud(); break;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    if (gameStarted && !paused) pauseGame();
    else if (gameStarted && paused) showMainMenu();
    return;
  }
  if (event.key === 'Enter' && modalRoot.querySelector('.answer-input') && !taskSolved) {
    event.preventDefault();
    submitTaskAnswer();
  }
});

document.addEventListener('visibilitychange', () => {
  lastTick = Date.now();
});

window.addEventListener('beforeunload', () => persist());

window.setInterval(() => {
  const now = Date.now();
  const delta = Math.max(0, Math.min(1000, now - lastTick));
  lastTick = now;
  if (gameStarted && !paused && !document.hidden) activePlayMs += delta;
  if (activePlayMs >= 3 * 60 * 60 * 1000 && !threeHourWarningShown) updateAdvisor(true);
  if (Date.now() - lastAdvisorRotate > 12000 && advisorMessages.length > 1) {
    advisorIndex = (advisorIndex + 1) % advisorMessages.length;
    lastAdvisorRotate = Date.now();
    advisorMessage.textContent = advisorMessages[advisorIndex]!;
  }
}, 1000);

// Catch a new calendar day even when a player leaves the tab open overnight.
window.setInterval(() => {
  const filled = isBowlFilled(save);
  scene?.setBowlFilled(filled);
  updateAdvisor();
}, 60_000);

// Initial UI state while Phaser finishes booting.
renderResources();
sceneCaption.textContent = 'Dein kleines Reich · Möbel antippen';
