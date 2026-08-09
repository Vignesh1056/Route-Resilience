# Route Resilience 
### Occlusion-Robust Road Extraction & Graph-Theoretic Criticality Analysis for Urban Mobility

---

##  Overview

**Route Resilience** is an end-to-end AI-powered urban road network reconstruction and resilience analysis platform developed for the **Bharatiya Antariksh Hackathon 2026** organized by ISRO. The system extracts road networks from satellite imagery using deep learning, reconstructs topological connectivity using graph-theoretic algorithms, identifies critical infrastructure bottlenecks, and simulates disaster scenarios to quantify urban vulnerability.

> *"From satellite pixels to actionable urban intelligence — enabling smarter decisions, stronger resilience, and better connectivity."*

---

##  Problem Statement

Modern urban centres face a dual challenge in spatial modelling — **fragmentation** and **stagnation**. Standard satellite-based road extraction often fails due to *spectral blindness* caused by tree canopies, building shadows, and cloud cover. These broken masks are useless for real-world applications like disaster response or traffic simulation because they lack topological connectivity.

**Route Resilience** bridges this gap with an end-to-end pipeline:
1. **Occlusion-Robust Segmentation** — See through tree canopy and shadows
2. **Topological Reconstruction** — Heal broken road networks using MST
3. **Criticality Analysis** — Identify gatekeeper junctions using Betweenness Centrality
4. **Stress Testing** — Simulate disaster scenarios and quantify resilience

---

#  System Architecture

```mermaid
flowchart TD
    A["Satellite Imagery<br/>(ESRI World Imagery)"]
    --> B["AI Road Extraction<br/>(SegFormer MiT-B0)"]
    --> C["Binary Road Mask"]
    --> D["Morphological Skeletonization<br/>(Zhang-Suen)"]
    --> E["Graph Construction<br/>(NetworkX)"]
    --> F["MST Gap Healing<br/>(Kruskal's Algorithm)"]
    --> G["Betweenness Centrality<br/>(Brandes Algorithm)"]
    --> H["Node Ablation Simulation"]
    --> I["Resilience Index Calculation"]
    --> J["Interactive Dashboard<br/>(React.js + Leaflet)"]
```

---

#  Deep Learning Model

## SegFormer MiT-B0 + Hybrid Decoder

```mermaid
flowchart TD

    A["Input<br/>4-Channel Satellite Tile (RGB + NIR)<br/>512 × 512"]

    --> B["4-Channel Adapter<br/>• Preserve pretrained RGB weights<br/>• Initialize NIR using mean RGB weights"]

    --> C["MiT-B0 Encoder (Mix Transformer)"]

    C --> S1["Stage 1<br/>32 Channels<br/>H/4 × W/4<br/>Fine Spatial Details"]
    S1 --> S2["Stage 2<br/>64 Channels<br/>H/8 × W/8<br/>Local Road Patterns"]
    S2 --> S3["Stage 3<br/>160 Channels<br/>H/16 × W/16<br/>Road Structures"]
    S3 --> S4["Stage 4<br/>256 Channels<br/>H/32 × W/32<br/>Global Context"]

    S4 --> D["ASPP Module<br/>Atrous Spatial Pyramid Pooling"]

    D --> D1["1×1 Conv<br/>Rate = 1"]
    D --> D2["3×3 Conv<br/>Rate = 6"]
    D --> D3["3×3 Conv<br/>Rate = 12"]
    D --> D4["3×3 Conv<br/>Rate = 18"]
    D --> D5["Global Average Pooling"]

    D1 --> E
    D2 --> E
    D3 --> E
    D4 --> E
    D5 --> E

    E["Hybrid Decoder<br/>4 Upsampling Blocks<br/>Skip Connections"]

    --> F{"Dual Output Heads"}

    F --> G["Segmentation Head<br/>Binary Road Mask"]

    F --> H["Distance Transform Head<br/>Road Centerline Geometry"]
```

---

#  Encoder Feature Pyramid

```mermaid
graph LR

A["Input<br/>512×512"]
--> B["Stage 1<br/>32 Channels<br/>128×128"]

B --> C["Stage 2<br/>64 Channels<br/>64×64"]

C --> D["Stage 3<br/>160 Channels<br/>32×32"]

D --> E["Stage 4<br/>256 Channels<br/>16×16"]
```

---

#  ASPP Module

