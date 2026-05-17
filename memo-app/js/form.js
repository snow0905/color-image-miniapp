// memo-app/js/form.js
import { today } from './utils.js';
import { add, update } from './store.js';

let editingId = null;
let hasChanges = false;

const $ = (sel) => document.querySelector(sel);

export function openForm(item) {
  editingId = item ? item.id : null;
  hasChanges = false;
  $('#drawerTitle').textContent = item ? '编辑备忘' : '新增备忘';

  const titleInput = $('#formTitle');
  const dateInput = $('#formDate');
  const timeInput = $('#formTime');

  if (item) {
    titleInput.value = item.title;
    dateInput.value = item.dueDate;
    timeInput.value = item.dueTime;
    document.querySelector(`input[name="color"][value="${item.color}"]`).checked = true;
  } else {
    titleInput.value = '';
    dateInput.value = today();
    timeInput.value = '09:00';
    document.querySelector('input[name="color"][value="peach"]').checked = true;
  }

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

function init() {
  $('#drawerClose').addEventListener('click', closeForm);
  $('#drawerOverlay').addEventListener('click', closeForm);
  $('#formTitle').addEventListener('input', () => {
    hasChanges = true;
    updateSaveButton();
  });
  document.querySelectorAll('input[name="color"]').forEach(radio => {
    radio.addEventListener('change', () => { hasChanges = true; });
  });
  $('#formDate').addEventListener('change', () => { hasChanges = true; });
  $('#formTime').addEventListener('change', () => { hasChanges = true; });
  $('#memoForm').addEventListener('submit', handleSubmit);
}

init();
