// Serve the production export locally, including the offline worker.
import { createServer } from "node:http";
import handler from "serve-handler";

const port = Number(process.argv[2] || process.env.PORT || 4173);
const server = createServer((req, res) =>
  handler(req, res, { public: "out", directoryListing: false }),
);
server.listen(port, "127.0.0.1", () => console.log("NowIDK preview at http://127.0.0.1:" + port));
