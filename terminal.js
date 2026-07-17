/**
 * Terminal Emulator and Core Javascript Logic
 */

// Sound synthesis using Web Audio API
class AudioSynthesizer {
    constructor() {
        this.ctx = null;
        this.enabled = false;
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    playClick(isEnter = false) {
        if (!this.enabled) return;
        this.init();
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        const now = this.ctx.currentTime;
        if (isEnter) {
            // Lower pitch, slightly longer decay for Enter key
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
            osc.start(now);
            osc.stop(now + 0.12);
        } else {
            // High click sound
            osc.frequency.setValueAtTime(800 + Math.random() * 400, now);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.04);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
            osc.start(now);
            osc.stop(now + 0.04);
        }
    }
}

const terminalAudio = new AudioSynthesizer();

// Command History
const SessionHistory = {
    list: [],
    index: -1,
    add(cmd) {
        if (cmd.trim() !== '') {
            this.list.push(cmd);
        }
        this.resetIndex();
    },
    resetIndex() {
        this.index = this.list.length;
    },
    getPrevious() {
        if (this.list.length === 0) return null;
        if (this.index > 0) {
            this.index--;
        }
        return this.list[this.index];
    },
    getNext() {
        if (this.list.length === 0) return null;
        if (this.index < this.list.length - 1) {
            this.index++;
            return this.list[this.index];
        } else {
            this.index = this.list.length;
            return '';
        }
    }
};

// Matrix Mode Controller
const MatrixRain = {
    canvas: null,
    ctx: null,
    interval: null,
    columns: [],
    fontSize: 14,
    chars: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZアイウエオカキクケコサシスセソタチツテト".split(""),
    active: false,

    start() {
        this.canvas = document.getElementById('matrix-canvas');
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        this.canvas.style.display = 'block';
        this.active = true;
        this.resize();

        window.addEventListener('resize', this.resize.bind(this));

        const draw = () => {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

            this.ctx.fillStyle = '#0f0';
            this.ctx.font = this.fontSize + 'px monospace';

            for (let i = 0; i < this.columns.length; i++) {
                const char = this.chars[Math.floor(Math.random() * this.chars.length)];
                this.ctx.fillText(char, i * this.fontSize, this.columns[i] * this.fontSize);

                if (this.columns[i] * this.fontSize > this.canvas.height && Math.random() > 0.975) {
                    this.columns[i] = 0;
                }
                this.columns[i]++;
            }
        };

        this.interval = setInterval(draw, 33);
    },

    stop() {
        if (this.interval) clearInterval(this.interval);
        if (this.canvas) {
            this.canvas.style.display = 'none';
        }
        this.active = false;
    },

    resize() {
        if (!this.canvas) return;
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        const cols = Math.floor(this.canvas.width / this.fontSize);
        this.columns = [];
        for (let i = 0; i < cols; i++) {
            this.columns[i] = Math.random() * -100;
        }
    }
};

// Theme Manager
const ThemeManager = {
    current: 'default',
    themes: ['default', 'dracula', 'nord', 'catppuccin', 'synthwave', 'matrix'],

    setTheme(name) {
        if (!this.themes.includes(name)) return false;

        document.body.classList.remove(...this.themes.map(t => 'theme-' + t));
        if (name !== 'default') {
            document.body.classList.add('theme-' + name);
        }

        this.current = name;
        localStorage.setItem('portfolio-theme', name);

        if (name === 'matrix') {
            MatrixRain.start();
        } else {
            MatrixRain.stop();
        }
        return true;
    },

    load() {
        const saved = localStorage.getItem('portfolio-theme');
        if (saved && this.themes.includes(saved)) {
            this.setTheme(saved);
        }
    }
};

// Nano Editor Controller
const NanoEditor = {
    active: false,
    filename: 'filename.txt',
    
    open(filename) {
        this.filename = filename || 'untitled.txt';
        this.active = true;

        const container = document.createElement('div');
        container.className = 'nano-container';
        container.id = 'nano-editor';
        container.innerHTML = `
            <div class="nano-header">
                <span>UW-NANO 5.4</span>
                <span>File: ${this.filename}</span>
                <span>Modified</span>
            </div>
            <textarea class="nano-textarea" id="nano-text" autofocus spellcheck="false"></textarea>
            <div class="nano-footer">
                <div class="nano-shortcut"><span class="nano-key">^G</span> Get Help</div>
                <div class="nano-shortcut"><span class="nano-key">^O</span> Write Out</div>
                <div class="nano-shortcut"><span class="nano-key">^R</span> Read File</div>
                <div class="nano-shortcut"><span class="nano-key">^Y</span> Prev Pg</div>
                <div class="nano-shortcut"><span class="nano-key">^K</span> Cut Text</div>
                <div class="nano-shortcut"><span class="nano-key">^C</span> Cur Pos</div>
                <div class="nano-shortcut"><span class="nano-key">^X</span> Exit</div>
                <div class="nano-shortcut"><span class="nano-key">^R</span> Justify</div>
                <div class="nano-shortcut"><span class="nano-key">^W</span> Where Is</div>
                <div class="nano-shortcut"><span class="nano-key">^V</span> Next Pg</div>
                <div class="nano-shortcut"><span class="nano-key">^U</span> Uncut Text</div>
                <div class="nano-shortcut"><span class="nano-key">^T</span> To Spell</div>
            </div>
        `;

        document.getElementById('terminal').appendChild(container);
        document.getElementById('output-container').style.opacity = '0';
        document.getElementById('nano-text').focus();

        this.keydownHandler = (e) => {
            if (e.ctrlKey) {
                const key = e.key.toLowerCase();
                if (key === 'x') {
                    e.preventDefault();
                    this.close();
                } else if (key === 'o') {
                    e.preventDefault();
                    alert(`NANO mock writeout: Saved buffer to ${this.filename}`);
                } else if (key === 'k') {
                    e.preventDefault();
                    const tx = document.getElementById('nano-text');
                    tx.value = '';
                } else if (key === 'w') {
                    e.preventDefault();
                    const term = prompt("Search for:");
                    if (term) alert(`Mock search: "${term}" not found`);
                }
            }
        };

        window.addEventListener('keydown', this.keydownHandler);
    },

    close() {
        this.active = false;
        window.removeEventListener('keydown', this.keydownHandler);
        const editor = document.getElementById('nano-editor');
        if (editor) editor.remove();

        document.getElementById('output-container').style.opacity = '1';
        setTimeout(() => {
            const input = document.getElementById('input');
            if (input) input.focus();
        }, 50);
    }
};

