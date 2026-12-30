/** ページの切り替えと、各ページの準備。開くページは URL の # の後ろで決める。動画は #motion-動画のID で開く。 */
import { all, one } from './dom.js';
import { setupTablePage } from './pages/table.js';
import { setupBeyondPage } from './pages/beyond.js';
import { setupScalePage } from './pages/scale.js';
import { showMotionPage } from './pages/motion.js';
import { setupPracticePage } from './pages/practice.js';
import { setupZukanPage } from './pages/zukan.js';

const pages = all('[data-page]');
const tabs = all('[data-tab]');
const ids = pages.map((page) => page.dataset.page);

function open(scroll) {
  const [requested, clip] = location.hash.slice(1).split('-');
  const id = ids.includes(requested) ? requested : ids[0];
  for (const page of pages) page.hidden = page.dataset.page !== id;
  for (const tab of tabs) {
    if (tab.dataset.tab === id) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  showMotionPage(id === 'motion', clip);
  if (scroll) {
    /* 動画は縦に長いため、題名の行を画面の外へ送り、説明まで見えるようにする。 */
    scrollTo(0, id === 'motion' ? one('.tabs').parentElement.offsetTop : 0);
    one('.tabs [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}

setupTablePage();
setupBeyondPage();
setupScalePage();
setupPracticePage();
setupZukanPage();
addEventListener('hashchange', () => open(true));
open(false);
