// The fixture's server on a port of its own choosing, as a project's dev
// script may start one: the only way to learn where it is, is to be told.
// `json` says so as a line of JSON; otherwise as the URL alone, with not even
// a newline after it.
process.env.PORT = '0';
const { server } = await import('./server.mjs');

const say = () => {
  const url = `http://127.0.0.1:${server.address().port}`;
  if (process.argv[2] === 'json') console.log(JSON.stringify({ url }));
  else process.stdout.write(url);
};
if (server.listening) say();
else server.once('listening', say);