// ASCII Art Map
const AsciiArt = {
    presets: {
        robot: `
      HH  HH
    __HH__HH__
   [          ]
   [  O    O  ]
   [    __    ]
   [__________]
     ||    ||
    =============
        `,
        cat: `
   /\\_/\\
  ( o.o )
   > ^ <
  (  |  )
  (__|__)
        `,
        computer: `
   _____________________
  |  _________________  |
  | |                 | |
  | |   gaurav@zsh    | |
  | |                 | |
  | |_________________| |
  |_____________________|
    |                 |
  =====================
        `,
        keyboard: `
  ___________________________________
 [ ESC |  1  |  2  |  3  |  4  |  5  ]
 [ TAB |  Q  |  W  |  E  |  R  |  T  ]
 [ CTRL|  A  |  S  |  D  |  F  |  G  ]
 [SHIFT|  Z  |  X  |  C  |  V  |  B  ]
 [=====|___________SPACE_________|===]
        `,
        github: `
       .---.
      /     \\
      \\_.._/
      /  o o \\
     (   \\_/  )
      \\      /
      /      \\
     (  /||\\  )
   __ \\/ || \\/__
        `,
        skull: `
     .-'""'-.
    / #      \\
   | #        |
    \\  \\___/  /
     \\_ '---' _/
       '-----'
        `
    },

    font: {
        'A': [" ### ", "#   #", "#####", "#   #", "#   #"],
        'B': ["#### ", "#   #", "#### ", "#   #", "#### "],
        'C': [" ####", "#    ", "#    ", "#    ", " ####"],
        'D': ["#### ", "#   #", "#   #", "#   #", "#### "],
        'E': ["#####", "#    ", "#### ", "#    ", "#####"],
        'F': ["#####", "#    ", "#### ", "#    ", "#    "],
        'G': [" ####", "#    ", "#  ##", "#   #", " ####"],
        'H': ["#   #", "#   #", "#####", "#   #", "#   #"],
        'I': [" ### ", "  #  ", "  #  ", "  #  ", " ### "],
        'J': ["  ###", "    #", "    #", "#   #", " ### "],
        'K': ["#  # ", "# #  ", "##   ", "# #  ", "#  # "],
        'L': ["#    ", "#    ", "#    ", "#    ", "#####"],
        'M': ["#   #", "## ##", "# # #", "#   #", "#   #"],
        'N': ["#   #", "##  #", "# # #", "#  ##", "#   #"],
        'O': [" ### ", "#   #", "#   #", "#   #", " ### "],
        'P': ["#### ", "#   #", "#### ", "#    ", "#    "],
        'Q': [" ### ", "#   #", "#   #", "#  # ", " ## #"],
        'R': ["#### ", "#   #", "#### ", "# #  ", "#  # "],
        'S': [" ####", "#    ", " ### ", "    #", "#### "],
        'T': ["#####", "  #  ", "  #  ", "  #  ", "  #  "],
        'U': ["#   #", "#   #", "#   #", "#   #", " ### "],
        'V': ["#   #", "#   #", "#   #", " # # ", "  #  "],
        'W': ["#   #", "#   #", "# # #", "## ##", "#   #"],
        'X': ["#   #", " # # ", "  #  ", " # # ", "#   #"],
        'Y': ["#   #", " # # ", "  #  ", "  #  ", "  #  "],
        'Z': ["#####", "   # ", "  #  ", " #   ", "#####"],
        ' ': ["     ", "     ", "     ", "     ", "     "],
        '1': ["  #  ", " ##  ", "  #  ", "  #  ", " ### "],
        '2': [" ### ", "#   #", "  ## ", " #   ", "#####"],
        '3': ["#### ", "    #", " ### ", "    #", "#### "],
        '4': ["#  # ", "#  # ", "#####", "   # ", "   # "],
        '5': ["#####", "#    ", "#### ", "    #", "#### "],
        '6': [" ####", "#    ", "#### ", "#   #", " ####"],
        '7': ["#####", "   # ", "  #  ", " #   ", "#    "],
        '8': [" ### ", "#   #", " ### ", "#   #", " ### "],
        '9': [" ### ", "#   #", " ####", "    #", " ### "]
    },

    renderText(text) {
        const cleanText = text.toUpperCase();
        let result = ["", "", "", "", ""];
        for (let i = 0; i < cleanText.length; i++) {
            const char = cleanText[i];
            const matrix = this.font[char] || this.font[' '];
            for (let line = 0; line < 5; line++) {
                result[line] += matrix[line] + "  ";
            }
        }
        return result.join("\n");
    }
};

