import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const name = process.argv[2];

if (!name || !/^[a-z][a-z0-9-]*$/.test(name)) {
  throw new Error("Invalid feature name.");
}

const root = fileURLToPath(new URL("../", import.meta.url));
const features = path.join(root, "src", "features");
const directory = path.join(features, name);

await mkdir(features, { recursive: true });
await mkdir(directory);
await mkdir(path.join(directory, "components"));

const files = [
  `${name}.api.ts`,
  `${name}.hooks.ts`,
  `${name}.schemas.ts`,
  `${name}.types.ts`,
];

for (const file of files) {
  await writeFile(
    path.join(directory, file),
    "export {};\n",
    { flag: "wx" },
  );
}

console.log(`Feature "${name}" generated successfully.`);