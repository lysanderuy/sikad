# Running a Sikad pilot

[Docs](README.md) · [Product requirements](prd.md) · [Verification](verification.md)

Start with a rehearsal using fictional addresses. The suggested field trial below needs agreement from the homeowners association (HOA) and drivers. The local demo has no public service address.

## Rehearse one pickup

Follow the [local setup and account list](verification.md#local-setup). Use separate browser profiles or devices for Ana, Jun, Ben and the administrator. Tabs in one profile share a login. Start with no active rides and all drivers offline. Keep the driver screens awake so they stay in the queue.

1. Have Jun tap **Sumali sa pila**, then Ben. Ana should see Jun ahead of Ben in **Pila**.
2. As Ana, check **Sakayan** and select **Main Gate** under **Babaan**. Tap **Pasundo** once. Jun should see **May pasundo** with the pickup, destination and a countdown. Ana should see **Tinatawag ang driver** with Jun’s details while he decides.
3. Have Jun tap **Tanggapin**. Check that Ana sees **Paparating na si Jun**. Jun taps **Nandito na ako** at the pickup. Ana should see **Nandito na si Jun**.
4. Jun taps **Simulan ang biyahe** when the passenger boards and **Tapusin ang biyahe** at drop-off. Check **Mga biyahe** on both devices. Ben should now be first in line.

For each variation, start with no open rides and check the current queue order. Cancel or complete the test request before moving on.

| Try this | What to check |
| --- | --- |
| Everyone is offline | Ana sees her waiting position. When a driver joins, the existing request reaches them without another tap. |
| First driver taps **Pass muna** | The second driver receives the offer. The first stays online and moves to the back. |
| The only online driver passes | Ana sees **Wala pang tumanggap** even though **Pila** lists an available driver. Have a second driver join. They should receive Ana’s original request. |
| First driver ignores the offer | After 30 seconds the first driver is offline and the offer moves on. They can rejoin manually. |
| First driver taps **May walk-in na pasahero** | New requests skip that driver. **Tapusin ang walk-in** returns them to the back. |
| Ana notices an incorrect pickup before boarding | Use **Cancel pasundo**, edit **Sakayan**, then request again. Confirm the old offer disappears. |
| A new homeowner signs up | The pending account cannot see the queue. Verify the account in **Terminal → For approval** and tap **Approve**. The homeowner should now see **Pasundo**. |

## Manage pilot accounts

A new participant selects **Create account**, chooses **Homeowner** or **Driver**, completes the form and taps **Request approval**. Check the name, email and pickup or trisikad number with the participant before approval. A vehicle number already assigned to an approved driver blocks approval or restoration, even if the capitalization differs.

To pause or restore access, open **Terminal → Mga account** and confirm **Suspend** or **Restore**. Check active rides first. Suspension can cancel a pickup or release an unanswered offer. A trip underway must be completed or [recovered](#resolve-a-stuck-ride) first. A restored driver needs to rejoin **Pila**. See the [suspension rules](prd.md#pr-07-recovery-and-suspension).

## Test on actual phones

Use the [Wi-Fi preview](verification.md#wi-fi-preview) for the basic flow on a trusted network with test data. Phone installation and Web Push need a compatible browser and a trusted HTTPS origin. The optional [temporary HTTPS preview](verification.md#temporary-https-preview) exposes the local demo through a public tunnel with a password gate. Use fictional data only. Mark installation and push **untested** if only HTTP is available.

On HTTPS, open **Account → Alerts**, tap **Off**, allow notifications and check that the row changes to **On**. **Blocked** means the browser denied permission. For **Unavailable**, check the connection, origin and browser support. Repeat for each device. Record installation and actual delivery separately. An **On** label alone confirms neither.

Test with the driver stationary and a second person watching **Pila**. Start each run with the driver online and first in line. Record the phone, browser, power-saving setting and whether the app is installed. Check the driver’s eligibility separately from whether an alert arrived.

| Phone condition | What to observe |
| --- | --- |
| App open, notifications denied | After interacting with the page, check that the offer takes over the screen. Record whether sound plays. |
| Notifications allowed, screen freshly locked | Request promptly. Record whether an offer was assigned, whether the phone alerted and whether opening it left time to accept. |
| Screen locked for over 90 seconds, then repeat with the app closed | Check the queue **before** requesting. If the phone stopped checking in, the driver goes offline and receives no new offer. Reopen, rejoin if needed and retry. |
| Homeowner app in the background | Have a driver accept and mark arrival. Compare alerts with the state shown when the homeowner returns. |
| An earlier Sikad notification is still showing | Keep the homeowner app in the background. Have the driver accept, then mark arrival. Record whether the phone alerts again. Starting and finishing the trip should replace the notification silently. |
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
