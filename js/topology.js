/**
 * topology.js — Canvas-based service topology renderer
 * Renders a Netflix-like microservices architecture graph with animated traffic and health states
 */
class TopologyRenderer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.nodes = [];
        this.edges = [];
        this.particles = [];
        this.hoveredNode = null;
        this.animFrameId = null;
        this.time = 0;
        this.dpr = window.devicePixelRatio || 1;

        this._initServices();
        this._resize();
        window.addEventListener('resize', () => this._resize());
        this.canvas.addEventListener('mousemove', (e) => this._onMouseMove(e));
        this.canvas.addEventListener('mouseleave', () => this._onMouseLeave());
    }

    _initServices() {
        // Define service nodes
        this.serviceDefinitions = [
            { id: 'api-gateway', name: 'API Gateway',        icon: '🌐', zone: 'A', tier: 'edge' },
            { id: 'user-svc',    name: 'User Service',       icon: '👤', zone: 'A', tier: 'app' },
            { id: 'rec-engine',  name: 'Recommendation Engine', icon: '🧠', zone: 'A', tier: 'app' },
            { id: 'content-cat', name: 'Content Catalog',    icon: '📦', zone: 'B', tier: 'app' },
            { id: 'cdn',         name: 'CDN Edge',           icon: '⚡', zone: 'B', tier: 'edge' },
            { id: 'auth-svc',    name: 'Auth Service',       icon: '🔐', zone: 'A', tier: 'app' },
            { id: 'db-primary',  name: 'Database Primary',   icon: '🗄️', zone: 'A', tier: 'data' },
            { id: 'cache',       name: 'Redis Cache',        icon: '💾', zone: 'B', tier: 'data' },
        ];

        // Define edges (service connections)
        this.edgeDefinitions = [
            { from: 'api-gateway', to: 'user-svc' },
            { from: 'api-gateway', to: 'auth-svc' },
            { from: 'api-gateway', to: 'content-cat' },
            { from: 'user-svc',    to: 'rec-engine' },
            { from: 'user-svc',    to: 'db-primary' },
            { from: 'rec-engine',  to: 'content-cat' },
            { from: 'rec-engine',  to: 'cache' },
            { from: 'content-cat', to: 'cdn' },
            { from: 'content-cat', to: 'db-primary' },
            { from: 'auth-svc',    to: 'db-primary' },
            { from: 'auth-svc',    to: 'cache' },
            { from: 'cdn',         to: 'cache' },
        ];
    }

    _resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.width = rect.width;
        this.height = rect.height;
        this.canvas.width = this.width * this.dpr;
        this.canvas.height = this.height * this.dpr;
        this.canvas.style.width = this.width + 'px';
        this.canvas.style.height = this.height + 'px';
        this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this._layoutNodes();
    }

    _layoutNodes() {
        const cx = this.width / 2;
        const cy = this.height / 2;
        const radiusX = Math.min(this.width * 0.35, 280);
        const radiusY = Math.min(this.height * 0.35, 200);

        this.nodes = this.serviceDefinitions.map((svc, i) => {
            const angle = (i / this.serviceDefinitions.length) * Math.PI * 2 - Math.PI / 2;
            return {
                ...svc,
                x: cx + Math.cos(angle) * radiusX,
                y: cy + Math.sin(angle) * radiusY,
                radius: 30,
                status: 'healthy',      // healthy | degraded | failed | recovering
                pulsePhase: Math.random() * Math.PI * 2,
                shakeTime: 0,
                shakeIntensity: 0,
                latencyMultiplier: 1,
                cpuLoad: 0.2 + Math.random() * 0.2,
            };
        });

        this.edges = this.edgeDefinitions.map(e => ({
            from: this.nodes.find(n => n.id === e.from),
            to: this.nodes.find(n => n.id === e.to),
            active: true,
            trafficRate: 0.6 + Math.random() * 0.4,
        }));
    }

    getNode(id) {
        return this.nodes.find(n => n.id === id);
    }

    getServiceIds() {
        return this.serviceDefinitions.map(s => s.id);
    }

    getServiceNames() {
        return this.serviceDefinitions.map(s => ({ id: s.id, name: s.name }));
    }

    start() {
        if (!this.animFrameId) this._animate();
    }

    stop() {
        if (this.animFrameId) {
            cancelAnimationFrame(this.animFrameId);
            this.animFrameId = null;
        }
    }

    _animate() {
        this.time += 0.016;
        this._spawnParticles();
        this._updateParticles();
        this._draw();
        this.animFrameId = requestAnimationFrame(() => this._animate());
    }

    _spawnParticles() {
        this.edges.forEach(edge => {
            if (!edge.active) return;
            if (Math.random() < edge.trafficRate * 0.15) {
                const fromNode = edge.from;
                const toNode = edge.to;
                // Don't spawn if source is failed
                if (fromNode.status === 'failed') return;

                this.particles.push({
                    x: fromNode.x,
                    y: fromNode.y,
                    targetX: toNode.x,
                    targetY: toNode.y,
                    progress: 0,
                    speed: 0.008 + Math.random() * 0.012,
                    color: toNode.status === 'failed' ? '#ef4444' :
                           toNode.status === 'degraded' ? '#f59e0b' : '#00f0ff',
                    size: 2 + Math.random() * 1.5,
                });
            }
        });
    }

    _updateParticles() {
        this.particles = this.particles.filter(p => {
            p.progress += p.speed;
            p.x = p.x + (p.targetX - p.x) * p.speed * 3;
            p.y = p.y + (p.targetY - p.y) * p.speed * 3;
            return p.progress < 1;
        });

        // Cap particles
        if (this.particles.length > 300) {
            this.particles = this.particles.slice(-200);
        }

        // Update node shaking
        this.nodes.forEach(n => {
            if (n.shakeTime > 0) {
                n.shakeTime -= 0.016;
            }
        });
    }

    _draw() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.width, this.height);

        // Draw grid pattern (subtle)
        this._drawGrid(ctx);

        // Draw zone backgrounds
        this._drawZones(ctx);

        // Draw edges
        this.edges.forEach(edge => this._drawEdge(ctx, edge));

        // Draw particles
        this.particles.forEach(p => this._drawParticle(ctx, p));

        // Draw nodes
        this.nodes.forEach(node => this._drawNode(ctx, node));
    }

    _drawGrid(ctx) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.015)';
        ctx.lineWidth = 1;
        const step = 40;
        for (let x = 0; x < this.width; x += step) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.height);
            ctx.stroke();
        }
        for (let y = 0; y < this.height; y += step) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.width, y);
            ctx.stroke();
        }
    }

    _drawZones(ctx) {
        // Zone A (left half)
        const cx = this.width / 2;
        ctx.fillStyle = 'rgba(0, 240, 255, 0.008)';
        ctx.fillRect(30, 50, cx - 40, this.height - 80);
        ctx.fillStyle = 'rgba(139, 92, 246, 0.008)';
        ctx.fillRect(cx + 10, 50, cx - 40, this.height - 80);

        ctx.font = '600 10px Inter';
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillText('ZONE A', 40, 65);
        ctx.fillText('ZONE B', cx + 20, 65);
    }

    _drawEdge(ctx, edge) {
        const from = edge.from;
        const to = edge.to;

        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);

        if (!edge.active) {
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
            ctx.setLineDash([6, 6]);
        } else if (to.status === 'failed' || from.status === 'failed') {
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.2)';
            ctx.setLineDash([]);
        } else if (to.status === 'degraded' || from.status === 'degraded') {
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.15)';
            ctx.setLineDash([]);
        } else {
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.1)';
            ctx.setLineDash([]);
        }

        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
    }

    _drawParticle(ctx, p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 1 - p.progress;
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    _drawNode(ctx, node) {
        let nx = node.x;
        let ny = node.y;

        // Shake effect
        if (node.shakeTime > 0) {
            const intensity = node.shakeIntensity * (node.shakeTime / 1);
            nx += (Math.random() - 0.5) * intensity * 8;
            ny += (Math.random() - 0.5) * intensity * 8;
        }

        const r = node.radius;
        const pulse = Math.sin(this.time * 2 + node.pulsePhase) * 0.15 + 1;
        const isHovered = this.hoveredNode === node;

        // Glow
        const statusColors = {
            healthy: { r: 16, g: 185, b: 129 },
            degraded: { r: 245, g: 158, b: 11 },
            failed: { r: 239, g: 68, b: 68 },
            recovering: { r: 59, g: 130, b: 246 }
        };
        const sc = statusColors[node.status];

        if (node.status !== 'healthy' || isHovered) {
            const glowRadius = r * 2 * pulse;
            const gradient = ctx.createRadialGradient(nx, ny, r * 0.5, nx, ny, glowRadius);
            gradient.addColorStop(0, `rgba(${sc.r}, ${sc.g}, ${sc.b}, 0.15)`);
            gradient.addColorStop(1, `rgba(${sc.r}, ${sc.g}, ${sc.b}, 0)`);
            ctx.fillStyle = gradient;
            ctx.fillRect(nx - glowRadius, ny - glowRadius, glowRadius * 2, glowRadius * 2);
        }

        // Outer ring
        ctx.beginPath();
        ctx.arc(nx, ny, r * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${sc.r}, ${sc.g}, ${sc.b}, ${isHovered ? 0.6 : 0.3})`;
        ctx.lineWidth = isHovered ? 2.5 : 1.5;
        ctx.stroke();

        // Inner circle
        ctx.beginPath();
        ctx.arc(nx, ny, r * 0.75, 0, Math.PI * 2);

        const bgGrad = ctx.createRadialGradient(nx, ny - r * 0.2, 0, nx, ny, r * 0.75);
        bgGrad.addColorStop(0, 'rgba(30, 41, 59, 0.95)');
        bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
        ctx.fillStyle = bgGrad;
        ctx.fill();
        ctx.strokeStyle = `rgba(${sc.r}, ${sc.g}, ${sc.b}, 0.4)`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Failed X overlay
        if (node.status === 'failed') {
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
            ctx.lineWidth = 3;
            const s = r * 0.35;
            ctx.beginPath();
            ctx.moveTo(nx - s, ny - s);
            ctx.lineTo(nx + s, ny + s);
            ctx.moveTo(nx + s, ny - s);
            ctx.lineTo(nx - s, ny + s);
            ctx.stroke();
        }

        // Icon
        ctx.font = `${r * 0.65}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = node.status === 'failed' ? 0.3 : 1;
        ctx.fillText(node.icon, nx, ny);
        ctx.globalAlpha = 1;

        // Label
        ctx.font = '500 10px Inter';
        ctx.textAlign = 'center';
        ctx.fillStyle = isHovered ? '#f1f5f9' : '#94a3b8';
        ctx.fillText(node.name, nx, ny + r + 14);

        // Status label
        if (node.status !== 'healthy') {
            ctx.font = 'bold 8px Inter';
            ctx.fillStyle = `rgb(${sc.r}, ${sc.g}, ${sc.b})`;
            ctx.fillText(node.status.toUpperCase(), nx, ny + r + 26);
        }
    }

    _onMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        let found = null;
        for (const node of this.nodes) {
            const dx = mx - node.x;
            const dy = my - node.y;
            if (Math.sqrt(dx * dx + dy * dy) < node.radius * 1.2) {
                found = node;
                break;
            }
        }

        if (found !== this.hoveredNode) {
            this.hoveredNode = found;
            this.canvas.style.cursor = found ? 'pointer' : 'default';

            const overlay = document.getElementById('topology-overlay');
            if (found) {
                overlay.style.display = 'block';
                overlay.style.left = (found.x + found.radius + 10) + 'px';
                overlay.style.top = (found.y - 20) + 'px';
                overlay.innerHTML = `
                    <div class="node-tooltip">
                        <div class="tt-name">${found.icon} ${found.name}</div>
                        <div class="tt-status" style="color: ${this._statusColor(found.status)}">${found.status}</div>
                        <div class="tt-info">
                            <span>Zone: ${found.zone}</span>
                            <span>Tier: ${found.tier}</span>
                            <span>CPU: ${Math.round(found.cpuLoad * 100)}%</span>
                            <span>Latency: ${found.latencyMultiplier > 1 ? (found.latencyMultiplier * 12).toFixed(0) + 'ms ⚠️' : '12ms'}</span>
                        </div>
                    </div>
                `;
            } else {
                overlay.style.display = 'none';
            }
        }
    }

    _onMouseLeave() {
        this.hoveredNode = null;
        this.canvas.style.cursor = 'default';
        document.getElementById('topology-overlay').style.display = 'none';
    }

    _statusColor(status) {
        const map = {
            healthy: '#10b981',
            degraded: '#f59e0b',
            failed: '#ef4444',
            recovering: '#3b82f6'
        };
        return map[status] || '#94a3b8';
    }

    // Public API for chaos engine
    setNodeStatus(nodeId, status) {
        const node = this.getNode(nodeId);
        if (node) {
            node.status = status;
            if (status === 'failed' || status === 'degraded') {
                node.shakeTime = 1.5;
                node.shakeIntensity = status === 'failed' ? 1 : 0.5;
            }
        }
    }

    setEdgeActive(fromId, toId, active) {
        const edge = this.edges.find(e =>
            (e.from.id === fromId && e.to.id === toId) ||
            (e.from.id === toId && e.to.id === fromId)
        );
        if (edge) edge.active = active;
    }

    setNodeLatency(nodeId, multiplier) {
        const node = this.getNode(nodeId);
        if (node) node.latencyMultiplier = multiplier;
    }

    setNodeCPU(nodeId, load) {
        const node = this.getNode(nodeId);
        if (node) node.cpuLoad = Math.min(1, load);
    }

    resetAll() {
        this.nodes.forEach(n => {
            n.status = 'healthy';
            n.shakeTime = 0;
            n.shakeIntensity = 0;
            n.latencyMultiplier = 1;
            n.cpuLoad = 0.2 + Math.random() * 0.2;
        });
        this.edges.forEach(e => { e.active = true; });
    }

    getHealthyCount() {
        return this.nodes.filter(n => n.status === 'healthy' || n.status === 'recovering').length;
    }

    getTotalCount() {
        return this.nodes.length;
    }
}
