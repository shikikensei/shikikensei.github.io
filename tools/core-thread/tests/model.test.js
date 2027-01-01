import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { simulate, toSpans } from '../js/sim.js';
import { contention, hybrid, METHODS, python, sharing } from '../js/scenes.js';
import { LOADS, runCore, WIDTH } from '../js/slots.js';
import { crash, seen, start as memory, write } from '../js/memory.js';
import { canMove, isOver, play, start as race, step } from '../js/race.js';
import { limit, speedup } from '../js/amdahl.js';
import { coreCount, CPUS, threadCount } from '../js/cpus.js';

describe('スレッドの割り当て', () => {
  test('論理プロセッサが1個なら、並行だが並列ではない', () => {
    const result = sharing({ cpus: 1, threads: 3, slice: 2 });
    assert.equal(result.peak, 1);
    assert.deepEqual([result.concurrent, result.parallel], [true, false]);
  });

  test('交代せずに1つずつ終えると、並行でも並列でもない', () => {
    const result = sharing({ cpus: 1, threads: 3, slice: 6 });
    assert.deepEqual([result.concurrent, result.parallel], [false, false]);
  });

  test('計算の量は、割り当て方によらず変わらない', () => {
    for (const cpus of [1, 2, 4]) {
      for (const threads of [1, 2, 3, 4, 5]) {
        for (const slice of [2, 3, 6]) {
          const { history, switches, length } = sharing({ cpus, threads, slice });
          const cells = history.flatMap((row) => row.cpus).filter(Boolean);
          assert.equal(cells.filter(({ state }) => state === 'run').length, threads * 6);
          assert.equal(cells.filter(({ state }) => state === 'switch').length, switches);
          for (const row of history) {
            const ids = row.cpus.filter(Boolean).map(({ thread }) => thread);
            assert.equal(new Set(ids).size, ids.length, '同じスレッドが2か所で動いている');
          }
          if (threads <= cpus) assert.equal(length, 6);
        }
      }
    }
  });

  test('短い間隔で交代すると、切り替えが増えて遅くなる', () => {
    const [short, long] = [2, 6].map((slice) => sharing({ cpus: 1, threads: 4, slice }));
    assert.ok(short.switches > long.switches);
    assert.ok(short.length > long.length);
  });

  test('ロックを持つスレッドは同時に1つだけ', () => {
    for (const part of [0, 1, 2, 3]) {
      for (const row of contention(part).history) assert.ok(row.threads.filter((state) => state === 'lock').length <= 1);
    }
  });

  test('ロックの中の処理が増えると遅くなり、理論上の下限を下回らない', () => {
    const lengths = [0, 1, 2, 3].map((part) => contention(part).length);
    assert.equal(lengths[0], 8);
    for (let i = 1; i < 4; i += 1) {
      assert.ok(lengths[i] > lengths[i - 1]);
      assert.ok(lengths[i] >= i * 2 * 4);
    }
  });

  test('待っている間は論理プロセッサを使わない', () => {
    const steps = [{ kind: 'run', work: 1 }, { kind: 'wait', work: 3 }, { kind: 'run', work: 1 }];
    const result = simulate({ cpus: [{}], threads: [{ id: 'A', steps }, { id: 'B', steps: [{ kind: 'run', work: 3 }] }] });
    assert.equal(result.length, 5);
    assert.deepEqual(result.history.map(({ cpus: [cell] }) => cell.thread).join(''), 'ABBBA');
  });

  test('同じ状態が続く目盛りをまとめる', () => {
    const a = { thread: 'A', state: 'run' };
    assert.deepEqual(toSpans([a, a, null, a]), [{ ...a, at: 0, length: 2 }, { ...a, at: 3, length: 1 }]);
  });
});

describe('PコアとEコア', () => {
  test('重い処理は、速さが半分のEコアで2倍の時間がかかる', () => {
    assert.equal(hybrid('P').ends.A, 16);
    assert.equal(hybrid('E').ends.A, 32);
  });
});

describe('Pythonの方法の比較', () => {
  const lengths = (job) => Object.fromEntries(METHODS.map(({ id }) => [id, python(job, id).length]));

  test('計算は、GILのあるスレッドとasyncioでは速くならない', () => {
    const { serial, threads, asyncio, processes, free } = lengths('compute');
    assert.deepEqual([threads, asyncio], [serial, serial]);
    assert.deepEqual([processes, free], [serial / 4, serial / 4]);
  });

  test('通信待ちは、GILがあっても重なる', () => {
    const { serial, threads, asyncio, processes } = lengths('network');
    assert.ok(threads < serial / 2);
    assert.equal(asyncio, threads);
    assert.ok(processes <= threads);
  });

  test('asyncioの計算は、終わるまで交代しない', () => {
    assert.equal(python('compute', 'asyncio').switches, 3);
    assert.ok(python('compute', 'threads').switches > 3);
  });
});

describe('コアの実行欄', () => {
  for (const load of Object.keys(LOADS)) {
    test(`${load}: 命令の数が変わらず、1コア1スレッド、1コア2スレッド、2コアの順に速い`, () => {
      const [single, smt, dual] = ['single', 'smt', 'dual'].map((mode) => runCore(load, mode));
      for (const { cores, used } of [single, smt, dual]) {
        assert.equal(cores.flat(2).length, used);
        for (const cells of cores.flat()) assert.ok(cells.length <= WIDTH);
      }
      assert.ok(single.length > smt.length && smt.length > dual.length);
    });
  }

  test('SMTで増える処理量は、待ちが多い処理のほうが大きい', () => {
    const gain = (load) => runCore(load, 'single').length / runCore(load, 'smt').length;
    assert.ok(gain('waiting') > gain('dense'));
  });
});

describe('プロセスのメモリ', () => {
  test('同じプロセスでは値が見え、異常で一緒に止まる', () => {
    assert.equal(seen(write(memory(true)), 'B'), 5);
    assert.equal(seen(crash(memory(true)), 'B'), null);
  });
  test('別のプロセスには影響しない', () => {
    assert.equal(seen(write(memory(false)), 'B'), 1);
    assert.equal(seen(crash(memory(false)), 'B'), 1);
  });
});

describe('足し算の競合', () => {
  test('交互に進めると足し算が失われ、順に進めると正しい', () => {
    assert.equal(play(false, 'ABABAB').count, 1);
    assert.equal(play(false, 'AAABBB').count, 2);
  });
  test('ロックがあれば、どの順に進めても正しい', () => {
    const explore = (state) => {
      if (isOver(state)) return assert.equal(state.count, 2);
      const movable = ['A', 'B'].filter((id) => canMove(state, id));
      assert.ok(movable.length > 0, '両方とも進めない');
      for (const id of movable) explore(step(state, id));
    };
    explore(race(true));
    assert.ok(isOver(play(true, 'AABABABABBBBB')));
  });
});

describe('アムダールの法則と仕様表', () => {
  test('既知の値と一致する', () => {
    assert.equal(speedup(0.9, 1), 1);
    assert.ok(Math.abs(speedup(0.5, 2) - 4 / 3) < 1e-12);
    assert.ok(Math.abs(limit(0.9) - 10) < 1e-9);
    assert.ok(speedup(0.9, 1e9) < limit(0.9));
  });
  test('コアと論理プロセッサの数が、製品の仕様と一致する', () => {
    const counts = Object.fromEntries(CPUS.map((cpu) => [cpu.id, [coreCount(cpu), threadCount(cpu)]]));
    assert.deepEqual(counts, { 'four-eight': [4, 8], 'four-four': [4, 4], 'amd-9950x': [16, 32], 'intel-285k': [24, 24] });
  });
});
