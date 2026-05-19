/* ==========================================================================
   AESTHETIX TODO: APPLICATION SCRIPT LOGIC
   ========================================================================== */

// --- Application State ---
let state = {
  tasks: [],
  theme: 'cyberpunk',
  filters: {
    search: '',
    status: 'all',
    category: 'all',
    sortBy: 'created-desc'
  },
  activeModalTaskId: null
};

// --- DOM References ---
const DOM = {
  body: document.body,
  todoForm: document.getElementById('todo-form'),
  todoTitle: document.getElementById('todo-title'),
  todoDesc: document.getElementById('todo-desc'),
  todoCategory: document.getElementById('todo-category'),
  todoPriority: document.getElementById('todo-priority'),
  todoDue: document.getElementById('todo-due'),
  
  searchInput: document.getElementById('search-input'),
  filterTabs: document.querySelectorAll('.filter-tab'),
  filterCategory: document.getElementById('filter-category'),
  sortSelect: document.getElementById('sort-select'),
  
  todoList: document.getElementById('todo-list'),
  emptyState: document.getElementById('empty-state'),
  
  // Stats
  statsTotal: document.getElementById('stats-total'),
  statsCompleted: document.getElementById('stats-completed'),
  statsPending: document.getElementById('stats-pending'),
  statsOverdue: document.getElementById('stats-overdue'),
  ringIndicator: document.querySelector('.ring-indicator'),
  percentText: document.querySelector('.stat-percent-text'),
  
  // Modal
  detailModal: document.getElementById('detail-modal'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalBadge: document.getElementById('modal-badge'),
  modalTaskTitle: document.getElementById('modal-task-title'),
  modalTaskDesc: document.getElementById('modal-task-desc'),
  modalDescEdit: document.getElementById('modal-desc-edit'),
  subtasksCountBadge: document.getElementById('subtasks-count-badge'),
  subtaskProgressFill: document.getElementById('subtask-progress-fill'),
  modalSubtasksList: document.getElementById('modal-subtasks-list'),
  addSubtaskForm: document.getElementById('add-subtask-form'),
  subtaskInput: document.getElementById('subtask-input'),
  modalPriority: document.getElementById('modal-priority'),
  modalDueVal: document.getElementById('modal-due-val'),
  modalEditToggleBtn: document.getElementById('modal-edit-toggle-btn'),
  modalDeleteBtn: document.getElementById('modal-delete-btn'),
  modalSaveBtn: document.getElementById('modal-save-btn'),
  
  // Theme selection
  themeButtons: document.querySelectorAll('.theme-btn')
};

// --- Procedural Audio Synth (Web Audio API) ---
// Generates premium interface feedback sounds dynamically without external files
const playSound = (type) => {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const activeTheme = state.theme;
    
    if (type === 'complete') {
      // Upbeat double beep
      osc.type = activeTheme === 'terminal' ? 'square' : 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } 
    else if (type === 'add') {
      // Snappy energetic blip
      osc.type = activeTheme === 'brutalist' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(330, ctx.currentTime); // E4
      osc.frequency.exponentialRampToValueAtTime(554, ctx.currentTime + 0.12); // C#5
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } 
    else if (type === 'delete') {
      // Bass drop slide down
      osc.type = activeTheme === 'cyberpunk' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(220, ctx.currentTime); // A3
      osc.frequency.exponentialRampToValueAtTime(82.4, ctx.currentTime + 0.22); // E2
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    } 
    else if (type === 'theme') {
      // Cool aesthetic sweep
      osc.type = activeTheme === 'terminal' ? 'square' : 'sine';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    }
  } catch (error) {
    // Ignore audio context autoplay blocking
  }
};

