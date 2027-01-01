import { openPdf, PdfError } from './split.js';
import { crc32, zipParts } from './zip.js';
import { formatBytes, formatPages, MB, partName, zipName } from './format.js';

const $ = (id) => document.getElementById(id);
const show = (id, visible) => {
  $(id).hidden = !visible;
};

let file = null;
let urls = [];
let running = false;

function clearResult() {
  for (const url of urls) URL.revokeObjectURL(url);
  urls = [];
  $('parts').replaceChildren();
  for (const id of ['result', 'working', 'done', 'error']) show(id, false);
}

function showError(message) {
  clearResult();
  show('result', true);
  $('error').textContent = message;
  show('error', true);
}

function pick(picked) {
  if (!picked || running) return;
  if (!/\.pdf$/i.test(picked.name) && picked.type !== 'application/pdf') {
    showError('PDFファイルを選んでください。');
    return;
  }
  file = picked;
  $('picked').textContent = `${file.name}（${formatBytes(file.size)}）`;
  show('picked', true);
  clearResult();
  $('run').disabled = false;
}

$('file').addEventListener('change', (event) => {
  pick(event.target.files[0]);
  // 同じファイルを選び直しても change が起きるようにする。
  event.target.value = '';
});
const drop = $('drop');
for (const type of ['dragenter', 'dragover']) drop.addEventListener(type, () => drop.classList.add('over'));
for (const type of ['dragleave', 'drop']) drop.addEventListener(type, () => drop.classList.remove('over'));
drop.addEventListener('drop', (event) => pick(event.dataTransfer.files[0]));
// 枠の外に落としたファイルを、ブラウザがページの代わりに開かないようにする。
for (const type of ['dragover', 'drop']) window.addEventListener(type, (event) => event.preventDefault());

const setRunning = (value) => {
  running = value;
  for (const id of ['run', 'file', 'limit']) $(id).disabled = value;
};
/** 表示を更新させてから続ける。 */
const nextFrame = () => new Promise((resolve) => setTimeout(resolve, 30));

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!file || running) return;
  const limit = Number($('limit').value) * MB;
  if (!(limit > 0)) {
    showError('上限の大きさを、1以上の数で入力してください。');
    return;
  }
  if (file.size <= limit) {
    showError(`このPDFは ${formatBytes(file.size)} で、すでに上限以下です。分割する場合は、上限を小さくしてください。`);
    return;
  }
  clearResult();
  setRunning(true);
  show('result', true);
  show('working', true);
  $('progress').removeAttribute('value');
  $('progress-text').textContent = 'PDFを読んでいます';
  $('result').scrollIntoView({ block: 'nearest' });

  try {
    await nextFrame();
    const pdf = await openPdf(new Uint8Array(await file.arrayBuffer()));
    const progress = (done) => {
      $('progress').value = done / pdf.pageCount;
      $('progress-text').textContent = `${pdf.pageCount}ページのうち${done}ページを分けました`;
    };
    progress(0);
    await nextFrame();
    const parts = [];
    for await (const { bytes, ...part } of pdf.parts(limit)) {
      parts.push({ ...part, size: bytes.length, crc: crc32(bytes), data: new Blob([bytes], { type: 'application/pdf' }) });
      progress(part.last);
      await nextFrame();
    }
    showResult(parts, pdf.pageCount, limit);
  } catch (error) {
    if (error instanceof PdfError && error.code === 'encrypted') {
      showError('パスワードや編集の制限が付いたPDFは分割できません。');
    } else if (error instanceof PdfError) {
      showError('このファイルをPDFとして読めませんでした。');
    } else {
      showError('処理の途中で失敗しました。PDFが大きく、端末のメモリに収まらなかった可能性があります。');
      console.error(error);
    }
  } finally {
    setRunning(false);
  }
});

function link(element, blob, name) {
  const url = URL.createObjectURL(blob);
  urls.push(url);
  element.href = url;
  element.download = name;
}

function showResult(parts, pageCount, limit) {
  const files = parts.map((part, index) => ({ ...part, name: partName(file.name, index, parts.length, part) }));
  const zip = new Blob(zipParts(files, new Date()), { type: 'application/zip' });
  link($('download'), zip, zipName(file.name));
  $('download').textContent = `zipで保存（${formatBytes(zip.size)}）`;
  $('summary').textContent = `${pageCount}ページを${parts.length}個のPDFに分けました。`;
  const over = parts.filter((part) => part.over);
  $('warning').textContent = over.length
    ? `1ページだけで ${formatBytes(limit)} を超えるページが${over.length}ページあり、そのページだけのPDFにしました。一覧で大きさの色が違うものが該当します。`
    : '';
  show('warning', over.length > 0);
  $('parts').replaceChildren(
    ...files.map((part) => {
      const row = document.createElement('li');
      const text = document.createElement('span');
      text.textContent = formatPages(part.first, part.last);
      const size = document.createElement('span');
      size.className = part.over ? 'size warn' : 'size';
      size.textContent = formatBytes(part.size);
      const save = document.createElement('a');
      save.textContent = '保存';
      save.setAttribute('aria-label', `${part.name}を保存`);
      link(save, part.data, part.name);
      row.append(text, size, save);
      return row;
    }),
  );
  show('working', false);
  show('done', true);
}
