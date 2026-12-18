// Core utility functions and session storage
let _sessionAdapter = null; // Adapter is NOT imported here to avoid circular dependency
export function setSessionAdapter(adapter) { _sessionAdapter = adapter; } // Call setSessionAdapter(adapterInstance) from app.js after both modules are loaded

// ===== Common Helpers =====
// Convert Uint8Array buffer to lowercase hex-string
export const ToHex = (buf) => {
    if (!buf) return '';
    return Array.from(buf).map(b => b.toString(16).padStart(2, '0')).join('');
};

// Convert hex-string to Uint8Array buffer
export const FromHex = (hex) => {
    if (!hex || hex.length % 2 !== 0) return new Uint8Array(0);
    const matches = hex.match(/.{1,2}/g);
    if (!matches) return new Uint8Array(0);
    return new Uint8Array(matches.map(b => parseInt(b, 16)));
};

// Format byte size count
export const FormatBytes = (bytes) => {
    if (bytes === undefined || bytes === null || isNaN(bytes)) return '-';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const val = parseFloat((bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1));
    return `${val} ${sizes[i]}`;
};

// Escape HTML special characters
export const EscapeHtml = (str) => {
    return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
};

// Get PID from key slice (pos 32 to 44, 12B)
export const GetObjPid = (key) => {
    if (!key || key.length < 44) return '';
    return ToHex(key.slice(32, 44));
};

// Disable browser autocomplete on text input elements
export const DisableAllAutocomplete = () => {
    document.querySelectorAll('input:not([type="checkbox"]):not([type="file"]):not([type="radio"])').forEach(input => {
        if (!input.hasAttribute('autocomplete') || input.getAttribute('autocomplete') !== 'new-password') {
            input.setAttribute('autocomplete', 'off');
        }
        input.setAttribute('autocorrect', 'off');
        input.setAttribute('autocapitalize', 'off');
        input.setAttribute('spellcheck', 'false');
        input.setAttribute('data-lpignore', 'true');
    });
};

// Ordering and filtering file names. Entries are [fileName, maskedKey] in Drive, [fileName, rawKey] in Viewer
export const OrderFileEntries = (entries, { query = '', keywords = null, tokenCache = null, sortMode = 'name-asc', getSize = () => 0 } = {}) => {
    const normalizedQuery = String(query || '').normalize('NFC').trim().toLowerCase();
    let result = entries.filter(([name]) => !normalizedQuery || name.normalize('NFC').toLowerCase().includes(normalizedQuery)); // filter by query
    if (keywords?.size) { // filter by keywords
        result = result.filter(([name]) => {
            const tokens = tokenCache?.get(name);
            if (!tokens) return false;
            for (const keyword of keywords) if (!tokens.has(keyword)) return false;
            return true;
        });
    }
    const compareName = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    const size = (entry) => Number(getSize(entry[1])) || 0;
    if (sortMode === 'name-desc') result.sort((a, b) => compareName(b[0], a[0])); // sort by name descending
    else if (sortMode === 'size-asc') result.sort((a, b) => size(a) - size(b) || compareName(a[0], b[0])); // sort by size ascending
    else if (sortMode === 'size-desc') result.sort((a, b) => size(b) - size(a) || compareName(a[0], b[0])); // sort by size descending
    else result.sort((a, b) => compareName(a[0], b[0])); // sort by name ascending
    return result;
};

const videoExts = ['mp4', 'webm', 'mov', 'mkv', 'avi', 'ts', 'm4v', '3gp', 'flv'];
const audioExts = ['mp3', 'ogg', 'wav', 'm4a', 'aac', 'flac', 'opus', 'wma'];
const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'heic', 'avif'];
const pdfExts = ['pdf'];
const textExts = [
    'txt', 'log', 'md', 'json', 'csv', 'xml', 'html', 'css', 'js', 'ts', 'jsx', 'tsx',
    'yaml', 'yml', 'sh', 'py', 'sql', 'ini', 'conf', 'c', 'cpp', 'h', 'hpp', 'go', 'rs',
    'java', 'kt', 'kts', 'swift', 'rb', 'php', 'cs', 'scala', 'dart', 'lua', 'r',
    'bat', 'cmd', 'ps1', 'zsh', 'bash', 'toml', 'env', 'properties', 'graphql', 'gql',
    'proto', 'diff', 'patch', 'vue', 'svelte', 'lock', 'json5',
    'readme', 'license', 'makefile', 'dockerfile'
];

