// memo-app/js/calendar.js
import { today, toDateStr } from './utils.js';
import { getAll } from './store.js';

let currentYear, currentMonth, onSelectCallback;

export function renderCalendar(container, year, month, onSelect) {
  currentYear = year;
  currentMonth = month;
  onSelectCallback = onSelect;

  const label = `${year}年${month}月`;
  container.querySelector('#calLabel').textContent = label;

  // Remove old listeners by cloning
  const prevBtn = container.querySelector('#calPrev');
  const nextBtn = container.querySelector('#calNext');
  const newPrev = prevBtn.cloneNode(true);
  const newNext = nextBtn.cloneNode(true);
  prevBtn.replaceWith(newPrev);
  nextBtn.replaceWith(newNext);

  newPrev.addEventListener('click', () => {
    const m = currentMonth - 1;
    if (m === 0) {
      renderCalendar(container, currentYear - 1, 12, onSelectCallback);
    } else {
      renderCalendar(container, currentYear, m, onSelectCallback);
    }
  });

  newNext.addEventListener('click', () => {
    const m = currentMonth + 1;
    if (m === 13) {
      renderCalendar(container, currentYear + 1, 1, onSelectCallback);
    } else {
      renderCalendar(container, currentYear, m, onSelectCallback);
    }
  });

  const grid = container.querySelector('#calGrid');
  grid.innerHTML = buildGrid(year, month);
  bindDayClicks(grid);
}

function buildGrid(year, month) {
  const todayStr = today();
  const allItems = getAll();
  const itemColorsByDate = new Map();

  for (const item of allItems) {
    const d = item.dueDate;
    if (!itemColorsByDate.has(d)) itemColorsByDate.set(d, new Set());
    itemColorsByDate.get(d).add(item.color);
  }

  const dayHeaders = ['一', '二', '三', '四', '五', '六', '日'];
  let html = dayHeaders.map(d => `<div class="calendar__day-header">${d}</div>`).join('');

  const firstDay = new Date(year, month - 1, 1);
  const startDayOfWeek = firstDay.getDay() || 7; // Mon=1 .. Sun=7
  const daysInMonth = new Date(year, month, 0).getDate();
  const daysInPrevMonth = new Date(year, month - 1, 0).getDate();

  // Previous month fill
  for (let i = startDayOfWeek - 1; i > 0; i--) {
    const d = daysInPrevMonth - i + 1;
    html += `<div class="calendar__day calendar__day--other" data-date="">${d}</div>`;
  }

  // Current month
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = toDateStr(new Date(year, month - 1, d));
    const isToday = dateStr === todayStr;
    const dotColors = itemColorsByDate.get(dateStr);

    let todayClass = isToday ? ' calendar__day--today' : '';
    let dotsHtml = '';
    if (dotColors && dotColors.size > 0) {
      const colors = [...dotColors].slice(0, 3);
      dotsHtml = `<div class="calendar__dots">${colors.map(c => `<span class="calendar__dot calendar__dot--${c}"></span>`).join('')}</div>`;
      if (dotColors.size > 3) {
        dotsHtml += `<span class="calendar__more">+${dotColors.size - 3}</span>`;
      }
    }

    html += `<div class="calendar__day${todayClass}" data-date="${dateStr}"><span>${d}</span>${dotsHtml}</div>`;
  }

  // Next month fill
  const remaining = 7 - ((startDayOfWeek - 1 + daysInMonth) % 7);
  if (remaining < 7) {
    for (let d = 1; d <= remaining; d++) {
      html += `<div class="calendar__day calendar__day--other" data-date="">${d}</div>`;
    }
  }

  return html;
}

function bindDayClicks(grid) {
  grid.querySelectorAll('.calendar__day:not(.calendar__day--other)').forEach(day => {
    day.addEventListener('click', () => {
      grid.querySelectorAll('.calendar__day--selected').forEach(d => d.classList.remove('calendar__day--selected'));
      day.classList.add('calendar__day--selected');
      const dateStr = day.dataset.date;
      if (dateStr && onSelectCallback) {
        onSelectCallback(dateStr);
      }
    });
  });
}
