/**
 * app.js  —  To-Do Life Dashboard
 * ============================================================
 * Fitur:
 *   - Greeting real-time (jam, tanggal, sapaan, nama)
 *   - Focus Timer 25:00 (Start / Stop / Reset)
 *   - To-Do List (tambah, edit, done, hapus, Local Storage)
 *   - Quick Links (tambah, hapus, Local Storage)
 *
 * Challenges:
 *   ① Light / Dark mode toggle (Local Storage)
 *   ② Custom name di greeting (Local Storage)
 *   ③ Prevent duplicate tasks (dengan pesan peringatan)
 * ============================================================
 */

'use strict';

/* ============================================================
   BAGIAN 1 — KONSTANTA & UTILITAS
   ============================================================ */

/** Kunci Local Storage agar konsisten di semua fungsi */
const LS_KEY = {
  THEME : 'ld_theme',
  NAME  : 'ld_username',
  TODOS : 'ld_todos',
  LINKS : 'ld_links',
};

/**
 * Membaca data JSON dari Local Storage.
 * Mengembalikan `fallback` jika kunci tidak ada atau JSON rusak.
 * @param {string} key
 * @param {*} fallback
 * @returns {*}
 */
function lsGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Menyimpan nilai ke Local Storage sebagai JSON.
 * @param {string} key
 * @param {*} value
 */
function lsSet(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

/**
 * Membuat ID unik sederhana berdasarkan waktu + random.
 * @returns {string}
 */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ============================================================
   BAGIAN 2 — GREETING (jam, tanggal, sapaan, nama)
   ============================================================ */

const elGreetingTime  = document.getElementById('greetingTime');
const elGreetingName  = document.getElementById('greetingName');
const elGreetingDate  = document.getElementById('greetingDate');
const elGreetingClock = document.getElementById('greetingClock');

/** Formatter tanggal panjang Bahasa Indonesia */
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  year   : 'numeric',
  month  : 'long',
  day    : 'numeric',
});

/**
 * Menentukan teks sapaan berdasarkan jam saat ini.
 * @param {number} hours  - 0–23
 * @returns {string}
 */
function getGreetingPhrase(hours) {
  if (hours >= 5  && hours < 12) return 'Selamat Pagi';
  if (hours >= 12 && hours < 15) return 'Selamat Siang';
  if (hours >= 15 && hours < 19) return 'Selamat Sore';
  return 'Selamat Malam';
}

/**
 * Memformat angka menjadi 2 digit (mis. 7 → "07").
 * @param {number} n
 * @returns {string}
 */
function pad2(n) {
  return String(n).padStart(2, '0');
}

/**
 * Memperbarui semua elemen greeting setiap detik.
 * Dipanggil via setInterval.
 */
function updateGreeting() {
  const now    = new Date();
  const hours  = now.getHours();
  const name   = lsGet(LS_KEY.NAME, 'Pengguna');

  elGreetingTime.textContent  = getGreetingPhrase(hours);
  elGreetingName.textContent  = `Halo, ${name}!`;
  elGreetingDate.textContent  = dateFormatter.format(now);
  elGreetingClock.textContent =
    `${pad2(hours)}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())}`;
}

// Jalankan segera lalu setiap 1 detik
updateGreeting();
setInterval(updateGreeting, 1000);

/* ============================================================
   BAGIAN 3 — CHALLENGE ① : LIGHT / DARK MODE
   ============================================================ */

const elThemeToggle = document.getElementById('themeToggle');
const elThemeIcon   = document.getElementById('themeIcon');

/**
 * Menerapkan tema ke <body> dan memperbarui ikon toggle.
 * @param {'light'|'dark'} theme
 */
function applyTheme(theme) {
  document.body.classList.toggle('dark', theme === 'dark');
  document.body.classList.toggle('light', theme === 'light');
  elThemeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
}

// Muat tema tersimpan (default: light)
applyTheme(lsGet(LS_KEY.THEME, 'light'));

// Event: klik toggle
elThemeToggle.addEventListener('click', () => {
  const current = document.body.classList.contains('dark') ? 'dark' : 'light';
  const next    = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  lsSet(LS_KEY.THEME, next);
});

/* ============================================================
   BAGIAN 4 — CHALLENGE ② : CUSTOM NAME
   ============================================================ */

const elNameInput = document.getElementById('nameInput');
const elSaveName  = document.getElementById('saveName');

