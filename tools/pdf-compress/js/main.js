import { compressPdf, compressToLimit, PdfError } from './compress.js';
import { render } from './codec.js';
import { formatBytes, formatReduction, outputName } from './format.js';

/** 画質の高い順。「指定の大きさ以下にする」では、この順に試す。 */
const SETTINGS = [
  { id: 'lossless', label: '画質を変えない設定', lossless: true },
  { id: 'high', label: '画質優先（200 dpi）', dpi: 200, quality: 0.8 },
  { id: 'standard', label: '標準（150 dpi）', dpi: 150, quality: 0.7 },
  { id: 'small', label: '軽さ優先（100 dpi）', dpi: 100, quality: 0.55 },
  { id: 'smallest', label: '最小（72 dpi）', dpi: 72, quality: 0.45 },
];

/** 画像を元のまま残した理由。compress.js が返すキーに対応する。 */
const REASONS = {
  lossless: '画像（元のまま）',
  small: '残した画像：置き換えても軽くならない',
  cmyk: '残した画像：印刷用の色（CMYK）',
  jpx: '残した画像：JPEG 2000',
  bilevel: '残した画像：白黒2値',
  color: '残した画像：特殊な色空間',
  large: '残した画像：画素数が多すぎる',
  format: '残した画像：扱えない形式',
  failed: '残した画像：読み込みに失敗（端末のメモリ不足の可能性）',
};

const $ = (id) => document.getElementById(id);
const show = (id, visible) => {
  $(id).hidden = !visible;
};

let file = null;
let downloadUrl = null;
let running = false;

function pick(picked) {
  if (!picked) return;
  if (!/\.pdf$/i.test(picked.name) && picked.type !== 'application/pdf') {
    showError('PDFファイルを選んでください。');
    return;
  }
  file = picked;
  $('picked').textContent = `${file.name}（${formatBytes(file.size)}）`;
  show('picked', true);
  show('result', false);
  $('run').disabled = running;
}

function showError(message) {
  show('result', true);
  show('working', false);
  show('done', false);
  show('breakdown', false);
  $('error').textContent = message;
  show('error', true);
}

/** 処理後のPDFの容量を、置き換えた画像、残した画像（理由ごと）、画像以外に分けて表示する。 */
function showBreakdown(result) {
  const rows = [];
  let keptBytes = 0;
  for (const [reason, { count, bytes }] of Object.entries(result.kept).sort((a, b) => b[1].bytes - a[1].bytes)) {
    rows.push([REASONS[reason] ?? REASONS.format, `${count}枚`, formatBytes(bytes)]);
    keptBytes += bytes;
  }
  if (result.replaced > 0) rows.unshift(['置き換えた画像', `${result.replaced}枚`, formatBytes(result.imageBytes - keptBytes)]);
  rows.push(['画像以外（文字、図形、フォントなど）', '', formatBytes(Math.max(0, result.bytes.length - result.imageBytes))]);
  $('breakdown-rows').replaceChildren(
    ...rows.map((cells) => {
      const row = document.createElement('tr');
      cells.forEach((text, index) => {
        const cell = document.createElement(index === 0 ? 'th' : 'td');
        if (index === 0) cell.scope = 'row';
        cell.textContent = text;
        row.append(cell);
      });
      return row;
    }),
  );
  show('breakdown', true);
}

$('file').addEventListener('change', (event) => pick(event.target.files[0]));
const drop = $('drop');
for (const type of ['dragenter', 'dragover']) {
  drop.addEventListener(type, (event) => {
    event.preventDefault();
    drop.classList.add('over');
  });
}
for (const type of ['dragleave', 'drop']) drop.addEventListener(type, () => drop.classList.remove('over'));
drop.addEventListener('drop', (event) => {
  event.preventDefault();
  pick(event.dataTransfer.files[0]);
});
// 枠の外に落としたファイルを、ブラウザがページの代わりに開かないようにする。
for (const type of ['dragover', 'drop']) window.addEventListener(type, (event) => event.preventDefault());

$('limit').addEventListener('focus', () => {
  document.querySelector('input[name="mode"][value="limit"]').checked = true;
});

