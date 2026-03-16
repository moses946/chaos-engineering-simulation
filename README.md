# 🔬 ChaosLab — Distributed Systems Resilience Simulator

An interactive, browser-based simulation of **chaos engineering** principles as applied in distributed systems, inspired by **Netflix's Chaos Monkey** and the Simian Army.

The simulation models a microservices architecture with animated service topology, real-time fault injection, live metrics monitoring, and a full experiment lifecycle — all running in the browser with no dependencies.

---

## 📸 Simulation States

### 1. Steady State — System Nominal

![Steady State — All services healthy, baseline metrics nominal](assets/01-steady-state.png)

In the **steady state**, the simulation represents a healthy distributed system:

| Component | What You See |
|---|---|
| **Service Topology** (center) | 8 microservice nodes arranged across **Zone A** and **Zone B**, all pulsing green with animated traffic particles flowing along edges |
| **Health Score** (top-right) | **100** — full health gauge, cyan arc |
| **Avg Latency** | **~12ms** — baseline response time with flat sparkline |
| **Error Rate** | **~0.1%** — near-zero errors |
| **Throughput** | **~1,240 req/s** — full capacity |
| **Active Services** | **8 / 8** |
| **System Status** (header) | Green dot with "All Systems Nominal" |
| **Event Timeline** (bottom) | Initialization log entries with tips |

This is the **baseline** that all chaos experiments are measured against — exactly as prescribed by chaos engineering's first principle: *"Build a hypothesis around steady state behavior."*

---

### 2. Chaos Injection — Fault Active

![Chaos Injection — Service impacted, metrics degraded, timeline showing experiment lifecycle](assets/02-chaos-injection.png)

When a chaos experiment is triggered (e.g., **Instance Kill** on a random service), the system transitions into a fault state:

| Component | What Changes |
|---|---|
| **Targeted Node** | Node shows a **red ✕ overlay** with red glow, shake animation, and "FAILED" label |
| **Connected Edges** | Traffic particles turn **red**; edges to the failed node become dashed |
| **Cascading Nodes** | Dependent services may turn **amber** (degraded) with "DEGRADED" labels |
| **Health Score** | Drops from 100 → **60-70** range; gauge turns orange |
| **Error Rate** | Spikes to **5-15%** depending on severity; sparkline shows sharp upward curve |
| **Latency** | Jumps to **30-60ms**; p95/p99 values climb significantly |
| **Throughput** | Drops by 20-50% depending on experiment type |
| **Status Badge** | Control panel shows **RUNNING** (pulsing red) |
| **System Status** | Red dot with "Fault Injected" |
| **Event Timeline** | Logs the full experiment lifecycle with color-coded entries |

The timeline shows the **chaos engineering lifecycle** in action:
1. 📋 **Steady State** captured — baseline metrics recorded
2. 🔬 **Hypothesis** formed — e.g., "the system will maintain availability through redundancy"
3. 💥 **Injection** — fault applied to the target service
4. 🔍 **Detection** — monitoring detects the anomaly
5. ⚠️ **Cascade** (if severe) — degradation spreads to dependent services

---

### 3. Recovery — System Self-Healing

![Recovery Complete — Services restored, metrics returning to baseline](assets/03-recovery-complete.png)

With **Auto-Recovery** enabled, the system automatically begins healing:

| Component | What You See |
|---|---|
| **Recovering Nodes** | Transition from red → **blue** (recovering) → **green** (healthy) |
| **Metrics** | Gradually return to baseline |
| **Event Timeline** | Logs recovery stages: `RECOVERY` → individual `RESOLUTION` entries → final "All services recovered" message |
| **Health Score** | Climbs back to **100** |
| **System Status** | Returns to green "All Systems Nominal" |

---

## 🐒 Supported Chaos Experiments

| Experiment | What It Simulates |
|---|---|
| **Instance Kill** | Randomly terminates a single service instance |
| **Latency Injection** | Adds artificial network delay (3-18× normal latency) |
| **Network Partition** | Cuts all connections to/from a service |
| **Resource Exhaustion** | CPU/memory overload causing degraded performance |
| **Cascade Failure** | Chain-reaction failure across dependent services |
| **Zone Outage** | Knocks out an entire availability zone at once |

Each experiment follows intensity levels: **Mild**, **Moderate**, **Severe** — controlling the magnitude of impact on metrics and the likelihood of cascade effects.

---

## 🏗️ Architecture

The simulator models a Netflix-like microservices architecture:

```
                    ┌──────────────┐
                    │  API Gateway │ ← Entry Point
                    └──────┬───────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌──────────┐ ┌──────────┐ ┌──────────────┐
        │ User Svc │ │ Auth Svc │ │Content Catalog│
        └────┬─────┘ └────┬─────┘ └──────┬───────┘
             │            │              │
             ▼            │              ▼
      ┌─────────────┐    │         ┌─────────┐
      │ Rec. Engine  │    │         │CDN Edge │
      └──────┬──────┘    │         └────┬────┘
             │            │              │
             ▼            ▼              ▼
        ┌──────────┐  ┌──────────┐
        │ DB Primary│  │Redis Cache│
        └──────────┘  └──────────┘
```

Services are distributed across **two availability zones** (Zone A / Zone B) to demonstrate zone-level resilience testing.

---

## 🚀 Getting Started

### Prerequisites
- A modern web browser (Chrome, Firefox, Edge)
- Node.js (for the local server, or any HTTP server)

### Run the Simulation

```bash
# Navigate to the project
cd "Chaos Engineering"

# Start a local server
npx -y serve .

# Open http://localhost:3000 in your browser
```

### Quick Start
1. Click a **preset** (Chaos Monkey, Latency monkey, etc.) or configure manually
2. Choose a **target service** or leave it as "Random" for true Chaos Monkey behavior
3. Adjust **intensity** and **duration**
4. Click **💥 Unleash Chaos** and observe the impact
5. Watch the **topology**, **metrics**, and **timeline** respond in real-time
6. Enable **Chaos Monkey Mode** for continuous random fault injection

---

## 🛠️ Technologies

- **HTML5 Canvas** — Service topology rendering and animated metrics gauges
- **Vanilla CSS** — Dark-mode glassmorphism design with CSS Grid layout
- **Vanilla JavaScript** — No frameworks; modular architecture with ES5 classes
- **Google Fonts** — Inter (UI) + JetBrains Mono (metrics/code)

---

*Built as a simulation for chaos engineering in distributed systems.*
