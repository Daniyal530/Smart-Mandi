# Smart Mandi — AgriPulse | SIH 2026

A working prototype for capacity-aware agricultural procurement scheduling and farmer-facing status tracking.

## Core demo
- Farmer registration with name, mobile and village
- Crop and quantity submission
- Capacity-aware slot recommendation
- Alternate centre recommendation when capacity is insufficient
- Token and scheduled arrival time
- Farmer-visible queue and procurement/payment status
- Officer queue management with evidence simulation
- Admin overview and audit history
- Separate Admin Dashboard

## Prototype limitations
This is a college/SIH 2026 demonstration prototype, not an official government service. Data is stored in a local JSON file and may be lost on redeploy/restart depending on hosting storage. It is not safe for concurrent real-world procurement. There is no real farmer/admin authentication, SMS delivery, photo upload, GPS verification or bank payment integration. Officer and admin screens are demonstration interfaces only. Do not enter real personal or financial data. A `paid` status is a workflow simulation, not proof of payment. The seed command overwrites the demo data file; use it only when intentionally resetting local demo data.

## Run locally
1. Open `smart-mandi-api` in a terminal.
2. Run `npm install`.
3. Optional: run `npm run seed` only if you want to reset/create sample demo data. This overwrites the current JSON demo data.
4. Run `npm start`.
5. Open `frontend/index.html`.
6. Open `admin/index.html` for the separate admin dashboard.

Backend: `http://localhost:3000`

## Folder structure
```text
Smart-Mandi-Connected/
├── frontend/                 # Farmer + Officer + Admin overview UI
├── admin/                    # Separate admin dashboard
├── smart-mandi-api/          # Node/Express REST API
├── README.md
└── .gitignore
```
