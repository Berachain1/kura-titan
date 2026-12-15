# KURA TITAN • Autonomous reef fleet

Extract the complete ZIP and open index.html in a desktop browser with WebGL enabled. Keep the files together. No server, login, external API or installation is required. For GitHub Pages, publish the contents of this folder with index.html at the site root.

## A first run for judges

1. Select **How It Works** for the project background. Close the guide and select **Activate Fleet**. A click enables the local Web Audio engine. Sound toggles synthesized surf and notification tones. Waves soften below the surface. Amber flashes indicate waiting turtles. Simultaneous tones are rate limited.
2. Select **Vessel** to view an uncrewed catamaran retrieving cargo. Its crane exchanges a loaded container for an empty one. It returns to port after two loads or when no other requests remain. **Port** shows three destination bins. Inventory changes ownership only after a transfer completes.
3. Try **Explore Reef** for a continuous underwater camera ride. The mission keeps running. Select Return to Fleet to resume the normal dashboard. Press H to hide the interface, then H again to restore it.
4. Use **Help** during a mission to review the guide. The simulation pauses while it is open.

## Controls

- Select a turtle via the unit selector or fleet list. The north-up circular radar uses mint for the selected turtle, blue for other turtles, amber for debris, orange for pickup requests, white for vessels and a pale bar for port.
- Drag to orbit and scroll to zoom. Free camera uses W/S to move, A/D to strafe and Q/E to change height. Manual steering uses W/S for thrust, A/D for turning and Q/E for depth. Touch buttons are also provided. Collision avoidance can override steering.
- In Controls, Scan shows the simulated detection radius. Collect works within 2.6 m. Pickup requests a collection before the container is full. Some commands lock during transfer. Recall all calls each turtle to its surface rendezvous. Deploy resumes patrol.
- For manual vessel scheduling disable Auto pickup, select a vessel, wait for a request and choose Dispatch. At Ready to swap press Swap. At Ready to unload press Unload once per container. Return to port recalls the vessel outside active transfers.
- Adding a robot also seeds debris. The last robot can be removed only when empty and uncommitted. The simulation caps active floating debris at 64 objects.

## Repeatable trials

Open Controls → Research, choose parameters, then Restart trial. On the launch screen clear Auto debris for a finite inventory. Use the same simulated duration, initial settings and robot count when comparing one versus two vessels. Export CSV before resetting. The CSV includes parameters, a summary, unit totals, an item ledger and events. The ledger balances sea + robots + vessels + port. Values are synthetic. Energy per delivered kilogram is reported as zero before the first deposit. Energy covers turtles only. Area coverage counts visited grid cells. Clearance violations count time steps per pair with centers closer than 6.6 m. The avoidance count measures entries into an evasive state. A complete travel history is not retained. For long trials periodically export and reset to release session data.

## Implementation

- model.js builds the turtle and its articulated fins.
- world.js builds the tropical archipelago, port, unmanned vessels, water shader and marine life.
- experience.js handles the interactive opening, audio synthesis, radar and instanced coral gardens.
- fleet.js manages targets, motion, charging, collection, vessel queues, crane animation and storage.
- app.js implements controls, cameras, time stepping and CSV reports. index.html and style.css define the interface.

Turtles share a rectangular operating area, with no assigned travel lanes. Each unit reserves debris, estimates nearby robots' future separation, samples alternative headings and enforces horizontal clearance. Fixed rendezvous points keep waiting turtles apart. This is a local avoidance heuristic, not a guarantee against congestion or overlap with scenery. Radar uses simulated object coordinates. Water currents, daylight charging, waste buoyancy, fin motion and grippers are approximations. Dark conditions retain a minimum virtual charging rate. Empty containers are assumed available. The environment is inspired by Raja Ampat, with no bathymetric survey, hydrodynamic validation or real-world navigation capability.
