# help

```
karagoz help [<command>]
karagoz <command> --help
```

Without a command, lists every command with its arguments and one line on what it does; `karagoz --help` prints the same list. With one, shows that command's options and the link to its page here. It contacts no device.

**Output**

Plain text, also in a pipe. It is the one command besides `mcp` that prints no JSON on success.

```
$ karagoz help tap
Usage: karagoz tap [<x> <y>] [options]

Tap a point, or a node found by text or id

Options:
  --device <id>       Id or name from karagoz devices, when more than one is listed
  --text <label>      The node whose text or label is exactly this
  --id <resource-id>  The node with this resource id (iOS: identifier)
  --timeout <ms>      With --text or --id, how long to wait for the node. Default: 0
  --tree              Also return the screen after the action

Docs: https://github.com/yagizdo/karagoz-mcp/blob/main/docs/commands/tap.md
```

`--help` wins over the command and its arguments: `karagoz tap 10 20 --help` prints the help of `tap` and taps nothing. There is no `-h`.

There is no MCP tool for it: an MCP client already gets every tool's description and parameters from the server.

**Errors:** `UNKNOWN_COMMAND` when the command does not exist. For a typo the message names the closest command (`unknown command 'holp'. Did you mean help?`); karagoz never runs it for you.
