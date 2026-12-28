/**
 * トピックの一覧。画面の目次、左の一覧、前後のリンクは、ここに並べた順になる。
 * トピックは { id, title, summary, body, sources } を持つ。id は URL に使うため、公開後は変えない。
 * body の h2 には id を付ける。ほかのトピックからは #トピックのid/見出しのid でリンクする。
 */
import posture from './posture.js';
import turns from './turns.js';
import carving from './carving.js';
import heelside from './heelside.js';
import terrain from './terrain.js';
import switchStance from './switch.js';
import groundtricks from './groundtricks.js';
import park from './park.js';
import board from './board.js';
import boots from './boots.js';
import setup from './setup.js';
import wear from './wear.js';
import care from './care.js';
import tune from './tune.js';
import buying from './buying.js';
import firstday from './firstday.js';
import packing from './packing.js';
import progress from './progress.js';
import offseason from './offseason.js';
import safety from './safety.js';
import license from './license.js';
import glossary from './glossary.js';

export const GROUPS = [
  { id: 'ride', title: '滑り', topics: [posture, turns, carving, heelside, terrain, switchStance, groundtricks, park] },
  { id: 'gear', title: '道具', topics: [board, boots, setup, wear, care, tune, buying] },
  { id: 'plan', title: '準備と上達', topics: [firstday, packing, progress, offseason, safety, license, glossary] },
];

export const TOPICS = GROUPS.flatMap((group) => group.topics);
