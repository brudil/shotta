/**
 * Finding where the app answers in what its command printed, for a command
 * that picks its own address. Pure, and shared by `server.ts` and the keeper.
 */

/** Colours and cursor moves, which a dev server may write even into a pipe. */
const ESCAPES = new RegExp(
  `${String.fromCharCode(27)}\\[[0-9;?]*[A-Za-z]`,
  'g',
);

/** A pattern as it travels to the keeper, whose options are one JSON argument. */
export interface UrlPattern {
  source: string;
  flags: string;
}

export function toUrlPattern(pattern: RegExp): UrlPattern {
  return { source: pattern.source, flags: pattern.flags };
}

export function fromUrlPattern({ source, flags }: UrlPattern): RegExp {
  return new RegExp(source, flags);
}

/**
 * The URL the output gives, or null if it has yet to give one.
 *
 * The pattern's first capture group is the URL, or the whole match when it has
 * no group. A match that is only digits is a port on localhost, and one that
 * is neither is passed over.
 *
 * Output arrives in pieces, and half a URL would match, so only finished lines
 * are searched — unless the output is `quiet`: a command that prints its URL
 * and no newline has said all it will.
 */
export function announcedUrl(
  output: string,
  pattern: RegExp,
  quiet = false,
): string | null {
  const said = quiet ? output : output.slice(0, output.lastIndexOf('\n') + 1);
  // Every match is tried, from the first: a pattern as loose as `.+` meets a
  // package manager's banner before it meets the URL.
  const each = new RegExp(
    pattern.source,
    `${pattern.flags.replace(/[gy]/g, '')}g`,
  );
  for (const match of said.replace(ESCAPES, '').matchAll(each)) {
    const found = (match[1] ?? match[0]).trim();
    if (/^\d+$/.test(found)) return `http://localhost:${found}`;
    try {
      const { protocol } = new URL(found);
      if (protocol === 'http:' || protocol === 'https:') {
        return found.replace(/\/+$/, '');
      }
    } catch {
      // not a URL: the next match may be
    }
  }
  return null;
}

/**
 * {@link announcedUrl} for output that is looked at again and again as it
 * grows: it counts as quiet once a look finds no more than the look before.
 */
export function urlWatcher(pattern: RegExp): (output: string) => string | null {
  let seen = -1;
  return (output) => {
    const quiet = output.length === seen;
    seen = output.length;
    return announcedUrl(output, pattern, quiet);
  };
}