// --- Local Storage Helpers ---
const loadState = () => {
  const savedTasks = localStorage.getItem('aesthetix_tasks');
  const savedTheme = localStorage.getItem('aesthetix_theme');
  
  if (savedTasks) {
    state.tasks = JSON.parse(savedTasks);
  } else {
    // Default demo tasks
    state.tasks = [
      {
        id: 'demo-1',
        title: 'Review System Aesthetics',
        desc: 'Explore the 5 distinct visual styles in the header. Test the UI on different screen sizes to check full responsive compliance.',
        category: 'Personal',
        priority: 'high',
        due: new Date(Date.now() + 86400000).toISOString().slice(0, 16), // Tomorrow
        completed: false,
        created: Date.now() - 3600000,
        subtasks: [
          { id: 'sub-1-1', title: 'Check Cyberpunk Neon theme', completed: true },
          { id: 'sub-1-2', title: 'Toggle Minimal Nordic theme', completed: false },
          { id: 'sub-1-3', title: 'Test Neumorphic buttons', completed: false }
        ]
      },
      {
        id: 'demo-2',
        title: 'Design neo-brutalism elements',
        desc: 'Add thick black shadows and bold outlines for pop art styling.',
        category: 'Ideas',
        priority: 'medium',
        due: new Date(Date.now() - 3600000).toISOString().slice(0, 16), // Overdue (1 hour ago)
        completed: false,
        created: Date.now() - 7200000,
        subtasks: []
      },
      {
        id: 'demo-3',
        title: 'Draft deployment notes',
        desc: 'Document the project folder structure in the walkthrough.',
        category: 'Work',
        priority: 'low',
        due: '',
        completed: true,
        created: Date.now() - 10800000,
        subtasks: []
      }
    ];
  }
  
  if (savedTheme) {
    state.theme = savedTheme;
  }
};

const saveState = () => {
  localStorage.setItem('aesthetix_tasks', JSON.stringify(state.tasks));
  localStorage.setItem('aesthetix_theme', state.theme);
};

// --- Math & Metric Calculators ---
const calculateStats = () => {
  const total = state.tasks.length;
  const completed = state.tasks.filter(t => t.completed).length;
  const pending = total - completed;
  
  const now = new Date();
  const overdue = state.tasks.filter(t => {
    if (t.completed || !t.due) return false;
    return new Date(t.due) < now;
  }).length;
  
  // Render stats numeric values
  DOM.statsTotal.textContent = total;
  DOM.statsCompleted.textContent = completed;
  DOM.statsPending.textContent = pending;
  DOM.statsOverdue.textContent = overdue;
  
  if (overdue > 0) {
    DOM.statsOverdue.parentElement.classList.add('overdue');
  } else {
    DOM.statsOverdue.parentElement.classList.remove('overdue');
  }
  
  // Calculate percentage & update SVG Ring
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  DOM.percentText.textContent = `${percentage}%`;
  
  // Circumference of circular path (r=34): 2 * PI * r = 213.628
  const circumference = 213.6;
  const offset = circumference - (percentage / 100) * circumference;
  DOM.ringIndicator.style.strokeDashoffset = offset;
};

// --- Theme Switcher Core ---
const setTheme = (themeId) => {
  state.theme = themeId;
  DOM.body.setAttribute('data-theme', themeId);
  
  DOM.themeButtons.forEach(btn => {
    if (btn.getAttribute('data-theme-id') === themeId) {
      btn.classList.add('active');
      btn.setAttribute('aria-checked', 'true');
    } else {
      btn.classList.remove('active');
      btn.setAttribute('aria-checked', 'false');
    }
  });
  
  saveState();
  updateFavicon(themeId);
  playSound('theme');
  renderTasks(); // Re-render in case visual structures differ by theme
};

// --- Formatting Helpers ---
const formatDueDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  
  const options = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
  const formatted = date.toLocaleDateString(undefined, options);
  
  return formatted;
};

const isOverdue = (task) => {
  if (task.completed || !task.due) return false;
  return new Date(task.due) < new Date();
};

// --- CRUD Task Operations ---
const addTask = (title, desc, category, priority, due) => {
  const newTask = {
    id: 'task_' + Date.now() + Math.random().toString(36).substr(2, 5),
    title: title.trim(),
    desc: desc.trim(),
    category,
    priority,
    due,
    completed: false,
    created: Date.now(),
    subtasks: []
  };
  
  state.tasks.push(newTask);
  saveState();
  calculateStats();
  renderTasks();
  playSound('add');
};

const toggleTaskComplete = (id) => {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveState();
    calculateStats();
    renderTasks();
    if (task.completed) {
      playSound('complete');
    } else {
      playSound('add');
    }
  }
};