// Isi input dengan nama tersimpan sebagai placeholder awal
elNameInput.value = lsGet(LS_KEY.NAME, '');

/** Menyimpan nama baru ke Local Storage lalu update greeting. */
function saveName() {
  const name = elNameInput.value.trim();
  if (!name) return; // abaikan jika kosong

  lsSet(LS_KEY.NAME, name);
  updateGreeting();         // langsung update sapaan
  elNameInput.value = '';
  elNameInput.placeholder = `Diubah ke: ${name}`;
}

elSaveName.addEventListener('click', saveName);

// Simpan juga saat tekan Enter di input nama
elNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') saveName();
});

/* ============================================================
   BAGIAN 5 — FOCUS TIMER (25:00 hitung mundur)
   ============================================================ */

const elTimerDisplay = document.getElementById('timerDisplay');
const elTimerStart   = document.getElementById('timerStart');
const elTimerStop    = document.getElementById('timerStop');
const elTimerReset   = document.getElementById('timerReset');

const TIMER_TOTAL_SECONDS = 25 * 60; // 1500 detik

let timerRemaining  = TIMER_TOTAL_SECONDS; // detik tersisa
let timerInterval   = null;                // referensi setInterval
let timerRunning    = false;

/**
 * Merender sisa waktu ke tampilan MM:SS.
 */
function renderTimer() {
  const m = Math.floor(timerRemaining / 60);
  const s = timerRemaining % 60;
  elTimerDisplay.textContent = `${pad2(m)}:${pad2(s)}`;
}

/** Memulai timer — mengabaikan jika sudah berjalan atau waktu habis. */
function startTimer() {
  if (timerRunning || timerRemaining === 0) return;

  timerRunning = true;
  elTimerDisplay.classList.add('running');

  timerInterval = setInterval(() => {
    timerRemaining--;
    renderTimer();

    if (timerRemaining <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      elTimerDisplay.classList.remove('running');
      elTimerDisplay.textContent = '⏰ Selesai!';
    }
  }, 1000);
}

/** Menghentikan (pause) timer tanpa mereset waktu. */
function stopTimer() {
  if (!timerRunning) return;
  clearInterval(timerInterval);
  timerRunning = false;
  elTimerDisplay.classList.remove('running');
}

/** Mereset timer ke 25:00 dan menghentikannya. */
function resetTimer() {
  stopTimer();
  timerRemaining = TIMER_TOTAL_SECONDS;
  renderTimer();
}

elTimerStart.addEventListener('click', startTimer);
elTimerStop.addEventListener('click', stopTimer);
elTimerReset.addEventListener('click', resetTimer);

// Render awal
renderTimer();

/* ============================================================
   BAGIAN 6 — TO-DO LIST
   Setiap task disimpan sebagai objek:
   { id: string, text: string, done: boolean }
   ============================================================ */

const elTodoInput      = document.getElementById('todoInput');
const elTodoAdd        = document.getElementById('todoAdd');
const elTodoList       = document.getElementById('todoList');
const elDuplicateMsg   = document.getElementById('duplicateMsg');

/** Memuat array tasks dari Local Storage. */
function loadTodos() {
  return lsGet(LS_KEY.TODOS, []);
}

/** Menyimpan array tasks ke Local Storage dan me-render ulang daftar. */
function saveTodos(todos) {
  lsSet(LS_KEY.TODOS, todos);
  renderTodos(todos);
}

/**
 * Menampilkan atau menyembunyikan pesan duplikat.
 * @param {boolean} show
 */
function toggleDuplicateMsg(show) {
  elDuplicateMsg.classList.toggle('hidden', !show);
}

/**
 * Membuat elemen <li> untuk satu task.
 * @param {{ id: string, text: string, done: boolean }} task
 * @returns {HTMLLIElement}
 */
