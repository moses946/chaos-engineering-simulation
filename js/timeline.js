/**
 * timeline.js — Event log / timeline panel with filtering and auto-scroll
 */
class Timeline {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.entries = [];
        this.filter = 'all';
        this._initFilters();
        this._initClear();
    }

    _initFilters() {
        document.querySelectorAll('.timeline-filter').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.timeline-filter').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.filter = btn.dataset.filter;
                this._render();
            });
        });
    }

    _initClear() {
        const clearBtn = document.getElementById('btn-clear-log');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                this.entries = [];
                this._render();
            });
        }
    }

    /**
     * Add a timeline entry
     * @param {'injection'|'detection'|'recovery'|'resolution'|'info'} type
     * @param {string} html - HTML content for the entry
     */
    addEntry(type, html) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('en-US', {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        this.entries.push({ type, html, time: timeStr, timestamp: now.getTime() });

        // Keep last 100 entries
        if (this.entries.length > 100) {
            this.entries = this.entries.slice(-80);
        }

        this._render();
    }

    _render() {
        const filtered = this.filter === 'all'
            ? this.entries
            : this.entries.filter(e => e.type === this.filter || e.type === 'info');

        if (filtered.length === 0) {
            this.container.innerHTML = `
                <div class="timeline-empty">
                    <span>🧪</span>
                    <p>${this.filter === 'all'
                        ? 'No experiments yet. Unleash some chaos to begin!'
                        : `No ${this.filter} events recorded.`}</p>
                </div>
            `;
            return;
        }

        // Build entries HTML — show in reverse (newest first)
        const html = filtered.slice().reverse().map(entry => `
            <div class="timeline-entry" data-type="${entry.type}">
                <span class="entry-time">${entry.time}</span>
                <span class="entry-indicator ${entry.type}"></span>
                <span class="entry-content">${entry.html}</span>
                <span class="entry-badge ${entry.type}">${entry.type}</span>
            </div>
        `).join('');

        this.container.innerHTML = html;

        // Scroll to top (newest entry)
        this.container.scrollTop = 0;
    }

    clear() {
        this.entries = [];
        this._render();
    }
}
