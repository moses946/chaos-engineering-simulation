/**
 * chaos-engine.js — Core chaos experiment engine with fault injection + recovery
 */
class ChaosEngine {
    constructor(topology, metrics, timeline) {
        this.topology = topology;
        this.metrics = metrics;
        this.timeline = timeline;
        this.running = false;
        this.experiment = null;
        this.timers = [];
        this.monkeyInterval = null;
        this.onStateChange = null; // callback
    }

    /**
     * Start a chaos experiment
     * @param {Object} config - { type, target, intensity, duration, autoRecover }
     */
    start(config) {
        if (this.running) return;
        this.running = true;
        this.experiment = { ...config, startTime: Date.now() };
        this._emitState('running');

        // Pick target
        let targetIds = [];
        if (config.target === 'random') {
            const healthy = this.topology.nodes.filter(n => n.status === 'healthy');
            if (healthy.length === 0) {
                this.timeline.addEntry('info', 'No healthy services available to target!');
                this.stop();
                return;
            }
            targetIds = [healthy[Math.floor(Math.random() * healthy.length)].id];
        } else {
            targetIds = [config.target];
        }

        this.experiment.targets = targetIds;
        const targetName = this.topology.getNode(targetIds[0])?.name || targetIds[0];

        // Phase 1: Steady State
        this.timeline.addEntry('info', `📋 <strong>Steady State:</strong> Baseline metrics captured. System operating normally.`);

        // Phase 2: Hypothesis
        this._delay(() => {
            this.timeline.addEntry('info', `🔬 <strong>Hypothesis:</strong> The system will ${this._hypothesisText(config.type)} when <strong>${targetName}</strong> is impacted.`);
        }, 800);

        // Phase 3: Inject Fault
        this._delay(() => {
            this._injectFault(config.type, targetIds, config.intensity);
            this.timeline.addEntry('injection', `💥 <strong>${this._faultLabel(config.type)}</strong> injected into <strong>${targetName}</strong> (intensity: ${this._intensityLabel(config.intensity)})`);
        }, 1600);

        // Phase 4: Observe
        this._delay(() => {
            this.timeline.addEntry('detection', `🔍 <strong>Detection:</strong> Monitoring systems detected anomaly in <strong>${targetName}</strong>`);
            this._applyMetricImpact(config.type, config.intensity);
        }, 3000);

        // Cascade effects for severe experiments
        if (config.intensity >= 3 || config.type === 'cascade-failure' || config.type === 'zone-outage') {
            this._delay(() => {
                this._cascadeEffect(config.type, targetIds[0], config.intensity);
            }, 4500);
        }

        // Phase 5: End + Recovery
        this._delay(() => {
            if (config.autoRecover) {
                this._startRecovery(targetIds, config.type);
            } else {
                this.timeline.addEntry('info', `⏱️ Experiment completed. Auto-recovery disabled — manual intervention required.`);
                this.running = false;
                this._emitState('completed');
            }
        }, config.duration * 1000);
    }

    stop() {
        this.timers.forEach(t => clearTimeout(t));
        this.timers = [];
        this.running = false;
        this.experiment = null;
        this._emitState('idle');
        this.timeline.addEntry('info', '⏹️ Experiment manually stopped.');
    }

    reset() {
        this.stop();
        this.topology.resetAll();
        this.metrics.reset();
        this.timeline.addEntry('info', '🔄 System fully reset to nominal state.');
        this._emitState('idle');
    }

    startChaosMonkey(intervalSec = 8) {
        if (this.monkeyInterval) return;
        this.timeline.addEntry('info', '🐒 <strong>Chaos Monkey Mode activated!</strong> Random faults will be injected continuously.');
        this.monkeyInterval = setInterval(() => {
            if (!this.running) {
                const types = ['instance-kill', 'latency', 'network-partition', 'resource-exhaustion'];
                const type = types[Math.floor(Math.random() * types.length)];
                this.start({
                    type,
                    target: 'random',
                    intensity: Math.floor(Math.random() * 2) + 1,
                    duration: 5 + Math.floor(Math.random() * 6),
                    autoRecover: true,
                });
            }
        }, intervalSec * 1000);
    }

    stopChaosMonkey() {
        if (this.monkeyInterval) {
            clearInterval(this.monkeyInterval);
            this.monkeyInterval = null;
            this.timeline.addEntry('info', '🐒 Chaos Monkey Mode deactivated.');
        }
    }

    // === PRIVATE ===

    _delay(fn, ms) {
        const t = setTimeout(fn, ms);
        this.timers.push(t);
    }

    _emitState(state) {
        if (this.onStateChange) this.onStateChange(state, this.experiment);
    }