function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = `todo__item${task.done ? ' done' : ''}`;
  li.dataset.id = task.id;

  // --- Checkbox ---
  const checkbox = document.createElement('input');
  checkbox.type      = 'checkbox';
  checkbox.className = 'todo__checkbox';
  checkbox.checked   = task.done;
  checkbox.setAttribute('aria-label', `Tandai selesai: ${task.text}`);

  checkbox.addEventListener('change', () => toggleDone(task.id));

  // --- Teks task ---
  const span = document.createElement('span');
  span.className   = 'todo__text';
  span.textContent = task.text;

  // --- Tombol aksi ---
  const actions = document.createElement('div');
  actions.className = 'todo__actions';

  const editBtn = document.createElement('button');
  editBtn.className   = 'btn btn--ghost btn--sm';
  editBtn.textContent = '✏️';
  editBtn.setAttribute('aria-label', `Edit: ${task.text}`);
  editBtn.addEventListener('click', () => startEditTask(task.id, li, span));

  const deleteBtn = document.createElement('button');
  deleteBtn.className   = 'btn btn--danger';
  deleteBtn.textContent = '🗑️';
  deleteBtn.setAttribute('aria-label', `Hapus: ${task.text}`);
  deleteBtn.addEventListener('click', () => deleteTask(task.id));

  actions.append(editBtn, deleteBtn);
  li.append(checkbox, span, actions);
  return li;
}

/**
 * Me-render semua tasks ke DOM.
 * @param {{ id: string, text: string, done: boolean }[]} todos
 */
function renderTodos(todos) {
  elTodoList.innerHTML = '';
  if (todos.length === 0) {
    const empty = document.createElement('li');
    empty.style.cssText = 'text-align:center;color:var(--color-text-muted);padding:.75rem;font-size:.85rem;';
    empty.textContent = 'Belum ada task. Tambahkan satu! 🎯';
    elTodoList.appendChild(empty);
    return;
  }
  todos.forEach((task) => elTodoList.appendChild(createTaskElement(task)));
}

/**
 * Menambah task baru ke daftar.
 * Challenge ③: mencegah duplikat (case-insensitive).
 */
function addTask() {
  const text = elTodoInput.value.trim();
  if (!text) return;

  const todos = loadTodos();

  // Challenge ③ — Cek duplikat
  const isDuplicate = todos.some(
    (t) => t.text.toLowerCase() === text.toLowerCase()
  );

  if (isDuplicate) {
    toggleDuplicateMsg(true);
    elTodoInput.select(); // sorot teks agar mudah diedit
    // Sembunyikan pesan setelah 3 detik
    setTimeout(() => toggleDuplicateMsg(false), 3000);
    return;
  }

  toggleDuplicateMsg(false);

  const newTask = { id: uid(), text, done: false };
  todos.push(newTask);
  saveTodos(todos);
  elTodoInput.value = '';
  elTodoInput.focus();
}

/**
 * Mengganti status done/undone sebuah task.
 * @param {string} id
 */
function toggleDone(id) {
  const todos = loadTodos().map((t) =>
    t.id === id ? { ...t, done: !t.done } : t
  );
  saveTodos(todos);
}

/**
 * Menghapus task berdasarkan ID.
 * @param {string} id
 */
function deleteTask(id) {
  const todos = loadTodos().filter((t) => t.id !== id);
  saveTodos(todos);
}

/**
 * Mengaktifkan mode edit inline pada task.
 * Mengganti <span> teks dengan <input> dan mengganti tombol Edit → Simpan.
 * @param {string} id
 * @param {HTMLLIElement} li
 * @param {HTMLSpanElement} span
 */
function startEditTask(id, li, span) {
  const currentText = span.textContent;

  const editInput = document.createElement('input');
  editInput.type      = 'text';
  editInput.className = 'todo__edit-input';
  editInput.value     = currentText;
  editInput.maxLength = 120;

  // Ganti span dengan input
  li.replaceChild(editInput, span);
  editInput.focus();
  editInput.select();

  // Ganti tombol Edit dengan tombol Simpan
  const saveBtn    = li.querySelector('.btn--ghost');
  const origLabel  = saveBtn.textContent;
  saveBtn.textContent = '💾';
  saveBtn.setAttribute('aria-label', 'Simpan perubahan');

  /** Menyimpan perubahan edit. */
  function commitEdit() {
    const newText = editInput.value.trim();
    if (!newText) {
      // Batalkan jika kosong, kembalikan span
      li.replaceChild(span, editInput);
      saveBtn.textContent = origLabel;
      return;
    }

    const todos = loadTodos();

    // Cek duplikat untuk edit (abaikan task yang sama dengan ID ini)
    const isDuplicate = todos.some(
      (t) => t.id !== id && t.text.toLowerCase() === newText.toLowerCase()
    );

    if (isDuplicate) {
      editInput.style.borderColor = 'var(--color-danger)';
      editInput.title = 'Task dengan nama ini sudah ada!';
      return;
    }

    const updated = todos.map((t) =>
      t.id === id ? { ...t, text: newText } : t
    );
    saveTodos(updated);
  }

  saveBtn.addEventListener('click', commitEdit, { once: true });
  editInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter')  commitEdit();
    if (e.key === 'Escape') {
      li.replaceChild(span, editInput);
      saveBtn.textContent = origLabel;
    }
  });
}

