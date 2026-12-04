# text

```
karagoz text <text> [--tree] [--device <id>]
karagoz text [--tree] [--device <id>] -- <text starting with ->
```

Types into whatever has focus.

| Option | Default | Meaning |
| --- | --- | --- |
| `<text>` | | The text to type, not empty. Text that starts with `-` goes after `--`. |
| `--tree` | off | Also return the [screen after the action](ui-tree.md#after-an-action) under `tree`. |
| `--device <id>` | see [Device selection](../device-selection.md) | |

**Output**

```json
{"device":"emulator-5554","text":"hello"}
```

| Field | Type | Meaning |
| --- | --- | --- |
| `device` | string | The adb serial, or the simulator's or iPhone's UDID. |
| `text` | string | The text that was sent, as given. |
| `tree` | object | Only with `--tree`: the compact tree after the action, `rotation` and `root` as [`ui-tree`](ui-tree.md#after-an-action) returns them. |
| `treeError` | object | Only with `--tree`, when that read failed: `code` and `message`. The action still ran. |

**Characters.** Any text. Printable ASCII, newline (sent as Enter), tab (sent as Tab), `ç`, `Ç` and `ß` are typed with Android's `input text`.

Text with any other character, such as `ğ` or an emoji, is pasted instead, all of it. karagoz copies a small helper of its own to `/data/local/tmp`, runs it, and deletes it when the call ends. The helper puts the text on the device clipboard, presses Ctrl+V, and puts the previous clip back. Newlines and tabs in it are still sent as Enter and Tab.

```json
{"device":"emulator-5554","text":"aği 😀 中"}
```

Android's own `adb shell input text` does not type these characters. On Android 17 it typed nothing, not even ASCII letters next to them, and exited 255 with `java.lang.NullPointerException: Attempt to get length of null array`. Nor does Android have a shell command that sets the clipboard: `adb shell cmd clipboard` prints `No shell command implementation.` To type these characters on a phone with plain adb, you need something of your own on the device, such as another keyboard app or a helper like karagoz's. The emulator has one more way in, the computer's clipboard: copy the text on the computer, bring the emulator window to the front so it picks up the clipboard, then run `adb shell input keyevent 279` (paste).

Control characters other than newline and tab fail before anything is typed:

```json
{"error":{"code":"TEXT_UNSUPPORTED","message":"cannot type 'U+0001' on Android: control characters other than newline and tab; nothing was typed"}}
```

Quotes, spaces and `%s` are typed as they are; karagoz handles the escaping.

**Errors**

- `INVALID_ARGS`: empty text.
- `TEXT_UNSUPPORTED`: see above.
- `HELPER_FAILED`: the helper could not run on the device; the message has its error.
- Long text is sent in pieces of up to 100 characters. If a piece fails, the error keeps its code and the message ends with `; <n> of <total> characters were typed before this`.
- `DEVICE_NOT_READY`: the screen is off, as for [`tap`](tap.md). Nothing is typed.
- Plus `INPUT_BLOCKED`, the [device selection](../device-selection.md) errors and the adb errors.

**Notes**

- With no focused field the call still exits `0` and prints the same output as a call that typed. karagoz does not check that a field took the text.
- Characters typed right after a field appears can be lost. Waiting about 2 s after the field shows up fixed it in testing.
- 100 characters take about 0.9 s. Pasted text takes about 3 s, whatever its length.
- Android 12 and newer show "<app> pasted from your clipboard" after a paste.
- A keyboard that keeps clipboard history (Gboard with history on, Samsung Keyboard) keeps pasted text there; type secrets this way only on a device whose keyboard keeps none.
- A call killed while pasting (cable pulled, process killed) can leave the text on the clipboard instead of the previous clip. A cancelled or timed-out call can still type the whole text.

## On an iOS simulator

Any Unicode text is typed exactly, at the cursor; iOS's auto-capitalization and smart quotes and dashes are not applied.

```json
{"device":"27024DC1-EDB0-4BF2-8010-08FE3936BAB6","text":"çğş it's -- ok"}
```

- Control characters other than newline and tab fail before anything is typed: `cannot type 'U+0001' on an iOS simulator: control characters other than newline and tab; nothing was typed` (`TEXT_UNSUPPORTED`).
- An unpaired surrogate, which only MCP's JSON can carry, fails the same way: `cannot type 'U+D800' on an iOS simulator: an unpaired surrogate; nothing was typed`.
- With no focused field nothing is typed, and the call still exits `0`.
- It types 120 characters a second after about 1 s of setup: 300 characters took 3.5 s.
- A cancelled or timed-out call can still type the whole text: the simulator gets it in one piece.
- An app opened while the call ends can read as an empty tree until it is opened again ([Requirements](../requirements.md)).
- It needs Xcode 27 or newer and a simulator on iOS 27 or newer: Xcode 26 grants no automation session, and Xcode 27 none to an older runtime. Either fails at once with `NOT_SUPPORTED`: `'text' on iOS simulators needs Xcode 27 or later`, or `'text' on an iOS 26.2 simulator needs an iOS 27 or later simulator with Xcode 27 or later; tap, swipe, key and ui-tree work on it`.
- On a Mac that never had Xcode 27, the text goes through karagoz's runner instead, as [`tap`](tap.md#on-an-ios-simulator) does: any Unicode, exactly, at the same speed, on any runtime. A text over the runner's 1 MiB fails there as [on an iPhone](#on-an-iphone).
- Errors: `AUTOMATION_BUSY` when a UI test holds the simulator, `HELPER_FAILED` when the session is not granted or the typing fails.

## On an iPhone

Any Unicode text is typed exactly through karagoz's runner, as on the simulator (measured with Turkish letters and an emoji).

```json
{"device":"XXXXXXXX-XXXXXXXXXXXXXXXX","text":"karagoz çğıİş 😀"}
```

- Control characters other than newline and tab fail before anything is sent: `cannot type 'U+0001' on an iPhone: ...` (`TEXT_UNSUPPORTED`).
- So does an unpaired surrogate: `cannot type 'U+D800' on an iPhone: an unpaired surrogate; nothing was typed`.
- A newline acts as Return: in a single-line field it ends editing, and what follows it is not typed. A tab is typed as a tab.
- With no focused field nothing is typed, and the call still exits `0`.
- 120 characters a second: 20 characters took 0.6 s, 300 took 2.9 s.
- The runner takes at most 1 MiB in one request, so a longer text fails before anything is sent: `the text makes a request of 1048578 bytes, and karagoz's runner takes at most 1048576 bytes (1 MiB) in one request; send the text in smaller parts` (`INVALID_ARGS`). The count is in bytes: an ASCII letter takes 1, a Turkish letter, a newline, a tab, a quote or a backslash 2, an emoji 4.
- Errors: those of [`tap` on an iPhone](tap.md#on-an-iphone).