// CRT Toggler
const CrtMode = {
    active: false,
    toggle(state) {
        const overlay = document.getElementById('crt-overlay');
        if (!overlay) return;
        
        if (state === 'on') {
            overlay.classList.add('active');
            document.body.classList.add('crt-active');
            this.active = true;
        } else if (state === 'off') {
            overlay.classList.remove('active');
            document.body.classList.remove('crt-active');
            this.active = false;
        }
    }
};

// Easter Eggs
const EasterEggs = {
    'sudo hire gaurav': `
<span style="color:var(--accent-cyan)">Access Granted.</span><br><br>
<span style="color:var(--accent-yellow)">Hiring Gaurav Bondalapati...</span><br><br>
<span style="color:var(--accent-green)">██████████ 100%</span><br><br>
<span style="color:var(--accent-green)">Success. Let's build something awesome together!</span>
    `,
    'sudo rm -rf /': `
<span style="color:var(--accent-red)">Permission denied.</span><br>
<span>Nice try, hacker. Core systems protected.</span>
    `,
    'coffee': `
<span style="color:var(--accent-red)">Error:</span><br>
<span>Coffee machine not found in /dev/usb/coffee. Try adding caffeine via command line.</span>
    `,
    '42': `
<span style="color:var(--accent-yellow)">The Answer to the Ultimate Question of Life, the Universe, and Everything.</span><br>
<span style="color:var(--text-muted)">"Don't Panic." - Hitchhiker's Guide to the Galaxy</span>
    `,
    'hello': `
<span>Hello, guest user! How is your day going? Type 'help' to see what you can do.</span>
    `,
    'secret': `
<span style="color:var(--accent-purple)">Easter Egg unlocked! Here's a secret quote:</span><br><br>
<span style="color:var(--accent-cyan)">"The only way to do great work is to love what you do." - Steve Jobs</span>
    `,
    'joke': `
<span>Why do programmers wear glasses?</span><br>
<span style="color:var(--accent-green)">Because they can't C#!</span>
    `,
    'hack': `
<span style="color:var(--accent-green)">Initializing decryption scripts...</span><br>
<span style="color:var(--accent-green)">Bypassing main frame... [OK]</span><br>
<span style="color:var(--accent-green)">Accessing database... [OK]</span><br>
<span style="color:var(--accent-red)">Access Denied: Gaurav is too secure.</span>
    `,
    'doom': `
<span style="color:var(--accent-red)">E1M1: Hangar</span><br>
<span>It is too dark in here to run DOOM. Try 'pong' or 'snake' instead.</span>
    `,
    'weather': `
<span>Weather in Austin, TX:</span><br>
<span style="color:var(--accent-yellow)">Sunny & 98°F (37°C)</span><br>
<span>Typical Texas Summer day!</span>
    `,
    'gravity': `
<span style="color:var(--accent-cyan)">Antigravity activated.</span><br>
<span>Look at all these floating components!</span>
    `,
    'neofetch': `
<span style="color:var(--accent-cyan)">gaurav@Gauravs-MacBook-Pro</span><br>
<span style="color:var(--text-muted)">---------------------</span><br>
<span>OS: Austin HighSchool OS 2026</span><br>
<span>Host: MacBook Pro M3 Max</span><br>
<span>Kernel: Zsh Custom</span><br>
<span>Uptime: 2 days, 4 hours</span><br>
<span>Shell: zsh 5.9</span><br>
<span>Resolution: 3024 x 1964</span><br>
<span>DE: Aqua / Glassmorphism Custom</span><br>
<span>WM: Antigravity Window Manager</span><br>
<span>CPU: Apple M3 Max (14-core)</span><br>
<span>Memory: 36GB LPDDR5</span>
    `,
    'pwd': `
<span>/Users/gauravbondalapati/portfolio</span>
    `,
    'ls': `
<span>index.html    index.css    terminal.js    games.js    widgets.js    background.jpeg    icon.png</span>
    `,
    'cat': `
<span style="color:var(--accent-red)">cat: command missing arguments. Use 'cat index.html' to crash your browser.</span>
    `
};

