// Retired: this entrypoint previously wrote private GSC metrics into tracked reports,
// modified the public content map and fed a public issue. Never restore those effects.
// Public Actions output is not private. Use the connectivity check only for read-access verification.
console.error("GSC feedback publication is retired. Use GSC Connectivity for read access; retrieve analytics through an authorized private channel.");
process.exitCode = 1;
