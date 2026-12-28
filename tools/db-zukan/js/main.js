/** ページの切り替えと、各ページの準備。開くページは URL の # の後ろで決める。 */
import { all, one } from './dom.js';
import { setupTablePage } from './pages/table.js';
import { setupBeyondPage } from './pages/beyond.js';
import { setupScalePage } from './pages/scale.js';
import { setupPracticePage } from './pages/practice.js';
import { setupZukanPage } from './pages/zukan.js';

const pages = all('[data-page]');
const tabs = all('[data-tab]');
const ids = pages.map((page) => page.dataset.page);

function open(scroll) {
  const requested = location.hash.slice(1);
  const id = ids.includes(requested) ? requested : ids[0];
  for (const page of pages) page.hidden = page.dataset.page !== id;
  for (const tab of tabs) {
    if (tab.dataset.tab === id) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (scroll) {
    scrollTo(0, 0);
    one('[aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}

setupTablePage();
setupBeyondPage();
setupScalePage();
setupPracticePage();
setupZukanPage();
addEventListener('hashchange', () => open(true));
open(false);