// Determine media category by file name extension
export const GetKind = (name) => {
    const ext = ((name || '').split('.').pop() || '').toLowerCase();
    if (videoExts.includes(ext)) return 'video';
    if (audioExts.includes(ext)) return 'audio';
    if (imageExts.includes(ext)) return 'image';
    if (pdfExts.includes(ext)) return 'pdf';
    if (textExts.includes(ext)) return 'text';
    return 'unsupported';
};

// Get MIME type by file name extension
export const GetMime = (name) => {
    const ext = ((name || '').split('.').pop() || '').toLowerCase();
    const map = {
        pdf: 'application/pdf',
        txt: 'text/plain;charset=utf-8',
        log: 'text/plain;charset=utf-8',
        md: 'text/markdown;charset=utf-8',
        json: 'application/json',
        csv: 'text/csv;charset=utf-8',
        xml: 'application/xml',
        html: 'text/html;charset=utf-8',
        css: 'text/css;charset=utf-8',
        js: 'text/javascript;charset=utf-8',
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        gif: 'image/gif',
        webp: 'image/webp',
        svg: 'image/svg+xml',
        bmp: 'image/bmp',
        ico: 'image/x-icon',
        mp4: 'video/mp4',
        webm: 'video/webm',
        mov: 'video/quicktime',
        mkv: 'video/x-matroska',
        mp3: 'audio/mpeg',
        ogg: 'audio/ogg',
        wav: 'audio/wav',
        m4a: 'audio/mp4',
        aac: 'audio/aac',
        flac: 'audio/flac',
        opus: 'audio/opus'
    };
    return map[ext] || 'application/octet-stream';
};

// Get file type icon and theme color
export const GetFileIcon = (filename) => {
    const ext = (filename.split('.').pop() || '').toLowerCase();
    if (['mp4', 'mkv', 'avi', 'mov', 'webm', 'ts', 'm4v', '3gp', 'flv'].includes(ext)) {
        return { icon: 'movie', color: '#e06d53' };
    }
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'heic', 'avif'].includes(ext)) {
        return { icon: 'image', color: '#ea4335' };
    }
    if (['mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'wma'].includes(ext)) {
        return { icon: 'audiotrack', color: '#f29900' };
    }
    if (['pdf'].includes(ext)) {
        return { icon: 'picture_as_pdf', color: '#ea4335' };
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
        return { icon: 'folder_zip', color: '#5f6368' };
    }
    return { icon: 'description', color: '#4285f4' };
};

// ===== Session Manager =====
export class SafeSessionManager {
    constructor() {
        this.ram = {};
        this.initPromise = null;
        this.isInitialized = false;
        this.saveTimer = null;
    }

    // Initialize session by loading and decoding decrypted bytes from adapter vault
    async Init() {
        if (this.initPromise) return this.initPromise;
        this.initPromise = (async () => {
            try { // load session from vault
                if (_sessionAdapter) {
                    const bytes = await _sessionAdapter.LoadSessionBytes();
                    if (bytes && bytes.length > 0) {
                        const text = new TextDecoder().decode(bytes);
                        const parsed = JSON.parse(text);
                        if (parsed && typeof parsed === 'object') {
                            this.ram = parsed;
                        }
                    }
                }
            } catch (err) { // session load failed
                console.warn('Failed to load session from vault:', err);
                this.ram = {};
            }
            this.isInitialized = true;
            return this.ram;
        })();

        return this.initPromise;
    }

    // Read item
    GetItem(key) {
        if (!this.ram) return null;
        const val = this.ram[key];
        return val !== undefined ? val : null;
    }

    // Store item
    SetItem(key, value) {
        if (!this.ram) this.ram = {};
        this.ram[key] = String(value);
        this.scheduleSave(); // schedule save to vault
    }

    // Delete item
    RemoveItem(key) {
        if (this.ram && key in this.ram) {
            delete this.ram[key];
            this.scheduleSave(); // schedule save to vault
        }
    }

