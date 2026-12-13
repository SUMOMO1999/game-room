import { presentationCatalog } from './games/catalog.mjs';

// Decorative, locally drawn game objects. Navigation comes from the public
// presentation catalog; these pictures never decide which games are available.
import { lastHandEnabled } from './games/last-hand-availability.mjs';
const illustrations = Object.freeze({
  bull: '<circle cx="107" cy="71" r="59" fill="#e7ac58"/><path d="M19 105Q80 62 201 93Q160 123 102 129Z" fill="#5a9770"/><g transform="rotate(-11 89 73)"><rect x="42" y="19" width="76" height="103" rx="10" fill="#fff7dc" stroke="#aa754a" stroke-width="3"/><text x="80" y="83" text-anchor="middle" font-weight="bold" font-size="46" fill="#a43523">55</text></g><g stroke="#573532" stroke-linejoin="round" stroke-width="3"><path fill="#fff7dc" d="M142 64Q95 71 93 29Q112 52 142 44Q172 52 191 29Q189 71 142 64"/><path fill="#843b28" d="M118 47Q142 35 166 47L161 91Q143 116 123 91Z"/><ellipse cx="142" cy="89" rx="20" ry="14" fill="#f3b583"/><path stroke-width="5" stroke-linecap="round" d="M131 60v5m22-5v5m-18 22v3m14-3v3"/></g>',
  'sketch-relay': '<g transform="rotate(5 110 73)"><rect x="42" y="25" width="133" height="99" rx="8" fill="#2b8682"/><rect x="32" y="14" width="133" height="99" rx="8" fill="#fff9e8" stroke="#b7b496" stroke-width="2"/><path d="M47 43h103M47 64h103M47 85h103" stroke="#c2dce1" stroke-width="2"/><path d="M70 49 66 33 85 44Q99 39 110 44L128 31 124 53Q147 93 98 96Q45 94 70 49Z" stroke="#345369" stroke-width="4" fill="#ffd172"/><path d="M82 59v5m26-5v5m-21 10q4 8 9 0q4 8 9 0m-11-5h4" stroke-linecap="round" stroke="#345369" stroke-width="4" fill="none"/><path d="M52 17v8m18-8v8m18-8v8m18-8v8m18-8v8m18-8v8" stroke="#ce665b" stroke-width="6" stroke-linecap="round"/></g><g transform="rotate(33 162 74)"><path fill="#ed6457" d="M152 12h22v87h-22Z"/><path fill="#ffcd6d" d="M152 99h22l-11 25Z"/><path fill="#24354b" d="M159 114h8l-4 10Z"/><path d="M153 26h21" stroke="#ffefe6" stroke-width="7"/></g>',
  avalon: '<circle fill="#193653" cx="110" cy="70" r="64"/><path d="m29 77 20-25 7 4 13-33 15 16 45 27 20-29 12 7 7-12 27 47-67 26Z" fill="#476280"/><path d="M66 31 110 16 154 31V68Q154 100 110 125Q66 100 66 68Z" fill="#1e5661" stroke="#ffda86" stroke-width="4"/><path d="M110 23V116Q147 95 147 68V36Z" fill="#15313f"/><path fill="#f7cb78" d="m83 49 15 11 12-21 12 21 15-11-7 29H90Zm9 34h36v6H92Z"/><path fill="#fff3bf" d="m51 13 3 10 9 3-9 3-3 10-3-10-9-3 9-3zm115 70 4 10 8 3-8 3-4 10-4-10-8-3 8-3z"/>',
  outpost: '<circle fill="#e1b478" cx="109" cy="72" r="62"/><circle fill="#ffecaf" cx="141" cy="40" r="20"/><path d="m24 93 24-51 22 19 22-36 39 58 39-30 27 45-88 30Z" fill="#976548"/><path d="M20 104Q67 68 107 96T202 91Q152 142 82 128Z" fill="#295954"/><g stroke="#192e32" stroke-width="4"><path d="m83 110 9-53h36l10 53Z" fill="#45726a"/><path d="M82 59V34H136V59Z" fill="#f7d17b"/><path d="m74 33 35-22 36 22Z" fill="#235955"/><path d="M100 35v25m18-25v25M80 66h61M73 113h74"/><path d="M102 112V88a8 8 0 0 1 16 0v24" fill="#193c3d"/></g><path d="m136 41 65-21v43l-65-10Z" fill="#ffecaf" opacity=".74"/>',
  'type-help': '<rect x="39" y="21" width="139" height="87" rx="9" fill="#d6c8a7" stroke="#887c65" stroke-width="3"/><rect x="48" y="29" width="119" height="65" rx="4" fill="#25392e"/><path d="m61 47 10 8-10 8m16 0h17" fill="none" stroke="#d3dfb0" stroke-width="4"/><path d="m57 109-15 14h137l-17-14" fill="#b4a789"/><circle cx="159" cy="101" r="2" fill="#526f52"/>',
  minesweeper: '<rect x="53" y="21" width="114" height="99" rx="12" fill="#31574a" stroke="#af9161" stroke-width="3"/><path d="M66 36H93V65H66ZM96 36H123V65H96ZM126 36H153V65H126ZM66 69H93V98H66ZM96 69H123V98H96ZM126 69H153V98H126Z" fill="#e8dbbb"/><text x="75" y="90" fill="#20518d" font-size="24" font-weight="700">2</text><path d="M107 90V72L119 77L107 81" fill="#8a2638" stroke="#8a2638" stroke-width="2"/>',
  'last-hand':'<image href="./games/last-hand/assets/mark-192.png" x="48" y="8" width="104" height="104"/>',
  noname: '<g transform="rotate(-12 87 70)"><rect x="52" y="24" width="58" height="88" rx="5" fill="#f1e6ce" stroke="#ac9672" stroke-width="2"/><text x="80" y="83" text-anchor="middle" fill="#446251" font-family="serif" font-size="37">闪</text></g><g transform="rotate(7 130 68)"><rect x="101" y="18" width="62" height="92" rx="5" fill="#faf2df" stroke="#ab936c" stroke-width="2"/><rect x="108" y="25" width="48" height="78" rx="2" fill="none" stroke="#d4c3a4"/><text x="132" y="83" text-anchor="middle" fill="#9c4637" font-family="serif" font-size="42" font-weight="700">杀</text></g>',
  rummikub: '<g transform="translate(43 29) rotate(-10 25 43)"><rect width="48" height="82" rx="7" fill="#fffaf0" stroke="#cabda2" stroke-width="2"/><text x="24" y="51" text-anchor="middle" fill="#b7483b" font-size="36" font-weight="700">10</text></g><g transform="translate(90 22)"><rect width="48" height="82" rx="7" fill="#fffaf0" stroke="#cabda2" stroke-width="2"/><text x="24" y="51" text-anchor="middle" fill="#42688a" font-size="36" font-weight="700">10</text></g><g transform="translate(139 31) rotate(10 25 43)"><rect width="48" height="82" rx="7" fill="#fffaf0" stroke="#cabda2" stroke-width="2"/><text x="24" y="51" text-anchor="middle" fill="#344d43" font-size="36" font-weight="700">10</text></g>',
  'army-flip': '<path d="M28 49H195M28 89H195M70 18V119M150 18V119" stroke="#c7b897" stroke-width="2"/><g fill="#f9f0dc" stroke="#aa9063" stroke-width="3"><circle cx="70" cy="49" r="26"/><circle cx="150" cy="89" r="26"/></g><g text-anchor="middle" font-size="30" font-weight="650"><text x="70" y="60" fill="#405a47">军</text><text x="150" y="100" fill="#a9473d">旗</text></g>',
  'flying-chess': '<path d="M34 107Q85 137 139 79T198 31" fill="none" stroke="#8aa798" stroke-width="2" stroke-dasharray="5 7"/><g transform="translate(74 50) rotate(-23 36 24)"><path d="M0 27L26 20L35 0H43L45 19L68 27V33L45 32L42 49H36L31 33L0 35Z" fill="#43695b" stroke="#304d43" stroke-width="2"/></g><rect x="144" y="18" width="41" height="41" rx="9" fill="#fffaf0" stroke="#b4c8bd" stroke-width="2"/><g fill="#426759"><circle cx="155" cy="29" r="3"/><circle cx="174" cy="29" r="3"/><circle cx="155" cy="48" r="3"/><circle cx="174" cy="48" r="3"/></g>',
  'draw-and-guess': '<path d="M43 32H170V112H43Z" fill="#fffaf0" stroke="#c7bfa9" stroke-width="2"/><path d="M56 84Q74 60 92 77T147 57" fill="none" stroke="#bb7450" stroke-width="8" stroke-linecap="round"/><path d="M106 29L152 83L144 90L98 36Z" fill="#dfb65c" stroke="#ad8838" stroke-width="2"/><path d="M145 90L160 99L152 83Z" fill="#314c40"/><circle cx="66" cy="48" r="8" fill="#7d9d8a"/>',
  'poker414-2': `<ellipse cx="110" cy="78" rx="106" ry="58" fill="#15483c"/>
    <ellipse cx="110" cy="78" rx="99" ry="51" stroke="#9eaa7b" stroke-width="2" fill="#226454"/>
    <g font-family="Georgia,serif" font-weight="bold" text-anchor="middle" font-size="36">
      <g transform="translate(33 32) rotate(-13 29 42)" fill="#bb2636">
        <rect width="58" height="87" rx="7" fill="#fffaf0" stroke="#c2b496" stroke-width="2"/><text x="29" y="37">4</text>
        <path d="M29 45 42 61 29 77 16 61Z"/>
      </g>
      <g transform="translate(129 32) rotate(13 29 42)" fill="#bb2636">
        <rect width="58" height="87" rx="7" fill="#fffaf0" stroke="#c2b496" stroke-width="2"/><text x="29" y="37">4</text>
        <path d="M29 76Q4 53 17 48Q24 44 29 52Q35 44 42 48Q53 56 29 76Z"/>
      </g>
      <g transform="translate(80 13)" fill="#233b38">
        <rect width="60" height="90" rx="7" fill="#fffaf0" stroke="#c2b496" stroke-width="2"/><text x="30" y="38">A</text>
        <path d="M30 45Q6 66 19 70Q25 72 29 66L26 78H34L31 66Q41 76 45 65Q46 60 30 45"/>
      </g>
    </g>`,
  'hyakki-trading': '<path d="M47 53H173V116H47Z" fill="#496a51"/><path d="M34 53L49 26H171L186 53Z" fill="#ab764b"/><path d="M45 53V39M66 53V32M88 53V29M110 53V27M132 53V29M154 53V32M175 53V40" stroke="#efd49e" stroke-width="10"/><path d="M67 74H153V116H67Z" fill="#f5e2b9"/><circle cx="113" cy="90" r="17" fill="#d7b467" stroke="#9c7b3e" stroke-width="2"/><path d="M109 86H117V94H109Z" fill="#f5e2b9"/>',
  parks: '<circle cx="163" cy="34" r="15" fill="#e1bf6e"/><path d="M25 109L85 31L146 109Z" fill="#839d83"/><path d="M86 31L108 60L83 50L65 59Z" fill="#f5f4e9"/><path d="M104 112L145 60L190 112Z" fill="#456b57"/><path d="M145 60L160 79L144 74L131 80Z" fill="#f5f4e9"/><path d="M88 124Q143 95 99 84Q71 78 89 63" fill="none" stroke="#f2deb2" stroke-width="5" stroke-linecap="round"/><path d="M29 96L38 74L47 96Z" fill="#315747"/>',
});
const fallbackIllustration = '<rect x="59" y="31" width="62" height="84" rx="8" fill="#fffaf0" stroke="#acbda9" stroke-width="2" transform="rotate(-10 90 73)"/><rect x="104" y="22" width="62" height="84" rx="8" fill="#315b50"/><text x="135" y="80" text-anchor="middle" fill="#fffaf0" font-size="44" font-family="Georgia,serif">3</text>';

