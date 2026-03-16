/**
 * presets.js — Netflix Simian Army-inspired chaos experiment presets
 */
const ChaosPresets = {
    presets: [
        {
            id: 'chaos-monkey',
            name: 'Chaos Monkey',
            icon: '🐒',
            description: 'Randomly terminates a single service instance',
            type: 'instance-kill',
            target: 'random',
            intensity: 2,
            duration: 10
        },
        {
            id: 'latency-monkey',
            name: 'Latency Monkey',
            icon: '🕐',
            description: 'Injects network latency into a service',
            type: 'latency',
            target: 'random',
            intensity: 2,
            duration: 15
        },
        {
            id: 'chaos-gorilla',
            name: 'Chaos Gorilla',
            icon: '🦍',
            description: 'Simulates an entire availability zone failure',
            type: 'zone-outage',
            target: 'random',
            intensity: 3,
            duration: 20
        },
        {
            id: 'chaos-kong',
            name: 'Chaos Kong',
            icon: '👑',
            description: 'Full region outage — tests complete disaster recovery',
            type: 'cascade-failure',
            target: 'random',
            intensity: 3,
            duration: 25
        }
    ],

    getPreset(id) {
        return this.presets.find(p => p.id === id);
    },

    renderPresetGrid(container, onSelect) {
        container.innerHTML = '';
        this.presets.forEach(preset => {
            const card = document.createElement('div');
            card.className = 'preset-card';
            card.dataset.presetId = preset.id;
            card.innerHTML = `
                <div class="preset-icon">${preset.icon}</div>
                <div class="preset-name">${preset.name}</div>
            `;
            card.title = preset.description;
            card.addEventListener('click', () => {
                container.querySelectorAll('.preset-card').forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                onSelect(preset);
            });
            container.appendChild(card);
        });
    }
};
