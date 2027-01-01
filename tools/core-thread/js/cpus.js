/** 仕様表の読み方で使う CPU。実在の製品の数は、開発元の製品ページで確認した（README.md の出典）。 */
export const CPUS = [
  { id: 'four-eight', name: '4コア8スレッドの例', groups: [{ name: 'コア', cores: 4, threads: 2 }] },
  { id: 'four-four', name: '4コア4スレッドの例', groups: [{ name: 'コア', cores: 4, threads: 1 }] },
  { id: 'amd-9950x', name: 'AMD Ryzen 9 9950X', groups: [{ name: 'コア', cores: 16, threads: 2 }] },
  {
    id: 'intel-285k',
    name: 'Intel Core Ultra 9 285K',
    groups: [
      { name: 'Pコア', cores: 8, threads: 1 },
      { name: 'Eコア', cores: 16, threads: 1 },
    ],
  },
];
const sum = (groups, value) => groups.reduce((total, group) => total + value(group), 0);
export const coreCount = ({ groups }) => sum(groups, ({ cores }) => cores);
export const threadCount = ({ groups }) => sum(groups, ({ cores, threads }) => cores * threads);