$('run').addEventListener('click', async () => {
  if (!file || running) return;
  const mode = document.querySelector('input[name="mode"]:checked').value;
  const limitMb = Number($('limit').value);
  if (mode === 'limit' && !(limitMb > 0)) {
    showError('上限の大きさを、1以上の数で入力してください。');
    return;
  }
  running = true;
  $('run').disabled = true;
  show('result', true);
  show('error', false);
  show('done', false);
  show('breakdown', false);
  show('working', true);
  $('progress').removeAttribute('value');
  $('progress-text').textContent = 'PDFを読んでいます';
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = null;

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const onProgress = ({ done, total, attempt }) => {
      if (total > 0) $('progress').value = done / total;
      const label = attempt ? `${SETTINGS[attempt - 1].label}で試しています。` : '';
      $('progress-text').textContent =
        done < total ? `${label}画像 ${done} / ${total}` : `${label}PDFを書き出しています`;
    };
    const limit = limitMb * 1024 * 1024;
    const settings = SETTINGS.map((setting) => ({ ...setting, editData: $('edit-data').checked }));
    const result =
      mode === 'limit'
        ? await compressToLimit(bytes, settings, limit, { render }, onProgress)
        : await compressPdf(bytes, settings.find((setting) => setting.id === mode), { render }, onProgress);
    showResult(bytes.length, result, mode === 'limit' ? limit : null);
  } catch (error) {
    if (error instanceof PdfError && error.code === 'encrypted') {
      showError('パスワードの付いたPDFは処理できません。パスワードを外したPDFを選んでください。');
    } else if (error instanceof PdfError) {
      showError('このファイルをPDFとして読めませんでした。');
    } else {
      showError('処理の途中で失敗しました。PDFが大きく、端末のメモリに収まらなかった可能性があります。');
      console.error(error);
    }
  } finally {
    running = false;
    $('run').disabled = !file;
  }
});

/** 取り除いたデータの説明。 */
function removedText({ removed, deflated }) {
  const parts = [];
  if (removed.editData > 0) {
    const apps = removed.apps.length > 0 ? `（${removed.apps.join('、')}）` : '';
    parts.push(`アプリケーションの編集用データ${apps}`);
  }
  if (removed.thumbnails > 0) parts.push('サムネイル');
  // 数KBの未参照データはどのPDFにもあるため、まとまった量のときだけ書く。
  if (parts.length === 0 && removed.bytes >= 100 * 1024) parts.push('参照されていないデータ');
  const texts = [];
  if (parts.length > 0) texts.push(`${parts.join('と')}を取り除きました（${formatBytes(removed.bytes)}）。`);
  if (deflated.count > 0) texts.push(`無圧縮のデータ${deflated.count}個を圧縮しました（${formatBytes(deflated.saved)}減）。`);
  return texts.join('');
}

function showResult(before, result, limit) {
  show('working', false);
  const after = result.bytes.length;
  if (after >= before) {
    showError(
      result.images === 0
        ? 'このPDFは軽くできませんでした。画像も、取り除けるデータもありません。'
        : 'このPDFは軽くできませんでした。下の内訳で、容量を占めている部分を確認できます。',
    );
    if (result.images > 0) showBreakdown(result);
    return;
  }
  $('before').textContent = formatBytes(before);
  $('after').textContent = formatBytes(after);
  $('reduction').textContent = `${formatReduction(before, after)}減`;
  $('bar').style.width = `${Math.max(1, (after / before) * 100)}%`;
  const setting = result.setting ? `${result.setting.label}で書き出しました。` : '';
  const images = result.setting?.lossless || result.images === 0 ? '' : `、画像${result.images}枚のうち${result.replaced}枚を置き換えました`;
  $('detail').textContent = `${setting}${result.pages}ページ${images}。${removedText(result)}`;
  const over = limit !== null && after > limit;
  $('warning').textContent = over
    ? `最小の設定でも ${formatBytes(limit)} 以下になりませんでした。下の内訳で、容量を占めている部分を確認できます。`
    : '';
  show('warning', over);
  downloadUrl = URL.createObjectURL(new Blob([result.bytes], { type: 'application/pdf' }));
  $('download').href = downloadUrl;
  $('download').download = outputName(file.name);
  show('done', true);
  showBreakdown(result);
}
