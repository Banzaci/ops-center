import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const name = process.argv[2];

// Reject invalid names to enforce consistent naming conventions.
if (!name || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
  console.error('Usage: npm run generate:feature -- <feature-name>');
  process.exit(1);
}

const featurePath = `modules/${name}`;

// Prevent accidental modification of existing features.
if (existsSync(`src/${featurePath}`)) {
  console.error(`Feature "${name}" already exists.`);
  process.exit(1);
}

// Reuse the installed Nest CLI to preserve its module registration logic.
function generate(type) {
  execFileSync('nest', ['generate', type, featurePath], {
    stdio: 'inherit',
  });
}

// Generate the module first so its components can be registered.
generate('module');
generate('controller');
generate('service');

console.log(`Feature "${name}" generated successfully.`);