    // Wipe session and purge adapter vault
    Clear() {
        this.ram = {};
        if (_sessionAdapter) {
            _sessionAdapter.ClearSessionBytes().catch(() => { });
        }
    }

    // Schedule debounced vault flush
    scheduleSave() {
        if (this.saveTimer) clearTimeout(this.saveTimer);
        this.saveTimer = setTimeout(() => {
            this.Save().catch(err => console.error('Session save error:', err));
        }, 50);
    }

    // Serialize RAM state to bytes and persist via adapter vault
    async Save() {
        if (this.saveTimer) {
            clearTimeout(this.saveTimer);
            this.saveTimer = null;
        }
        if (!_sessionAdapter) return;
        try {
            const jsonStr = JSON.stringify(this.ram);
            const bytes = new TextEncoder().encode(jsonStr);
            await _sessionAdapter.SaveSessionBytes(bytes);
        } catch (err) {
            console.error('Session data persist error:', err);
        }
    }
}

// Global SafeSession instance
export const SafeSession = new SafeSessionManager();

// ===== Alert UI Modals =====
// Show notice with text and icon
export const ShowNotice = (msg, title = 'Notice', icon = 'campaign') => {
    const modal = document.getElementById('noticeModal');
    if (!modal) {
        alert(msg);
        return Promise.resolve();
    }
    const textEl = document.getElementById('noticeText');
    const titleEl = document.getElementById('noticeTitle');
    const iconEl = document.getElementById('noticeIcon');
    const btn = document.getElementById('btnConfirmNotice');

    // update text, title, icon
    if (textEl) textEl.textContent = msg;
    if (titleEl) titleEl.textContent = title;
    if (iconEl) {
        iconEl.textContent = icon;
        if (icon === 'error' || icon === 'delete') {
            iconEl.style.color = 'var(--g-danger, #b3261e)';
        } else if (icon === 'warning') {
            iconEl.style.color = '#ea8600';
        } else if (icon === 'check_circle' || icon === 'check') {
            iconEl.style.color = '#137333';
        } else {
            iconEl.style.color = 'var(--g-primary-blue, #0b57d0)';
        }
    }

    // show modal and return promise
    modal.showModal();
    return new Promise(resolve => {
        const handler = () => {
            btn.removeEventListener('click', handler);
            modal.close();
            resolve();
        };
        btn.addEventListener('click', handler);
        modal.addEventListener('close', () => {
            btn.removeEventListener('click', handler);
            resolve();
        }, { once: true });
    });
};

// Show alert with icon based on message content
export const ShowAlert = (msg) => {
    let title = 'Notice';
    let icon = 'campaign';
    if (typeof msg === 'string') {
        const lower = msg.toLowerCase();
        if (msg.includes('❌') || lower.includes('fail') || lower.includes('error') || lower.includes('invalid')) {
            title = 'Error';
            icon = 'error';
        } else if (msg.includes('⚠️') || lower.includes('warning') || lower.includes('fill')) {
            title = 'Notice';
            icon = 'warning';
        } else if (msg.includes('✅') || lower.includes('success')) {
            title = 'Success';
            icon = 'check_circle';
        }
    }
    return ShowNotice(msg, title, icon);
};

// Show confirmation dialog with icon and text
export const ShowConfirmModal = (msg, title = 'Confirm', icon = 'help', confirmText = 'Confirm', isDanger = false) => {
    return new Promise((resolve) => {
        const modal = document.getElementById('confirmModal');
        if (!modal) {
            return resolve(confirm(msg));
        }
        const textEl = document.getElementById('confirmModalText');
        const titleEl = document.getElementById('confirmModalTitle');
        const iconEl = document.getElementById('confirmModalIcon');
        const btnCancel = document.getElementById('btnCancelConfirmModal');
        const btnConfirm = document.getElementById('btnActionConfirmModal');

        // update text, title, icon
        if (textEl) textEl.innerHTML = msg;
        if (titleEl) titleEl.textContent = title;
        if (iconEl) {
            iconEl.textContent = icon;
            iconEl.style.color = isDanger ? 'var(--g-danger, #b3261e)' : 'var(--g-primary-blue, #0b57d0)';
        }
        if (btnConfirm) {
            btnConfirm.textContent = confirmText;
            btnConfirm.className = isDanger ? 'btn-dialog-danger' : 'btn-dialog-primary';
        }

        // show modal and return promise
        modal.showModal();

        const cleanup = () => {
            btnConfirm.removeEventListener('click', onConfirm);
            btnCancel.removeEventListener('click', onCancel);
        };
        const onCancel = () => {
            cleanup();
            modal.close();
            resolve(false);
        };
        const onConfirm = () => {
            cleanup();
            modal.close();
            resolve(true);
        };

        modal.addEventListener('close', () => { cleanup(); resolve(false); }, { once: true });
        btnConfirm.addEventListener('click', onConfirm);
        btnCancel.addEventListener('click', onCancel);
    });
};

