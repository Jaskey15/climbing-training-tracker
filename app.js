// Constants
const STORAGE_KEY = 'climbingTracker';
const GRIP_TYPE_LABELS = {
    'half-crimp': 'Half Crimp',
    '3-finger-drag': '3-Finger Drag',
    'full-crimp': 'Full Crimp',
    'open-hand': 'Open Hand',
    'pinch': 'Pinch'
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    // Set default date to today
    const dateInput = document.getElementById('date');
    dateInput.valueAsDate = new Date();

    // Setup event listeners
    setupEventListeners();

    // Load and render sessions
    renderSessions();
}

function setupEventListeners() {
    // Form submission
    document.getElementById('hangboard-form').addEventListener('submit', handleFormSubmit);

    // Add set button
    document.getElementById('add-set-btn').addEventListener('click', addSetEntry);

    // Initial remove button listener (for the first set)
    updateRemoveButtons();
}

// Local Storage Functions
function loadData() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        return JSON.parse(data);
    }
    return {
        hangboardSessions: [],
        climbingSessions: [],
        resistanceSessions: []
    };
}

function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// Form Handling
function handleFormSubmit(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const date = formData.get('date');
    const gripType = formData.get('gripType');
    const notes = formData.get('notes');

    // Collect sets data
    const sets = [];
    const setEntries = document.querySelectorAll('.set-entry');
    setEntries.forEach(entry => {
        const weight = parseFloat(entry.querySelector('.weight-input').value);
        const time = parseInt(entry.querySelector('.time-input').value);
        if (!isNaN(weight) && !isNaN(time)) {
            sets.push({
                weightAdded: weight,
                timeHeld: time
            });
        }
    });

    if (sets.length === 0) {
        alert('Please add at least one set');
        return;
    }

    // Create session object
    const session = {
        id: Date.now(),
        date: date,
        gripType: gripType,
        sets: sets,
        notes: notes || ''
    };

    // Save to localStorage
    const data = loadData();
    data.hangboardSessions.push(session);
    saveData(data);

    // Reset form
    e.target.reset();
    dateInput.valueAsDate = new Date();

    // Reset sets to just one empty set
    const setsContainer = document.getElementById('sets-container');
    setsContainer.innerHTML = `
        <div class="set-entry">
            <input type="number" class="weight-input" placeholder="Weight (lbs)" min="0" step="0.5" required>
            <input type="number" class="time-input" placeholder="Time (sec)" min="1" step="1" required>
            <button type="button" class="remove-set-btn" disabled>Remove</button>
        </div>
    `;
    updateRemoveButtons();

    // Re-render sessions
    renderSessions();

    // Scroll to sessions list
    document.getElementById('sessions-container').scrollIntoView({ behavior: 'smooth' });
}

// Dynamic Set Management
function addSetEntry() {
    const setsContainer = document.getElementById('sets-container');
    const setEntry = document.createElement('div');
    setEntry.className = 'set-entry';
    setEntry.innerHTML = `
        <input type="number" class="weight-input" placeholder="Weight (lbs)" min="0" step="0.5" required>
        <input type="number" class="time-input" placeholder="Time (sec)" min="1" step="1" required>
        <button type="button" class="remove-set-btn">Remove</button>
    `;
    setsContainer.appendChild(setEntry);

    // Add event listener to new remove button
    const removeBtn = setEntry.querySelector('.remove-set-btn');
    removeBtn.addEventListener('click', () => {
        setEntry.remove();
        updateRemoveButtons();
    });

    updateRemoveButtons();
}

function updateRemoveButtons() {
    const setEntries = document.querySelectorAll('.set-entry');
    const removeButtons = document.querySelectorAll('.remove-set-btn');

    // Disable remove button if only one set exists
    removeButtons.forEach(btn => {
        if (setEntries.length === 1) {
            btn.disabled = true;
        } else {
            btn.disabled = false;
            // Ensure event listener is attached
            if (!btn.hasAttribute('data-listener')) {
                btn.addEventListener('click', () => {
                    btn.closest('.set-entry').remove();
                    updateRemoveButtons();
                });
                btn.setAttribute('data-listener', 'true');
            }
        }
    });
}

// Rendering Functions
function renderSessions() {
    const data = loadData();
    const sessions = data.hangboardSessions;
    const container = document.getElementById('sessions-container');

    if (sessions.length === 0) {
        container.innerHTML = '<p class="empty-state">No sessions logged yet. Add your first hangboard session above!</p>';
        return;
    }

    // Sort sessions by date (newest first)
    const sortedSessions = [...sessions].sort((a, b) => {
        return new Date(b.date) - new Date(a.date);
    });

    container.innerHTML = sortedSessions.map(session => createSessionCard(session)).join('');

    // Add event listeners to delete buttons
    container.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const sessionId = parseInt(btn.dataset.sessionId);
            deleteSession(sessionId);
        });
    });
}

function createSessionCard(session) {
    const formattedDate = formatDate(session.date);
    const gripTypeLabel = GRIP_TYPE_LABELS[session.gripType] || session.gripType;

    const setsHtml = session.sets.map((set, index) =>
        `<div class="set-item">Set ${index + 1}: ${set.weightAdded} lbs × ${set.timeHeld} sec</div>`
    ).join('');

    const notesHtml = session.notes
        ? `<div class="session-notes"><strong>Notes:</strong> ${escapeHtml(session.notes)}</div>`
        : '';

    return `
        <div class="session-card">
            <div class="session-header">
                <span class="session-date">${formattedDate}</span>
                <button class="delete-btn" data-session-id="${session.id}">Delete</button>
            </div>
            <div class="session-info">
                <span class="grip-type">${gripTypeLabel}</span>
                <div class="sets-list">
                    <strong>Sets:</strong>
                    ${setsHtml}
                </div>
                ${notesHtml}
            </div>
        </div>
    `;
}

function deleteSession(sessionId) {
    if (!confirm('Are you sure you want to delete this session?')) {
        return;
    }

    const data = loadData();
    data.hangboardSessions = data.hangboardSessions.filter(s => s.id !== sessionId);
    saveData(data);
    renderSessions();
}

// Utility Functions
function formatDate(dateString) {
    const date = new Date(dateString + 'T00:00:00');
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