const deleteTask = (id) => {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveState();
  calculateStats();
  renderTasks();
  playSound('delete');
  
  if (state.activeModalTaskId === id) {
    closeModal();
  }
};

// --- Subtask Management ---
const addSubtask = (taskId, title) => {
  const task = state.tasks.find(t => t.id === taskId);
  if (task) {
    const newSub = {
      id: 'sub_' + Date.now() + Math.random().toString(36).substr(2, 4),
      title: title.trim(),
      completed: false
    };
    task.subtasks.push(newSub);
    saveState();
    renderTasks();
    updateModalContent(task);
    calculateStats();
    playSound('add');
  }
};

const toggleSubtaskComplete = (taskId, subtaskId) => {
  const task = state.tasks.find(t => t.id === taskId);
  if (task) {
    const sub = task.subtasks.find(s => s.id === subtaskId);
    if (sub) {
      sub.completed = !sub.completed;
      saveState();
      renderTasks();
      updateModalContent(task);
      calculateStats();
      if (sub.completed) playSound('complete');
    }
  }
};

const deleteSubtask = (taskId, subtaskId) => {
  const task = state.tasks.find(t => t.id === taskId);
  if (task) {
    task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
    saveState();
    renderTasks();
    updateModalContent(task);
    calculateStats();
    playSound('delete');
  }
};

// --- Modal Controller ---
const openModal = (taskId) => {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task) return;
  
  state.activeModalTaskId = taskId;
  updateModalContent(task);
  
  DOM.detailModal.classList.remove('hidden');
  DOM.detailModal.setAttribute('aria-hidden', 'false');
  
  // Reset Description edit UI
  DOM.modalTaskDesc.classList.remove('hidden');
  DOM.modalDescEdit.classList.add('hidden');
  DOM.modalEditToggleBtn.textContent = 'Edit Notes';
};

const closeModal = () => {
  DOM.detailModal.classList.add('hidden');
  DOM.detailModal.setAttribute('aria-hidden', 'true');
  state.activeModalTaskId = null;
};

const updateModalContent = (task) => {
  DOM.modalBadge.textContent = task.category.toUpperCase();
  DOM.modalTaskTitle.textContent = task.title;
  DOM.modalTaskDesc.textContent = task.desc || 'No description provided.';
  DOM.modalDescEdit.value = task.desc;
  DOM.modalPriority.textContent = task.priority.toUpperCase();
  
  // Reset priority styling
  DOM.modalPriority.className = 'meta-val priority-badge badge';
  DOM.modalPriority.classList.add(task.priority === 'high' ? 'priority-high' : task.priority === 'medium' ? 'priority-medium' : 'priority-low');
  
  DOM.modalDueVal.textContent = task.due ? formatDueDate(task.due) : 'No due date';
  if (isOverdue(task)) {
    DOM.modalDueVal.classList.add('todo-due-date', 'overdue-warning');
  } else {
    DOM.modalDueVal.className = 'meta-val';
  }
  
  // Render Subtasks checklist
  const total = task.subtasks.length;
  const completed = task.subtasks.filter(s => s.completed).length;
  DOM.subtasksCountBadge.textContent = `${completed}/${total}`;
  
  const percentage = total > 0 ? (completed / total) * 100 : 0;
  DOM.subtaskProgressFill.style.width = `${percentage}%`;
  
  DOM.modalSubtasksList.innerHTML = '';
  
  if (total === 0) {
    const emptySub = document.createElement('div');
    emptySub.className = 'empty-subtasks-message';
    emptySub.style.fontSize = '0.75rem';
    emptySub.style.color = 'var(--text-muted)';
    emptySub.style.padding = '8px 0';
    emptySub.textContent = 'No subtasks found. Create some below.';
    DOM.modalSubtasksList.appendChild(emptySub);
  } else {
    task.subtasks.forEach(sub => {
      const item = document.createElement('div');
      item.className = `modal-subtask-item ${sub.completed ? 'completed' : ''}`;
      item.innerHTML = `
        <div class="subtask-item-left">
          <label class="todo-checkbox-wrapper">
            <input type="checkbox" ${sub.completed ? 'checked' : ''} data-sub-id="${sub.id}">
            <span class="checkbox-custom">
              <svg class="check-icon" viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </span>
          </label>
          <span class="subtask-title">${escapeHTML(sub.title)}</span>
        </div>
        <button class="subtask-delete-btn" data-sub-id="${sub.id}" aria-label="Delete subtask">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
            <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
          </svg>
        </button>
      `;
      
      // Wire up subtask checkbox interaction
      item.querySelector('input').addEventListener('change', () => {
        toggleSubtaskComplete(task.id, sub.id);
      });
      
      // Wire up subtask delete
      item.querySelector('.subtask-delete-btn').addEventListener('click', () => {
        deleteSubtask(task.id, sub.id);
      });
      
      DOM.modalSubtasksList.appendChild(item);
    });
  }
};

