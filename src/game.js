export const MODES = {
  flagToName: {
    title: '国旗 → 国名',
    shortTitle: '国旗から国名',
    icon: '🏳️',
    description: '国旗を見て、正しい国名を選ぼう。',
    map: false,
  },
  nameToFlag: {
    title: '国名 → 国旗',
    shortTitle: '国名から国旗',
    icon: '🎌',
    description: '国名を見て、正しい国旗を選ぼう。',
    map: false,
  },
  mapToName: {
    title: '地図 → 国名',
    shortTitle: '地図から国名',
    icon: '🗺️',
    description: '色がついた国を見て、国名を当てよう。',
    map: true,
  },
  nameToMap: {
    title: '国名 → 地図',
    shortTitle: '国名から地図',
    icon: '📍',
    description: '国名を見て、世界地図上の国をタップしよう。',
    map: true,
  },
};

export const DIFFICULTIES = {
  easy: { label: 'かんたん', level: 1, description: 'よく知っている国から出題' },
  normal: { label: 'ふつう', level: 2, description: '世界の国をバランスよく出題' },
  hard: { label: 'むずかしい', level: 3, description: '小さな国や難しい国にも挑戦' },
};

export const QUESTION_COUNTS = [5, 10, 20, 50];

export const flagEmoji = (iso) =>
  String.fromCodePoint(...iso.toUpperCase().split('').map((char) => 127397 + char.charCodeAt(0)));

export const shuffle = (items) => {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
};

export class QuizGame {
  constructor(countries) {
    this.countries = countries;
    this.settings = null;
    this.rounds = [];
    this.index = 0;
    this.correct = 0;
    this.answer = null;
  }

  start(settings, mappableIds = null) {
    const mode = MODES[settings.mode];
    const difficulty = DIFFICULTIES[settings.difficulty];
    let candidates = this.countries.filter((country) => country.level <= difficulty.level);

    if (mode.map && mappableIds) {
      candidates = candidates.filter((country) => mappableIds.has(country.numeric));
    }

    if (candidates.length < settings.count) {
      throw new Error('この条件では問題数に足りる国データを読み込めませんでした。');
    }

    this.settings = settings;
    this.rounds = shuffle(candidates)
      .slice(0, settings.count)
      .map((target) => ({ target, options: this.createOptions(target, candidates) }));
    this.index = 0;
    this.correct = 0;
    this.answer = null;
  }

  createOptions(target, candidates) {
    // まず同じ地域・近い難易度から選び、単純な消去法になりにくくします。
    const nearby = candidates.filter(
      (country) =>
        country.numeric !== target.numeric &&
        country.region === target.region &&
        Math.abs(country.level - target.level) <= 1,
    );
    const alternatives = candidates.filter((country) => country.numeric !== target.numeric);
    const distractors = shuffle([...nearby, ...shuffle(alternatives).filter(
      (country) => !nearby.some((near) => near.numeric === country.numeric),
    )]).slice(0, 3);
    return shuffle([target, ...distractors]);
  }

  get current() {
    return this.rounds[this.index];
  }

  get answered() {
    return this.answer !== null;
  }

  submit(countryNumeric) {
    if (this.answered) return this.answer;
    const isCorrect = countryNumeric === this.current.target.numeric;
    this.answer = { selectedId: countryNumeric, isCorrect };
    if (isCorrect) this.correct += 1;
    return this.answer;
  }

  next() {
    if (!this.answered) return false;
    if (this.index + 1 >= this.rounds.length) return false;
    this.index += 1;
    this.answer = null;
    return true;
  }

  get result() {
    const total = this.rounds.length;
    return {
      total,
      correct: this.correct,
      incorrect: total - this.correct,
      rate: Math.round((this.correct / total) * 100),
      score: this.correct * 100,
    };
  }
}

export async function loadCountries() {
  const response = await fetch(new URL('../data/countries.json', import.meta.url));
  if (!response.ok) throw new Error('国データを読み込めませんでした。');
  return response.json();
}