export function gameIllustrationSvg(gameType) {
  const drawing = Object.hasOwn(illustrations, gameType) ? illustrations[gameType] : fallbackIllustration;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 140" focusable="false">${drawing}</svg>`;
}

function element(document, tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function gameCard(document, game) {
  const card = element(document, 'article', 'hub-game');
  card.dataset.game = game.gameType;
  const art = element(document, 'div', 'hub-art');
  art.dataset.art = game.gameType;
  art.setAttribute('aria-hidden', 'true');
  // Only fixed local illustrations reach innerHTML. Game labels use textContent.
  art.innerHTML = gameIllustrationSvg(game.gameType);
  const body = element(document, 'div', 'hub-body');
  const title = element(document, 'h3', '', game.name);
  title.id = `hub-${game.gameType}`;
  card.setAttribute('aria-labelledby', title.id);
  const description = element(document, 'p', 'hub-summary', game.practiceSummary);
  const practice = element(document, 'a', 'hub-primary', '开始练习');
  practice.href = `./${game.practicePage}`;
  practice.setAttribute('aria-label', `${game.name}练习`);
  const arrow = element(document, 'span', '', '→');
  arrow.setAttribute('aria-hidden', 'true'); practice.append(arrow);
  body.append(title, description, practice);
  if (game.practiceLinks.length) {
    const links = element(document, 'nav', 'hub-links');
    links.setAttribute('aria-label', `${game.name}更多玩法`);
    for (const entry of game.practiceLinks) {
      const link = element(document, 'a', '', entry.label);
      link.href = `./${entry.page}`;
      link.setAttribute('aria-label', `${game.name}${entry.label}`);
      links.append(link);
    }
    body.append(links);
  }
  card.append(art, body); return card;
}

/** One game, one group. Room availability and accounts do not gate local practice. */
export function mountPracticeHub({ document, catalog = presentationCatalog } = {}) {
  const grid = document?.getElementById('hub-games');
  if (!grid) return () => {};
  const search = document.getElementById('hub-search');
  const count = document.getElementById('hub-count');
  const empty = document.getElementById('hub-empty');
  const games = catalog.list().filter(game => game.practicePage !== null && (game.gameType !== 'last-hand' || lastHandEnabled));
  const records = games.map(game => ({
    searchText: `${game.name} ${game.gameType}`.normalize('NFKC').toLocaleLowerCase('zh-CN'),
    card: gameCard(document, game),
  }));
  grid.replaceChildren(...records.map(record => record.card));
  const filter = () => {
    const query = search.value.normalize('NFKC').trim().toLocaleLowerCase('zh-CN');
    let visible = 0;
    for (const record of records) {
      record.card.hidden = !record.searchText.includes(query);
      if (!record.card.hidden) visible++;
    }
    count.textContent = query ? `${visible} / ${records.length} 款` : `${records.length} 款游戏`;
    empty.hidden = visible !== 0;
  };
  search.addEventListener('input', filter); filter();
  return () => search.removeEventListener('input', filter);
}

if (typeof document !== 'undefined') mountPracticeHub({ document });
