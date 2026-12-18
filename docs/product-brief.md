# Sikad product brief

**A homeowner can ask for a trisikad from home and see who’s coming.** Sikad is a mobile web app for one Philippine subdivision. Drivers share a queue and take turns responding to pickups.

## Why build it?

Getting to a jeepney, a shop or the main road can start with a long walk to the village gate. Calling the guardhouse used to be an option for households with a landline. Without one, a resident might flag down a passing driver who already has a passenger, ask them to come back and wait outside without knowing whether they will.

A driver at the terminal has the opposite problem. Someone nearby needs a ride, but the driver has no way to know. Drivers also need to keep their place in the **pila** and serve passengers who walk up.

## One trip to the gate

Ana opens Sikad. Her block and lot are saved under **Sakayan**, and **Main Gate** is already selected under **Babaan**. She taps **Pasundo**.

Jun is first in line. He has 30 seconds to decide. Ana can already see his name and trisikad number. If he passes or misses the offer, Sikad tries the next eligible driver. If nobody can take her request, Ana sees her place among waiting homeowners. She can cancel before the trip starts.

**Paparating na si Jun** tells Ana that Jun has accepted. She can wait indoors until he marks his arrival and she sees **Nandito na si Jun**. He starts the trip when she boards. Finishing the trip puts him at the back of the queue if he’s still online.

A walk-in passenger can still hail Jun directly. He marks himself busy for the trip and rejoins the back of the queue when he finishes. An administrator approves accounts and can clear abandoned requests.

## What the MVP leaves to people

Drivers and passengers agree on destinations, any extra fee for a nearby stop outside the gate and payment. Sikad has no fare calculator, payment collection, live map or arrival estimate. The illustrated vehicle reflects the ride stage. Drivers report arrival themselves.

A driver’s phone needs to keep checking in to receive new offers. If the phone suspends the app, the driver may drop out of the queue. Background notifications are optional and still need testing on participants’ phones.

## How we’ll know it helps

The [local simulation](verification.md) exercised dispatch with synthetic accounts. The next question is whether residents can reliably get a ride without waiting by the road.

The [proposed field trial](pilot-guide.md#proposed-two-week-trial) brings together 3–5 drivers, 10–20 homeowners and the homeowners association for two weeks. Track completed and missed pickups, time to acceptance and arrival, and how often an administrator needs to help. Ask drivers whether the order feels fair when walk-ins and online requests overlap.

[Docs](README.md) · [Product requirements](prd.md) · [Pilot guide](pilot-guide.md)
