/** アムダールの法則。share は並列に実行できる処理の割合、cores はコア数。 */
export const speedup = (share, cores) => 1 / (1 - share + share / cores);
/** コア数を増やし続けたときに近づく値。 */
export const limit = (share) => 1 / (1 - share);
export const CORES = [1, 2, 4, 8, 16, 32, 64];
export const SHARES = [0.5, 0.75, 0.9, 0.95];