// HTML Escaper to prevent XSS injection
const escapeHTML = (str) => {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
};

// --- Task Filter & Rendering Engine ---
const renderTasks = () => {
  const listContainer = DOM.todoList;
  listContainer.innerHTML = '';
  
  // 1. Apply Filtering
  let filteredTasks = state.tasks.filter(task => {
    // Search query match
    const searchLower = state.filters.search.toLowerCase();
    const matchesSearch = task.title.toLowerCase().includes(searchLower) || 
                          task.desc.toLowerCase().includes(searchLower);
    
    // Status filter match
    let matchesStatus = true;
    if (state.filters.status === 'active') matchesStatus = !task.completed;
    if (state.filters.status === 'completed') matchesStatus = task.completed;
    
    // Category filter match
    let matchesCategory = true;
    if (state.filters.category !== 'all') matchesCategory = task.category === state.filters.category;
    
    return matchesSearch && matchesStatus && matchesCategory;
  });
  
  // 2. Apply Sorting
  filteredTasks.sort((a, b) => {
    switch (state.filters.sortBy) {
      case 'created-asc':
        return a.created - b.created;
      case 'created-desc':
        return b.created - a.created;
      case 'due-asc':
        if (!a.due) return 1;
        if (!b.due) return -1;
        return new Date(a.due) - new Date(b.due);
      case 'priority-desc':
        const getPriorityWeight = (p) => p === 'high' ? 3 : p === 'medium' ? 2 : 1;
        return getPriorityWeight(b.priority) - getPriorityWeight(a.priority);
      case 'alphabetical-asc':
        return a.title.localeCompare(b.title);
      default:
        return b.created - a.created;
    }
  });
  
  // 3. Handle Empty State
  if (filteredTasks.length === 0) {
    DOM.emptyState.classList.remove('hidden');
    DOM.todoList.classList.add('hidden');
  } else {
    DOM.emptyState.classList.add('hidden');
    DOM.todoList.classList.remove('hidden');
    
    // 4. Generate Task Elements
    filteredTasks.forEach(task => {
      const card = document.createElement('div');
      card.className = `todo-item ${task.completed ? 'completed' : ''}`;
      card.setAttribute('data-id', task.id);
      
      const isTaskOverdue = isOverdue(task);
      const formattedDue = task.due ? formatDueDate(task.due) : '';
      
      // Calculate subtask ratio
      const subLength = task.subtasks.length;
      const subComp = task.subtasks.filter(s => s.completed).length;
      const hasSubtasks = subLength > 0;
      
      card.innerHTML = `
        <div class="todo-item-top">
          <!-- Checkbox -->
          <label class="todo-checkbox-wrapper">
            <input type="checkbox" ${task.completed ? 'checked' : ''} class="task-checkbox-input">
            <span class="checkbox-custom">
              <svg class="check-icon" viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </span>
          </label>
          
          <!-- Content -->
          <div class="todo-content">
            <div class="todo-title-row">
              <h3 class="todo-title">${escapeHTML(task.title)}</h3>
            </div>
            ${task.desc ? `<p class="todo-desc">${escapeHTML(task.desc)}</p>` : ''}
          </div>
        </div>
        
        <!-- Bottom Metadata Row -->
        <div class="todo-item-bottom">
          <div class="todo-meta-tags">
            <span class="badge badge-category">${task.category}</span>
            <span class="badge badge-priority priority-${task.priority}">${task.priority}</span>
            
            ${hasSubtasks ? `
              <span class="badge badge-subtasks">
                <svg viewBox="0 0 24 24" width="10" height="10" fill="currentColor">
                  <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2zm0-4H7V7h10v2zm0 8H7v-2h10v2z"/>
                </svg>
                ${subComp}/${subLength}
              </span>
            ` : ''}

            ${formattedDue ? `
              <div class="todo-due-date ${isTaskOverdue ? 'overdue-warning' : ''}">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>${isTaskOverdue ? 'OVERDUE: ' : ''}${formattedDue}</span>
              </div>
            ` : ''}
          </div>
          
          <!-- Action Buttons -->
          <div class="todo-actions">
            <button class="action-btn edit-btn" aria-label="Open subtasks & editing details">
              <svg viewBox="0 0 24 24" width="16" height="16">
                <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
              </svg>
            </button>
            <button class="action-btn delete-btn" aria-label="Delete task">
              <svg viewBox="0 0 24 24" width="16" height="16">
                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
              </svg>
            </button>
          </div>
        </div>
      `;
      
      // Wire up main task complete checkbox click
      card.querySelector('.task-checkbox-input').addEventListener('change', () => {
        toggleTaskComplete(task.id);
      });
      
      // Wire up edit/subtask detail modal trigger
      card.querySelector('.edit-btn').addEventListener('click', () => {
        openModal(task.id);
      });
      
      // Wire up task delete click
      card.querySelector('.delete-btn').addEventListener('click', () => {
        deleteTask(task.id);
      });
      
      listContainer.appendChild(card);
    });
  }
};

