/**
 * Startet Vitest. Der Umweg ist nur für Windows nötig: Vitest findet seine Tests nicht, wenn das
 * Terminal (wie in VS Code üblich) mit kleinem Laufwerksbuchstaben geöffnet ist, also "f:\" statt "F:\".
 */
import { spawnSync } from 'node:child_process';

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const { status } = spawnSync(
	process.execPath,
	['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)],
	{ cwd, stdio: 'inherit' }
);
process.exit(status ?? 1);
