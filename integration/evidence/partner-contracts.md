# Education partner contract verification

Checked both sector guides and the shared V3 catalogue against the implemented schemas: relationship, direction, wire IDs, phase, required payload fields, types and time format. This is document and module verification. Partner runtime sign-off is pending.

| Link | Phase | Agent direction | Event | Partner guide and page | Shared reference page |
|---|---|---|---|---|---|
| R04 | 2 | transportation.traffic-prediction → education.city-data | `transportation.delay.summary` | 02_Transportation.pdf · 3 | 7 |
| R23 | 2 | emergency.public-warning → education.city-data | `emergency.teaching.summary` | 03_Emergency.pdf · 3 | 10 |
| R10 | 2 | healthcare.hospital-monitoring → education.city-data | `healthcare.capacity.summary` | 04_Healthcare.pdf · 3 | 9 |
| R19 | 2 | water.distribution-load → education.city-data | `water.consumption.summary` | 05_Water.pdf · 3 | 9 |
| R15 | 1 | energy.energy-analysis → education.city-data | `energy.consumption.summary` | 06_Energy.pdf · 3 | 9 |
| R15 | 2 | education.city-data → energy.energy-analysis | `education.facility.context` | 06_Energy.pdf · 3 | 13 |
| R24 | 1 | waste.coordination → education.city-data | `waste.collection.summary` | 07_Waste.pdf · 3 | 8 |
| R25 | 2 | agriculture.yield-prediction → education.city-data | `agriculture.harvest.summary` | 08_Agriculture.pdf · 3 | 10 |
