/** 2つのスレッドが、同じ変数に1を足す動きの模型。1回の足し算は、読む、足す、書くの3手に分かれる。 */
const PLAIN = ['読む', '足す', '書く'];
const LOCKED = ['ロックを取る', ...PLAIN, 'ロックを放す'];

export const start = (locked) => ({ locked, count: 0, holder: null, threads: { A: { at: 0, copy: null }, B: { at: 0, copy: null } }, log: [] });

const plan = (state) => (state.locked ? LOCKED : PLAIN);
export const nextMove = (state, id) => plan(state)[state.threads[id].at] ?? null;
export const canMove = (state, id) => {
  const move = nextMove(state, id);
  return move !== null && !(move === 'ロックを取る' && state.holder !== null);
};
export const isOver = (state) => ['A', 'B'].every((id) => nextMove(state, id) === null);

/** スレッドを1手進めた状態を返す。 */
export function step(state, id) {
  if (!canMove(state, id)) return state;
  const move = nextMove(state, id);
  const thread = { ...state.threads[id], at: state.threads[id].at + 1 };
  let { count, holder } = state;
  let text;
  if (move === 'ロックを取る') {
    holder = id;
    text = 'ロックを取る';
  } else if (move === '読む') {
    thread.copy = count;
    text = `共有の変数から${count}を読む`;
  } else if (move === '足す') {
    thread.copy += 1;
    text = `手元の値を${thread.copy}にする`;
  } else if (move === '書く') {
    count = thread.copy;
    text = `共有の変数に${count}を書く`;
  } else {
    holder = null;
    text = 'ロックを放す';
  }
  return { ...state, count, holder, threads: { ...state.threads, [id]: thread }, log: [...state.log, { id, text }] };
}

/** 並べた順に進める。 */
export const play = (locked, order) => [...order].reduce(step, start(locked));