// Floating download progress widget manager (matches upload progress widget design)
const DOWNLOAD_RING_RADIUS = 9;
const DOWNLOAD_RING_CIRCUMFERENCE = 2 * Math.PI * DOWNLOAD_RING_RADIUS;

export class DownloadProgressController {
    constructor(fileName) {
        this.fileName = fileName;
        this.el = null;
        this.titleEl = null;
        this.bodyEl = null;
        this.chevronEl = null;
        this.statusEl = null;
        this.isComplete = false;
        this.isHovered = false;
        this.dismissTimer = null;
        this.create();
    }

    getDashOffset(percent) {
        const clamped = Math.max(0, Math.min(100, percent || 0));
        return DOWNLOAD_RING_CIRCUMFERENCE * (1 - clamped / 100);
    }

    createProgressRingHtml(percent = 0) {
        const offset = this.getDashOffset(percent);
        return `
            <div class="upload-progress-btn download-progress-ring" aria-hidden="true">
                <svg class="progress-ring-svg" viewBox="0 0 24 24">
                    <circle class="progress-ring-bg" cx="12" cy="12" r="${DOWNLOAD_RING_RADIUS}"></circle>
                    <circle class="progress-ring-circle" cx="12" cy="12" r="${DOWNLOAD_RING_RADIUS}" style="stroke-dasharray: ${DOWNLOAD_RING_CIRCUMFERENCE}; stroke-dashoffset: ${offset};"></circle>
                </svg>
            </div>
        `;
    }

