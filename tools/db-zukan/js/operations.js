/** 記録に対する問い合わせと書き込みの模型。DOM と保存領域には触れない。 */

const byId = (list, id) => list.find((item) => item.id === id);
const unique = (list) => [...new Set(list)];
const list = (values) => values.join('、');

/** 分けた表への問い合わせ。 */
export const QUESTIONS = [
  { id: 'who', label: 'テントを借りた会員の名前と住所' },
  { id: 'what', label: 'アオイさんが借りた用品と日付' },
  { id: 'total', label: '会員ごとの支払いの合計' },
];

/**
 * 問い合わせを実行し、SQL、表をたどる手順、結果を返す。
 * @returns {{ sql: string, steps: string[], columns: { key: string, label: string, numeric?: boolean, date?: boolean }[], rows: object[] }}
 */
export function ask({ members, gear, rentals }, id) {
  if (id === 'who') {
    const item = gear.find((entry) => entry.name === 'テント');
    const matched = rentals.filter((rental) => rental.gearId === item.id);
    const memberIds = unique(matched.map((rental) => rental.memberId));
    return {
      sql: [
        'SELECT 会員.名前, 会員.住所',
        'FROM 貸出',
        '  JOIN 用品 ON 貸出.用品番号 = 用品.番号',
        '  JOIN 会員 ON 貸出.会員番号 = 会員.番号',
        "WHERE 用品.品名 = 'テント';",
      ].join('\n'),
      steps: [
        `用品の表で、品名が「テント」の行を探します。番号は${item.id}です。`,
        `貸出の表で、用品番号が${item.id}の行を探します。${matched.length}件あり、会員番号は${list(memberIds)}です。`,
        `会員の表で、番号が${list(memberIds)}の行から名前と住所を取り出します。`,
      ],
      columns: [
        { key: 'name', label: '名前' },
        { key: 'address', label: '住所' },
      ],
      rows: memberIds.map((memberId) => byId(members, memberId)),
    };
  }
  if (id === 'what') {
    const member = members.find((entry) => entry.name === 'アオイ');
    const matched = rentals.filter((rental) => rental.memberId === member.id);
    const gearIds = unique(matched.map((rental) => rental.gearId));
    return {
      sql: [
        'SELECT 貸出.日付, 用品.品名',
        'FROM 貸出',
        '  JOIN 会員 ON 貸出.会員番号 = 会員.番号',
        '  JOIN 用品 ON 貸出.用品番号 = 用品.番号',
        "WHERE 会員.名前 = 'アオイ';",
      ].join('\n'),
      steps: [
        `会員の表で、名前が「アオイ」の行を探します。番号は${member.id}です。`,
        `貸出の表で、会員番号が${member.id}の行を探します。${matched.length}件あり、用品番号は${list(gearIds)}です。`,
        `用品の表で、番号が${list(gearIds)}の行から品名を取り出します。`,
      ],
      columns: [
        { key: 'date', label: '日付', date: true },
        { key: 'gear', label: '品名' },
      ],
      rows: matched.map((rental) => ({ date: rental.date, gear: byId(gear, rental.gearId).name })),
    };
  }
  if (id === 'total') {
    const memberIds = unique(rentals.map((rental) => rental.memberId));
    return {
      sql: [
        'SELECT 会員.名前, SUM(貸出.料金) AS 合計',
        'FROM 貸出',
        '  JOIN 会員 ON 貸出.会員番号 = 会員.番号',
        'GROUP BY 会員.名前;',
      ].join('\n'),
      steps: [
        `貸出の表の${rentals.length}件を、会員番号ごとに分けます。会員番号は${memberIds.length}種類あります。`,
        '分けた組ごとに、料金を足します。',
        '会員の表で、それぞれの会員番号の行から名前を取り出します。',
      ],
      columns: [
        { key: 'name', label: '名前' },
        { key: 'total', label: '合計', numeric: true },
      ],
      rows: memberIds.map((memberId) => ({
        name: byId(members, memberId).name,
        total: rentals.filter((rental) => rental.memberId === memberId).reduce((sum, rental) => sum + rental.fee, 0),
      })),
    };
  }
  throw new Error(`不明な問い合わせ: ${id}`);
}

