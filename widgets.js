/**
 * Widgets Interactive Logic: Quotes, Activities Accordion, Lightbox, Simulated Spotify Player, World Map
 */

// Rotating Quotes
const QuotesWidget = {
    list: [
        { text: "The best way to predict the future is to invent it.", author: "Alan Kay" },
        { text: "Talk is cheap. Show me the code.", author: "Linus Torvalds" },
        { text: "Simplicity is the soul of efficiency.", author: "Austin Freeman" },
        { text: "It always seems impossible until it's done.", author: "Nelson Mandela" },
        { text: "The screen is a window through which one sees a virtual world.", author: "Ivan Sutherland" }
    ],
    index: 0,
    timer: null,

    start() {
        const textEl = document.getElementById('quote-text');
        const authorEl = document.getElementById('quote-author');
        if (!textEl || !authorEl) return;

        const rotate = () => {
            textEl.style.opacity = '0';
            authorEl.style.opacity = '0';

            setTimeout(() => {
                this.index = (this.index + 1) % this.list.length;
                const quote = this.list[this.index];
                textEl.textContent = `"${quote.text}"`;
                authorEl.textContent = `— ${quote.author}`;
                textEl.style.opacity = '1';
                authorEl.style.opacity = '1';
            }, 500);
        };

        this.timer = setInterval(rotate, 6000);
    }
};

// Accordion (Activities & Leadership Expandable Cards)
function initActivitiesAccordion() {
    const headers = document.querySelectorAll('.activity-header');
    headers.forEach(header => {
        header.addEventListener('click', () => {
            const card = header.parentElement;
            const wasExpanded = card.classList.contains('expanded');

            // Collapse all others
            document.querySelectorAll('.activity-card').forEach(c => {
                c.classList.remove('expanded');
            });

            if (!wasExpanded) {
                card.classList.add('expanded');
            }
        });
    });
}

// Simulated Music Player
const SpotifyPlayer = {
    isPlaying: true,
    tracks: [
        { title: "Starboy", artist: "The Weeknd", duration: "3:50" },
        { title: "Blinding Lights", artist: "The Weeknd", duration: "3:20" },
        { title: "One Dance", artist: "Drake", duration: "2:54" },
        { title: "Mockingbird", artist: "Eminem", duration: "4:11" },
        { title: "Sweater Weather", artist: "The Neighbourhood", duration: "4:00" }
    ],
    index: 0,

    init() {
        const playBtn = document.getElementById('music-play-btn');
        const prevBtn = document.getElementById('music-prev-btn');
        const nextBtn = document.getElementById('music-next-btn');
        const vinyl = document.getElementById('spotify-vinyl');
        const titleEl = document.getElementById('now-playing-title');
        const artistEl = document.getElementById('now-playing-artist');

        if (!playBtn) return;

        const updateUI = () => {
            const track = this.tracks[this.index];
            titleEl.textContent = track.title;
            artistEl.textContent = track.artist;
            if (this.isPlaying) {
                vinyl.style.animationPlayState = 'running';
                playBtn.className = "fa-solid fa-circle-pause";
            } else {
                vinyl.style.animationPlayState = 'paused';
                playBtn.className = "fa-solid fa-circle-play";
            }
        };

        playBtn.addEventListener('click', () => {
            this.isPlaying = !this.isPlaying;
            updateUI();
        });

        prevBtn.addEventListener('click', () => {
            this.index = (this.index - 1 + this.tracks.length) % this.tracks.length;
            updateUI();
        });

        nextBtn.addEventListener('click', () => {
            this.index = (this.index + 1) % this.tracks.length;
            updateUI();
        });

        updateUI();
    }
};

// Photo Gallery Lightbox
const GalleryLightbox = {
    init() {
        const items = document.querySelectorAll('.gallery-item');
        const lightbox = document.getElementById('lightbox-overlay');
        const closeBtn = document.getElementById('lightbox-close-btn');
        const placeholder = document.getElementById('lightbox-placeholder-content');

        if (!lightbox) return;

        items.forEach(item => {
            item.addEventListener('click', () => {
                const label = item.querySelector('.gallery-item-placeholder span').textContent;
                placeholder.innerHTML = `
                    <div class="lightbox-placeholder">
                        <i class="fa-regular fa-image" style="font-size: 60px; color: var(--accent-cyan); margin-bottom: 20px;"></i>
                        <span style="font-size: 16px; font-weight: bold; color: #fff;">${label}</span>
                        <span style="font-size: 12px; color: var(--text-muted); margin-top: 8px;">(High resolution placeholder)</span>
                    </div>
                `;
                lightbox.style.display = 'flex';
            });
        });

        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox || e.target === closeBtn || closeBtn.contains(e.target)) {
                lightbox.style.display = 'none';
            }
        });
    }
};

// Interactive World Map Widget
const WorldMapWidget = {
    pins: [
        { id: 'austin', name: 'Austin, TX', country: 'USA', notes: 'Home. Current focus is Robotics and AI.', x: 175, y: 145 },
        { id: 'toronto', name: 'Toronto', country: 'Canada', notes: 'Visited family, beautiful place.', x: 200, y: 110 },
        { id: 'london', name: 'London', country: 'UK', notes: 'Explored historic landmarks.', x: 380, y: 95 },
        { id: 'paris', name: 'Paris', country: 'France', notes: 'Art, culture, and architecture.', x: 395, y: 108 },
        { id: 'tokyo', name: 'Tokyo', country: 'Japan', notes: 'Fascinated by advanced robotics and tech.', x: 740, y: 135 }
    ],

    init() {
        const svg = document.getElementById('world-map-svg');
        const tooltip = document.getElementById('map-tooltip');
        if (!svg || !tooltip) return;

        // Render Pins
        this.pins.forEach(pin => {
            // Pulse circle
            const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            pulse.setAttribute('cx', pin.x);
            pulse.setAttribute('cy', pin.y);
            pulse.setAttribute('r', '6');
            pulse.setAttribute('class', 'map-pin-pulse');
            svg.appendChild(pulse);

            // Clickable dot pin
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('cx', pin.x);
            circle.setAttribute('cy', pin.y);
            circle.setAttribute('r', '5');
            circle.setAttribute('class', 'map-pin');
            circle.setAttribute('data-id', pin.id);
            
            // Hover/Click details
            circle.addEventListener('click', (e) => {
                e.stopPropagation();
                
                // Set Zoom Animation
                svg.style.transition = 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
                svg.style.transformOrigin = `${pin.x}px ${pin.y}px`;
                svg.style.transform = 'scale(2.2)';

                tooltip.innerHTML = `
                    <div class="map-tooltip-title">${pin.name}, ${pin.country}</div>
                    <div class="map-tooltip-desc">${pin.notes}</div>
                `;
                tooltip.style.display = 'block';
            });

            svg.appendChild(circle);
        });

        // Click map background to zoom back out
        svg.addEventListener('click', () => {
            svg.style.transform = 'scale(1)';
            tooltip.style.display = 'none';
        });
    }
};

// Global initializer
window.addEventListener('load', () => {
    QuotesWidget.start();
    initActivitiesAccordion();
    SpotifyPlayer.init();
    GalleryLightbox.init();
    WorldMapWidget.init();
});