// --- Initialization & Event Binding ---
const registerEventListeners = () => {
  
  // 1. Task creator form submission
  DOM.todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = DOM.todoTitle.value;
    const desc = DOM.todoDesc.value;
    const category = DOM.todoCategory.value;
    const priority = DOM.todoPriority.value;
    const due = DOM.todoDue.value;
    
    addTask(title, desc, category, priority, due);
    
    DOM.todoForm.reset();
  });
  
  // Sync custom selects and clear custom date text on form reset
  DOM.todoForm.addEventListener('reset', () => {
    const trigger = document.getElementById('todo-due-display');
    if (trigger) trigger.value = '';
    setTimeout(() => {
      const selects = DOM.todoForm.querySelectorAll('select.form-select');
      selects.forEach(select => {
        select.dispatchEvent(new Event('change'));
      });
    }, 0);
  });
  
  // 2. Search filtering
  DOM.searchInput.addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    renderTasks();
  });
  
  // 3. Status tab filtering
  DOM.filterTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      DOM.filterTabs.forEach(t => {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      
      state.filters.status = tab.getAttribute('data-filter');
      renderTasks();
    });
  });
  
  // 4. Category filtering dropdown
  DOM.filterCategory.addEventListener('change', (e) => {
    state.filters.category = e.target.value;
    renderTasks();
  });
  
  // 5. Sorting dropdown
  DOM.sortSelect.addEventListener('change', (e) => {
    state.filters.sortBy = e.target.value;
    renderTasks();
  });
  
  // 6. Theme buttons switching
  DOM.themeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedTheme = btn.getAttribute('data-theme-id');
      setTheme(selectedTheme);
    });
  });
  
  // 7. Modal Closing
  DOM.modalCloseBtn.addEventListener('click', closeModal);
  DOM.modalSaveBtn.addEventListener('click', closeModal);
  DOM.detailModal.addEventListener('click', (e) => {
    if (e.target === DOM.detailModal) closeModal();
  });
  
  // Close modal with Escape key
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !DOM.detailModal.classList.contains('hidden')) {
      closeModal();
    }
  });
  
  // 8. Description editing within modal
  DOM.modalEditToggleBtn.addEventListener('click', () => {
    const task = state.tasks.find(t => t.id === state.activeModalTaskId);
    if (!task) return;
    
    const isEditing = DOM.modalTaskDesc.classList.contains('hidden');
    
    if (isEditing) {
      // Save changes
      task.desc = DOM.modalDescEdit.value.trim();
      saveState();
      renderTasks();
      
      DOM.modalTaskDesc.textContent = task.desc || 'No description provided.';
      DOM.modalTaskDesc.classList.remove('hidden');
      DOM.modalDescEdit.classList.add('hidden');
      DOM.modalEditToggleBtn.textContent = 'Edit Notes';
      playSound('add');
    } else {
      // Transition to editing mode
      DOM.modalTaskDesc.classList.add('hidden');
      DOM.modalDescEdit.classList.remove('hidden');
      DOM.modalDescEdit.focus();
      DOM.modalEditToggleBtn.textContent = 'Save Notes';
    }
  });
  
  // 9. Delete task from modal
  DOM.modalDeleteBtn.addEventListener('click', () => {
    if (state.activeModalTaskId) {
      deleteTask(state.activeModalTaskId);
    }
  });
  
  // 10. Add Subtask checklist item
  DOM.addSubtaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.activeModalTaskId && DOM.subtaskInput.value.trim()) {
      addSubtask(state.activeModalTaskId, DOM.subtaskInput.value);
      DOM.subtaskInput.value = '';
    }
  });
};