    create() { // create floating widget matching uploadProgressWidget
        const existing = document.getElementById("mhDownloadToast");
        if (existing) existing.remove();

        const info = GetFileIcon(this.fileName);
        const widget = document.createElement("div");
        widget.id = "mhDownloadToast";
        widget.className = "upload-progress-widget";

        // Avoid overlapping if upload progress widget is currently visible on desktop
        const uploadWidget = document.getElementById("uploadProgressWidget");
        if (uploadWidget && !uploadWidget.classList.contains("hidden") && window.innerWidth > 768) {
            widget.classList.add("download-widget-offset");
        }

        widget.innerHTML = `
            <div class="upload-widget-header" id="mhDownloadWidgetHeader">
                <div class="upload-widget-title-group">
                    <span class="upload-widget-title" id="mhDownloadWidgetTitle">Downloading 1 item...</span>
                </div>
                <div class="upload-widget-actions">
                    <button class="widget-action-btn" id="btnMinimizeDownloadWidget" type="button" title="Minimize / Expand">
                        <span class="material-symbols-outlined" id="mhDownloadWidgetChevron">keyboard_arrow_down</span>
                    </button>
                    <button class="widget-action-btn" id="btnCloseDownloadWidget" type="button" title="Close">
                        <span class="material-symbols-outlined">close</span>
                    </button>
                </div>
            </div>
            <div class="upload-widget-body" id="mhDownloadWidgetBody">
                <div class="upload-file-list">
                    <div class="upload-file-item">
                        <span class="material-symbols-outlined upload-item-type-icon" style="color: ${info.color};">${info.icon}</span>
                        <span class="upload-item-name" title="${EscapeHtml(this.fileName)}">${EscapeHtml(this.fileName)}</span>
                        <div class="upload-item-status" id="mhDownloadItemStatus">
                            ${this.createProgressRingHtml(0)}
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(widget);

        this.el = widget;
        this.titleEl = widget.querySelector("#mhDownloadWidgetTitle");
        this.bodyEl = widget.querySelector("#mhDownloadWidgetBody");
        this.chevronEl = widget.querySelector("#mhDownloadWidgetChevron");
        this.statusEl = widget.querySelector("#mhDownloadItemStatus");

        const headerEl = widget.querySelector("#mhDownloadWidgetHeader");
        const btnMinimize = widget.querySelector("#btnMinimizeDownloadWidget");
        const btnClose = widget.querySelector("#btnCloseDownloadWidget");

        const toggleCollapse = () => {
            if (!this.bodyEl) return;
            const collapsed = this.bodyEl.classList.toggle("collapsed");
            if (this.chevronEl) {
                this.chevronEl.textContent = collapsed ? "keyboard_arrow_up" : "keyboard_arrow_down";
            }
        };

        headerEl?.addEventListener("click", (e) => {
            if (!e.target.closest("#btnCloseDownloadWidget")) toggleCollapse();
        });
        btnMinimize?.addEventListener("click", (e) => {
            e.stopPropagation();
            toggleCollapse();
        });
        btnClose?.addEventListener("click", (e) => {
            e.stopPropagation();
            this.dismiss();
        });

        widget.addEventListener("mouseenter", () => {
            this.isHovered = true;
            clearTimeout(this.dismissTimer);
        });
        widget.addEventListener("mouseleave", () => {
            this.isHovered = false;
            if (this.isComplete && this.el) {
                clearTimeout(this.dismissTimer);
                this.dismissTimer = setTimeout(() => {
                    if (!this.isHovered) this.dismiss();
                }, 4000);
            }
        });
    }

    update(progress) { // update progress ring and header text
        if (!this.el) return;
        const { phase, percent } = progress;

        if (phase === 'downloading') { // downloading phase
            const p = Math.max(0, Math.min(100, percent || 0));
            if (this.titleEl) this.titleEl.textContent = `Downloading 1 item (${p}%)...`;
            if (this.statusEl) {
                let circle = this.statusEl.querySelector(".progress-ring-circle");
                if (!circle) {
                    this.statusEl.innerHTML = this.createProgressRingHtml(p);
                    circle = this.statusEl.querySelector(".progress-ring-circle");
                }
                if (circle) {
                    circle.style.strokeDashoffset = `${this.getDashOffset(p)}`;
                }
            }

        } else if (phase === 'decrypting') { // decrypting phase
            if (this.titleEl) this.titleEl.textContent = "Decrypting file...";
            if (this.statusEl) {
                const circle = this.statusEl.querySelector(".progress-ring-circle");
                if (circle) circle.style.strokeDashoffset = `${this.getDashOffset(100)}`;
            }

        } else if (phase === 'complete') { // complete phase
            this.isComplete = true;
            if (this.titleEl) this.titleEl.textContent = "1 download complete";
            if (this.statusEl) {
                this.statusEl.innerHTML = `<span class="material-symbols-outlined status-complete-icon">check_circle</span>`;
            }
            clearTimeout(this.dismissTimer);
            this.dismissTimer = setTimeout(() => {
                if (!this.isHovered) this.dismiss();
            }, 7000);
        }
    }

    fail(err) { // failed to download
        if (!this.el) return;
        this.isComplete = true;
        if (this.titleEl) this.titleEl.textContent = "Download failed";
        if (this.statusEl) {
            this.statusEl.innerHTML = `<span class="material-symbols-outlined" style="font-size: 20px; color: var(--g-danger, #b3261e);" title="${EscapeHtml(err?.message || 'Download failed')}">error</span>`;
        }
        clearTimeout(this.dismissTimer);
        this.dismissTimer = setTimeout(() => {
            if (!this.isHovered) this.dismiss();
        }, 5000);
    }

    dismiss() { // dismiss widget
        clearTimeout(this.dismissTimer);
        if (this.el) {
            const target = this.el;
            this.el = null;
            target.style.opacity = '0';
            target.style.transform = 'translateY(100%)';
            setTimeout(() => {
                target.remove();
            }, 250);
        }
    }
}
