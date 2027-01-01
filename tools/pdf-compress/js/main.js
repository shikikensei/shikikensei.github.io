import { compressPdf, compressToLimit, PdfError } from './compress.js';
import { render } from './codec.js';
import { formatBytes, formatReduction, outputName } from './format.js';

/** 画質の高い順。「指定の大きさ以下にする」では、この順に試す。 */
const SETTINGS = [
  { id: 'high', label: '画質優先（200 dpi）', dpi: 200, quality: 0.8 },
  { id: 'standard', label: '標準（150 dpi）', dpi: 150, quality: 0.7 },
  { id: 'small', label: '軽さ優先（100 dpi）', dpi: 100, quality: 0.55 },
  { id: 'smallest', label: '最小（72 dpi）', dpi: 72, quality: 0.45 },
];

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
  $('error').textContent = message;
  show('error', true);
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
    const result =
      mode === 'limit'
        ? await compressToLimit(bytes, SETTINGS, limit, { render }, onProgress)
        : await compressPdf(bytes, SETTINGS.find((setting) => setting.id === mode), { render }, onProgress);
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

function showResult(before, result, limit) {
  show('working', false);
  const after = result.bytes.length;
  if (after >= before) {
    showError(
      result.images === 0
        ? 'このPDFには画像がないため、軽くできませんでした。'
        : 'このPDFの画像は、これ以上軽くできませんでした。すでに解像度が低いか、扱えない形式の画像です。',
    );
    return;
  }
  $('before').textContent = formatBytes(before);
  $('after').textContent = formatBytes(after);
  $('reduction').textContent = `${formatReduction(before, after)}減`;
  $('bar').style.width = `${Math.max(1, (after / before) * 100)}%`;
  const setting = result.setting ? `${result.setting.label}で書き出しました。` : '';
  $('detail').textContent = `${setting}${result.pages}ページ、画像${result.images}枚のうち${result.replaced}枚を置き換えました。`;
  const over = limit !== null && after > limit;
  $('warning').textContent = over
    ? `最小の設定でも ${formatBytes(limit)} 以下になりませんでした。画像以外の部分が大きいPDFです。`
    : '';
  show('warning', over);
  downloadUrl = URL.createObjectURL(new Blob([result.bytes], { type: 'application/pdf' }));
  $('download').href = downloadUrl;
  $('download').download = outputName(file.name);
  show('done', true);
}
