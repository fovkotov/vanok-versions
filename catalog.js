const groups = {
  stairs: 'Лесенка и портфолио',
  'early-stairs': 'Первые версии лесенки',
  scroll: 'Эксперимент со скроллом кейсов',
  board: 'Доска и ранние версии с печатью',
  teaser: 'Тизер',
  belt: 'Прототип ленты',
  conveyor: 'Прототип конвейера',
};

const featured = [
  ['Лесенка', 'Опубликованное портфолио', 'https://fovkotov.github.io/vanok-board/'],
  ['Скролл кейсов', 'Эксперимент с вертикальным потоком', 'https://fovkotov.github.io/vanok-case-scroll/?experiment=scroll'],
  ['Доска', 'Ранний вариант портфолио с печатью', 'https://fovkotov.github.io/vanok/'],
  ['Тизер', 'Отдельная главная с интерактивом', 'https://fovkotov.github.io/vanok-teaser/'],
  ['Лента', 'Вариант с горизонтальной лентой', 'https://fovkotov.github.io/vanok-belt/'],
  ['Конвейер', 'Вариант с работами на конвейере', 'https://fovkotov.github.io/vanok-conveyor/'],
  ['Первая лесенка', 'Промежуточный вариант от 8 ноября', 'v/early-stairs/3a195ec/'],
  ['Адаптивная лесенка', 'Промежуточный вариант от 27 ноября', 'v/stairs/00bbee0/'],
];

function node(tag, value, className) {
  const element = document.createElement(tag);
  if (value) element.textContent = value;
  if (className) element.className = className;
  return element;
}

function render(data) {
  const grid = document.querySelector('#featured');
  for (const [label, subtitle, href] of featured) {
    const link = node('a', '', 'card');
    link.href = href;
    const arrow = node('span', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    link.append(node('strong', label), arrow, node('small', subtitle));
    grid.append(link);
  }

  for (const [group, title] of Object.entries(groups)) {
    const versions = data[group];
    if (!versions?.length) continue;
    const section = node('details');
    section.open = group === 'early-stairs';
    const list = node('ol');
    for (const version of versions) {
      const row = node('li');
      const date = node('time', version.date.split('-').reverse().join('.'));
      date.dateTime = version.date;
      const link = node('a', version.title);
      link.href = version.link;
      row.append(date, link);
      if (version.source) {
        const commit = node('a', version.version, 'commit');
        commit.href = version.source;
        commit.setAttribute('aria-label', 'Коммит ' + version.version);
        row.append(commit);
      }
      list.append(row);
    }
    section.append(node('summary', title + ' (' + versions.length + ')'), list);
    document.querySelector('#history').append(section);
  }
  document.querySelector('#status').hidden = true;
}

fetch('versions.json').then((response) => {
  if (!response.ok) throw new Error();
  return response.json();
}).then(render).catch(() => {
  document.querySelector('#status').textContent = 'Список версий недоступен. Обновите страницу.';
});
