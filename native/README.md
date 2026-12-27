# Roam Lab for Android

Roam Lab is a separate debug build of the offline demo. It includes the original MainActivity and assets, and opens a native failure fixture by default. It uses a separate application ID so you can keep the standard build installed. No network or payment service is involved at runtime.

## Build and install

Use JDK 21, Gradle 9.9.4, Android SDK platform 36 and Build Tools 36.0.0. The first build needs access to Google Maven and Maven Central for Android Gradle Plugin 9.5.3 and AndroidX RecyclerView 1.4.0. Set `ANDROID_HOME` and `JAVA_HOME` and put Gradle and adb on PATH. Run these PowerShell commands in this directory.

```powershell
gradle assembleDebug
adb devices
$env:ANDROID_SERIAL = 'emulator-5562'  # replace with your test emulator
adb -s $env:ANDROID_SERIAL install -r build/outputs/apk/debug/roam-lab-debug.apk
$fixture = 'demo.roam.bench.lab/demo.roam.bench.TriageActivity'
adb -s $env:ANDROID_SERIAL shell am start -W -n $fixture --es scenario S --ei delayMs 420
```

Use the launcher or change the scenario extra to reset the fixture. A new intent cancels outstanding timers. Delays default to 0 and are clamped to 0–5000 ms. To run the original demo, start `demo.roam.bench.lab/demo.roam.bench.MainActivity` with a route from the [parent README](../README.md).

## Observe delayed and temporary feedback

Launch the fixture with the scenario names below. The delay starts on
the tap. For transient feedback it controls when the message appears.

| Scenario | Action | Expected observation |
| --- | --- | --- |
| saved / resaved | Save trip | Saved stays visible / changes to Saving and back to Saved |
| switch | Enable alerts | Alerts becomes checked |
| loading | Finish loading | Loading changes to Ready |
| error / quiet | Check fare | Network error appears for 800 ms / Ready stays visible |
| revert | Hold seat | Seat held appears for 800 ms before Seat available returns |

With the lab APK installed, a local UiAutomator2 server running and
`ANDROID_SERIAL` set, run `node --test feedback.test.mjs` after installing
the dependencies below. It also exercises the corrected flows for A and B.
The unchanged saved and quiet variants are negative controls for agents.
The tests use the status view and switch state, with one tap per action.

## Reproduce a failure

The scenarios below start with `Ready` in `android:id/message`. Use a portrait emulator. The seat grid is deliberately dense for automation testing. A GridLayoutManager lays out 12 rows of six seats in a RecyclerView. UiAutomator2 can expose its accessibility class as `android.widget.GridView`. Use the container ID `demo.roam.bench.lab:id/seats` when you need to locate the grid.

| Scenario | How to reproduce | How to verify |
| --- | --- | --- |
| R · Refresh | Cache the Seat 5A handle, tap Refresh seats, then use the old handle. | The old handle is stale even though the labels are identical. Wait for detachment and find Seat 5A again. |
| S · Reverse | Tap Reverse order with zero delay and click the 25th seat by rank. | 8F replaced 5A at that rank. With a delay, wait until 12F is first, then locate and tap Seat 5A by accessibility ID. |
| T · Fare | Set a delay of 2500 ms. Tap Calculate fare and immediately tap Continue. | The status stays Ready. On a fresh run, wait for the price in `android:id/text1` before continuing. Expect Fare accepted. |

All 72 seats share the resource ID `demo.roam.bench.lab:id/seat`. Each has a unique accessibility description, such as `Seat 5A`. A successful selection reports `Seat 5A selected`. Do not assume an accessibility ID alone prevents a stale lookup while the adapter changes.

The small fixtures provide a comparison with fewer controls. A refreshes one seat. B enables Reserve after Check availability. C issues a single ticket asynchronously. F changes the order of two trains. G provides the fare check without seats. H deliberately reports two tickets for one tap. Keep the one-ticket expectation and report the app defect in H.

## Run the WebdriverIO checks

Start an Appium server with the UiAutomator2 driver on localhost. Set `APPIUM_PORT` if the port differs from 4723. Use Node.js 24 with the same serial as above.

```powershell
npm install --no-package-lock
npm test
```

The tests check that 72 seats are exposed, that refresh invalidates an old handle, that a stable selection survives four reorder delays and that Continue works after a quote. They do not use an LLM.

## Compare compact snapshots

With Appium MCP's experimental compact plugin and native attribute support, capture an initial snapshot with `includeText` enabled. Use its ID as `since` on the next read. Count `rows.length` for a full response or `length` for a diff. On the test emulator R and S expose 73 rows, and T exposes 74. Check actual visible rows before comparing token costs. An adapter's item count alone is insufficient.

For a baseline, request `["resource-id","content-desc","enabled"]` in `attributes`. For a narrow read, omit attributes when the existing locator is sufficient, request only `content-desc` for a wrong seat, or only `resource-id` to locate the fare text. The status label's index in `textAttributes` is separate from control refs.