// Core zsh command mappings
const commands = {
    whoami: "<span style='color:var(--text-secondary)'>My name is </span><span style='color:var(--accent-yellow)'>Gaurav Bondalapati</span>.<br><span style='color:var(--text-secondary)'>I'm a </span><span style='color:var(--accent-green)'>developer</span><span style='color:var(--text-secondary)'> from Austin, Texas specializing in Python, Java, and JavaScript.</span><br><br><span style='color:var(--text-muted)'>-></span> <span style='color:var(--text-secondary)'>Find out what I code in by running </span><span style='color:var(--accent-yellow)'>'skills'</span>",
    skills: "<span style='color:var(--text-secondary)'>I'm skilled in:</span><br><br><span style='color:var(--accent-cyan)'>Python</span><br><span style='color:var(--accent-cyan)'>Java</span><br><span style='color:var(--accent-cyan)'>JavaScript</span><br><span style='color:var(--accent-cyan)'>HTML & CSS</span>",
    github: "<a href='https://github.com/gauravbondalapati' target='_blank' class='modern-link'>My GitHub Profile</a>",
    socials: "<a href='https://github.com/gauravbondalapati' target='_blank' class='modern-link'>GitHub Profile</a>",
    projects: "<span style='color:var(--text-secondary)'>Working on open sourcing my projects</span><br><span style='color:var(--text-muted)'>-</span> <span style='color:var(--text-secondary)'>Keep an eye on my GitHub for updates</span><br><span style='color:var(--text-muted)'>-</span> <span style='color:var(--text-secondary)'>Various tools and applications in development</span>",
    clear: "Clears the terminal screen",
    cls: "Clears the terminal screen",
    help: "Gives a list of available commands"
};

// Global variables for window states
let animationComplete = true;
let isDragging = false;
let isResizing = false;
let dragStartX, dragStartY, dragTranslateX = 0, dragTranslateY = 0, dragStartTransX, dragStartTransY;
let originalDimensions = { width: '', height: '', transform: '' };

const terminal = document.getElementById('terminal');
const input = document.getElementById('input');
const outputContainer = document.getElementById('output-container');
const topbar = document.getElementById('topbar');

