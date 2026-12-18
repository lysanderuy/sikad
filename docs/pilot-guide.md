# Running a Sikad pilot

[Docs](README.md) · [Product requirements](prd.md) · [Verification](verification.md)

Start with a rehearsal using fictional addresses. The suggested field trial below needs agreement from the homeowners association (HOA) and drivers. The local demo has no public service address.

## Rehearse one pickup

Follow the [local setup and account list](verification.md#local-setup). Use separate browser profiles or devices for Ana, Jun, Ben and the administrator. Tabs in one profile share a login. Keep other drivers offline to make the order predictable.

1. Have Jun tap **Sumali sa pila**, then Ben. Ana should see Jun ahead of Ben in **Pila**.
2. As Ana, check **Sakayan** and leave **Babaan** set to **Main Gate**. Tap **Pasundo** once. Jun should see **May pasundo** with the pickup, destination and a countdown.
3. Have Jun tap **Tanggapin**. Ask Ana to identify her driver and vehicle. Jun taps **Nandito na ako** at the pickup. Ana should see **Nandito na si Jun**.
4. Jun taps **Simulan ang biyahe** when the passenger boards and **Tapusin ang biyahe** at drop-off. Check **Mga biyahe** on both devices. Ben should now be first in line.

For each variation, start with no open rides and check the current queue order. Cancel or complete the test request before moving on.

| Try this | What to check |
| --- | --- |
| Everyone is offline | Ana sees her waiting position. When a driver joins, the existing request reaches them without another tap. |
| First driver taps **Pass muna** | The second driver receives the offer. The first stays online and moves to the back. |
| First driver ignores the offer | After 30 seconds the first driver is offline and the offer moves on. They can rejoin manually. |
| First driver taps **May walk-in na pasahero** | New requests skip that driver. **Tapusin ang walk-in** returns them to the back. |
| Ana notices an incorrect pickup before boarding | Use **Cancel pasundo**, edit **Sakayan**, then request again. Confirm the old offer disappears. |
| A new homeowner signs up | The pending account cannot see the queue. The administrator verifies the account and approves it. |

## Test on actual phones

Use the [Wi-Fi preview](verification.md#wi-fi-preview) for the basic flow on a trusted network with test data. Phone installation and Web Push need a compatible browser and a trusted HTTPS origin. Mark those checks **untested** if only HTTP is available. Never put real addresses in the local demo.

Test with the driver stationary and a second person watching **Pila**. Start each run with the driver online and first in line. Record the phone, browser, power-saving setting and whether the app is installed. Check the driver’s eligibility separately from whether an alert arrived.

| Phone condition | What to observe |
| --- | --- |
| App open, notifications denied | After interacting with the page, check that the offer takes over the screen. Record whether sound plays. |
| Notifications allowed, screen freshly locked | Request promptly. Record whether an offer was assigned, whether the phone alerted and whether opening it left time to accept. |
| Screen locked for over 90 seconds, then repeat with the app closed | Check the queue **before** requesting. If the phone stopped checking in, the driver goes offline and receives no new offer. Reopen, rejoin if needed and retry. |
| Homeowner app in the background | Have a driver accept and mark arrival. Compare alerts with the state shown when the homeowner returns. |
| Connection lost after acceptance | Reconnect and verify both people see the same assignment. Test Wi-Fi to mobile data only on an approved address reachable from both networks. |

A notification can outlive an offer. Open Sikad and check the current assignment before setting out. If locked phones routinely miss work, agree on a foreground-only procedure that drivers can use while parked, or pause the pilot.

## Resolve a stuck ride

Check the current ride on both sides before sending another driver. A dropped connection leaves an accepted ride assigned. If the passenger has boarded, establish what happened directly with both parties before changing the record.

For a confirmed abandoned ride, the administrator opens **Mga aktibong biyahe**, checks the people and destination, selects **Cancel** and confirms. This records a cancellation, including for an in-progress trip. Verify the ride has disappeared from both active screens. If the homeowner still needs a pickup, they can request again. Suspending an account is a separate access decision.

## Proposed two-week trial

Invite 3–5 drivers and 10–20 homeowners in one subdivision. Before inviting participants, agree on operating hours, who verifies accounts, how walk-ins affect queue order, which destinations drivers serve, how fares are agreed and who handles missed rides. Choose a fallback contact that works without a landline. Confirm private hosting, individual credentials, access to pickup details, a deletion schedule and a recovery plan before collecting real data.

Use a short observation log. The app does not keep a timestamp for every stage. Record a run code, request time, first offer, passes or timeouts, acceptance, arrival, final outcome and any help needed. Leave names, addresses, credentials and screenshots of real rides out of the log.

- Count completed, cancelled and still-open requests against **all requests**. Report why people cancelled.
- Measure request-to-acceptance and request-to-arrival separately. Report the number of observations with each median.
- Count missed offers against offers made. Track drivers who went offline before assignment separately.
- Ask homeowners whether they could wait indoors and drivers whether the order felt fair alongside walk-ins.

Pause for wrong-house dispatches, duplicate pickups or unexpected access to an address. Review each incident with the administrator. At the end, use the log and participant feedback to decide whether to continue, change the procedure or stop.
