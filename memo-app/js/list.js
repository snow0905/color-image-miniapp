// memo-app/js/list.js
import { today, tomorrow, formatDate, formatDateShort } from './utils.js';
import { getIncompleteByDates, getCompletedRecent, getByDate, toggleComplete } from './store.js';
import { launchConfetti } from './confetti.js';

export function renderList(container, subTab, dateOverride) {
  let items = [];

  if (subTab === 'todo') {
    const dates = [today(), tomorrow()];
    items = getIncompleteByDates(dates);
  } else if (subTab === 'done') {
    items = getCompletedRecent();
  } else if (subTab === 'calendar-date') {
    items = getByDate(dateOverride);
  }

  if (items.length === 0) {
    container.innerHTML = renderEmpty(subTab);
    return;
  }

  if (subTab === 'todo') {
    container.innerHTML = renderGrouped(items, 'todo');
  } else if (subTab === 'done') {
    container.innerHTML = renderGrouped(items, 'done');
  } else if (subTab === 'calendar-date') {
    container.innerHTML = renderGrouped(items, 'calendar');
  }

  bindCardEvents(container);
}

function renderEmpty(subTab) {
  if (subTab === 'todo') {
    return `<div class="empty-state"><div class="empty-state__icon">&#9749;</div><div class="empty-state__text">暂无待办事项</div></div>`;
  }
  if (subTab === 'done') {
    return `<div class="empty-state"><div class="empty-state__icon">&#127881;</div><div class="empty-state__text">暂无已完成事项</div></div>`;
  }
  return `<div class="empty-state"><div class="empty-state__icon">&#128203;</div><div class="empty-state__text">当天没有事项</div></div>`;
}

function renderGrouped(items, mode) {
  if (mode === 'todo') {
    return groupByDate(items, true).map(([date, groupItems]) => {
      const label = date === today() ? '今天' : '明天';
      return renderDateGroup(date, groupItems, label, false);
    }).join('');
  }

  if (mode === 'done') {
    return groupByDate(items, false).map(([date, groupItems]) => {
      return renderDateGroup(date, groupItems, null, true);
    }).join('');
  }

  // calendar mode: show both incomplete and completed separately
  const incomplete = items.filter(i => !i.completed);
  const complete = items.filter(i => i.completed);
  let html = '';
  if (incomplete.length > 0) {
    html += `<div style="font-family:var(--font-display);font-size:0.8125rem;font-weight:600;color:var(--body);margin-bottom:var(--space-sm);padding-left:2px;">待办</div>`;
    html += incomplete.map(i => renderCard(i, false)).join('');
  }
  if (complete.length > 0) {
    html += `<div style="font-family:var(--font-display);font-size:0.8125rem;font-weight:600;color:var(--body);margin:var(--space-lg) 0 var(--space-sm);padding-left:2px;">已完成</div>`;
    html += complete.map(i => renderCard(i, true)).join('');
  }
  return html;
}

function renderDateGroup(date, items, labelOverride, isDone) {
  const label = labelOverride || formatDate(date);
  const cards = items.map(i => renderCard(i, isDone)).join('');
  return `
    <div class="date-group">
      <div class="date-group__label">
        ${label}
        ${!labelOverride ? `<span class="date-group__weekday">${formatDate(date)}</span>` : ''}
      </div>
      ${cards}
    </div>`;
}

function groupByDate(items, asc) {
  const map = new Map();
  for (const item of items) {
    const key = item.dueDate;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  const entries = [...map.entries()];
  entries.sort((a, b) => asc ? a[0].localeCompare(b[0]) : b[0].localeCompare(a[0]));
  for (const [, arr] of entries) {
    arr.sort((a, b) => a.dueTime.localeCompare(b.dueTime));
  }
  return entries;
}

function renderCard(item, isDone) {
  const timeStr = item.dueTime;
  const colorClass = `card--${item.color}`;
  const doneClass = isDone ? ' card--done' : '';
  const checkContent = isDone ? '&#10003;' : '';
  const doneInfo = isDone && item.completedAt
    ? `<div class="card__done-label">完成于 ${formatDateShort(item.completedAt.slice(0, 10))} ${item.completedAt.slice(11, 16)}</div>`
    : '';

  return `
    <div class="card ${colorClass}${doneClass}" data-id="${item.id}">
      <div class="card__body">
        <div class="card__title">${escapeHtml(item.title)}</div>
        <div class="card__time">${timeStr}${doneInfo ? ' · ' + doneInfo.replace('完成于 ', '') : ''}</div>
      </div>
      <button class="card__check" data-action="toggle">${checkContent}</button>
    </div>`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function bindCardEvents(container) {
  container.querySelectorAll('[data-action="toggle"]').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.card');
      const id = card.dataset.id;
      const result = toggleComplete(id);
      if (result && result.completed) {
        launchConfetti();
      }
      btn.dispatchEvent(new CustomEvent('card-toggled', { bubbles: true }));
    });
  });

  container.querySelectorAll('.card__body').forEach(body => {
    body.addEventListener('click', () => {
      const card = body.closest('.card');
      const id = card.dataset.id;
      import('./store.js').then(({ getAll }) => {
        const item = getAll().find(i => i.id === id);
        if (item) {
          import('./form.js').then(f => f.openForm(item));
        }
      });
    });
  });
}