// Load Github activity
(function loadGithubActivity() {
    const GH_USER = 'gauravbondalapati';
    const statsEl = document.getElementById('github-stats');
    const listEl = document.getElementById('github-activity');
    if (!listEl) return;

    const setMessage = (msg) => {
        listEl.innerHTML = `<div class="github-activity-item"><div class="github-activity-content"><span class="github-activity-text">${msg}</span></div></div>`;
    };
    setMessage('Loading activity…');

    const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));

    const timeAgo = (iso) => {
        const then = new Date(iso);
        if (isNaN(then)) return '';
        const now = new Date();
        if (then.getFullYear() === now.getFullYear()) {
            return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
        return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const describe = (ev) => {
        switch (ev.type) {
            case 'PushEvent':
                return { icon: 'fa-code-commit', text: 'Pushed a commit' };
            case 'ReleaseEvent': {
                const tag = ev.payload.release && ev.payload.release.tag_name;
                return { icon: 'fa-tag', text: tag ? `Released ${escapeHtml(tag)}` : 'Published a release' };
            }
            case 'WatchEvent':
                return { icon: 'fa-star', text: 'Starred repo' };
            case 'ForkEvent':
                return { icon: 'fa-code-fork', text: 'Forked repo' };
            case 'CreateEvent': {
                const t = ev.payload.ref_type || 'repository';
                return { icon: 'fa-folder-plus', text: `Created ${escapeHtml(t)}` };
            }
            case 'PublicEvent':
                return { icon: 'fa-unlock', text: 'Open sourced repo' };
            case 'PullRequestEvent':
                return { icon: 'fa-code-pull-request', text: `${ev.payload.action === 'closed' ? 'Closed' : 'Opened'} pull request` };
            case 'IssuesEvent':
                return { icon: 'fa-circle-dot', text: `${ev.payload.action === 'closed' ? 'Closed' : 'Opened'} an issue` };
            case 'IssueCommentEvent':
                return { icon: 'fa-comment', text: 'Commented on an issue' };
            default:
                return null;
        }
    };

    fetch(`https://api.github.com/users/${GH_USER}`)
        .then((r) => r.ok ? r.json() : Promise.reject(r.status))
        .then((u) => {
            if (statsEl) {
                statsEl.textContent = `${u.public_repos} repos • ${u.followers} followers`;
            }
        })
        .catch(() => { if (statsEl) statsEl.textContent = ''; });

    const MAX_ITEMS = 3;

    const render = (items) => {
        if (!items.length) { setMessage('No recent public activity'); return; }
        listEl.innerHTML = items.slice(0, MAX_ITEMS).map((it) => `
                <div class="github-activity-item">
                    <span class="github-activity-icon"><i class="fa-solid ${it.icon}"></i></span>
                    <div class="github-activity-content">
                        <span class="github-activity-text">${escapeHtml(it.text)}</span>
                        <a href="https://github.com/${escapeHtml(it.repo)}" target="_blank" class="github-activity-repo">${escapeHtml(it.repo)}</a>
                        <span class="github-activity-time">${timeAgo(it.date)}</span>
                    </div>
                </div>`).join('');
    };

    Promise.all([
        fetch(`https://api.github.com/users/${GH_USER}/events/public?per_page=30`)
            .then((r) => r.ok ? r.json() : []).catch(() => []),
        fetch(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=pushed&type=owner`)
            .then((r) => r.ok ? r.json() : []).catch(() => [])
    ]).then(([events, repos]) => {
        const items = [];
        const seenRepos = new Set();

        if (Array.isArray(events)) {
            for (const ev of events) {
                const d = describe(ev);
                const repo = ev.repo && ev.repo.name;
                if (!d || !repo || seenRepos.has(repo)) continue;
                seenRepos.add(repo);
                items.push({ ...d, repo, date: ev.created_at });
            }
        }

        if (Array.isArray(repos)) {
            for (const r of repos) {
                if (r.fork || seenRepos.has(r.full_name)) continue;
                seenRepos.add(r.full_name);
                items.push({
                    icon: 'fa-code-commit',
                    text: 'Pushed a commit',
                    repo: r.full_name,
                    date: r.pushed_at
                });
            }
        }

        items.sort((a, b) => new Date(b.date) - new Date(a.date));
        render(items);
    }).catch(() => setMessage('Could not load activity'));
})();

function isMobile() {
    return window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function updateWelcomeTimes() {
    const now = new Date();

    const torontoOptions = {
        timeZone: 'America/Chicago',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    };
    const torontoTime = now.toLocaleTimeString('en-US', torontoOptions);

    const userOptions = {
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    };
    const userTime = now.toLocaleTimeString('en-US', userOptions);

    const torontoDate = new Date(now.toLocaleString('en-US', { timeZone: 'America/Chicago' }));
    const userDate = new Date(now.toLocaleString('en-US'));
    const diffMs = torontoDate - userDate;
    const diffHours = Math.round(diffMs / (1000 * 60 * 60));

    const torontoEl = document.getElementById('toronto-time');
    const userEl = document.getElementById('user-time');
    const comparisonEl = document.getElementById('time-comparison');

    if (torontoEl) torontoEl.textContent = torontoTime;
    if (userEl) userEl.textContent = userTime;

    if (comparisonEl) {
        if (diffHours === 0) {
            comparisonEl.innerHTML = "<span style='color:var(--accent-green)'>You're in the same timezone as me!</span>";
        } else if (diffHours > 0) {
            comparisonEl.innerHTML = `<span style='color:var(--accent-yellow)'>Austin is ${Math.abs(diffHours)} hour${Math.abs(diffHours) !== 1 ? 's' : ''} ahead of you</span>`;
        } else {
            comparisonEl.innerHTML = `<span style='color:var(--accent-yellow)'>Austin is ${Math.abs(diffHours)} hour${Math.abs(diffHours) !== 1 ? 's' : ''} behind you</span>`;
        }
    }
}

function showMobileNotice() {
    if (isMobile()) document.getElementById('mobile-notice').style.display = 'flex';
}

function updateClockWidget() {
    const now = new Date();
    const torontoTime = new Date(now.toLocaleString('en-US', { timeZone: 'America/Chicago' }));
    const userTime = now;

    const torontoOffset = -5;
    const userOffset = -now.getTimezoneOffset() / 60;
    const diffHours = Math.round((torontoOffset - userOffset));

    setClockHands('toronto', torontoTime);
    setClockHands('user', userTime);

    const userTzEl = document.getElementById('user-tz');
    if (userTzEl) {
        try {
            const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            userTzEl.textContent = tz || 'Local Time';
        } catch (e) {
            userTzEl.textContent = 'Local Time';
        }
    }

    const torontoDiff = document.getElementById('toronto-diff');
    const userDiff = document.getElementById('user-diff');

    if (torontoDiff) torontoDiff.textContent = '+0HRS';
    if (userDiff) {
        if (diffHours === 0) {
            userDiff.textContent = '+0HRS';
        } else if (diffHours > 0) {
            userDiff.textContent = `+${Math.abs(diffHours)}HRS`;
        } else {
            userDiff.textContent = `${diffHours}HRS`;
        }
    }
}

function setClockHands(prefix, time) {
    const hours = time.getHours();
    const minutes = time.getMinutes();
    const seconds = time.getSeconds();

    const hourDeg = (hours % 12) * 30 + minutes * 0.5;
    const minuteDeg = minutes * 6;
    const secondDeg = seconds * 6;

    const hourHand = document.getElementById(`${prefix}-hour`);
    const minuteHand = document.getElementById(`${prefix}-minute`);
    const secondHand = document.getElementById(`${prefix}-second`);

    if (hourHand) hourHand.style.transform = `rotate(${hourDeg}deg)`;
    if (minuteHand) minuteHand.style.transform = `rotate(${minuteDeg}deg)`;
    if (secondHand) secondHand.style.transform = `rotate(${secondDeg}deg)`;
}

function dismissMobileNotice() {
    const notice = document.getElementById('mobile-notice');
    notice.style.animation = 'fadeOut .3s ease-out forwards';
    setTimeout(() => {
        notice.style.display = 'none';
        input.focus();
    }, 300);
}

const style = document.createElement('style');
style.textContent = '@keyframes fadeOut{from{opacity:1}to{opacity:0}}';
document.head.appendChild(style);

document.getElementById('mobile-notice')?.addEventListener('click', function (e) {
    if (e.target === this) dismissMobileNotice();
});

window.addEventListener('load', () => {
    showMobileNotice();
    updateWelcomeTimes();
    updateClockWidget();
    setInterval(updateWelcomeTimes, 1000);
    setInterval(updateClockWidget, 1000);
    terminal.style.display = 'flex';
    if (input) input.focus();
    animationComplete = true;
    updateTerminalSize();
    ThemeManager.load();
});

function updateTerminalSize() {
    const cols = Math.floor(terminal.offsetWidth / 8);
    const rows = Math.floor((terminal.offsetHeight - 30) / 18);
    const titleEl = document.getElementById('terminal-title');
    if (titleEl) titleEl.innerHTML = `<img src="./icon.png" alt="" class="terminal-title-icon">gaurav — zsh — ${cols}×${rows}`;
}

window.addEventListener('resize', updateTerminalSize);

const resizeObserver = new ResizeObserver(() => {
    updateTerminalSize();
});
resizeObserver.observe(terminal);

document.querySelectorAll('.macos-btn').forEach(button => {
    button.addEventListener('click', function () {
        const action = button.dataset.action;
        if (action === 'maximize') {
            if (terminal.classList.contains('maximized')) {
                terminal.classList.remove('maximized');
                terminal.style.width = originalDimensions.width;
                terminal.style.height = originalDimensions.height;
                terminal.style.transform = originalDimensions.transform;
                setTimeout(updateTerminalSize, 350);
            } else {
                originalDimensions = {
                    width: terminal.style.width || '',
                    height: terminal.style.height || '',
                    transform: terminal.style.transform || ''
                };
                terminal.classList.add('maximized');
                setTimeout(updateTerminalSize, 350);
            }
        } else if (action === 'minimize' || action === 'close') {
            terminal.classList.add('minimized');
            setTimeout(() => {
                terminal.style.display = 'none';
                if (!document.getElementById('reopen-message')) {
                    const reopenDiv = document.createElement('div');
                    reopenDiv.id = 'reopen-message';
                    reopenDiv.style = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;font-family:monospace;color:white;text-align:center;cursor:pointer;z-index:10001;padding:24px;box-sizing:border-box;background:transparent';
                    reopenDiv.innerHTML = "You've closed/minimized my portfolio, press anywhere to reopen";
                    document.body.appendChild(reopenDiv);
                    document.body.addEventListener('click', function reopenListener() {
                        const reopenMessage = document.getElementById('reopen-message');
                        if (reopenMessage) reopenMessage.remove();
                        terminal.style.display = 'flex';
                        setTimeout(() => {
                            terminal.classList.remove('minimized');
                            input.focus();
                        }, 10);
                        document.body.removeEventListener('click', reopenListener);
                    });
                }
            }, 300);
        }
    });
});

terminal.addEventListener('click', () => {
    if (!NanoEditor.active && !GameSuite.activeGame) {
        input.focus();
    }
});

// Sound feedback for typing
input.addEventListener('input', () => {
    terminalAudio.playClick(false);
});

input.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowUp') {
        event.preventDefault();
        const prev = SessionHistory.getPrevious();
        if (prev !== null) input.value = prev;
    } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        const next = SessionHistory.getNext();
        if (next !== null) input.value = next;
    } else if (event.key === 'Tab') {
        event.preventDefault();
        const allCommands = [...Object.keys(commands), 'theme', 'matrix', 'nano', 'snake', 'tetris', 'pong', 'sound', 'crt', 'ascii', 'history'];
        const matchingCommands = allCommands.filter(c => c.startsWith(input.value.toLowerCase()));
        if (matchingCommands.length === 1) input.value = matchingCommands[0];
    } else if (event.key === 'Enter') {
        // Enter sound
        terminalAudio.playClick(true);

        const commandInput = input.value;
        const rawCmd = commandInput.trim();
        const commandParts = rawCmd.split(/\s+/);
        const command = commandParts[0].toLowerCase();
        const arg = commandParts.slice(1).join(' ');

        if (command === 'cls' || command === 'clear') {
            while (outputContainer.children.length > 1) {
                outputContainer.removeChild(outputContainer.children[0]);
            }
            input.value = '';
            SessionHistory.add(rawCmd);
            return;
        }

        const newOutput = document.createElement('div');
        newOutput.classList.add('command-line');
        newOutput.innerHTML = `<span class="prompt" style="color:var(--text-secondary)">gaurav@Gauravs-MacBook-Pro ~ % </span><span style="color:#ccc">${commandInput}</span>`;

        const commandResult = document.createElement('div');
        commandResult.classList.add('command-output');
        SessionHistory.add(rawCmd);

        // Core / Extended Router
        if (commands[command]) {
            if (command === 'help') {
                commandResult.innerHTML = "<span style='color:var(--text-secondary)'>Here are all the commands you can use:</span><br><br>" +
                    "<span style='color:var(--accent-cyan)'>whoami</span> <span style='color:var(--text-muted)'>- Learn more about me</span><br>" +
                    "<span style='color:var(--accent-cyan)'>skills</span> <span style='color:var(--text-muted)'>- View programming languages & skills</span><br>" +
                    "<span style='color:var(--accent-cyan)'>github</span> <span style='color:var(--text-muted)'>- View GitHub profile</span><br>" +
                    "<span style='color:var(--accent-cyan)'>socials</span> <span style='color:var(--text-muted)'>- Social media & contact info</span><br>" +
                    "<span style='color:var(--accent-cyan)'>projects</span> <span style='color:var(--text-muted)'>- Current development work</span><br>" +
                    "<span style='color:var(--accent-cyan)'>theme &lt;name&gt;</span> <span style='color:var(--text-muted)'>- Switch theme: default, dracula, nord, catppuccin, synthwave, matrix</span><br>" +
                    "<span style='color:var(--accent-cyan)'>matrix / matrix off</span> <span style='color:var(--text-muted)'>- Turn full screen Matrix rain on/off</span><br>" +
                    "<span style='color:var(--accent-cyan)'>nano &lt;filename&gt;</span> <span style='color:var(--text-muted)'>- Launch mock terminal text editor</span><br>" +
                    "<span style='color:var(--accent-cyan)'>snake / tetris / pong</span> <span style='color:var(--text-muted)'>- Play retro arcade games in terminal</span><br>" +
                    "<span style='color:var(--accent-cyan)'>sound on / off</span> <span style='color:var(--text-muted)'>- Toggle keyboard clicking sounds</span><br>" +
                    "<span style='color:var(--accent-cyan)'>crt on / off</span> <span style='color:var(--text-muted)'>- Toggle monitor scanline curvature glow</span><br>" +
                    "<span style='color:var(--accent-cyan)'>ascii &lt;preset/text&gt;</span> <span style='color:var(--text-muted)'>- Render presets (robot, cat, computer, keyboard, github, skull) or custom text</span><br>" +
                    "<span style='color:var(--accent-cyan)'>history</span> <span style='color:var(--text-muted)'>- Display session command history</span><br>" +
                    "<span style='color:var(--accent-cyan)'>clear</span> <span style='color:var(--text-muted)'>- Clear the terminal screen</span><br>" +
                    "<span style='color:var(--accent-cyan)'>help</span> <span style='color:var(--text-muted)'>- Show this help menu</span><br><br>" +
                    "<span style='color:var(--text-muted)'>Tip: Use Tab for command auto-completion or Up/Down arrows for history</span>";
            } else {
                commandResult.innerHTML = commands[command];
            }
        } else if (command === '') {
            commandResult.innerHTML = '';
        } else if (command === 'theme') {
            if (arg) {
                if (ThemeManager.setTheme(arg)) {
                    commandResult.innerHTML = `<span>Theme updated to: <b>${arg}</b></span>`;
                } else {
                    commandResult.innerHTML = `<span class="error">Unknown theme: ${arg}</span><br><span>Available: default, dracula, nord, catppuccin, synthwave, matrix</span>`;
                }
            } else {
                commandResult.innerHTML = `<span>Current theme: ${ThemeManager.current}</span><br><span>Usage: theme &lt;name&gt;</span>`;
            }
        } else if (command === 'matrix') {
            if (arg === 'off') {
                ThemeManager.setTheme('default');
                commandResult.innerHTML = `<span>Matrix mode disabled. Returned to default theme.</span>`;
            } else {
                ThemeManager.setTheme('matrix');
                commandResult.innerHTML = `<span>Matrix mode enabled. Run 'matrix off' to disable.</span>`;
            }
        } else if (command === 'nano') {
            NanoEditor.open(arg);
            commandResult.innerHTML = `<span>Opening mock nano editor...</span>`;
        } else if (command === 'snake') {
            GameSuite.startSnake();
            commandResult.innerHTML = `<span>Launching Snake...</span>`;
        } else if (command === 'tetris') {
            GameSuite.startTetris();
            commandResult.innerHTML = `<span>Launching Tetris...</span>`;
        } else if (command === 'pong') {
            GameSuite.startPong();
            commandResult.innerHTML = `<span>Launching Pong...</span>`;
        } else if (command === 'sound') {
            if (arg === 'on') {
                terminalAudio.enabled = true;
                commandResult.innerHTML = `<span>Keyboard sound feedback enabled.</span>`;
            } else if (arg === 'off') {
                terminalAudio.enabled = false;
                commandResult.innerHTML = `<span>Keyboard sound feedback disabled.</span>`;
            } else {
                commandResult.innerHTML = `<span>Usage: sound on / off</span>`;
            }
        } else if (command === 'crt') {
            if (arg === 'on' || arg === 'off') {
                CrtMode.toggle(arg);
                commandResult.innerHTML = `<span>CRT Scanline Overlay turned ${arg}.</span>`;
            } else {
                commandResult.innerHTML = `<span>Usage: crt on / off</span>`;
            }
        } else if (command === 'history') {
            commandResult.innerHTML = SessionHistory.list.map((h, i) => ` ${i + 1}  ${h}`).join('<br>');
        } else if (command === 'ascii') {
            if (arg) {
                if (AsciiArt.presets[arg.toLowerCase()]) {
                    commandResult.innerHTML = `<pre style="color:var(--accent-cyan);line-height:1.2;font-size:12px">${AsciiArt.presets[arg.toLowerCase()]}</pre>`;
                } else {
                    commandResult.innerHTML = `<pre style="color:var(--accent-green);line-height:1.2;font-size:12px">${AsciiArt.renderText(arg)}</pre>`;
                }
            } else {
                commandResult.innerHTML = `<span>Usage: ascii &lt;preset&gt; or ascii &lt;text&gt;</span><br><span>Presets: robot, cat, computer, keyboard, github, skull</span>`;
            }
        } else if (EasterEggs[commandInput.toLowerCase()]) {
            const egg = EasterEggs[commandInput.toLowerCase()];
            commandResult.innerHTML = typeof egg === 'function' ? egg() : egg;
        } else if (EasterEggs[command]) {
            const egg = EasterEggs[command];
            commandResult.innerHTML = typeof egg === 'function' ? egg() : egg;
        } else {
            commandResult.innerHTML = `<span class="error">zsh: command not found: ${commandInput}</span><br><span style="color:var(--text-muted)">Type 'help' to see available commands</span>`;
        }

        outputContainer.insertBefore(newOutput, input.parentElement);
        outputContainer.insertBefore(commandResult, input.parentElement);
        outputContainer.insertBefore(document.createElement('br'), input.parentElement);
        input.value = '';
        outputContainer.scrollTop = outputContainer.scrollHeight;
    }
});

topbar.addEventListener('mousedown', function (event) {
    if (event.button !== 0 || isMobile()) return;
    event.preventDefault();
    isDragging = true;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragStartTransX = dragTranslateX;
    dragStartTransY = dragTranslateY;
    terminal.classList.add('dragging');
});

topbar.addEventListener('dblclick', function () {
    if (terminal.classList.contains('maximized') || isMobile()) return;
    dragTranslateX = 0;
    dragTranslateY = 0;
    terminal.style.transition = 'all .3s ease-out';
    terminal.style.transform = 'translate(0, 0)';
    setTimeout(() => terminal.style.transition = 'all .3s ease-in-out', 300);
});

document.addEventListener('mousemove', function (event) {
    if (isDragging && !terminal.classList.contains('maximized')) {
        dragTranslateX = dragStartTransX + (event.clientX - dragStartX);
        dragTranslateY = dragStartTransY + (event.clientY - dragStartY);
        terminal.style.transition = 'none';
        terminal.style.transform = `translate(${dragTranslateX}px, ${dragTranslateY}px)`;
    }
});

document.addEventListener('mouseup', function () {
    if (isDragging) {
        isDragging = false;
        terminal.classList.remove('dragging');
        terminal.style.transition = 'all .3s ease-in-out';
    }
});

document.addEventListener('mouseleave', function () {
    if (isDragging) {
        isDragging = false;
        terminal.classList.remove('dragging');
        terminal.style.transition = 'all .3s ease-in-out';
    }
});

document.querySelector('.resize-handle').addEventListener('mousedown', function (event) {
    if (terminal.classList.contains('maximized') || isMobile()) return;
    event.preventDefault();
    isResizing = true;
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = terminal.offsetWidth;
    const startHeight = terminal.offsetHeight;

    function resize(e) {
        if (!isResizing) return;
        terminal.style.transition = 'none';
        const minWidth = parseInt(getComputedStyle(terminal).minWidth) || 250;
        const minHeight = parseInt(getComputedStyle(terminal).minHeight) || 200;
        terminal.style.width = `${Math.max(minWidth, startWidth + (e.clientX - startX))}px`;
        terminal.style.height = `${Math.max(minHeight, startHeight + (e.clientY - startY))}px`;
    }

    function stopResize() {
        if (isResizing) {
            isResizing = false;
            setTimeout(() => terminal.style.transition = 'all .3s ease-in-out', 50);
            document.removeEventListener('mousemove', resize);
            document.removeEventListener('mouseup', stopResize);
        }
    }

    document.addEventListener('mousemove', resize);
    document.addEventListener('mouseup', stopResize);
});

let currentScale = 1;
const layoutWrapper = document.querySelector('.layout-wrapper');

document.addEventListener('keydown', function (e) {
    if (!(e.metaKey || e.ctrlKey)) return;
    if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        currentScale = Math.min(currentScale + 0.1, 1);
        layoutWrapper.style.transform = currentScale === 1 ? '' : `scale(${currentScale})`;
        setTimeout(updateTerminalSize, 200);
    } else if (e.key === '-') {
        e.preventDefault();
        currentScale = Math.max(currentScale - 0.1, 0.3);
        layoutWrapper.style.transform = `scale(${currentScale})`;
        setTimeout(updateTerminalSize, 200);
    } else if (e.key === '0') {
        e.preventDefault();
        currentScale = 1;
        layoutWrapper.style.transform = '';
        setTimeout(updateTerminalSize, 200);
    }
});

document.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        if (e.deltaY < 0) {
            currentScale = Math.min(currentScale + 0.05, 1);
        } else {
            currentScale = Math.max(currentScale - 0.05, 0.3);
        }
        layoutWrapper.style.transform = currentScale === 1 ? '' : `scale(${currentScale})`;
        setTimeout(updateTerminalSize, 200);
    }
}, { passive: false });