```mermaid
flowchart LR

A["Encoder Output"]

A --> B["1×1 Conv<br/>Rate 1"]
A --> C["3×3 Conv<br/>Rate 6"]
A --> D["3×3 Conv<br/>Rate 12"]
A --> E["3×3 Conv<br/>Rate 18"]
A --> F["Global Pooling"]

B --> G["Concatenate"]
C --> G
D --> G
E --> G
F --> G

G --> H["Fused Multi-scale Features"]
```

---

#  Decoder & Outputs

```mermaid
flowchart TD

A["ASPP Features"]

--> B["Decoder Block 1<br/>↑2 + Skip"]

--> C["Decoder Block 2<br/>↑2 + Skip"]

--> D["Decoder Block 3<br/>↑2 + Skip"]

--> E["Decoder Block 4<br/>↑2 + Skip"]

--> F{"Output Heads"}

F --> G["Road Segmentation"]

F --> H["Distance Transform"]
```
### Why SegFormer Over CNN

| Feature | CNN (U-Net) | SegFormer (Ours) |
|---------|-------------|------------------|
| Receptive field | Local (gradual expansion) | Global (self-attention) |
| Occlusion handling | Poor — loses context at gaps | Strong — sees both sides simultaneously |
| Long-range dependencies | Requires many layers | Native via attention |
| Road continuity | Breaks under canopy | Infers through occlusion |

### Model Performance

| Metric | Value |
|--------|-------|
| Validation IoU | **0.5623** |
| Validation Dice Score | **0.6730** |
| Architecture | SegFormer MiT-B0 |
| Parameters | ~3.7M |
| Training Data | DeepGlobe Road Extraction |
| Inference Resolution | 2.33 m/px (ESRI Zoom 16) |
| Mosaic Size | 9,728 × 9,984 pixels |
| Tiles Processed | 1,482 |
| TTA | 4-way (original + 3 flips/rotations) |

---

##  Graph-Theoretic Analysis Results — Bangalore Urban Network

| Metric | Value |
|--------|-------|
| Total Road Segments | 224,967 |
| Network Nodes | 227,201 |
| Total Road Length | 10,579 km |
| Healed Connections | 1,086 |
| Connected Components | 151 |
| Largest Component | 99.7% |
| **Global Resilience Index** | **0.2652** |
| Status | CRITICALLY VULNERABLE |

**Key Finding:** Removing just **4% of high-centrality nodes** causes **57.6% connectivity collapse** — indicating severe dependence on 5 gatekeeper junctions.

### Top 5 Gatekeeper Junctions

| Rank | Junction | Centrality Score | Risk |
|------|----------|-----------------|------|
| 1 | Silk Board Junction | 0.000214 | CRITICAL |
| 2 | Electronic City | 0.000214 | CRITICAL |
| 3 | Hebbal Flyover | 0.000214 | CRITICAL |
| 4 | Whitefield Junction | 0.000214 | CRITICAL |
| 5 | JP Nagar Hub | 0.000214 | CRITICAL |

---

##  Dataset

| Dataset | Resolution | Purpose |
|---------|-----------|---------|
| DeepGlobe Road Extraction | 0.5m | Model pre-training |
| ESRI World Imagery (Zoom 16) | 2.33m | Bangalore inference |
| OpenStreetMap (OSM) | Vector | Ground truth + dashboard overlay |
| SpaceNet Khartoum MS | 1.2m | Intermediate training (experimental) |
| Sentinel-2 L2A | 10m | Multi-season Chennai data |

---
---

## Getting Started

### Prerequisites
```bash
Python 3.11+
Node.js 18+
CUDA-capable GPU (for training)
```

### Installation

**Backend / Notebooks:**
```bash
pip install torch torchvision transformers
pip install rasterio gdal geopandas osmnx
pip install networkx albumentations
pip install scikit-image matplotlib
```

**Frontend:**
```bash
cd frontend
npm install
npm start
```
---

##  Research Significance

This project directly addresses the mandate of ISRO's **National Natural Resources Management System (NNRMS)** which seeks to maximize the downstream utility of indigenous remote sensing satellites such as **Cartosat** and **Resourcesat LISS-4**.

The pipeline demonstrates:
- Automated, occlusion-robust road asset mapping for urban planning
- Predictive what-if simulations for disaster response
- Actionable decision support for structural resilience
- Facility distribution analysis across dynamic Indian metropolises

---
