import { describe, expect, it } from 'vitest';

import {
  announcedUrl,
  fromUrlPattern,
  toUrlPattern,
  urlWatcher,
} from './app-url.js';

describe('announcedUrl', () => {
  it('takes the first capture group as the URL', () => {
    const output = 'compiled in 80ms\nlistening on http://127.0.0.1:4123\n';

    expect(announcedUrl(output, /listening on (\S+)/)).toBe(
      'http://127.0.0.1:4123',
    );
  });

  it('takes the whole match when the pattern has no group', () => {
    expect(
      announcedUrl('ready at https://app.test:8443/\n', /https?:\/\/\S+/),
    ).toBe('https://app.test:8443');
  });

  it('reads a match that is only digits as a port on localhost', () => {
    expect(announcedUrl('Listening on port 5173\n', /port (\d+)/)).toBe(
      'http://localhost:5173',
    );
  });

  it('reads the URL out of a line of JSON', () => {
    const pattern = /"url":\s*"([^"]+)"/;

    expect(announcedUrl('{"url":"http://localhost:4123"}\n', pattern)).toBe(
      'http://localhost:4123',
    );
    expect(
      announcedUrl('{ "pid": 7, "url": "http://localhost:4123/" }\n', pattern),
    ).toBe('http://localhost:4123');
  });

  it('reads output that is the URL and nothing else', () => {
    expect(announcedUrl('http://localhost:4123\n', /.+/)).toBe(
      'http://localhost:4123',
    );
  });

  it('waits for the line to be finished, so half a URL is not taken', () => {
    const pattern = /https?:\/\/\S+/;

    expect(announcedUrl('up at http://localhost:51', pattern)).toBeNull();
    expect(announcedUrl('up at http://localhost:5173\n', pattern)).toBe(
      'http://localhost:5173',
    );
  });

  it('sees through the colours a dev server writes', () => {
    const output =
      '  Local: \u001b[36mhttp://localhost:\u001b[1m5173\u001b[22m/\u001b[39m\n';

    expect(announcedUrl(output, /Local:\s+(\S+)/)).toBe(
      'http://localhost:5173',
    );
  });

  it('gives nothing for a match that is neither a URL nor a port', () => {
    expect(
      announcedUrl('listening on soon\n', /listening on (\S+)/),
    ).toBeNull();
    expect(announcedUrl('see file:///tmp/x\n', /see (\S+)/)).toBeNull();
  });

  it('passes over a match that is not a URL for one that is', () => {
    const output = '> app@1.0.0 dev\n> node dev.js\n\nhttp://localhost:4123\n';

    expect(announcedUrl(output, /.+/)).toBe('http://localhost:4123');
  });

  it('finds the same thing each time, whatever flags the pattern has', () => {
    const pattern = /https?:\/\/\S+/g;
    const output = 'http://localhost:3000\n';

    expect(announcedUrl(output, pattern)).toBe('http://localhost:3000');
    expect(announcedUrl(output, pattern)).toBe('http://localhost:3000');
  });

  it('takes an unfinished line once the output has gone quiet', () => {
    const find = urlWatcher(/.+/);

    // Still arriving: each look finds more than the last.
    expect(find('http://localhost:41')).toBeNull();
    expect(find('http://localhost:4123')).toBeNull();
    // Nothing more came, and no newline is coming.
    expect(find('http://localhost:4123')).toBe('http://localhost:4123');
  });

  it('does not wait for quiet when the line is finished', () => {
    expect(urlWatcher(/.+/)('http://localhost:4123\n')).toBe(
      'http://localhost:4123',
    );
  });

  it('survives the trip to the keeper as JSON', () => {
    const pattern = /Local:\s+(\S+)/i;
    const back = fromUrlPattern(
      JSON.parse(JSON.stringify(toUrlPattern(pattern))),
    );

    expect(String(back)).toBe(String(pattern));
  });
});
