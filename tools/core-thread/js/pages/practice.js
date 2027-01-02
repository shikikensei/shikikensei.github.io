/** 「確認問題」と「用語」のページ。 */
import { grade, QUESTIONS } from '../quiz.js';
import { WORDS } from '../words.js';
import { all, h, one, out, view } from '../dom.js';

export function setupPractice() {
  const next = one('[data-quiz="next"]');
  const restart = one('[data-quiz="restart"]');
  let answers = [];

  const ask = () => {
    const { text, choices } = QUESTIONS[answers.length];
    out('quizProgress').textContent = `${answers.length + 1}問目（全${QUESTIONS.length}問）`;
    out('quizText').textContent = text;
    out('quizFeedback').replaceChildren();
    view('choices').replaceChildren(...choices.map((choice, i) => h('button', { type: 'button', value: i, text: choice })));
    next.hidden = true;
    restart.hidden = true;
  };
  view('choices').addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const question = QUESTIONS[answers.length];
    const picked = Number(button.value);
    const correct = picked === question.answer;
    answers.push(picked);
    all('button', view('choices')).forEach((choice, i) => {
      choice.disabled = true;
      if (i === question.answer) choice.dataset.state = 'correct';
      else if (i === picked) choice.dataset.state = 'wrong';
    });
    const finished = answers.length === QUESTIONS.length;
    out('quizFeedback').replaceChildren(
      h('p', { class: correct ? 'verdict' : 'verdict bad', text: correct ? '正解です。' : `正解は「${question.choices[question.answer]}」です。` }),
      h('p', { text: question.reason }),
      finished ? h('p', { class: 'score', text: `${QUESTIONS.length}問のうち${grade(answers)}問に正解しました。` }) : '',
    );
    next.hidden = finished;
    restart.hidden = !finished;
  });
  next.addEventListener('click', ask);
  restart.addEventListener('click', () => {
    answers = [];
    ask();
  });
  ask();
}

export function setupWords() {
  view('words').replaceChildren(
    ...WORDS.map(({ term, text, page }) =>
      h('div', {}, h('dt', { text: term }), h('dd', {}, text, ' ', h('a', { href: `#${page}`, text: one(`[data-tab="${page}"]`).textContent }))),
    ),
  );
}