    _injectFault(type, targetIds, intensity) {
        switch (type) {
            case 'instance-kill':
                targetIds.forEach(id => this.topology.setNodeStatus(id, 'failed'));
                break;
            case 'latency':
                targetIds.forEach(id => {
                    this.topology.setNodeStatus(id, 'degraded');
                    this.topology.setNodeLatency(id, 3 + intensity * 5);
                });
                break;
            case 'network-partition':
                targetIds.forEach(id => {
                    this.topology.setNodeStatus(id, 'degraded');
                    // Deactivate edges connected to this node
                    this.topology.edges.forEach(e => {
                        if (e.from.id === id || e.to.id === id) {
                            this.topology.setEdgeActive(e.from.id, e.to.id, false);
                        }
                    });
                });
                break;
            case 'resource-exhaustion':
                targetIds.forEach(id => {
                    this.topology.setNodeStatus(id, 'degraded');
                    this.topology.setNodeCPU(id, 0.85 + intensity * 0.05);
                });
                break;
            case 'cascade-failure':
                targetIds.forEach(id => this.topology.setNodeStatus(id, 'failed'));
                break;
            case 'zone-outage': {
                const targetNode = this.topology.getNode(targetIds[0]);
                if (targetNode) {
                    const zone = targetNode.zone;
                    this.topology.nodes
                        .filter(n => n.zone === zone)
                        .forEach(n => {
                            this.topology.setNodeStatus(n.id, 'failed');
                            targetIds.push(n.id);
                        });
                    this.timeline.addEntry('injection', `🌍 All services in <strong>Zone ${zone}</strong> are now offline!`);
                }
                break;
            }
        }
    }

    _cascadeEffect(type, sourceId, intensity) {
        // Find downstream dependencies
        const affected = new Set();
        const sourceNode = this.topology.getNode(sourceId);
        if (!sourceNode) return;

        this.topology.edges.forEach(edge => {
            if (edge.from.id === sourceId && edge.to.status === 'healthy') {
                affected.add(edge.to.id);
            }
            if (edge.to.id === sourceId && edge.from.status === 'healthy') {
                affected.add(edge.from.id);
            }
        });

        if (affected.size > 0) {
            const names = Array.from(affected).map(id => this.topology.getNode(id)?.name).join(', ');
            this.timeline.addEntry('detection', `⚠️ <strong>Cascade detected:</strong> Degraded performance spreading to <strong>${names}</strong>`);
            affected.forEach(id => {
                this.topology.setNodeStatus(id, 'degraded');
                this.topology.setNodeLatency(id, 2 + intensity);
            });
        }
    }

    _startRecovery(targetIds, type) {
        // Collect all affected nodes
        const allAffected = this.topology.nodes.filter(n => n.status !== 'healthy');
        const recoveryNodes = allAffected.map(n => n.id);

        this.timeline.addEntry('recovery', `🔧 <strong>Recovery initiated:</strong> Auto-recovery healing ${recoveryNodes.length} service(s)...`);

        // Set all to recovering
        recoveryNodes.forEach(id => {
            this.topology.setNodeStatus(id, 'recovering');
            this.topology.setNodeLatency(id, 1);
            this.topology.setNodeCPU(id, 0.5);
        });

        // Re-activate edges
        this.topology.edges.forEach(e => {
            this.topology.setEdgeActive(e.from.id, e.to.id, true);
        });

        // Progressively recover each node
        recoveryNodes.forEach((id, i) => {
            this._delay(() => {
                this.topology.setNodeStatus(id, 'healthy');
                this.topology.setNodeCPU(id, 0.2 + Math.random() * 0.2);
                const name = this.topology.getNode(id)?.name || id;
                this.timeline.addEntry('resolution', `✅ <strong>${name}</strong> back to healthy state.`);
            }, 1500 + i * 800);
        });

        // Final resolution
        this._delay(() => {
            this.metrics.reset();
            this.timeline.addEntry('resolution', `🎉 <strong>All services recovered.</strong> System back to steady state.`);
            this.running = false;
            this._emitState('idle');
        }, 1500 + recoveryNodes.length * 800 + 500);
    }

    _applyMetricImpact(type, intensity) {
        const factor = intensity;
        switch (type) {
            case 'instance-kill':
                this.metrics.impact({ latency: 3 * factor, errorRate: 5 * factor, throughput: -20 * factor, health: -15 * factor });
                break;
            case 'latency':
                this.metrics.impact({ latency: 10 * factor, errorRate: 1 * factor, throughput: -10 * factor, health: -8 * factor });
                break;
            case 'network-partition':
                this.metrics.impact({ latency: 5 * factor, errorRate: 8 * factor, throughput: -25 * factor, health: -12 * factor });
                break;
            case 'resource-exhaustion':
                this.metrics.impact({ latency: 8 * factor, errorRate: 3 * factor, throughput: -15 * factor, health: -10 * factor });
                break;
            case 'cascade-failure':
                this.metrics.impact({ latency: 15 * factor, errorRate: 12 * factor, throughput: -40 * factor, health: -30 * factor });
                break;
            case 'zone-outage':
                this.metrics.impact({ latency: 20 * factor, errorRate: 15 * factor, throughput: -50 * factor, health: -40 * factor });
                break;
        }
    }

    _hypothesisText(type) {
        const map = {
            'instance-kill': 'maintain availability through redundancy',
            'latency': 'gracefully degrade under increased latency',
            'network-partition': 'handle network isolation and failover correctly',
            'resource-exhaustion': 'remain responsive under resource pressure',
            'cascade-failure': 'contain failures without cascading collapse',
            'zone-outage': 'failover to secondary zones seamlessly',
        };
        return map[type] || 'handle the fault gracefully';
    }

    _faultLabel(type) {
        const map = {
            'instance-kill': 'Instance Kill',
            'latency': 'Latency Injection',
            'network-partition': 'Network Partition',
            'resource-exhaustion': 'Resource Exhaustion',
            'cascade-failure': 'Cascade Failure',
            'zone-outage': 'Zone Outage',
        };
        return map[type] || type;
    }

    _intensityLabel(level) {
        return ['', 'Mild', 'Moderate', 'Severe'][level] || 'Unknown';
    }
}
