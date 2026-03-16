/**
 * metrics.js — Real-time metrics rendering with animated gauges and sparklines
 */
class MetricsManager {
    constructor() {
        // Base values
        this.baseLatency = 12;
        this.baseErrorRate = 0.1;
        this.baseThroughput = 1240;
        this.baseHealth = 100;

        // Current values (animated toward targets)
        this.current = {
            latency: this.baseLatency,
            errorRate: this.baseErrorRate,
            throughput: this.baseThroughput,
            health: this.baseHealth,
            p50: 8,
            p95: 25,
            p99: 45,
        };

        // Target values
        this.target = { ...this.current };

        // Sparkline data
        this.latencyHistory = new Array(40).fill(this.baseLatency);
        this.errorHistory = new Array(40).fill(this.baseErrorRate);

        // DOM refs
        this.els = {
            latency: document.getElementById('latency-value'),
            errorRate: document.getElementById('error-rate-value'),
            throughput: document.getElementById('throughput-value'),
            health: document.getElementById('health-score'),
            p50: document.getElementById('latency-p50'),
            p95: document.getElementById('latency-p95'),
            p99: document.getElementById('latency-p99'),
            throughputBar: document.getElementById('throughput-bar'),
            activeServices: document.getElementById('active-services'),
        };

        // Canvases
        this.healthGauge = document.getElementById('health-gauge');
        this.healthCtx = this.healthGauge.getContext('2d');

        this.latencySparkline = document.getElementById('latency-sparkline');
        this.latencyCtx = this.latencySparkline.getContext('2d');

        this.errorSparkline = document.getElementById('error-sparkline');
        this.errorCtx = this.errorSparkline.getContext('2d');

        this._initSparklines();
        this._updateLoop();
    }

    _initSparklines() {
        // Set sparkline canvas sizes
        [this.latencySparkline, this.errorSparkline].forEach(c => {
            const w = c.parentElement.offsetWidth || 250;
            c.width = w * (window.devicePixelRatio || 1);
            c.height = 40 * (window.devicePixelRatio || 1);
            c.style.width = w + 'px';
            c.style.height = '40px';
        });
    }

    impact({ latency = 0, errorRate = 0, throughput = 0, health = 0 }) {
        this.target.latency = Math.max(1, this.baseLatency + latency + (Math.random() * 5));
        this.target.errorRate = Math.max(0, this.baseErrorRate + errorRate + (Math.random() * 2));
        this.target.throughput = Math.max(50, this.baseThroughput + throughput * 10);
        this.target.health = Math.max(0, Math.min(100, this.baseHealth + health));
        this.target.p50 = Math.max(2, 8 + latency * 0.5);
        this.target.p95 = Math.max(10, 25 + latency * 2);
        this.target.p99 = Math.max(20, 45 + latency * 4);
    }

    reset() {
        this.target.latency = this.baseLatency;
        this.target.errorRate = this.baseErrorRate;
        this.target.throughput = this.baseThroughput;
        this.target.health = this.baseHealth;
        this.target.p50 = 8;
        this.target.p95 = 25;
        this.target.p99 = 45;
    }

    updateActiveServices(healthy, total) {
        if (this.els.activeServices) {
            this.els.activeServices.textContent = healthy;
        }
    }

    _updateLoop() {
        // Smooth interpolation
        const lerp = (a, b, t) => a + (b - a) * t;
        const ease = 0.06;

        this.current.latency = lerp(this.current.latency, this.target.latency + (Math.random() - 0.5) * 2, ease);
        this.current.errorRate = lerp(this.current.errorRate, this.target.errorRate + (Math.random() - 0.5) * 0.3, ease);
        this.current.throughput = lerp(this.current.throughput, this.target.throughput + (Math.random() - 0.5) * 30, ease);
        this.current.health = lerp(this.current.health, this.target.health, ease);
        this.current.p50 = lerp(this.current.p50, this.target.p50, ease);
        this.current.p95 = lerp(this.current.p95, this.target.p95, ease);
        this.current.p99 = lerp(this.current.p99, this.target.p99, ease);

        // Push to history
        this.latencyHistory.push(this.current.latency);
        this.latencyHistory.shift();
        this.errorHistory.push(this.current.errorRate);
        this.errorHistory.shift();

        // Update DOM
        this._updateDOM();

        // Draw canvases
        this._drawHealthGauge();
        this._drawSparkline(this.latencyCtx, this.latencySparkline, this.latencyHistory, '#00f0ff', 0, 100);
        this._drawSparkline(this.errorCtx, this.errorSparkline, this.errorHistory, '#ef4444', 0, 30);

        requestAnimationFrame(() => this._updateLoop());
    }

