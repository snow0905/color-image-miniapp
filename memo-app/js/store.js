// memo-app/js/store.js
import { today, daysAgo, generateId } from './utils.js';

const KEY = 'memo_items';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

function write(items) {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function getAll() {
  return read();
}

export function getByDate(dateStr) {
  return read().filter(item => item.dueDate === dateStr);
}

export function getIncompleteByDates(dates) {
  return read().filter(item => !item.completed && dates.includes(item.dueDate));
}

export function getCompletedRecent() {
  const cutoff = daysAgo(3);
  return read().filter(item => item.completed && item.completedAt && item.completedAt.slice(0, 10) >= cutoff);
}

export function add(item) {
  const items = read();
  const newItem = {
    id: generateId(),
    title: item.title,
    dueDate: item.dueDate,
    dueTime: item.dueTime,
    color: item.color || 'peach',
    completed: false,
    completedAt: null,
    createdAt: new Date().toISOString(),
  };
  items.push(newItem);
  write(items);
  return newItem;
}

export function update(id, changes) {
  const items = read();
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return null;
  items[idx] = { ...items[idx], ...changes };
  write(items);
  return items[idx];
}

export function remove(id) {
  const items = read();
  write(items.filter(i => i.id !== id));
}

export function toggleComplete(id) {
  const items = read();
  const idx = items.findIndex(i => i.id === id);
  if (idx === -1) return null;
  const item = items[idx];
  if (item.completed) {
    item.completed = false;
    item.completedAt = null;
  } else {
    item.completed = true;
    item.completedAt = new Date().toISOString();
  }
  write(items);
  return item;
}

export function rollover() {
  const todayStr = today();
  const items = read();
  let changed = false;
  for (const item of items) {
    if (!item.completed && item.dueDate < todayStr) {
      item.dueDate = todayStr;
      changed = true;
    }
  }
  if (changed) write(items);
  return changed;
}

export function cleanup() {
  const cutoff = daysAgo(3);
  const items = read();
  const filtered = items.filter(item => {
    if (item.completed && item.completedAt) {
      const completedDate = item.completedAt.slice(0, 10);
      return completedDate >= cutoff;
    }
    return true;
  });
  if (filtered.length !== items.length) {
    write(filtered);
    return items.length - filtered.length;
  }
  return 0;
}
