import {
  DIFFICULTIES,
  MODES,
  QUESTION_COUNTS,
  QuizGame,
  flagEmoji,
  loadCountries,
} from './game.js';
import { getMappableCountryIds, renderWorldMap } from './world-map.js';

const root = document.querySelector('#app');
const state = {
  countries: [],
  game: null,
  screen: 'loading',
  selectedMode: null,
  settings: { mode: 'flagToName', count: 10, difficulty: 'normal' },
  lastSettings: null,
  mappableIds: new Set(),
  mapAvailable: true,
};

const modeCard = (key, mode) => `
  <button class="mode-card ${mode.map && !state.mapAvailable ? 'is-disabled' : ''}" data-mode="${key}" ${mode.map && !state.mapAvailable ? 'disabled' : ''}>
    <span class="mode-icon">${mode.icon}</span>
    <span class="mode-card-copy"><strong>${mode.title}</strong><small>${mode.description}</small></span>
    <span class="mode-arrow" aria-hidden="true">→</span>
  </button>`;

function renderLoading() {
  root.innerHTML = `
    <section class="loading-screen card-panel">
      <div class="loading-globe" aria-hidden="true">🌍</div>
      <p>せかい発見クイズを準備中…</p>
    </section>`;
}

function renderHome() {
  root.innerHTML = `
    <section class="hero">
      <span class="eyebrow">FLAG · NAME · MAP</span>
      <h1><span>🌍</span> せかい発見クイズ</h1>
      <p>国旗、国名、世界地図。遊ぶほど、世界がもっと身近になる。</p>
    </section>
    <section class="home-panel card-panel" aria-labelledby="mode-heading">
      <div class="section-heading">
        <div><span class="step-label">STEP 1</span><h2 id="mode-heading">ゲームモードを選ぼう</h2></div>
        <span class="country-count">${state.countries.length}か国を収録</span>
      </div>
      <div class="mode-grid">${Object.entries(MODES).map(([key, mode]) => modeCard(key, mode)).join('')}</div>
      ${!state.mapAvailable ? '<p class="notice">地図データを読み込めなかったため、地図モードは一時的に利用できません。</p>' : ''}
    </section>
    <p class="home-hint">答えたあとは、国の位置や地域も一緒に覚えられます。</p>`;

  root.querySelectorAll('[data-mode]').forEach((button) => {
    button.addEventListener('click', () => {
      state.settings.mode = button.dataset.mode;
      state.selectedMode = button.dataset.mode;
      state.screen = 'setup';
      render();
    });
  });
}

function renderSetup() {
  const mode = MODES[state.settings.mode];
  root.innerHTML = `
    <section class="compact-header">
      <button class="text-button" data-action="home">← モード選択へ</button>
      <div class="brand-mini">🌍 せかい発見クイズ</div>
    </section>
    <section class="setup-panel card-panel">
      <div class="selected-mode"><span>${mode.icon}</span><div><small>選んだモード</small><h1>${mode.title}</h1><p>${mode.description}</p></div></div>
      <fieldset class="setting-group">
        <legend><span class="step-label">STEP 2</span>問題数を選ぼう</legend>
        <div class="choice-grid count-grid">
          ${QUESTION_COUNTS.map((count) => `<button class="choice-button ${state.settings.count === count ? 'is-selected' : ''}" data-count="${count}"><strong>${count}</strong><small>問</small></button>`).join('')}
        </div>
      </fieldset>
      <fieldset class="setting-group">
        <legend><span class="step-label">STEP 3</span>難易度を選ぼう</legend>
        <div class="choice-grid difficulty-grid">
          ${Object.entries(DIFFICULTIES).map(([key, difficulty]) => `<button class="difficulty-button ${state.settings.difficulty === key ? 'is-selected' : ''}" data-difficulty="${key}"><strong>${difficulty.label}</strong><small>${difficulty.description}</small></button>`).join('')}
        </div>
      </fieldset>
      <button class="primary-button start-button" data-action="start">ゲームをはじめる <span aria-hidden="true">→</span></button>
    </section>`;

  root.querySelector('[data-action="home"]').addEventListener('click', () => {
    state.screen = 'home';
    render();
  });
  root.querySelectorAll('[data-count]').forEach((button) => button.addEventListener('click', () => {
    state.settings.count = Number(button.dataset.count);
    render();
  }));
  root.querySelectorAll('[data-difficulty]').forEach((button) => button.addEventListener('click', () => {
    state.settings.difficulty = button.dataset.difficulty;
    render();
  }));
  root.querySelector('[data-action="start"]').addEventListener('click', startGame);
}