    _updateDOM() {
        const c = this.current;

        this.els.latency.textContent = Math.round(c.latency);
        this.els.errorRate.textContent = c.errorRate.toFixed(1);
        this.els.throughput.textContent = Math.round(c.throughput).toLocaleString();
        this.els.health.textContent = Math.round(c.health);
        this.els.p50.textContent = Math.round(c.p50);
        this.els.p95.textContent = Math.round(c.p95);
        this.els.p99.textContent = Math.round(c.p99);

        // Throughput bar width
        const tPct = Math.max(5, Math.min(100, (c.throughput / this.baseThroughput) * 80));
        this.els.throughputBar.style.width = tPct + '%';

        // Color coding for latency
        if (c.latency > 50) {
            this.els.latency.style.color = '#ef4444';
        } else if (c.latency > 25) {
            this.els.latency.style.color = '#f59e0b';
        } else {
            this.els.latency.style.color = '#f1f5f9';
        }

        // Color coding for error rate
        if (c.errorRate > 5) {
            this.els.errorRate.style.color = '#ef4444';
        } else if (c.errorRate > 1) {
            this.els.errorRate.style.color = '#f59e0b';
        } else {
            this.els.errorRate.style.color = '#f1f5f9';
        }

        // Health score color
        const healthEl = this.els.health;
        if (c.health < 40) {
            healthEl.style.background = 'linear-gradient(135deg, #ef4444, #ff6b35)';
        } else if (c.health < 70) {
            healthEl.style.background = 'linear-gradient(135deg, #f59e0b, #ff6b35)';
        } else {
            healthEl.style.background = 'linear-gradient(135deg, #10b981, #00f0ff)';
        }
        healthEl.style.webkitBackgroundClip = 'text';
        healthEl.style.webkitTextFillColor = 'transparent';
        healthEl.style.backgroundClip = 'text';
    }

    _drawHealthGauge() {
        const ctx = this.healthCtx;
        const canvas = this.healthGauge;
        const dpr = window.devicePixelRatio || 1;
        const w = 160;
        const h = 100;

        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = w + 'px';
        canvas.style.height = h + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const cx = w / 2;
        const cy = h - 10;
        const radius = 65;
        const startAngle = Math.PI;
        const endAngle = 2 * Math.PI;

        // Background arc
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, endAngle);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Value arc
        const pct = Math.max(0, Math.min(1, this.current.health / 100));
        const valueAngle = startAngle + (endAngle - startAngle) * pct;

        const grad = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy);
        if (pct > 0.7) {
            grad.addColorStop(0, '#10b981');
            grad.addColorStop(1, '#00f0ff');
        } else if (pct > 0.4) {
            grad.addColorStop(0, '#f59e0b');
            grad.addColorStop(1, '#ff6b35');
        } else {
            grad.addColorStop(0, '#ef4444');
            grad.addColorStop(1, '#ff6b35');
        }

        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, valueAngle);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Glow
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, valueAngle);
        ctx.strokeStyle = pct > 0.7 ? 'rgba(0, 240, 255, 0.15)' : 'rgba(239, 68, 68, 0.15)';
        ctx.lineWidth = 20;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    _drawSparkline(ctx, canvas, data, color, min, max) {
        const dpr = window.devicePixelRatio || 1;
        const w = canvas.width / dpr;
        const h = canvas.height / dpr;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        if (data.length < 2) return;

        const dataMin = Math.min(min, ...data);
        const dataMax = Math.max(max, ...data);
        const range = dataMax - dataMin || 1;

        const stepX = w / (data.length - 1);

        // Fill
        ctx.beginPath();
        ctx.moveTo(0, h);
        data.forEach((v, i) => {
            const x = i * stepX;
            const y = h - ((v - dataMin) / range) * (h - 4) - 2;
            if (i === 0) ctx.lineTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.lineTo(w, h);
        ctx.closePath();

        const fillGrad = ctx.createLinearGradient(0, 0, 0, h);
        fillGrad.addColorStop(0, color.replace(')', ', 0.15)').replace('rgb', 'rgba'));
        fillGrad.addColorStop(1, 'transparent');
        // Simpler approach for hex colors
        ctx.fillStyle = `${color}15`;
        ctx.fill();

        // Line
        ctx.beginPath();
        data.forEach((v, i) => {
            const x = i * stepX;
            const y = h - ((v - dataMin) / range) * (h - 4) - 2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.stroke();

        // Last point dot
        const lastVal = data[data.length - 1];
        const lastX = (data.length - 1) * stepX;
        const lastY = h - ((lastVal - dataMin) / range) * (h - 4) - 2;
        ctx.beginPath();
        ctx.arc(lastX, lastY, 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    }
}
