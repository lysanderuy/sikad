# Sikad brand and UI guide

[Docs](README.md) · [Product requirements](prd.md)

Design for someone checking the gate ride with one hand or deciding whether to take a pickup in 30 seconds. Give the current ride and the next action the clearest space. Let the neighborhood illustration carry the character of Sikad.

<table>
  <tr>
    <td align="center" valign="top" width="33%">
      <img src="screenshots/pickup.png" alt="Homeowner choosing Main Gate with two drivers available"><br>
      <em>Request a pickup</em>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="screenshots/offer.png" alt="Driver offer with a countdown and buttons to accept or pass"><br>
      <em>Respond to an offer</em>
    </td>
    <td align="center" valign="top" width="33%">
      <img src="screenshots/arrival.png" alt="Homeowner notified that Jun has arrived in trisikad 014"><br>
      <em>Recognize arrival</em>
    </td>
  </tr>
</table>

## Mark

The current in-app wordmark pairs a small pixel-art vehicle with the name “Sikad” in bold green type. The header uses a 42 px vehicle sprite, while sign-in uses a 50 px sprite. The installed app icon is a simplified yellow vehicle on a dark green square. See the [192 px icon](../public/icon-192.png) and [512 px icon](../public/icon-512.png). Keep both versions crisp and preserve their proportions. Use **Sikad** in sentence case everywhere.

## Color and type

Use the values in the [screen styles](../src/modules/dispatch/components/screens.module.css) and [global styles](../src/app/globals.css) when extending a screen.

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

Use green for the main action and quiet pale surfaces for supporting information. Reserve warm red for states that need attention. Maintain readable contrast and a visible focus indicator. Keyboard focus uses a 3 px gold outline, `#d89419` on sign-in and registration controls and `#e4ae44` on signed-in buttons and inputs.

Screens use DM Sans Variable with a sans-serif fallback. The current header wordmark is 26 px and weight 800. The main screen heading is 28 px, supporting text is commonly 14–16 px, and labels are often 12–13 px. Inputs use 16 px. Favor a clear hierarchy and short labels over adding more type styles. Sign-in uses a larger 38 px wordmark at weight 900.

## Layout and controls

The [pickup screen](screenshots/pickup.png) shows the core rhythm. A compact header sits above a wide scene, pickup details, destination chips and a full-width primary action. Below that, simple divided rows lead to the queue and ride history. The [offer](screenshots/offer.png) groups pickup and destination inside a pale panel and puts the time limit above the action. The [arrival](screenshots/arrival.png) makes the driver's status and name prominent.

| Screen | Current dimensions |
| --- | --- |
| [Sign-in and registration](../src/modules/accounts/components/login.tsx) | Up to 430 px wide with 22 px side padding. The submit button is at least 52 px tall. |
| [Signed-in screens](../src/modules/dispatch/components/dispatch-screens.tsx) | Main area up to 680 px wide with 20 px side padding. The header is at least 68 px tall. Primary and secondary buttons are at least 56 px tall with 10 px corners. Destination chips are at least 44 px tall. |
| **Edit sakayan** | A bottom sheet on phones, centered from 700 px viewport width. It scrolls within 90% of the viewport height and is at most 520 px wide. |

Spacing commonly uses 8, 12, 16 and 20 px gaps. Keep the main action wide and easy to reach, preserve safe-area space at the bottom of sheets, and use clear text labels alongside icons. Put secondary actions below the primary action and keep destructive choices visually distinct. Avoid unnecessary cards, shadows and ornamental controls.

An incoming offer brings the driver back to the home screen. **Account** is disabled and the **Pila** and **Mga biyahe** links disappear until the offer ends. The countdown stays above **Tanggapin** and **Pass muna**. Both buttons are disabled while a response is pending, when the app loses its connection or when time runs out.

## Illustration and motion

The [scene and sprites](../src/components/shared/art.tsx) use crisp-edged SVG shapes on a 360 × 120 scene grid and a 56 × 56 sprite grid. The scene is a 3:1 pixel-art strip with a neighborhood, road, people and vehicles. Use flat blocks, stepped silhouettes, warm houses and greenery against a blue sky. Sprites use a small palette with dark outlines and muted yellow, teal, coral and green accents. Align new details to the grid and keep pixel edges sharp. The interface uses simple line icons for navigation and details alongside pixel sprites for people and vehicles.

| Ride context | Scene |
| --- | --- |
| No active request | Show up to three parked vehicles, one per available driver. Read the exact count from **Pila**. With no available drivers, the road is empty. |
| Waiting request or unanswered offer | Both the homeowner waiting and the driver reviewing an offer see a person at the pickup with no vehicle on the road. |
| Driver approaching or trip underway | Show one moving vehicle. Its position conveys no distance or ETA. |
| Driver has arrived | Settle the vehicle beside the pickup. |

Sign-in uses an illustrative scene before live queue data is available. The [motion styles](../src/components/shared/art.module.css) give moving vehicles a two-second stepped side-to-side animation. Arrival settles in three steps over 0.55 seconds. Reduced-motion preferences disable both. Keep future motion similarly brief and purposeful, and make every status understandable without animation.

## Voice

Write like a neighbor. Keep the Filipino and English mix people already see in Sikad. A label such as **Pasundo** can stand alone. Skip the subtitle when it would only repeat the button. Add a line when it changes a decision, such as **Walang online na driver** or the seconds left to accept.

Use **homeowner** for the person requesting a pickup and **driver** for the person operating the trisikad. Keep the two queues distinct. **Pila** numbers only available drivers. **Pang-2 sa naghihintay** tells a homeowner they are the second person waiting.

The header’s **Offline** badge signals a connection problem. A driver can stay connected and still show **OFFLINE** when they leave the queue.

In **Account**, the **Alerts** row shows **On** or **Off** when the user can change it. **Blocked** means the browser denied permission. **Unavailable** means Sikad could not use notifications in this browser session. Both states disable the control.

| Term | Meaning in this interface |
| --- | --- |
| Pasundo | Request a pickup |
| Sakayan | Pickup location |
| Babaan | Destination or drop-off |
| Iba pa | Enter a destination other than Main Gate |
| Pila | Driver queue |
| Sumali sa pila / Mag-offline | Join / leave the driver queue |
| May walk-in na pasahero / Tapusin ang walk-in | Pause offers for a walk-in passenger / finish the walk-in |
| Naghihintay ng driver | The request is waiting for an eligible driver |
| Tinatawag ang driver / May pasundo | The homeowner sees that an offer is out / the driver sees the offer |
| Tinatawag / Susundo / On trip | Queue labels for an unanswered offer, a driver picking someone up and a trip underway, including a walk-in |
| Tanggapin / Pass muna | Accept / pass this offer |
| Biyahe / Mga biyahe | Trip / ride history |
| Paparating na | On the way |
| Nandito na | Has arrived |
| Nasa biyahe | Trip in progress |
| Tapos na / Kinansela | Completed / cancelled |

## Review before shipping

- Can a resident or driver identify the current state and next action at a glance?
- Are pickup and destination distinct, legible and correct?
- At [320 px wide](verification.md#what-has-been-checked), are primary controls easy to reach and tap without horizontal scrolling, with secondary actions clearly subordinate?
- Do focus, contrast, labels and reduced motion support use without relying on color or animation alone?
- Do the mark, pixel scene, spacing and plain language feel consistent with the reference screens?
- Has the layout stayed flat and uncluttered, with no decoration that obscures the task?
