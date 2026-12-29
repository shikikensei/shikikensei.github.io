import { applyLog, initialStock, log } from '../model.js';
import { group, label, tile } from '../draw.js';
import { linear, mix, ramp } from '../timeline.js';

const names = Object.keys(initialStock);
const committed = applyLog(initialStock, log, log.length, { recovery: true });
const committedCount = log.filter((entry) => entry.committed).length;
const open = log.find((entry) => !entry.committed);
const EACH = 1.6;
const rowY = (i) => 40 + i * 32;
const entryX = (i) => 9 + i * 69;

export default {
  id: 'recovery',
  title: '壊れたディスクからの回復',
  term: 'ロールフォワード',
  steps: [
    { name: 'バックアップを取る', sec: 6, text: '深夜2時に、4つの在庫の写しを別の場所に保存しました。この写しがバックアップです。' },
    { name: '変更をログに残す', sec: 11, text: `営業中の変更は、先にログに書き、それからデータベースに反映します。${open.id}番の変更は、まだ確定していません。` },
    { name: 'ディスクの故障', sec: 5, text: 'データベースのディスクが壊れ、中身が読めなくなりました。バックアップとログは、別の場所にあるので残っています。' },
    { name: 'バックアップを戻す', sec: 6, text: '新しいディスクに、バックアップを書き戻します。これがリストアです。値は深夜2時のもので、昼間の変更は入っていません。' },
    { name: 'ログの変更をやり直す', sec: 10, text: `ログに残った確定済みの変更を、古い順に反映します。これがロールフォワードです。未確定の${open.id}番は反映しません。` },
    { name: '故障の直前に戻る', sec: 7, text: '4つの在庫が、故障の直前に確定していた値と一致しました。失われたのは、確定していなかった変更だけです。' },
  ],
  notes: [
    'ログをデータベースと同じディスクだけに置くと、一緒に壊れることがあります。ログも別の場所に保存しておく必要があります。',
    '機械が止まっただけでディスクが無事なら、バックアップは使いません。ディスクに残ったデータとログから、確定済みの変更をやり直し、未確定の変更を取り消します。',
    '図では、変更1件を1つのトランザクションとし、未確定の変更は反映しない形で示しました。製品によっては、ログをすべて反映してから未確定の変更を取り消します。',
  ],
  build(svg) {
    const panel = (x, title) => {
      const frame = tile(svg, { x, y: 28, w: 150, h: 142, r: 8 });
      label(svg, { x: x + 75, y: 20, text: title, tone: 'muted' });
      const rows = names.map((name, i) => {
        const y = rowY(i) + 16;
        label(svg, { x: x + 18, y, text: name, size: 15, anchor: 'start' });
        return label(svg, { x: x + 130, y, size: 18, anchor: 'end' });
      });
      return { frame, rows };
    };
    const disk = panel(14, 'データベース');
    const backup = panel(196, 'バックアップ');
    const time = label(svg, { x: 180, y: 196, size: 17 });
    label(svg, { x: 14, y: 218, text: 'ログ（変更の記録）', size: 13, anchor: 'start', tone: 'muted' });
    const entries = log.map((entry, i) => {
      const box = group(svg);
      box.element.setAttribute('class', 'entry');
      const from = applyLog(initialStock, log, i)[entry.key];
      const card = tile(box.element, { x: entryX(i), y: 226, w: 66, h: 84 });
      label(box.element, { x: entryX(i) + 33, y: 244, text: `${entry.id}番`, size: 13, tone: 'muted' });
      label(box.element, { x: entryX(i) + 33, y: 264, text: entry.key, size: 14 });
      label(box.element, { x: entryX(i) + 33, y: 283, text: `${from}→${entry.value}`, size: 14 });
      const mark = label(box.element, { x: entryX(i) + 33, y: 302, text: entry.committed ? '確定' : '未確定', size: 13, tone: entry.committed ? 'good' : 'bad' });
      return { box, card, mark };
    });
    const tokens = names.map((name) => tile(svg, { w: 44, h: 26, text: initialStock[name], state: 'on', size: 15, r: 13 }));
    const mover = tile(svg, { w: 44, h: 26, state: 'on', size: 15, r: 13 });
    const broken = group(svg);
    tile(broken.element, { x: 14, y: 28, w: 150, h: 142, state: 'veil', r: 8 });
    tile(broken.element, { x: 34, y: 82, w: 110, h: 34, text: '読み取り不能', state: 'bad', size: 15 });
    const check = group(svg);
    label(check.element, { x: 14, y: 336, text: '故障の直前に確定していた値', size: 13, anchor: 'start', tone: 'muted' });
    const goals = names.map((name, i) => tile(check.element, { x: 14 + i * 84, y: 346, w: 80, h: 34, text: `${name} ${committed[name]}` }));

    return (at) => {
      const [copy, work, crash, restore, redo, compare] = [0, 1, 2, 3, 4, 5].map(at);
      const redoing = redo >= 0;
      const start = redoing ? redo - 0.4 : work - 0.6;
      const limit = redoing ? committedCount : log.length;
      const index = Math.floor(start / EACH);
      const local = start - index * EACH;
      const active = index >= 0 && index < limit && (redoing || crash < 0);
      const applied = Math.max(0, Math.min(limit, index + (local > 1.2 ? 1 : 0)));

      const values = redoing
        ? applyLog(initialStock, log, applied, { recovery: true })
        : restore >= 0 ? initialStock : applyLog(initialStock, log, applied);
      const lost = crash >= 0.8 && restore < 0;
      disk.rows.forEach((row, i) => {
        const back = restore < 0 || restore > 1.4 + i * 0.6;
        row.text(back ? values[names[i]] : '').alpha(lost ? 0.25 : 1);
        const changed = active && local > 1.2 && log[index].key === names[i];
        row.tone(compare >= 0.4 + i * 0.7 ? 'good' : changed ? 'hit' : 'ink');
      });
      backup.rows.forEach((row, i) => row.text(initialStock[names[i]]).alpha(copy > 1.6 + i * 0.6 ? 1 : 0));
      disk.frame.state(lost ? 'bad-line' : compare > 3 ? 'good-line' : 'plain');
      backup.frame.state(restore >= 0 && redo < 0 ? 'on-line' : 'plain');
      broken.alpha(restore < 0 ? ramp(crash, 0.6, 0.9) : 1 - ramp(restore, 0.1, 0.6));

      tokens.forEach((token, i) => {
        const t = restore >= 0 ? restore - 0.8 - i * 0.6 : copy - 1 - i * 0.6;
        const p = ramp(t, 0, 0.6);
        const q = restore >= 0 ? 1 - p : p;
        token.alpha(t > 0 && t < 0.6 ? 1 : 0).at(mix(108, 290, q), rowY(i) - 2);
      });

      entries.forEach(({ box, card }, i) => {
        const p = ramp(work, 0.6 + i * EACH, 1 + i * EACH);
        box.alpha(p).at(0, (1 - p) * 16);
        const skipped = redoing && !log[i].committed;
        const done = redoing && i < applied;
        card.state(active && i === index ? 'on' : skipped ? 'ghost' : done ? 'good-line' : 'log-line');
      });
      mover.alpha(active && local > 0.55 && local < 1.2 ? 1 : 0);
      if (active) {
        const p = ramp(local, 0.55, 1.2);
        mover.text(log[index].value).at(mix(entryX(index) + 11, 108, p), mix(262, rowY(names.indexOf(log[index].key)) - 2, p));
      }

      const minutes = Math.round(mix(9 * 60, 14 * 60, linear(work, 0.6, 9)));
      time.text(crash >= 0.8 ? '14:00 に故障' : work >= 0 ? `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}` : '02:00').tone(crash >= 0.8 ? 'bad' : 'ink');
      check.alpha(ramp(compare, 0, 0.4));
      goals.forEach((goal, i) => goal.state(compare >= 0.4 + i * 0.7 ? 'good' : 'plain'));
    };
  },
};
