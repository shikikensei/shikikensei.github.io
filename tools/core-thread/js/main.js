/** ページの切り替えと、各ページの準備。開くページは URL の # の後ろで決める。 */
import { all, one } from './dom.js';
import { setupCore, setupStart } from './pages/core.js';
import { setupHybrid, setupOs, setupSwitch } from './pages/os.js';
import { setupLimit } from './pages/limit.js';
import { setupPython } from './pages/python.js';
import { setupPractice, setupWords } from './pages/practice.js';

const pages = all('[data-page]');
const tabs = all('[data-tab]');

function open(scroll) {
  const requested = location.hash.slice(1);
  const id = pages.some((page) => page.dataset.page === requested) ? requested : pages[0].dataset.page;
  for (const page of pages) page.hidden = page.dataset.page !== id;
  for (const tab of tabs) {
    if (tab.dataset.tab === id) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (scroll) scrollTo(0, 0);
  const bar = one('.tabs');
  const tab = one('[aria-current]', bar);
  bar.scrollLeft = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
}

for (const setup of [setupStart, setupCore, setupOs, setupSwitch, setupHybrid, setupLimit, setupPython, setupPractice, setupWords]) setup();
addEventListener('hashchange', () => open(true));
open(false);
