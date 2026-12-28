/** 同じ記録を、データベースの種類ごとの持ち方に組み替える。DOM と保存領域には触れない。 */

const byId = (list, id) => list.find((item) => item.id === id);

/** 1枚の表。貸出1件を1行にし、会員と用品の情報を毎回書く。 */
export function toLedger({ members, gear, rentals }) {
  return rentals.map((rental) => {
    const member = byId(members, rental.memberId);
    const item = byId(gear, rental.gearId);
    return {
      id: rental.id,
      memberId: member.id,
      date: rental.date,
      member: member.name,
      address: member.address,
      gear: item.name,
      nights: rental.nights,
      fee: rental.fee,
    };
  });
}

/** 文書型の持ち方。貸出1件に、会員と用品の情報を丸ごと入れる。 */
export function toRentalDocuments({ members, gear, rentals }) {
  return rentals.map((rental) => {
    const member = byId(members, rental.memberId);
    const item = byId(gear, rental.gearId);
    return {
      貸出番号: rental.id,
      日付: rental.date,
      会員: { 名前: member.name, 住所: member.address },
      用品: { 品名: item.name, ...item.specs },
      泊数: rental.nights,
      料金: rental.fee,
    };
  });
}

/** 用品1件の文書。品物ごとに項目が違う。 */
export const toGearDocument = (item) => ({ 品名: item.name, '1泊の料金': item.price, ...item.specs });

/**
 * 項目の違う用品を1枚の表に入れた場合の形。どれかの品物が持つ項目をすべて列にする。
 * @returns {{ columns: string[], rows: Record<string, string>[], cells: number, blanks: number }}
 */
export function toWideGearTable(gear) {
  const columns = [...new Set(gear.flatMap((item) => Object.keys(item.specs)))];
  const rows = gear.map((item) => ({ 品名: item.name, ...item.specs }));
  const cells = columns.length * gear.length;
  const filled = gear.reduce((sum, item) => sum + Object.keys(item.specs).length, 0);
  return { columns, rows, cells, blanks: cells - filled };
}

/** キーバリュー型の持ち方。名前（キー）と値の組だけを並べる。 */
export function toKeyValue({ members, gear, rentals }) {
  const entries = gear.map((item) => [`在庫:${item.name}`, String(item.stock)]);
  for (const member of members) {
    const names = rentals.filter((rental) => rental.memberId === member.id).map((rental) => byId(gear, rental.gearId).name);
    if (names.length > 0) entries.push([`借りた用品:${member.name}`, names.join('、')]);
  }
  return entries;
}

/** 列指向型の持ち方。列ごとに値をまとめる。 */
export const RENTAL_COLUMNS = [
  { key: 'id', label: '番号' },
  { key: 'date', label: '日付' },
  { key: 'memberId', label: '会員番号' },
  { key: 'gearId', label: '用品番号' },
  { key: 'nights', label: '泊数' },
  { key: 'fee', label: '料金' },
];
export const toColumns = (rentals) =>
  RENTAL_COLUMNS.map(({ key, label }) => ({ key, label, values: rentals.map((rental) => rental[key]) }));

/** 会員の住所が書かれている場所の数。引っ越しのときに直す数になる。 */
export function addressCopies({ rentals }, memberId) {
  const count = rentals.filter((rental) => rental.memberId === memberId).length;
  return { ledger: count, tables: 1, documents: count };
}

const yen = (value) => `${value.toLocaleString('ja-JP')}円`;

/**
 * 図鑑に載せる見本。同じ記録の一部を、種類ごとの持ち方で書いた文字列を返す。
 * @param {string} kindId js/kinds.js の種類の ID
 */
export function sampleOf(db, kindId) {
  const { members, gear, rentals, companions } = db;
  const rental = rentals[0];
  const member = byId(members, rental.memberId);
  const item = byId(gear, rental.gearId);
  switch (kindId) {
    case 'relational':
      return [
        `会員${member.id}番 = ${member.name}、${member.address}`,
        `用品${item.id}番 = ${item.name}、1泊${yen(item.price)}`,
        `貸出${rental.id}番 = 会員${member.id}番が用品${item.id}番を${rental.nights}泊、${yen(rental.fee)}`,
      ].join('\n');
    case 'document': {
      const { 会員, 用品, 料金 } = toRentalDocuments(db)[0];
      return JSON.stringify({ 会員, 用品: { 品名: 用品.品名 }, 料金 }, null, 2);
    }
    case 'keyvalue':
      return toKeyValue(db).slice(0, 3).map(([key, value]) => `${key} → ${value}`).join('\n');
    case 'graph': {
      const name = (id) => byId(members, id).name;
      return companions.slice(0, 4).map(([a, b]) => `${name(a)} ─同行─ ${name(b)}`).join('\n');
    }
    case 'columnar':
      return toColumns(rentals).filter(({ key }) => key === 'nights' || key === 'fee')
        .map(({ label, values }) => `${label} = ${values.map((value) => value.toLocaleString('ja-JP')).join('、')}`).join('\n');
    case 'vector':
      // 図に合わせて数を2個にしている。実際のベクトルは、1件につき数百個から数千個の数を持つ。
      return gear.slice(0, 3).map(({ name, pos }) => `${name} = [${pos.map((value) => value.toFixed(2)).join(', ')}]`).join('\n');
    default:
      throw new Error(`不明な種類: ${kindId}`);
  }
}
