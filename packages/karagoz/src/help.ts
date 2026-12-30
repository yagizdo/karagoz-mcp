import { commands, type Command } from './commands.js';
import { KaragozError } from './errors.js';

const REPO = 'https://github.com/yagizdo/karagoz-mcp';

type Entry = Pick<Command, 'about' | 'options' | 'args' | 'argsOptional'>;

// Not in the shared table: every command there is also an MCP tool (K31).
const entries: Record<string, Entry> = {
  ...commands,
  help: {
    about: 'Show the commands, or one command and its options',
    options: {},
    args: ['command'],
    argsOptional: true,
  },
  mcp: { about: 'Start the MCP server on stdio', options: {}, args: [] },
};

export const names = Object.keys(entries);

// An option means the same in every command that takes it. Smoke 0b fails on one that is missing here.
const OPTIONS: Record<string, [form: string, about: string]> = {
  device: ['--device <id>', 'Id or name from karagoz devices, when more than one is listed'],
  text: ['--text <label>', 'The node whose text or label is exactly this'],
  id: ['--id <resource-id>', 'The node with this resource id (iOS: identifier)'],
  timeout: ['--timeout <ms>', 'With --text or --id, how long to wait for the node. Default: 0'],
  duration: ['--duration <ms>', 'How long the touch lasts. Default: 1000 for long-press, 300 for swipe'],
  tree: ['--tree', 'Also return the screen after the action'],
  out: ['--out <path>', 'Where to write the PNG. Default: a new temp file'],
  detail: ['--detail <compact|full>', 'full keeps every node. Default: compact'],
  app: ['--app <id>', 'The app that gets the URL. Not on an iOS simulator'],
  package: ['--package <package>', "Only this app's records"],
  since: ['--since <seconds>', 'Only records after this Unix time, on the device clock'],
  lines: ['--lines <n>', 'How many of the newest records. Default: 30'],
  team: ['--team <ID>', 'Apple team ID to sign with. Default: the only team in Xcode, else the only paid one'],
};

function usage(name: string, { args, argsOptional }: Entry) {
  const form = args.map((arg) => `<${arg}>`).join(' ');
  return [name, argsOptional ? `[${form}]` : form].filter((part) => part).join(' ');
}

function table(rows: [string, string][]) {
  const width = Math.max(...rows.map(([left]) => left.length));
  return rows.map(([left, right]) => `  ${left.padEnd(width)}  ${right}`);
}

// Plain text wherever stdout goes, as --version is: help is for reading, and an agent reads it as well as a person.
export function helpText(name?: string): string {
  if (name === undefined) {
    return [
      'Usage: karagoz <command> [options]',
      '',
      'Commands:',
      ...table(Object.entries(entries).map(([key, entry]) => [usage(key, entry), entry.about])),
      '',
      'Options:',
      ...table([
        ['--help', 'Show this, or the help of the command before it'],
        ['--version', 'Print the version'],
      ]),
      '',
      'karagoz help <command> shows the options of a command.',
      `Docs: ${REPO}#commands`,
    ].join('\n');
  }
  const entry = Object.hasOwn(entries, name) ? entries[name] : undefined;
  if (!entry) throw new KaragozError('UNKNOWN_COMMAND', `unknown command '${name}'`);
  const options = Object.keys(entry.options).map(
    (key) => OPTIONS[key] ?? ([`--${key}`, ''] satisfies [string, string]),
  );
  return [
    `Usage: karagoz ${usage(name, entry)}${options.length ? ' [options]' : ''}`,
    '',
    entry.about,
    ...(options.length ? ['', 'Options:', ...table(options)] : []),
    '',
    `Docs: ${REPO}/blob/main/docs/${name === 'mcp' ? 'mcp' : `commands/${name}`}.md`,
  ].join('\n');
}
