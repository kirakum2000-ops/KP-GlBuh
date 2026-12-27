'use strict';

const telegram = message => 'https://t.me/IrinaNikiK?text=' + encodeURIComponent(message);
const scenarios = [
  { title: 'Хочу передать учёт', first: 'Проведу аудит базы данных и обоснованности применения системы налогообложения.', result: 'Вы получите информацию о текущем состоянии учёта. Далее обсудим особенности бизнеса, объём работ и стоимость.', time: 'В течение 48 часов.' },
  { title: 'Уходит бухгалтер', first: 'Обсудим, какие дела и документы нужно передать.', result: 'Определим объём предстоящей работы и согласуем условия сотрудничества для смены бухгалтера.', time: 'Срок согласуем после обсуждения.' },
  { title: 'Есть вопросы к состоянию учёта', first: 'Проведу аудит базы данных и обоснованности применения системы налогообложения.', result: 'Вы получите информацию о текущем состоянии учёта; обсудим необходимость восстановления, его объём и условия.', time: 'В течение 48 часов.' },
  { title: 'Хочу видеть движение денег', first: 'Обсудим задачу в рамках ведения учёта.', result: 'ОДДС с поступлениями и выплатами. Отдельно эта услуга не предоставляется.', time: 'Срок согласуем после обсуждения.' }
];
const situationButtons = Array.from(document.querySelectorAll('[data-situation]'));
const answerContainer = document.getElementById('situation-answers');
const discuss = document.getElementById('discuss-situations');
function renderAnswers() {
  answerContainer.replaceChildren();
  const selected = situationButtons.filter(button => button.getAttribute('aria-pressed') === 'true');
  discuss.href = telegram(selected.length ? 'Здравствуйте! Хочу обсудить: ' + selected.map(button => scenarios[Number(button.dataset.situation)].title).join('; ') + '.' : 'Здравствуйте! Хочу обсудить бухгалтерский учёт');
  if (!selected.length) {
    const placeholder = document.createElement('p'); placeholder.className = 'result-placeholder';
    placeholder.textContent = 'Выберите ситуацию, чтобы узнать больше ↗'; answerContainer.append(placeholder); return;
  }
  selected.forEach(button => {
    const item = scenarios[Number(button.dataset.situation)];
    const container = document.createElement('div'); container.className = 'answer-item';
    const heading = document.createElement('strong'); heading.textContent = item.title; container.append(heading);
    [['Что сделаю сначала', item.first], ['Что вы получите', item.result], ['Срок', item.time]].forEach(([label, text]) => {
      const p = document.createElement('p'); const b = document.createElement('b'); b.textContent = label + ': '; p.append(b, document.createTextNode(text)); container.append(p);
    });
    answerContainer.append(container);
  });
}
situationButtons.forEach(button => button.addEventListener('click', () => {
  button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true')); renderAnswers();
}));
renderAnswers();

const business = document.getElementById('business');
const activity = document.getElementById('activity');
const documents = document.getElementById('documents');
const employees = document.getElementById('employees');
const result = document.getElementById('calculator-result');
const plans = Array.from(document.querySelectorAll('.choose-plan'));
const activities = { services: ['Услуги', 0], trade: ['Торговля', 20000], production: ['Производство', 30000], construction: ['Строительство', 50000] };
const formatMoney = n => new Intl.NumberFormat('ru-RU').format(n).replace(/[\u00a0\u202f]/g, ' ') + ' ₽';
function validate(field) {
  const raw = field.value.trim();
  const error = document.getElementById(field.id + '-error');
  let message = '';
  if (!raw) message = 'Укажите количество, например 0.';
  else if (!/^\d+$/.test(raw)) message = 'Введите целое число от 0, без букв и знака минус.';
  else if (!Number.isSafeInteger(Number(raw)) || (field === documents && Number(raw) > Math.floor((Number.MAX_SAFE_INTEGER - 100000) / 200))) message = 'Количество слишком велико для расчёта.';
  error.textContent = message;
  field.setAttribute('aria-invalid', String(Boolean(message)));
  return message ? null : Number(raw);
}
function calculate(kind, docs, staff) {
  if (docs === null || staff === null) return null;
  if (docs > 1000 || staff > 30) {
    const reasons = [];
    if (docs > 1000) reasons.push('более 1 000 документов в месяц');
    if (staff > 30) reasons.push('более 30 сотрудников');
    return { individual: true, reasons };
  }
  const base = kind === 'ip' ? 10000 : 15000;
  const activityCost = activities[activity.value][1];
  const extraDocs = Math.max(0, docs - 30);
  const documentCost = extraDocs * 200;
  const staffCost = staff === 0 ? 0 : staff <= 10 ? 5000 : staff <= 20 ? 15000 : 25000;
  return { individual: false, base, activityCost, extraDocs, documentCost, staffCost, total: base + activityCost + documentCost + staffCost };
}
function updateCalculator() {
  const docs = validate(documents); const staff = validate(employees);
  const calculation = calculate(business.value, docs, staff);
  result.replaceChildren();
  if (!calculation) result.textContent = 'Укажите корректные значения для расчёта.';
  else if (calculation.individual) result.textContent = 'Индивидуальный расчёт: ' + calculation.reasons.join(', ') + '.';
  else {
    const strong = document.createElement('strong'); strong.textContent = formatMoney(calculation.total) + ' в месяц';
    const breakdown = document.createElement('span'); breakdown.textContent = 'Базовая цена: ' + formatMoney(calculation.base) + ' + ' + activities[activity.value][0].toLowerCase() + ': ' + formatMoney(calculation.activityCost) + ' + документы сверх 30 (' + calculation.extraDocs + ' × 200 ₽): ' + formatMoney(calculation.documentCost) + ' + сотрудники: ' + formatMoney(calculation.staffCost) + '.';
    result.append(strong, breakdown);
  }
  plans.forEach(link => {
    const kind = link.dataset.business;
    const selected = calculate(kind, docs, staff);
    let message = 'Здравствуйте! Выбираю вариант для ' + (kind === 'ip' ? 'ИП' : 'компании') + '.';
    if (selected && !selected.individual) message += ' Примерная стоимость: ' + formatMoney(selected.total) + ' в месяц.';
    else if (selected && selected.individual) message += ' Нужен индивидуальный расчёт: ' + selected.reasons.join(', ') + '.';
    link.href = telegram(message);
  });
}
[documents, employees].forEach(field => field.addEventListener('input', updateCalculator));
[business, activity].forEach(field => field.addEventListener('change', updateCalculator));
plans.forEach(link => link.addEventListener('click', () => { business.value = link.dataset.business; updateCalculator(); }));
updateCalculator();
