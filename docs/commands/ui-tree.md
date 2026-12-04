# ui-tree

```
karagoz ui-tree [--device <id>] [--detail compact|full]
```

Returns the accessibility tree of the screen: on Android the focused window's, read with `uiautomator dump`; on an iOS simulator the frontmost app's, read by a helper karagoz compiles ([On an iOS simulator](#on-an-ios-simulator)); on an iPhone the frontmost app's, read by karagoz's runner on the phone ([On an iPhone](#on-an-iphone)).

By default the tree is compact. A node with no text, label or action is left out, and its children take its place. A node off screen is left out. On Android the compact tree also shortens `class` and `resourceId` and leaves out a `contentDesc` equal to `text` (see the field table).

`--detail full` returns every node the platform reports, unchanged. `bounds` are the same pixels in both, so `tap` takes either tree's centers. Which nodes count as text, label or action is said below each platform's field table.

**Output** on Android (children cut short here)

```json
{"device":"emulator-5554","rotation":0,"root":{"class":"FrameLayout","package":"com.google.android.apps.nexuslauncher","bounds":[0,0,1080,2400],"children":[...]}}
```

A node from the same tree:

```json
{"class":"TextView","text":"Chrome","clickable":true,"longClickable":true,"focusable":true,"bounds":[581,1905,754,2100]}
```

In the full tree its class is `android.widget.TextView`.

| Field | Present | Meaning |
| --- | --- | --- |
| `device` | always | The adb serial, or the simulator's or iPhone's UDID. |
| `rotation` | always | `0`, `90`, `180` or `270`. On iOS also `null`, as in [`screenshot`](screenshot.md). |
| `root` | always | The top node. |

Node fields on Android, in this order:

| Field | Present | Meaning |
| --- | --- | --- |
| `class` | always | Android class, e.g. `android.widget.Button`; in the compact tree only the part after the last dot, `Button`. Can be empty. |
| `package` | on the root, and on any node whose package differs from its parent's (in the compact tree: its nearest kept ancestor's) | App package. |
| `text` | when not empty | The node's text. |
| `contentDesc` | when not empty | The node's content description, uiautomator's `content-desc`. The compact tree leaves it out when it equals `text`. |
| `resourceId` | when not empty | The node's resource id, in the full tree in its full form, `com.example:id/save`; in the compact tree the part after `:id/`, `save`. `tap --id` takes either. |
| `hint` | when not empty | The node's hint text, such as an empty text field's placeholder. It exists from Android 15 QPR2 (some API 35 images) on. |
| `checkable` | only when `true` | The node can be checked, as a checkbox or a switch can. |
| `checked` | only when `true` | The node is checked. |
| `clickable` | only when `true` | The node accepts a click. |
| `longClickable` | only when `true` | The node accepts a long click. |
| `focusable` | only when `true` | The node can take input focus. |
| `focused` | only when `true` | The node has input focus. |
| `scrollable` | only when `true` | The node can scroll. |
| `selected` | only when `true` | The node is selected. |
| `password` | only when `true` | The node is a password field. |
| `enabled` | only when `false` | The node is disabled. |
| `bounds` | always | `[left, top, right, bottom]` in [screen pixels](../output.md#coordinates). Clipped to the screen: a node wholly off screen is `[0,0,0,0]`, and bottom can be above top. Up to Android 13 the clip also leaves out the status and navigation bars, so a node in the bottom band can be `[0,0,0,0]` while it is visible. |
| `children` | when the node has any | Nodes, same shape. |

Other attributes that uiautomator prints (`index`, `drawing-order`, `NAF`) are dropped. With `--detail full` every node uiautomator returns is kept. The compact tree keeps a node if any of these holds:

- it has `text`, `contentDesc` or `hint`
- it is `clickable`, `longClickable`, `scrollable`, `checkable` or `password`
- it is an `EditText`

It drops nodes whose bounds are `[0,0,0,0]` or empty.

What the tree covers is what uiautomator covers: the focused window, and nodes visible to the user. Where a framework puts its labels differs: Jetpack Compose puts text in `text`, Flutter puts it in `contentDesc`.

**WebView:** a WebView's content often arrives only on the second read. When the tree has a WebView with no children, karagoz reads once more and returns the second tree, or the first if the second read fails.

**Errors**

- `CAPTURE_FAILED`, with the reason in the message:
  - the screen kept changing for uiautomator's 10 s idle wait (an animation or live content); the message ends with uiautomator's own `ERROR: could not get idle state.`;
  - no focused window (the screen is off, an app is still starting, or the app is in a work profile or Secure Folder, which adb cannot read);
  - uiautomator was killed (the message names `adb -s <id> logcat -b crash`); a lone UTF-16 surrogate in on-screen text does this;
  - the output could not be parsed.
- `AUTOMATION_BUSY`: another UiAutomation client is connected. Only one can be at a time.
- `ADB_TIMEOUT` after 20 s.
- Plus the [device selection](../device-selection.md) errors, `INVALID_ARGS` (also for `--detail` other than `compact` or `full`) and the adb errors.

**A screen that keeps changing.** On a running stopwatch, `ui-tree` failed with:

```json
{"error":{"code":"CAPTURE_FAILED","message":"the screen did not go idle within uiautomator's 10 s wait (an animation or live content kept changing it); uiautomator: ERROR: could not get idle state."}}
```

`adb shell uiautomator dump` printed the same `ERROR: could not get idle state.` there, and exited 0. `--text` and `--id` read the tree first, so a tap by text or id fails the same way and taps nothing. [`screenshot`](screenshot.md) and a tap by coordinates do not read the tree, and both worked. So did plain adb's `adb exec-out screencap -p` and `adb shell input tap`. Setting the three animation scales to 0 did not help: the dump still failed while the stopwatch ran. karagoz does not retry this failure and has no option for the wait. Stop what is changing, then read again: after a tap on the Stop button by its coordinates, the next read returned the tree.

**Notes**

- On Android one read takes 2.4 to 3.3 s; a screen with a fresh WebView about 5.3 s. The idle failure arrives after 12 to 17 s.
- Output size on the screens measured: compact about 800 to 2,300 tokens, full about 2,900 to 5,400.
- While a read runs, accessibility services such as TalkBack are unbound, and apps see accessibility as enabled. A service that requests the accessibility button is taken off the button and shortcut and stays off; add it back in the accessibility settings.

## On an iOS simulator

An iPhone 17 home screen (macOS, Xcode 27; children cut short):

```json
{"device":"27024DC1-EDB0-4BF2-8010-08FE3936BAB6","rotation":0,"root":{"role":"Application","label":" ","bounds":[0,0,1206,2622],"children":[...]}}
```

Two nodes from the same tree:

```json
{"role":"Button","label":"Settings","identifier":"Settings","bounds":[917,1167,1122,1439]}
{"role":"Slider","label":"Search","identifier":"spotlight-pill","value":"Page 1 of 2","bounds":[486,2111,720,2201]}
```

Node fields, in this order:

| Field | Present | Meaning |
| --- | --- | --- |
| `role` | always | The accessibility subrole when there is one, else the role, without the `AX` prefix: `Application`, `Button`, `StaticText`, `Heading`, `TextField`, `SecureTextField`, `SearchField`, `Switch`, `Image`, `Group`, `Slider`, ... Can be empty. |
| `label` | when not empty | What VoiceOver reads. The home screen's root label is a single space. |
| `identifier` | when not empty | The app's `accessibilityIdentifier`. |
| `value` | when not empty | A text field's content, or its placeholder when empty; a switch's `0` or `1`; a slider's text. |
| `focused` | only when `true` | The element has focus. |
| `selected` | only when `true` | The element is selected. |
| `enabled` | only when `false` | The element is disabled. |
| `bounds` | always | `[left, top, right, bottom]` in [screen pixels](../output.md#coordinates): the frame in points times `screenshot`'s `scale`, rounded to 0.01. Not clipped to the screen: an element below the fold has a bottom past the screen's height. |
| `children` | when the node has any | Nodes, same shape. |

The compact tree keeps an element if any of these holds:

- it has a `label` or `value`
- its role is a control, a cell, a text field, a scroll view, a table, a collection view, a bar, an alert, a sheet or the keyboard

It drops elements outside the screen. On a simulator the tree is already close to that, so the two differ mostly below the fold and when the keyboard is up.

The root is the frontmost app, or SpringBoard on the home screen. An alert, a system alert included, is in the tree in place of what it covers. Only elements on screen are listed. Keyboard keys and WebView content have not been measured. An app stopped in a debugger (an Xcode breakpoint or pause) reads as a root `Application` with `bounds` `[0,0,0,0]` and no label or children, with exit 0.

The first call compiles the helper ([Requirements](../requirements.md)) and takes a few seconds; later calls take about 0.25 s. The helper only reads: it installs nothing in the simulator, needs no macOS permission and leaves no process running.

**Errors on iOS**

- `HELPER_FAILED`: this Mac cannot read iOS trees. No Xcode selected, no `swiftc` at the selected Xcode's toolchain path, a failed compile (swiftc's first error lines), a crashed helper, or an Xcode that changed a private interface karagoz uses (`update karagoz`).
- `CAPTURE_FAILED`: this screen could not be read: no frontmost application, an accessibility request that took over 5 s, no answer within 30 s, or helper output that could not be parsed. With Control Center open, a read ends this way after 30 s. An app opened while the simulator's app accessibility setting was off (an Xcode UI test, or another XCUI client, turns it off when it ends) reads as an empty root: karagoz turns the setting back on and fails with `the app in front opened while the simulator's app accessibility was off ...: restart the app (terminate, then launch) and read again`. After `terminate` and `launch` the tree is full.
- `DEVICE_NOT_READY` for a simulator that is still booting, before anything is compiled.
- Plus the [device selection](../device-selection.md) errors and the simctl and devicectl errors from listing simulators and iPhones.

## On an iPhone

The tree comes from karagoz's own runner, a small XCUITest bundle that [`install-runner`](install-runner.md) builds with your Apple team and installs on the phone. When nothing answers, `ui-tree` starts the runner with `xcodebuild test-without-building`; it stays up between calls and stops itself after 10 minutes without a read or an input. No daemon is left behind: the only process is that `xcodebuild`, which exits with the runner. `ui-tree` never installs the runner: without it the error is `RUNNER_NOT_INSTALLED`.

The output's shape on an iPhone 14 Pro Max (UDID masked, label made up, children cut short):

```json
{"device":"XXXXXXXX-XXXXXXXXXXXXXXXX","rotation":0,"root":{"role":"Application","label":"Example","bounds":[0,0,1290,2796],"children":[...]}}
```

The node fields are the simulator's, with these differences:

- `role` is XCTest's element type: `Application`, `Window`, `Group` (XCTest's `Other`), `Button`, `StaticText`, `Heading` (a static text with the header trait), `Cell`, `Icon`, `Image`, `Switch` (also XCTest's `Toggle`), `TextField`, `SearchField`, `Keyboard`, `Key`, `NavigationBar`, `CollectionView`, ... A type karagoz does not know is `Element<number>`.
- With `--detail full` XCTest's layers stay: windows and unlabeled groups. The measured trees were larger than the simulator's: home screen 224 nodes, Settings 183, an app with the keyboard up 158 (14 to 20 on the simulator). The compact tree leaves those layers out, and keeps the `Keyboard` node without its `Key` children.
- Elements off screen are listed (in the full tree); icons on another home screen page have `bounds` `[0,0,0,0]`.
- In landscape XCTest reports the keyboard in portrait coordinates; karagoz turns it into the screen's. Measured with the phone turned clockwise (`rotation` `270`); the other direction is turned by symmetry and was not measured.
- `rotation` and the scale come from `devicectl device info displays`, as in [`screenshot`](screenshot.md), so `bounds` are that screenshot's pixels.
- The root is the app in front, or SpringBoard on the home screen. A system alert, when one is up, is the root's only child. Not measured on a phone: an alert, Control Center, Notification Center, the lock screen.

Starting the runner and reading the first tree took 3 to 4.4 s; later reads about 0.7 s for the whole command (measured on one iPhone over USB).

**Errors on an iPhone**

- `RUNNER_NOT_INSTALLED`: no runner to start. The message names `karagoz install-runner --device <UDID>` and the MCP tool `install_runner`.
- `DEVICE_NOT_READY`: the iPhone is not connected by USB cable; it is locked (the start ends at once); it does not trust the runner's developer yet (free accounts: Settings > General > VPN & Device Management); the runner did not start within 60 s: look at the phone for a passcode prompt to enable UI automation, and check Settings > Developer > Enable UI Automation; something else answers on the runner's port without this Mac's key (another app, or a runner another user of this Mac started, which stops within 10 minutes; restart the iPhone if it stays); or another app holds that port. Plus the pairing states of [Device selection](../device-selection.md).
- `HELPER_FAILED`: the selected Xcode has no `xcodebuild` (`xcodebuild not found in <developer dir>`, as `install-runner` says), `xcodebuild` could not start the runner for a reason karagoz does not know (its last error line and the log path), or this iOS changed an interface the runner uses (`update karagoz`).
- `CAPTURE_FAILED`: XCTest could not take the snapshot (its message), no answer within 30 s, or the runner closed the connection. A snapshot stuck for 20 s ends the runner; the next call starts a new one.
- Plus the [device selection](../device-selection.md) errors and the devicectl errors.

**Notes on an iPhone**

- The runner listens on 127.0.0.1 port 27753 on the phone. karagoz reaches it over the USB cable through macOS's usbmuxd, so nothing on the phone's network can. An iPhone on Wi-Fi only is not supported.
- Other apps on the phone can reach that port, so each start gives the runner a new secret: it is kept in `~/Library/Caches/karagoz/runner/<UDID>.token` (mode 0600) and handed over in a 0600 copy of the build's `.xctestrun`, never on a command line. Every request and every answer carries an HMAC-SHA256 under it, so the secret never crosses the connection, and the runner refuses anything unsigned (HTTP 401).
- Two first calls at once start one runner: a lock file in `~/Library/Caches/karagoz/locks/` lines them up, and the kernel releases it if a call crashes.
- The runner plays one input or `ui-tree` read at a time. A call that waits more than 8 s behind another fails with `HELPER_FAILED` (`CAPTURE_FAILED` for `ui-tree`) and plays nothing.
- The runner build is in `~/Library/Caches/karagoz/runner/`, one folder per karagoz version, Xcode and team; after deleting it, run `install-runner` again. `xcodebuild`'s output for the last start is in `~/Library/Caches/karagoz/runner/<UDID>.log`.
- With a passcode set, iOS asks for it on the phone ("Enter iPhone Passcode for XCTest") before UI automation can start: at the first start after a restart, about once a day (Apple's description), and, measured, at the first start after the phone was locked. xcodebuild says nothing about it, so the start waits up to 60 s.

## After an action

`tap`, `long-press`, `double-tap`, `swipe`, `text` and `key` take `--tree` (`tree: true` in MCP). After the action, karagoz waits for the screen to settle, reads the compact tree and adds it to the result as `tree`. It holds the `rotation` and `root` this command returns, without `device`. Acting and then looking takes one call instead of two.

- Android: karagoz waits 1 s and reads. A read that starts while a window is still changing can find no window (`no focused window to read`); karagoz then reads a second time, never a third. After a tap that opened a Settings page, the whole call took 6.6-9.7 s on an emulator, because uiautomator waits for the new page to go idle. On a screen that does not change, it takes 1 s plus one read.
- iOS simulator and iPhone: karagoz waits 300 ms, then reads every 200 ms until two reads in a row match, and returns the last read. Its last read starts at most 3.2 s after the action. On a simulator, a tap that opened a Settings page added about 1.5 s.
- If the read fails, the action has still happened. The exit code stays `0`, and `treeError` (`code` and `message`) takes the place of `tree`. Do not repeat the action; call `ui-tree` to see the screen.
- `--tree` always returns the compact tree. To get every node, call `ui-tree --detail full`.