function optionButton(country, mode, answer) {
  const isPicked = answer?.selectedId === country.numeric;
  const isCorrect = answer && country.numeric === state.game.current.target.numeric;
  const isWrongPick = answer && isPicked && !answer.isCorrect;
  const feedbackClass = isCorrect ? 'is-correct' : isWrongPick ? 'is-wrong' : '';
  const disabled = answer ? 'disabled' : '';
  if (mode === 'nameToFlag') {
    return `<button class="answer-button flag-answer ${feedbackClass}" data-answer="${country.numeric}" ${disabled} aria-label="${country.ja}の国旗">
      <span aria-hidden="true">${flagEmoji(country.iso)}</span><span class="sr-only">${country.ja}</span>
    </button>`;
  }
  return `<button class="answer-button name-answer ${feedbackClass}" data-answer="${country.numeric}" ${disabled}>${country.ja}</button>`;
}

function questionLead(round, mode) {
  const target = round.target;
  if (mode === 'flagToName') {
    return `<div class="flag-display" aria-label="${target.ja}の国旗">${flagEmoji(target.iso)}</div><h1>この国旗はどこの国？</h1>`;
  }
  if (mode === 'nameToFlag') {
    return `<div class="question-country-name">${target.ja}</div><h1>の国旗はどれ？</h1>`;
  }
  if (mode === 'mapToName') return '<h1>この色で表示されている国はどこ？</h1><p class="question-guide">地図をよく見て、国名を選ぼう。</p>';
  return `<div class="question-country-name">${target.ja}</div><h1>はどこ？</h1><p class="question-guide">世界地図の国をタップしよう。</p>`;
}

function feedback(round, answer) {
  if (!answer) return '';
  const target = round.target;
  const message = answer.isCorrect ? `正解！ ${flagEmoji(target.iso)} ${target.ja}` : `正解は ${flagEmoji(target.iso)} ${target.ja}`;
  const fact = target.fact || `${target.region}に位置する国です。`;
  const nextLabel = state.game.index + 1 === state.game.rounds.length ? '結果を見る' : '次の問題へ';
  return `<section class="feedback ${answer.isCorrect ? 'feedback-correct' : 'feedback-wrong'}">
    <div class="feedback-mark" aria-hidden="true">${answer.isCorrect ? '✓' : '!'}</div>
    <div><strong>${message}</strong><p>${fact}</p></div>
    <button class="primary-button next-button" data-action="next">${nextLabel} <span aria-hidden="true">→</span></button>
  </section>`;
}

function renderGame() {
  const game = state.game;
  const round = game.current;
  const mode = state.settings.mode;
  const details = DIFFICULTIES[state.settings.difficulty];
  const answer = game.answer;
  const needsMap = MODES[mode].map;
  root.innerHTML = `
    <section class="game-topbar">
      <button class="text-button quit-button" data-action="quit">× やめる</button>
      <div class="progress-wrap"><div class="progress-label"><span>問題 ${game.index + 1} / ${game.rounds.length}</span><span>スコア ${game.correct * 100}</span></div><div class="progress-track"><span style="width:${((game.index + (answer ? 1 : 0)) / game.rounds.length) * 100}%"></span></div></div>
      <span class="difficulty-badge">${details.label}</span>
    </section>
    <section class="quiz-panel card-panel ${needsMap ? 'map-quiz-panel' : ''}">
      <div class="question-header">${questionLead(round, mode)}</div>
      ${needsMap ? `<div class="map-frame"><div class="map-legend"><span class="legend-dot"></span>${mode === 'mapToName' ? '色がついた国を答えよう' : '国をタップして回答'}</div><div class="map-host" id="map-host"></div></div>` : ''}
      ${mode === 'nameToMap' ? '' : `<div class="answers ${mode === 'nameToFlag' ? 'flag-answers' : ''}">${round.options.map((country) => optionButton(country, mode, answer)).join('')}</div>`}
      ${feedback(round, answer)}
    </section>`;

  root.querySelector('[data-action="quit"]').addEventListener('click', () => {
    state.screen = 'home';
    state.game = null;
    render();
  });
  root.querySelectorAll('[data-answer]').forEach((button) => button.addEventListener('click', () => submitAnswer(button.dataset.answer)));
  const nextButton = root.querySelector('[data-action="next"]');
  if (nextButton) nextButton.addEventListener('click', nextQuestion);

  if (needsMap) {
    renderWorldMap(root.querySelector('#map-host'), {
      targetId: round.target.numeric,
      interactive: mode === 'nameToMap',
      answered: Boolean(answer),
      selectedId: answer?.selectedId,
      onSelect: submitAnswer,
    }).catch(() => {
      // 初期チェック後に接続が切れた場合も、画面上のエラー表示を保ちます。
    });
  }
}

