// memo-app/js/app.js
import { rollover, cleanup } from './store.js';
import { renderList } from './list.js';
import { renderCalendar } from './calendar.js';
import { openForm } from './form.js';
import { initNotifications, scanAndReschedule } from './notifications.js';

let currentView = 'list';
let currentSubTab = 'todo';
let selectedDate = null;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function init() {
  try {
    rollover();
    cleanup();

    // Calendar toggle button
    $('#calToggle').addEventListener('click', () => {
      if (currentView === 'list') {
        switchView('calendar');
      } else {
        switchView('list');
      }
    });

    // Sub tabs
    $$('.sub-tab').forEach(btn => {
      btn.addEventListener('click', () => switchSubTab(btn.dataset.subtab));
    });

    // FAB
    $('#fabBtn').addEventListener('click', () => openForm(null));

    // Listen for card toggle to re-render
    $('#content').addEventListener('card-toggled', () => {
      rollover();
      cleanup();
      renderContent();
    });

    // Re-render on data changes
    window.addEventListener('items-changed', () => {
      rollover();
      cleanup();
      renderCurrent();
    });

    // Initialize notifications
    initNotifications().then(() => {
      scanAndReschedule();
      setInterval(() => scanAndReschedule(), 10 * 60 * 1000);
    }).catch(() => {});

    renderCurrent();
  } catch (e) {
    document.getElementById('content').innerHTML =
      '<div class="empty-state"><div class="empty-state__text">加载失败，请刷新页面重试</div></div>';
    console.error(e);
  }
}

function switchView(view) {
  currentView = view;
  const calBtn = $('#calToggle');
  calBtn.classList.toggle('header__cal-btn--active', view === 'calendar');
  calBtn.setAttribute('aria-label', view === 'calendar' ? '列表视图' : '日历视图');

  const subTabs = $('#subTabs');
  const calContainer = $('#calendarContainer');

  if (view === 'list') {
    subTabs.hidden = false;
    calContainer.hidden = true;
  } else {
    subTabs.hidden = true;
    calContainer.hidden = false;
    renderCalendar($('#calendarContainer'), new Date().getFullYear(), new Date().getMonth() + 1, onDateSelect);
  }

  renderContent();
}

function switchSubTab(subtab) {
  currentSubTab = subtab;
  $$('.sub-tab').forEach(b => {
    b.classList.toggle('sub-tab--active', b.dataset.subtab === subtab);
  });
  renderContent();
}

function onDateSelect(dateStr) {
  selectedDate = dateStr;
  renderContent();
}

function renderCurrent() {
  if (currentView === 'list') {
    renderContent();
  } else {
    renderCalendar($('#calendarContainer'), new Date().getFullYear(), new Date().getMonth() + 1, onDateSelect);
    renderContent();
  }
}

function renderContent() {
  const container = $('#content');
  if (currentView === 'list') {
    renderList(container, currentSubTab);
  } else {
    if (selectedDate) {
      renderList(container, 'calendar-date', selectedDate);
    } else {
      container.innerHTML = '<div class="empty-state"><div class="empty-state__icon">&#128197;</div><div class="empty-state__text">点击日历中的日期查看事项</div></div>';
    }
  }
}

init();
