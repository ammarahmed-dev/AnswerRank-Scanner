// Local-only helper. No credentials, API calls or analytics are printed; outputs are outside Git.
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { openReport, SITE } from "./lib/gsc-private-report.mjs";
const repo = await fs.realpath(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
try {
  if (process.argv[2] === "prepare") {
    const temp = await fs.realpath(tmpdir());
    if (temp === repo || temp.startsWith(repo + path.sep)) throw new Error();
    const dir = await fs.mkdtemp(path.join(temp, "aeocheck-gsc-private-"));
    await fs.chmod(dir, 0o700);
    const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 3072, publicKeyEncoding: { type: "spki", format: "pem" }, privateKeyEncoding: { type: "pkcs8", format: "pem" } });
    const requestId = randomBytes(12).toString("hex");
    await fs.writeFile(path.join(dir, "recipient-private.pem"), privateKey, { mode: 0o600, flag: "wx" });
    await fs.writeFile(path.join(dir, "request.json"), JSON.stringify({ version: 1, requestId, createdAt: new Date().toISOString(), publicKeyPem: publicKey }), { mode: 0o600, flag: "wx" });
    console.log(JSON.stringify({ directory: dir, requestId, branch: `claude/gsc-private-${requestId}` }));
  } else if (process.argv[2] === "decrypt") {
    const [directory, artifactFile, expectedRequestSha, expectedCollectorSha] = process.argv.slice(3);
    if (![expectedRequestSha, expectedCollectorSha].every(s => /^[a-f0-9]{40}$/.test(s ?? ""))) throw new Error();
    const dir = await fs.realpath(directory);
    if (dir === repo || dir.startsWith(repo + path.sep)) throw new Error();
    const bytes = await fs.readFile(artifactFile); if (bytes.length > 24 * 1024 * 1024) throw new Error();
    const request = JSON.parse(await fs.readFile(path.join(dir, "request.json"), "utf8"));
    const key = await fs.readFile(path.join(dir, "recipient-private.pem"));
    const report = openReport(JSON.parse(bytes.toString("utf8")), key, request.requestId);
    if (report.site !== SITE || report.requestId !== request.requestId || report.requestCommit !== expectedRequestSha || report.collectorCommit !== expectedCollectorSha) throw new Error();
    const output = path.join(dir, "private-report.json");
    await fs.writeFile(output, JSON.stringify(report), { mode: 0o600, flag: "wx" });
    console.log("Private GSC report decrypted outside the repository.");
  } else throw new Error();
} catch {
  console.error("Local private GSC operation unavailable. Private details are omitted.");
  process.exitCode = 1;
}
