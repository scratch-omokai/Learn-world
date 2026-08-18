import { feature } from 'https://cdn.jsdelivr.net/npm/topojson-client@3/+esm';
import { geoNaturalEarth1, geoPath } from 'https://cdn.jsdelivr.net/npm/d3-geo@3/+esm';

const MAP_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';
let topologyPromise;

async function getFeatures() {
  if (!topologyPromise) {
    topologyPromise = fetch(MAP_URL)
      .then((response) => {
        if (!response.ok) throw new Error('地図データの取得に失敗しました。');
        return response.json();
      })
      .then((topology) => feature(topology, topology.objects.countries).features);
  }
  return topologyPromise;
}

export async function getMappableCountryIds() {
  const features = await getFeatures();
  return new Set(features.map((item) => String(item.id).padStart(3, '0')));
}

export async function renderWorldMap(host, options) {
  const { targetId, interactive, answered, selectedId, onSelect } = options;
  host.innerHTML = '<p class="map-loading">地図を準備しています…</p>';

  try {
    const features = await getFeatures();
    const width = 1000;
    const height = 520;
    const collection = { type: 'FeatureCollection', features };
    const projection = geoNaturalEarth1().fitExtent([[18, 18], [width - 18, height - 18]], collection);
    const path = geoPath(projection);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'world-map');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', interactive ? '回答する国を選ぶ世界地図' : '正解の国が強調された世界地図');

    for (const country of features) {
      const id = String(country.id).padStart(3, '0');
      const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      shape.setAttribute('d', path(country) || '');
      shape.dataset.id = id;
      shape.classList.add('map-country');
      if (id === targetId && (!interactive || answered)) shape.classList.add('is-target');
      if (answered && id === targetId) shape.classList.add('is-correct');
      if (answered && id === selectedId && id !== targetId) shape.classList.add('is-wrong');

      if (interactive && !answered) {
        shape.classList.add('is-clickable');
        shape.setAttribute('tabindex', '0');
        shape.setAttribute('role', 'button');
        shape.setAttribute('aria-label', 'この国を選ぶ');
        const select = () => onSelect(id);
        shape.addEventListener('click', select);
        shape.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            select();
          }
        });
      }
      svg.append(shape);
    }
    host.replaceChildren(svg);
  } catch (error) {
    host.innerHTML = '<p class="map-error">地図データを読み込めませんでした。ネットワーク接続を確認してから、もう一度お試しください。</p>';
    throw error;
  }
}