// Event: tambah task via tombol atau Enter
elTodoAdd.addEventListener('click', addTask);
elTodoInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
});

// Muat tasks dari Local Storage saat halaman dibuka
renderTodos(loadTodos());

/* ============================================================
   BAGIAN 7 — QUICK LINKS
   Setiap link disimpan sebagai objek:
   { id: string, name: string, url: string }
   ============================================================ */

const elLinkName = document.getElementById('linkName');
const elLinkUrl  = document.getElementById('linkUrl');
const elLinkAdd  = document.getElementById('linkAdd');
const elLinksGrid = document.getElementById('linksGrid');

/** Memuat array links dari Local Storage. */
function loadLinks() {
  return lsGet(LS_KEY.LINKS, []);
}

/** Menyimpan array links ke Local Storage dan me-render ulang grid. */
function saveLinks(links) {
  lsSet(LS_KEY.LINKS, links);
  renderLinks(links);
}

/**
 * Memastikan URL memiliki protokol (default https://).
 * @param {string} url
 * @returns {string}
 */
function normalizeUrl(url) {
  if (!/^https?:\/\//i.test(url)) return `https://${url}`;
  return url;
}

/**
 * Membuat elemen chip untuk satu link.
 * @param {{ id: string, name: string, url: string }} link
 * @returns {HTMLDivElement}
 */
function createLinkChip(link) {
  const chip = document.createElement('div');
  chip.className = 'link__chip';
  chip.dataset.id = link.id;

  const anchor = document.createElement('a');
  anchor.href        = link.url;
  anchor.target      = '_blank';
  anchor.rel         = 'noopener noreferrer';
  anchor.textContent = link.name;
  anchor.setAttribute('aria-label', `Buka ${link.name} di tab baru`);

  const deleteBtn = document.createElement('button');
  deleteBtn.className   = 'link__chip-delete';
  deleteBtn.textContent = '×';
  deleteBtn.setAttribute('aria-label', `Hapus link ${link.name}`);
  deleteBtn.addEventListener('click', (e) => {
    e.stopPropagation(); // agar tidak meneruskan klik ke anchor
    deleteLink(link.id);
  });

  chip.append(anchor, deleteBtn);
  return chip;
}

/**
 * Me-render semua links ke DOM.
 * @param {{ id: string, name: string, url: string }[]} links
 */
function renderLinks(links) {
  elLinksGrid.innerHTML = '';
  if (links.length === 0) {
    elLinksGrid.innerHTML =
      '<p style="color:var(--color-text-muted);font-size:.85rem;">Belum ada quick link. Tambahkan satu! 🔗</p>';
    return;
  }
  links.forEach((link) => elLinksGrid.appendChild(createLinkChip(link)));
}

/**
 * Menambah link baru ke grid.
 * Validasi: nama & URL tidak boleh kosong.
 */
function addLink() {
  const name = elLinkName.value.trim();
  const raw  = elLinkUrl.value.trim();

  if (!name || !raw) {
    // Highlight field yang kosong
    if (!name) elLinkName.style.borderColor = 'var(--color-danger)';
    if (!raw)  elLinkUrl.style.borderColor  = 'var(--color-danger)';
    setTimeout(() => {
      elLinkName.style.borderColor = '';
      elLinkUrl.style.borderColor  = '';
    }, 1500);
    return;
  }

  const url   = normalizeUrl(raw);
  const links = loadLinks();
  links.push({ id: uid(), name, url });
  saveLinks(links);

  elLinkName.value = '';
  elLinkUrl.value  = '';
  elLinkName.focus();
}

/**
 * Menghapus link berdasarkan ID.
 * @param {string} id
 */
function deleteLink(id) {
  const links = loadLinks().filter((l) => l.id !== id);
  saveLinks(links);
}

// Event: tambah link via tombol atau Enter di field URL
elLinkAdd.addEventListener('click', addLink);
elLinkUrl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addLink();
});

// Muat links dari Local Storage saat halaman dibuka
renderLinks(loadLinks());

/* ============================================================
   app.js — END
   ============================================================ */
