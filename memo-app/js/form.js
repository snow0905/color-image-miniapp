// memo-app/js/form.js
import { today, nowTime } from './utils.js';
import { add, update } from './store.js';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const ITEM_H = 40;

let editingId = null;
let hasChanges = false;
let pickerVisible = false;

const $ = (sel) => document.querySelector(sel);

function buildPicker() {
  const hourList = $('#hourList');
  const minuteList = $('#minuteList');

  hourList.innerHTML = HOURS.map(v =>
    `<div class="time-picker__item" data-value="${v}">${v}</div>`
  ).join('');
  minuteList.innerHTML = MINUTES.map(v =>
    `<div class="time-picker__item" data-value="${v}">${v}</div>`
  ).join('');
}

function scrollToTime(hour, minute, animate = false) {
  const hourList = $('#hourList');
  const minuteList = $('#minuteList');
  const hIdx = parseInt(hour, 10);
  const mIdx = parseInt(minute, 10);
  const behavior = animate ? 'smooth' : 'instant';
  hourList.scrollTo({ top: hIdx * ITEM_H, behavior });
  minuteList.scrollTo({ top: mIdx * ITEM_H, behavior });
}

function getPickedTime() {
  const hourList = $('#hourList');
  const minuteList = $('#minuteList');
  const h = Math.round(hourList.scrollTop / ITEM_H);
  const m = Math.round(minuteList.scrollTop / ITEM_H);
  return {
    hour: String(Math.max(0, Math.min(23, h))).padStart(2, '0'),
    minute: String(Math.max(0, Math.min(59, m))).padStart(2, '0'),
  };
}

function updateActiveItems() {
  const { hour, minute } = getPickedTime();
  $('#hourList').querySelectorAll('.time-picker__item').forEach(el => {
    el.classList.toggle('time-picker__item--active', el.dataset.value === hour);
  });
  $('#minuteList').querySelectorAll('.time-picker__item').forEach(el => {
    el.classList.toggle('time-picker__item--active', el.dataset.value === minute);
  });
  const timeStr = `${hour}:${minute}`;
  $('#formTime').value = timeStr;
  $('#formTimeText').textContent = timeStr;
}

function showPicker() {
  pickerVisible = true;
  $('#formTimeDisplay').hidden = true;
  $('#formTimePicker').hidden = false;
  const [h, m] = $('#formTime').value.split(':');
  scrollToTime(h, m);
  updateActiveItems();
}

function hidePicker() {
  pickerVisible = false;
  $('#formTimeDisplay').hidden = false;
  $('#formTimePicker').hidden = true;
}

export function openForm(item) {
  editingId = item ? item.id : null;
  hasChanges = false;
  pickerVisible = false;
  const titleInput = $('#formTitle');
  const dateInput = $('#formDate');

  if (item) {
    titleInput.value = item.title;
    dateInput.value = item.dueDate;
    document.querySelector(`input[name="color"][value="${item.color}"]`).checked = true;
    $('#formTime').value = item.dueTime;
    $('#formTimeText').textContent = item.dueTime;
  } else {
    titleInput.value = '';
    dateInput.value = today();
    document.querySelector('input[name="color"][value="peach"]').checked = true;
    const timeStr = nowTime();
    $('#formTime').value = timeStr;
    $('#formTimeText').textContent = timeStr;
  }
  $('#formTimeDisplay').hidden = false;
  $('#formTimePicker').hidden = true;

  titleInput.style.height = 'auto';
  titleInput.style.height = titleInput.scrollHeight + 'px';

  updateSaveButton();
  showDrawer();
  titleInput.focus();
}

export function closeForm() {
  if (hasChanges && !confirm('有未保存的内容，确定关闭吗？')) return;
  hideDrawer();
  editingId = null;
  hasChanges = false;
}

function showDrawer() {
  const overlay = $('#drawerOverlay');
  const drawer = $('#drawer');
  overlay.hidden = false;
  drawer.hidden = false;
  requestAnimationFrame(() => {
    overlay.classList.add('drawer-overlay--visible');
    drawer.classList.add('drawer--open');
  });
}

function hideDrawer() {
  const overlay = $('#drawerOverlay');
  const drawer = $('#drawer');
  overlay.classList.remove('drawer-overlay--visible');
  drawer.classList.remove('drawer--open');
  setTimeout(() => {
    overlay.hidden = true;
    drawer.hidden = true;
  }, 300);
}

function updateSaveButton() {
  const title = $('#formTitle').value.trim();
  $('#btnSave').disabled = !title;
}

function handleSubmit(e) {
  e.preventDefault();

  const title = $('#formTitle').value.trim();
  const dueDate = $('#formDate').value;
  const dueTime = $('#formTime').value;
  const color = document.querySelector('input[name="color"]:checked').value;

  if (!title || !dueDate || !dueTime) return;

  if (editingId) {
    update(editingId, { title, dueDate, dueTime, color });
  } else {
    const newItem = add({ title, dueDate, dueTime, color });
    import('./notifications.js').then(n => n.scheduleNotification(newItem));
  }

  hasChanges = false;
  hideDrawer();
  editingId = null;

  window.dispatchEvent(new CustomEvent('items-changed'));
}

let scrollTimeout;

function onPickerScroll() {
  updateActiveItems();
  clearTimeout(scrollTimeout);
  scrollTimeout = setTimeout(() => {
    hasChanges = true;
  }, 200);
}

function onDocumentClick(e) {
  if (!pickerVisible) return;
  const picker = $('#formTimePicker');
  const display = $('#formTimeDisplay');
  if (!picker.contains(e.target) && e.target !== display && !display.contains(e.target)) {
    hidePicker();
  }
}

function init() {
  buildPicker();

  const hourList = $('#hourList');
  const minuteList = $('#minuteList');
  hourList.addEventListener('scroll', onPickerScroll, { passive: true });
  minuteList.addEventListener('scroll', onPickerScroll, { passive: true });

  hourList.addEventListener('click', (e) => {
    const item = e.target.closest('.time-picker__item');
    if (!item) return;
    const idx = parseInt(item.dataset.value, 10);
    hourList.scrollTo({ top: idx * ITEM_H, behavior: 'smooth' });
  });
  minuteList.addEventListener('click', (e) => {
    const item = e.target.closest('.time-picker__item');
    if (!item) return;
    const idx = parseInt(item.dataset.value, 10);
    minuteList.scrollTo({ top: idx * ITEM_H, behavior: 'smooth' });
  });

  $('#formTimeDisplay').addEventListener('click', () => showPicker());
  document.addEventListener('click', onDocumentClick);

  $('#btnCancel').addEventListener('click', closeForm);
  $('#drawerOverlay').addEventListener('click', closeForm);
  const titleEl = $('#formTitle');
  titleEl.addEventListener('input', () => {
    hasChanges = true;
    updateSaveButton();
    titleEl.style.height = 'auto';
    titleEl.style.height = titleEl.scrollHeight + 'px';
  });
  document.querySelectorAll('input[name="color"]').forEach(radio => {
    radio.addEventListener('change', () => { hasChanges = true; });
  });
  $('#formDate').addEventListener('change', () => { hasChanges = true; });
  $('#memoForm').addEventListener('submit', handleSubmit);
}

init();