// --- Date Picker State ---
let datePickerState = {
  currentDate: new Date(),
  selectedDate: null
};

// --- Custom Dynamic Asset Utilities ---
const updateFavicon = (themeId) => {
  let color = '#00f0ff';
  let svgContent = '';
  
  if (themeId === 'cyberpunk') {
    color = '#00f0ff';
    svgContent = `<rect x="2" y="2" width="20" height="20" rx="4" fill="none" stroke="${color}" stroke-width="2"/><path d="M7 12l3 3 7-7" stroke="${color}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  } else if (themeId === 'nordic') {
    color = '#2b3a4a';
    svgContent = `<circle cx="12" cy="12" r="10" fill="none" stroke="${color}" stroke-width="2"/><path d="M8 12l3 3 5-5" stroke="${color}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  } else if (themeId === 'terminal') {
    color = '#33ff66';
    svgContent = `<rect x="2" y="2" width="20" height="20" fill="none" stroke="${color}" stroke-width="2"/><path d="M6 6l12 12M18 6l-12 12" stroke="${color}" stroke-width="2"/>`;
  } else if (themeId === 'neumorphic') {
    color = '#4d7cfe';
    svgContent = `<rect x="2" y="2" width="20" height="20" rx="6" fill="#eef2f7" stroke="rgba(255,255,255,0.8)" stroke-width="1"/><path d="M8 12l3 3 5-5" stroke="${color}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  } else if (themeId === 'brutalist') {
    color = '#ff007a';
    svgContent = `<rect x="2" y="2" width="19" height="19" fill="#fff" stroke="#000" stroke-width="3"/><path d="M6 11l3 3 7-7" stroke="#000" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }

  const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${svgContent}</svg>`;
  let link = document.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    document.head.appendChild(link);
  }
  link.href = `data:image/svg+xml;utf8,${encodeURIComponent(faviconSvg)}`;
};

// --- Custom Select Wrapper Generator ---
const initCustomSelects = () => {
  const selects = document.querySelectorAll('select.form-select, select.filter-dropdown');
  
  selects.forEach(select => {
    if (select.nextElementSibling && select.nextElementSibling.classList.contains('custom-select-container')) {
      return;
    }
    
    select.style.display = 'none';
    
    const container = document.createElement('div');
    container.className = 'custom-select-container';
    if (select.classList.contains('filter-dropdown')) {
      container.classList.add('filter-dropdown-container');
      container.style.display = 'inline-block';
    }
    
    const trigger = document.createElement('div');
    trigger.className = 'custom-select-trigger';
    trigger.setAttribute('tabindex', '0');
    
    const triggerSpan = document.createElement('span');
    const selectedOption = select.options[select.selectedIndex];
    triggerSpan.textContent = selectedOption ? selectedOption.textContent : '';
    trigger.appendChild(triggerSpan);
    
    const optionsPanel = document.createElement('div');
    optionsPanel.className = 'custom-select-options';
    
    Array.from(select.options).forEach(opt => {
      const customOpt = document.createElement('div');
      customOpt.className = 'custom-select-option';
      if (opt.value === select.value) {
        customOpt.classList.add('selected');
      }
      customOpt.setAttribute('data-value', opt.value);
      customOpt.textContent = opt.textContent;
      
      customOpt.addEventListener('click', (e) => {
        e.stopPropagation();
        select.value = opt.value;
        select.dispatchEvent(new Event('change'));
        container.classList.remove('open');
      });
      
      optionsPanel.appendChild(customOpt);
    });
    
    container.appendChild(trigger);
    container.appendChild(optionsPanel);
    
    select.parentNode.insertBefore(container, select.nextSibling);
    
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = container.classList.contains('open');
      document.querySelectorAll('.custom-select-container').forEach(c => c.classList.remove('open'));
      const datepicker = document.getElementById('custom-datepicker');
      if (datepicker) datepicker.classList.add('hidden');
      
      if (!isOpen) {
        container.classList.add('open');
      }
    });
    
    select.addEventListener('change', () => {
      const currentSelected = select.options[select.selectedIndex];
      if (currentSelected) {
        triggerSpan.textContent = currentSelected.textContent;
        optionsPanel.querySelectorAll('.custom-select-option').forEach(co => {
          if (co.getAttribute('data-value') === select.value) {
            co.classList.add('selected');
          } else {
            co.classList.remove('selected');
          }
        });
      }
    });
    
    trigger.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        trigger.click();
      }
      if (e.key === 'Escape') {
        container.classList.remove('open');
      }
      if (container.classList.contains('open')) {
        const opts = Array.from(optionsPanel.querySelectorAll('.custom-select-option'));
        const activeIdx = opts.findIndex(o => o.classList.contains('selected'));
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const nextIdx = (activeIdx + 1) % opts.length;
          opts[nextIdx].click();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prevIdx = (activeIdx - 1 + opts.length) % opts.length;
          opts[prevIdx].click();
        }
      }
    });
  });
  
  document.addEventListener('click', () => {
    document.querySelectorAll('.custom-select-container').forEach(c => c.classList.remove('open'));
  });
};

// --- Custom Calendar Datepicker Controller ---
const renderCalendarDays = () => {
  const daysGrid = document.getElementById('datepicker-days-grid');
  const monthYearSpan = document.getElementById('current-month-year');
  if (!daysGrid || !monthYearSpan) return;
  
  daysGrid.innerHTML = '';
  
  const year = datePickerState.currentDate.getFullYear();
  const month = datePickerState.currentDate.getMonth();
  
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  monthYearSpan.textContent = `${monthNames[month]} ${year}`;
  
  const firstDayIndex = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'datepicker-day empty';
    daysGrid.appendChild(emptyCell);
  }
  
  const today = new Date();
  for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
    const dayCell = document.createElement('div');
    dayCell.className = 'datepicker-day';
    dayCell.textContent = dayNum;
    
    if (datePickerState.selectedDate && 
        datePickerState.selectedDate.getDate() === dayNum &&
        datePickerState.selectedDate.getMonth() === month &&
        datePickerState.selectedDate.getFullYear() === year) {
      dayCell.classList.add('selected');
    }
    
    if (today.getDate() === dayNum &&
        today.getMonth() === month &&
        today.getFullYear() === year) {
      dayCell.classList.add('today');
    }
    
    dayCell.addEventListener('click', () => {
      datePickerState.selectedDate = new Date(year, month, dayNum);
      renderCalendarDays();
    });
    
    daysGrid.appendChild(dayCell);
  }
};

const initDatePicker = () => {
  const trigger = document.getElementById('todo-due-display');
  const popover = document.getElementById('custom-datepicker');
  const hiddenInput = document.getElementById('todo-due');
  if (!trigger || !popover || !hiddenInput) return;
  
  const prevBtn = document.getElementById('prev-month');
  const nextBtn = document.getElementById('next-month');
  const hourInput = document.getElementById('time-hour');
  const minuteInput = document.getElementById('time-minute');
  const ampmBtn = document.getElementById('time-ampm');
  const clearBtn = document.getElementById('datepicker-clear');
  const applyBtn = document.getElementById('datepicker-apply');
  
  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    document.querySelectorAll('.custom-select-container').forEach(c => c.classList.remove('open'));
    
    const isHidden = popover.classList.contains('hidden');
    if (isHidden) {
      if (hiddenInput.value) {
        const valDate = new Date(hiddenInput.value);
        if (!isNaN(valDate)) {
          datePickerState.selectedDate = valDate;
          datePickerState.currentDate = new Date(valDate.getFullYear(), valDate.getMonth(), 1);
          
          let hours = valDate.getHours();
          const ampm = hours >= 12 ? 'PM' : 'AM';
          hours = hours % 12;
          hours = hours ? hours : 12;
          hourInput.value = hours;
          
          minuteInput.value = valDate.getMinutes().toString().padStart(2, '0');
          ampmBtn.textContent = ampm;
        }
      } else {
        datePickerState.currentDate = new Date();
        const now = new Date();
        let hours = now.getHours();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        hours = hours % 12;
        hours = hours ? hours : 12;
        hourInput.value = hours;
        minuteInput.value = now.getMinutes().toString().padStart(2, '0');
        ampmBtn.textContent = ampm;
      }
      
      renderCalendarDays();
      popover.classList.remove('hidden');
    } else {
      popover.classList.add('hidden');
    }
  });
  
  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    datePickerState.currentDate.setMonth(datePickerState.currentDate.getMonth() - 1);
    renderCalendarDays();
  });
  
  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    datePickerState.currentDate.setMonth(datePickerState.currentDate.getMonth() + 1);
    renderCalendarDays();
  });
  
  popover.addEventListener('click', (e) => {
    e.stopPropagation();
  });
  
  ampmBtn.addEventListener('click', () => {
    ampmBtn.textContent = ampmBtn.textContent === 'AM' ? 'PM' : 'AM';
  });
  
  hourInput.addEventListener('change', () => {
    let hr = parseInt(hourInput.value);
    if (isNaN(hr) || hr < 1) hr = 12;
    if (hr > 12) hr = 12;
    hourInput.value = hr;
  });
  
  minuteInput.addEventListener('change', () => {
    let mn = parseInt(minuteInput.value);
    if (isNaN(mn) || mn < 0) mn = 0;
    if (mn > 59) mn = 59;
    minuteInput.value = mn.toString().padStart(2, '0');
  });
  
  clearBtn.addEventListener('click', () => {
    hiddenInput.value = '';
    trigger.value = '';
    datePickerState.selectedDate = null;
    popover.classList.add('hidden');
  });
  
  applyBtn.addEventListener('click', () => {
    if (!datePickerState.selectedDate) {
      datePickerState.selectedDate = new Date();
    }
    
    let hr = parseInt(hourInput.value) || 12;
    const mn = parseInt(minuteInput.value) || 0;
    const ampm = ampmBtn.textContent;
    
    if (ampm === 'PM' && hr < 12) hr += 12;
    if (ampm === 'AM' && hr === 12) hr = 0;
    
    const finalDate = new Date(
      datePickerState.selectedDate.getFullYear(),
      datePickerState.selectedDate.getMonth(),
      datePickerState.selectedDate.getDate(),
      hr,
      mn
    );
    
    const pad = (n) => n.toString().padStart(2, '0');
    const isoString = `${finalDate.getFullYear()}-${pad(finalDate.getMonth() + 1)}-${pad(finalDate.getDate())}T${pad(finalDate.getHours())}:${pad(finalDate.getMinutes())}`;
    
    hiddenInput.value = isoString;
    trigger.value = formatDueDate(isoString);
    popover.classList.add('hidden');
  });
  
  document.addEventListener('click', () => {
    popover.classList.add('hidden');
  });
};

// --- App Entrypoint ---
const init = () => {
  loadState();
  
  // Apply initial theme
  DOM.body.setAttribute('data-theme', state.theme);
  DOM.themeButtons.forEach(btn => {
    if (btn.getAttribute('data-theme-id') === state.theme) {
      btn.classList.add('active');
      btn.setAttribute('aria-checked', 'true');
    } else {
      btn.classList.remove('active');
      btn.removeAttribute('aria-checked');
    }
  });
  
  updateFavicon(state.theme);
  initCustomSelects();
  initDatePicker();
  
  registerEventListeners();
  calculateStats();
  renderTasks();
  
  // Check and recalculate stats/overdue status every 30 seconds
  setInterval(calculateStats, 30000);
};

// Boot the application
document.addEventListener('DOMContentLoaded', init);
