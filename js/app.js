/**
 * app.js — Application orchestrator
 * Initializes all modules and wires them together
 */
(function () {
    'use strict';

    // Initialize modules
    const timeline = new Timeline('timeline-entries');
    const metrics = new MetricsManager();
    const topology = new TopologyRenderer('topology-canvas');
    const chaosEngine = new ChaosEngine(topology, metrics, timeline);

    // DOM refs
    const experimentType = document.getElementById('experiment-type');
    const targetService = document.getElementById('target-service');
    const intensitySlider = document.getElementById('intensity-slider');
    const intensityValue = document.getElementById('intensity-value');
    const durationSlider = document.getElementById('duration-slider');
    const durationValue = document.getElementById('duration-value');
    const autoRecovery = document.getElementById('auto-recovery');
    const chaosMonkeyMode = document.getElementById('chaos-monkey-mode');
    const btnUnleash = document.getElementById('btn-unleash');
    const btnStop = document.getElementById('btn-stop');
    const btnReset = document.getElementById('btn-reset');
    const presetGrid = document.getElementById('preset-grid');
    const statusBadge = document.getElementById('experiment-status-badge');
    const systemStatus = document.getElementById('system-status');

    // Populate target service dropdown
    topology.getServiceNames().forEach(svc => {
        const opt = document.createElement('option');
        opt.value = svc.id;
        opt.textContent = svc.name;
        targetService.appendChild(opt);
    });

    // Render presets
    ChaosPresets.renderPresetGrid(presetGrid, (preset) => {
        experimentType.value = preset.type;
        targetService.value = preset.target;
        intensitySlider.value = preset.intensity;
        durationSlider.value = preset.duration;
        _updateSliderLabels();
    });

    // Slider labels
    function _updateSliderLabels() {
        const iLabels = ['', 'Mild', 'Moderate', 'Severe'];
        intensityValue.textContent = iLabels[intensitySlider.value] || '';
        durationValue.textContent = durationSlider.value + 's';
    }

    intensitySlider.addEventListener('input', _updateSliderLabels);
    durationSlider.addEventListener('input', _updateSliderLabels);
    _updateSliderLabels();

    // Unleash Chaos
    btnUnleash.addEventListener('click', () => {
        const config = {
            type: experimentType.value,
            target: targetService.value,
            intensity: parseInt(intensitySlider.value),
            duration: parseInt(durationSlider.value),
            autoRecover: autoRecovery.checked,
        };
        chaosEngine.start(config);
    });

    // Stop
    btnStop.addEventListener('click', () => {
        chaosEngine.stop();
    });

    // Reset
    btnReset.addEventListener('click', () => {
        chaosEngine.reset();
    });

    // Chaos Monkey toggle
    chaosMonkeyMode.addEventListener('change', () => {
        if (chaosMonkeyMode.checked) {
            chaosEngine.startChaosMonkey(10);
        } else {
            chaosEngine.stopChaosMonkey();
        }
    });

    // State change handler
    chaosEngine.onStateChange = (state, experiment) => {
        switch (state) {
            case 'running':
                btnUnleash.disabled = true;
                btnStop.disabled = false;
                statusBadge.textContent = 'RUNNING';
                statusBadge.classList.add('running');
                _updateSystemStatus('danger', 'Fault Injected');
                break;
            case 'idle':
            case 'completed':
                btnUnleash.disabled = false;
                btnStop.disabled = true;
                statusBadge.textContent = 'IDLE';
                statusBadge.classList.remove('running');
                _updateSystemStatus('healthy', 'All Systems Nominal');
                break;
        }
    };

    function _updateSystemStatus(level, text) {
        systemStatus.className = 'system-status';
        if (level === 'danger') systemStatus.classList.add('danger');
        else if (level === 'warning') systemStatus.classList.add('warning');
        systemStatus.querySelector('.status-text').textContent = text;
    }

    // Periodic metrics update from topology
    setInterval(() => {
        const healthy = topology.getHealthyCount();
        const total = topology.getTotalCount();
        metrics.updateActiveServices(healthy, total);

        // Update system status based on health
        const healthPct = (healthy / total) * 100;
        if (!chaosEngine.running) {
            if (healthPct < 50) {
                _updateSystemStatus('danger', `Critical: ${healthy}/${total} services`);
            } else if (healthPct < 100) {
                _updateSystemStatus('warning', `Degraded: ${healthy}/${total} services`);
            } else {
                _updateSystemStatus('healthy', 'All Systems Nominal');
            }
        }
    }, 1000);

    // Start topology animation
    topology.start();

    // Welcome log
    timeline.addEntry('info', '🚀 <strong>Chaos Lab initialized.</strong> Distributed system topology loaded with 8 microservices across 2 availability zones.');
    timeline.addEntry('info', '💡 <strong>Tip:</strong> Select a preset or configure a custom experiment, then click <strong>Unleash Chaos</strong> to begin!');

})();