/**
 * 貸出の受け付け。「在庫を1減らす」と「貸出を1件書く」の2つの書き込みからなる。
 * interrupted が true のとき、1つ目の書き込みの後で機械が止まる。
 * atomic が true のとき、2つの書き込みをひとまとめ（トランザクション）として扱う。
 * @returns {{ stock: number, lent: number, owned: number, consistent: boolean, log: string[] }}
 */
export function receiveRental({ stock, lent }, { atomic, interrupted }) {
  const owned = stock + lent;
  const log = [];
  let next = { stock, lent };
  if (atomic) log.push('「在庫を1減らす」「貸出を1件書く」という変更の内容を、変更履歴に書く');
  next = { ...next, stock: next.stock - 1 };
  log.push('在庫を1減らす');
  if (interrupted) {
    log.push('機械が止まる');
    if (atomic) {
      next = { stock, lent };
      log.push('再開時に変更履歴を読む。確定していないため、在庫の変更を取り消す');
    }
  } else {
    next = { ...next, lent: next.lent + 1 };
    log.push('貸出を1件書く');
    if (atomic) log.push('変更履歴に「確定」と記録する');
  }
  return { ...next, owned, consistent: next.stock + next.lent === owned, log };
}

/** キーバリュー型の取り出し。名前（キー）を指定した場合は、1回の参照で済む。 */
export function getByKey(entries, key) {
  const found = entries.find(([name]) => name === key);
  return { value: found ? found[1] : null, lookups: 1 };
}

/** キーバリュー型で、値の内容から探す。全部の組を順に調べることになる。 */
export function scanValues(entries, word) {
  return { keys: entries.filter(([, value]) => value.includes(word)).map(([name]) => name), lookups: entries.length };
}

/**
 * つながりを hops 段までたどり、届いた点と段数を返す。線の向きは区別しない。
 * @returns {Map<number, number>} 点の番号 → 段数（出発点は 0）
 */
export function reach(edges, start, hops) {
  const distance = new Map([[start, 0]]);
  let frontier = [start];
  for (let step = 1; step <= hops; step += 1) {
    const next = [];
    for (const [a, b] of edges) {
      for (const [from, to] of [[a, b], [b, a]]) {
        if (frontier.includes(from) && !distance.has(to)) {
          distance.set(to, step);
          next.push(to);
        }
      }
    }
    frontier = next;
  }
  return distance;
}

/**
 * 行ごとに持つ表と列ごとに持つ表で、処理が読み書きする量を数える。
 *   values  読み書きする値の数
 *   needed  そのうち処理に使う値の数
 *   groups  読み書きする組の数。組は、まとめて置かれている単位で、行ごとの持ち方では1行、列ごとの持ち方では1列
 * 行ごとの持ち方は1行の値を続けて置くため、1つの列だけが必要な合計でも、行の全部の値を読む。
 * @param {{ layout: 'row' | 'column', operation: 'sum' | 'get' | 'add', rows: number, columns: number }} input
 */
export function touched({ layout, operation, rows, columns }) {
  if (operation === 'sum') {
    return layout === 'row' ? { values: rows * columns, needed: rows, groups: rows } : { values: rows, needed: rows, groups: 1 };
  }
  // 1件の取り出しと1件の追加は、どちらも1件分の全項目を読み書きする。
  return { values: columns, needed: columns, groups: layout === 'row' ? 1 : columns };
}

/** 意味の平面で、pos に近い順に count 件を返す。 */
export function nearest(items, pos, count) {
  return items
    .map((item) => ({ item, distance: Math.hypot(item.pos[0] - pos[0], item.pos[1] - pos[1]) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, count);
}

/** 文字の一致による検索。入力した文字列を、品名か説明がそのまま含むものを返す。 */
export const matchWords = (items, text) => items.filter((item) => `${item.name} ${item.note}`.includes(text));
