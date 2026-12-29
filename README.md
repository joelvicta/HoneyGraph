# HoneyGraph — TN Police Hackathon 2026 Prototype

# HoneyGraph

**Simulated Intelligence & Graph-Based Case Review Platform**

Built for the **TN Police Hackathon 2026**

[Live Dashboard](https://honey-graph.vercel.app/) | [GitHub Repository](https://github.com/joelvicta/HoneyGraph)

---

## Overview

HoneyGraph is a hackathon prototype that demonstrates how fragmented fictional records can be organized into a unified intelligence dashboard.

The platform presents simulated events, evidence records, graph-based relationships and human-reviewed analytical leads through an interactive interface.

The current public deployment operates entirely on synthetic data without live monitoring or real-world data collection.

## Key Features

- **Dashboard Overview:** Displays case statistics and review status.
- **Graph Explorer:** Visualizes relationships between fictional entities.
- **Event Timeline:** Supports searching and filtering simulated events.
- **Evidence Inventory:** Organizes fictional supporting records.
- **Lead Review:** Allows analysts to confirm, dismiss or defer simulated hypotheses.
- **Environment Overview:** Displays simulated demo environments.
- **Case Report:** Provides consolidated reports with JSON and Markdown export.
- **Local Persistence:** Retains review decisions across browser sessions.
- **Demo Reset:** Restores the original fictional dataset.

## Technology Stack

| Technology   | Purpose                 |
| ------------ | ----------------------- |
| React        | User interface          |
| TypeScript   | Frontend development    |
| Vite         | Build tooling           |
| Cytoscape.js | Graph visualization     |
| LocalStorage | Demo review persistence |
| FastAPI      | Prototype backend       |
| SQLAlchemy   | Backend data management |
| SQLite       | Prototype database      |
| Vercel       | Public frontend hosting |

## System Workflow

```text
Fictional Case Dataset
          |
          v
Simulated Events & Evidence
          |
          v
Graph-Based Relationship View
          |
          v
Analytical Hypotheses
          |
          v
Human Review
          |
          v
Case Report
```

## Demo Dataset

The public demonstration includes:

- 1 fictional case
- 3 simulated environments
- 7 sample events
- 6 fictional evidence records
- 5 analytical leads

All suggested relationships are prewritten hypotheses and are not proof of identity.

## Project Structure

```text
HoneyGraph/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── GraphExplorer.tsx
│   │   ├── App.tsx
│   │   ├── api.ts
│   │   ├── sampleData.ts
│   │   ├── types.ts
│   │   └── styles.css
│   ├── package.json
│   └── vite.config.ts
├── backend/
│   ├── app/
│   ├── tests/
│   └── requirements.txt
├── .gitignore
└── README.md
```

## Running the Standalone Demo

### Prerequisites

- Node.js
- npm

### Installation

```bash
git clone https://github.com/joelvicta/HoneyGraph.git
cd HoneyGraph/frontend
npm install
npm run dev
```

Open the local URL displayed in the terminal.

### Production Build

```bash
npm run build
npm run preview
```

The standalone frontend does not require a running backend.

## Demo Walkthrough

1. Open the live dashboard.
2. Review the fictional case overview.
3. Open Graph Explorer.
4. Select a relationship to inspect its supporting records.
5. Review a simulated lead.
6. View the updated dashboard statistics.
7. Generate a case report.
8. Reset the local demo when finished.

## Live Deployment

**Dashboard:** [https://honey-graph.vercel.app/](https://honey-graph.vercel.app/)

## Responsible Use

HoneyGraph is a fictional hackathon demonstration.

- All case data is synthetic.
- No real personal information is collected.
- No live network monitoring is performed.
- Analytical hypotheses are unverified.
- Human review is required.
- Suggested connections must never be treated as proof of identity.

## Project Status

- [x] Standalone fictional dashboard
- [x] Interactive graph visualization
- [x] Simulated event filtering
- [x] Evidence inventory
- [x] Human-in-the-loop review
- [x] Local review persistence
- [x] Case report export
- [x] Vercel deployment
- [ ] Graph interface refinements
- [ ] Additional fictional demonstration scenarios


**HoneyGraph — TN Police Hackathon 2026**