function renderResults() {
  const result = state.game.result;
  const mode = MODES[state.lastSettings.mode];
  const difficulty = DIFFICULTIES[state.lastSettings.difficulty];
  const message = result.rate === 100 ? 'パーフェクト！ 世界博士に一歩近づいた！' : result.rate >= 80 ? 'すばらしい！ よく覚えているね。' : result.rate >= 50 ? 'いい調子！ くり返すほど強くなる。' : 'ここからがスタート。もう一度挑戦しよう！';
  root.innerHTML = `
    <section class="result-panel card-panel">
      <div class="result-confetti" aria-hidden="true">✨ 🌍 ✨</div>
      <span class="step-label">GAME RESULT</span>
      <h1>おつかれさま！</h1><p class="result-message">${message}</p>
      <div class="score-circle"><span>スコア</span><strong>${result.score}</strong><small>pt</small></div>
      <div class="result-stats"><div><strong>${result.correct}</strong><span>正解</span></div><div><strong>${result.incorrect}</strong><span>不正解</span></div><div><strong>${result.rate}%</strong><span>正答率</span></div></div>
      <div class="result-details"><span>${mode.icon} ${mode.shortTitle}</span><span>${state.lastSettings.count}問</span><span>${difficulty.label}</span></div>
      <div class="result-actions"><button class="primary-button" data-action="replay">もう一度プレイ <span aria-hidden="true">↻</span></button><button class="secondary-button" data-action="change-mode">ゲームモードを変更</button></div>
    </section>`;
  root.querySelector('[data-action="replay"]').addEventListener('click', () => {
    state.settings = { ...state.lastSettings };
    startGame();
  });
  root.querySelector('[data-action="change-mode"]').addEventListener('click', () => {
    state.screen = 'home';
    state.game = null;
    render();
  });
}

function renderError(message) {
  root.innerHTML = `<section class="loading-screen card-panel"><div class="loading-globe">⚠️</div><h1>準備できませんでした</h1><p>${message}</p><button class="secondary-button" onclick="location.reload()">再読み込み</button></section>`;
}

function render() {
  if (state.screen === 'loading') return renderLoading();
  if (state.screen === 'home') return renderHome();
  if (state.screen === 'setup') return renderSetup();
  if (state.screen === 'game') return renderGame();
  if (state.screen === 'results') return renderResults();
}

function startGame() {
  try {
    state.game = new QuizGame(state.countries);
    state.game.start(state.settings, state.mappableIds);
    state.lastSettings = { ...state.settings };
    state.screen = 'game';
    render();
  } catch (error) {
    window.alert(error.message);
  }
}

function submitAnswer(countryId) {
  if (!state.game || state.game.answered) return;
  state.game.submit(countryId);
  render();
}

function nextQuestion() {
  if (state.game.next()) {
    render();
  } else {
    state.screen = 'results';
    render();
  }
}

async function init() {
  renderLoading();
  try {
    state.countries = await loadCountries();
    try {
      state.mappableIds = await getMappableCountryIds();
    } catch {
      state.mapAvailable = false;
    }
    state.screen = 'home';
    render();
  } catch (error) {
    renderError('国データを読み込めませんでした。ローカルサーバーで開いているか確認してください。');
  }
}

init();
