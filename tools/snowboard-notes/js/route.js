/** URL の # の後ろと、開くページの対応。DOM に触れない。 */

/**
 * ページの ID と見出しの ID から、# の後ろの文字列を作る。
 * 英数字とハイフンだけでできた形にする。ページをほかのサイトの枠の中に置いたとき、
 * それ以外の文字を含む # は、枠の外の URL との間で受け渡されない場合がある。
 */
export const hashOf = (page, anchor = '') => (anchor ? `${page}-${anchor}` : page);

/**
 * # の後ろの文字列を、ページの ID と見出しの ID に分ける。知らないページでは、page が空になる。
 * ハイフンを含む ID を先に照合するため、長い ID から順に調べる。
 * @param {string} hash
 * @param {string[]} pageIds
 * @returns {{ page: string, anchor: string }}
 */
export function parseHash(hash, pageIds) {
  const page = [...pageIds]
    .sort((a, b) => b.length - a.length)
    .find((id) => hash === id || hash.startsWith(`${id}-`));
  return page ? { page, anchor: hash.slice(page.length + 1) } : { page: '', anchor: '' };
}
