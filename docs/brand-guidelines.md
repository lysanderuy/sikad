# Sikad brand and UI guide

[Docs](README.md) · [Product requirements](prd.md)

Design for someone checking the gate ride with one hand or deciding whether to take a pickup in 30 seconds. Give the current ride and the next action the clearest space. Let the neighborhood illustration carry the character of Sikad.

| Request a pickup | Respond to an offer | Recognize arrival |
| --- | --- | --- |
| ![Ana’s pickup and Main Gate destination](screenshots/pickup.png) | ![Driver offer with countdown and response buttons](screenshots/offer.png) | ![Homeowner view after the driver marks arrival](screenshots/arrival.png) |

## Mark

The current in-app wordmark pairs a small pixel-art vehicle with the name “Sikad” in bold green type. The header uses a 42 px vehicle sprite, while sign-in uses a 50 px sprite. The installed app icon is a simplified yellow vehicle on a dark green square. See the [192 px icon](../public/icon-192.png) and [512 px icon](../public/icon-512.png). Keep both versions crisp and preserve their proportions. Use **Sikad** in sentence case everywhere.

## Color and type

Use the values in the [screen styles](../src/screens.module.css) and [global styles](../src/app/globals.css) when extending a screen.

| Use | Current color |
| --- | --- |
| Page background | `#faf9f5` warm off-white |
| Primary action and wordmark | `#285c43` green |
| Main screen text | `#243b30` deep green |
| Supporting text | `#506859` muted green |
| Soft panels | `#f0f3e9` and `#e3eddf` |
| Dividers | `#e5e9e0` |
| Offline badge | `#a04c32` on `#f8e9df` |
| Scene sky | `#a8d9df` |

Use green for the main action and quiet pale surfaces for supporting information. Reserve warm red for states that need attention. Maintain readable contrast and a visible focus indicator. The current screen input focus uses a gold outline, `#e4ae44`.

Screens use DM Sans Variable with a sans-serif fallback. The current header wordmark is 26 px and weight 800. The main screen heading is 28 px, supporting text is commonly 14–16 px, and labels are often 12–13 px. Inputs use 16 px. Favor a clear hierarchy and short labels over adding more type styles. Sign-in uses a larger 38 px wordmark at weight 900.

## Layout and controls

The [pickup screen](screenshots/pickup.png) shows the core rhythm. A compact header sits above a wide scene, pickup details, destination chips and a full-width primary action. Below that, simple divided rows lead to the queue and ride history. The [offer](screenshots/offer.png) groups pickup and destination inside a pale panel and puts the time limit above the action. The [arrival](screenshots/arrival.png) makes the driver's status and name prominent.

Current screens have 20 px horizontal main padding, a maximum content width of 680 px and a 68 px minimum header height. Primary buttons have a 56 px minimum height and 10 px corners. Spacing commonly uses 8, 12, 16 and 20 px gaps. Keep the main action wide and easy to reach, preserve safe-area space at the bottom of sheets, and use clear text labels alongside icons. Put secondary actions below the primary action and keep destructive choices visually distinct. Avoid unnecessary cards, shadows and ornamental controls.

## Illustration and motion

The [scene and sprites](../src/art.tsx) use crisp-edged SVG shapes on a 360 × 120 scene grid and a 56 × 56 sprite grid. The scene is a 3:1 pixel-art strip with a neighborhood, road, people and vehicles. Use flat blocks, stepped silhouettes, warm houses and greenery against a blue sky. Sprites use a small palette with dark outlines and muted yellow, teal, coral and green accents. Align new details to the grid and keep pixel edges sharp. The interface uses simple line icons for navigation and details alongside pixel sprites for people and vehicles.

| Ride context | Scene |
| --- | --- |
| Drivers available | Show up to three parked vehicles. Read the exact count from **Pila**. |
| No drivers available, or homeowner awaiting a response | Keep the road clear. |
| Driver approaching or trip underway | Show one moving vehicle. Its position conveys no distance or ETA. |
| Driver has arrived | Settle the vehicle beside the pickup. |

Sign-in uses an illustrative scene before live queue data is available. The [motion styles](../src/art.module.css) give moving vehicles a two-second stepped side-to-side animation. Arrival settles in three steps over 0.55 seconds. Reduced-motion preferences disable both. Keep future motion similarly brief and purposeful, and make every status understandable without animation.

## Voice

Write like a neighbor. Keep the Filipino and English mix people already see in Sikad. A label such as **Pasundo** can stand alone. Skip the subtitle when it would only repeat the button. Add a line when it changes a decision, such as **Walang online na driver** or the seconds left to accept.

Use **homeowner** for the person requesting a pickup and **driver** for the person operating the trisikad. Keep the two queues distinct. **Pila** shows drivers, while **Pang-2 sa naghihintay** tells a homeowner they are the second person waiting.

| Term | Meaning in this interface |
| --- | --- |
| Pasundo | Request a pickup |
| Sakayan | Pickup location |
| Babaan | Destination or drop-off |
| Pila | Driver queue |
| Sumali sa pila | Go online and join the driver queue |
| May pasundo | A homeowner has requested a pickup |
| Tanggapin / Pass muna | Accept / pass this offer |
| Biyahe / Mga biyahe | Trip / ride history |
| Paparating na | On the way |
| Nandito na | Has arrived |
| Nasa biyahe | Trip in progress |
| Tapos na / Kinansela | Completed / cancelled |

## Review before shipping

- Can a resident or driver identify the current state and next action at a glance?
- Are pickup and destination distinct, legible and correct?
- Are primary controls easy to reach and tap on a phone, with secondary actions clearly subordinate?
- Do focus, contrast, labels and reduced motion support use without relying on color or animation alone?
- Do the mark, pixel scene, spacing and plain language feel consistent with the reference screens?
- Has the layout stayed flat and uncluttered, with no decoration that obscures the task?
