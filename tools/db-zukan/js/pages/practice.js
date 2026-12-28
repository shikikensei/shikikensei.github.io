/** 「選ぶ練習」のページ。 */
import { buildBrief, grade, kindOf, KINDS, SCENARIOS, TRAITS } from '../kinds.js';
import { all, h, one, out, view } from '../dom.js';

export function setupPracticePage() {
  setupQuiz();
  setupBrief();
}

function setupQuiz() {
  const next = one('[data-quiz="next"]');
  const restart = one('[data-quiz="restart"]');
  const choices = view('choices');
  let answers = [];

  out('quizTotal').textContent = `${SCENARIOS.length}`;
  choices.replaceChildren(
    ...KINDS.map((kind) => h('button', { type: 'button', 'data-kind': kind.id }, h('strong', { text: kind.name }), h('span', { text: kind.term }))),
  );
  const buttons = all('button', choices);

  const ask = () => {
    const index = answers.length;
    out('quizProgress').textContent = `${index + 1}問目（全${SCENARIOS.length}問）`;
    out('quizText').textContent = SCENARIOS[index].text;
    out('quizFeedback').replaceChildren();
    for (const button of buttons) {
      button.disabled = false;
      button.removeAttribute('data-state');
    }
    choices.hidden = false;
    next.hidden = true;
    restart.hidden = true;
  };

  const answer = (kindId) => {
    const scenario = SCENARIOS[answers.length];
    const isCorrect = kindId === scenario.answer;
    answers.push(kindId);
    for (const button of buttons) {
      button.disabled = true;
      if (button.dataset.kind === scenario.answer) button.dataset.state = 'correct';
      else if (button.dataset.kind === kindId) button.dataset.state = 'wrong';
    }
    const correct = kindOf(scenario.answer);
    out('quizFeedback').replaceChildren(
      h('p', { class: isCorrect ? 'verdict' : 'verdict bad', text: isCorrect ? '正解です。' : `合うのは「${correct.name}」（${correct.term}）です。` }),
      h('p', { text: scenario.reason }),
    );
    const finished = answers.length === SCENARIOS.length;
    next.hidden = finished;
    restart.hidden = !finished;
    if (finished) {
      const { correct: score, total } = grade(answers);
      out('quizFeedback').append(h('p', { class: 'score', text: `${total}問のうち${score}問に正解しました。` }));
    }
  };

  choices.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (button && !button.disabled) answer(button.dataset.kind);
  });
  next.addEventListener('click', ask);
  restart.addEventListener('click', () => {
    answers = [];
    ask();
  });
  ask();
}

function setupBrief() {
  const name = one('#brief-name');
  const text = one('#brief-text');
  const traits = view('traits');
  traits.replaceChildren(
    ...TRAITS.map((trait, index) =>
      h('label', {}, h('input', { type: 'checkbox', value: trait.id, checked: index === 0 }), h('span', { text: trait.label })),
    ),
  );

  const render = () => {
    const selected = all('input:checked', traits).map((input) => input.value);
    const brief = buildBrief(name.value, selected);
    text.value = brief.text || '当てはまる性質を1つ以上選んでください。';
    out('briefKinds').textContent =
      brief.kinds.length > 0 ? `候補になる種類は、${brief.kinds.map((id) => `${kindOf(id).name}（${kindOf(id).term}）`).join('、')}です。` : '';
    out('copyResult').textContent = '';
    one('[data-brief="copy"]').disabled = brief.text === '';
  };
  name.addEventListener('input', render);
  traits.addEventListener('change', render);
  one('[data-brief="copy"]').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text.value);
      out('copyResult').textContent = 'コピーしました。';
    } catch {
      // クリップボードを使えないブラウザでは、文を選択した状態にして、手作業でコピーできるようにする。
      text.select();
      out('copyResult').textContent = '文を選択しました。コピーの操作をしてください。';
    }
  });
  render();
}
