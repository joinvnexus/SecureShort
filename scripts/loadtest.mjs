import autocannon from "autocannon";

const target = process.argv[2] ?? "http://localhost:3000";
const path = process.argv[3] ?? "/healthz";

const url = new URL(path, target).toString();

console.log(`Load testing ${url}`);

autocannon(
  {
    url,
    connections: Number(process.env.LOADTEST_CONNECTIONS ?? "50"),
    duration: Number(process.env.LOADTEST_DURATION_SECONDS ?? "10"),
    headers: {
      // Avoid caching layers hiding real latency.
      "cache-control": "no-store",
    },
  },
  (err, res) => {
    if (err) {
      console.error(err);
      process.exitCode = 1;
      return;
    }
    console.log(autocannon.printResult(res));
  },
);

