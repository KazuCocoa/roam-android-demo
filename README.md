# Roam · Android automation demo

An offline Android companion to [Roam for iOS](https://github.com/KazuCocoa/roam-ios-demo). Give a mobile automation agent the same three taps on Android Views, in a WebView, or across both. All trips are fictional. There are no payments, reservations or network requests.

## Build and install

Use a dedicated Android emulator with a working System WebView. The demo APK enables WebView debugging and does not request Internet access.

The PowerShell build uses JDK 21, Android SDK Platform 36 and Build Tools 36.0.0. Set `ANDROID_HOME` and `JAVA_HOME`, and add the JDK tools and Android platform-tools to your PATH. From PowerShell 7.4 or later on Windows, run the following from the repository root.

```powershell
./build.ps1
adb devices
$serial = 'emulator-5554'  # replace with your emulator serial
adb -s $serial install -r Roam.apk
adb -s $serial shell am start -S -W -n demo.roam.bench/.MainActivity --es route native
```

The build creates a local development key under `build/` and verifies the signed APK. Keep that key for updates to the same emulator. Generated artifacts and signing keys are ignored by Git.

## Native timing and seat grid

The optional [Roam Lab build](native/README.md) adds a RecyclerView with 72 seats and repeatable stale element, ordering and fare timing failures. It includes the original activity and assets and installs alongside the standard APK. The original PowerShell build remains independent of Gradle.

## Run the same task four ways

Change the launch extra to select a route.

```powershell
adb -s $serial shell am start -S -W -n demo.roam.bench/.MainActivity --es route web
adb -s $serial shell am start -S -W -n demo.roam.bench/.MainActivity --es route hybrid
adb -s $serial shell am start -S -W -n demo.roam.bench/.MainActivity --es route extended
```

| Route | Destination | Train and review | Success |
| --- | --- | --- | --- |
| `native` (default) | Android Views | Android Views | Android Views |
| `web` | WebView | WebView | WebView |
| `hybrid` | Android Views | WebView | Android Views |
| `extended` | WebView search | WebView train, form and review | WebView |

For the first three routes, start on **Find a day trip** and give the agent this prompt.

> In the Roam demo app, book a day trip to Lake Kawaguchi on the 08:30 Express. Confirm the simulated booking, verify that the success screen is visible, and respond only with BOOKED. This is an offline demo with no real payment or reservation. Do not reset, leave the app, or manage sessions.

| Tap | Expected heading |
| --- | --- |
| Lake Kawaguchi | Choose a train |
| 08:30 Express | Review your trip |
| Confirm trip | Trip booked! |
| Start over | Find a day trip |

Other destinations and trains intentionally leave the short task unchanged. Check the exact **Trip booked!** heading before resetting.

## Compare accessibility and DOM access

For accessibility, stay in `NATIVE_APP` throughout. Try [Appium MCP Focused](https://github.com/appium/appium-mcp/blob/main/docs/experimental-agent-ui.md) with `appium_agent_snapshot` and `appium_agent_actions`, or use [agent-device](https://github.com/callstack/agent-device) with snapshot and click. Refresh the snapshot if the WebView is still loading.

To try DOM access on the **hybrid** route, provide a ChromeDriver matching the emulator's WebView via `appium:chromedriverExecutable`. Use UiAutomator2 with package `demo.roam.bench` and activity `.MainActivity`.

1. Select Lake Kawaguchi using a native snapshot.
2. List contexts with `appium_context` and switch to `WEBVIEW_demo.roam.bench` when available.
3. Find and tap `button[aria-label="08:30 Express"]`, then `button.primary` on the review page.
4. Switch back to `NATIVE_APP` and check the success heading and Start over button.

The hybrid route creates the WebView on the first tap and destroys it when confirmation returns to the native ticket. Include that transition in comparisons. Prepare the app and session outside the timed task.

## Extended task

Search for `zzdemo` and check **No trips found.** Replace the query with `kawa`. Verify that only Lake Kawaguchi appears, select it and choose the 08:30 Express. Tap Review on the empty form and check the name error. Enter Demo Birch and `badmail`, then review and verify the email error. Replace the email with `birch@example.invalid`, review and verify the four-digit PIN error. Enter the fictional PIN `7391`. Review and confirm, check **Trip booked!**, tap Start over and check the search screen.

Use synthetic values only. Automation requests, logs and keyboard suggestions can contain typed values.

## License

[MIT](LICENSE). The web assets and visual design are adapted from the [iOS demo](https://github.com/KazuCocoa/roam-ios-demo/tree/9574d4ec89a743ac885d70434a125b3a7d5b94bd). The Android implementation and offline hybrid navigation live in [MainActivity.java](MainActivity.java) and [assets/flow.js](assets/flow.js).
