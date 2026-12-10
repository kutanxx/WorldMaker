import { defineConfig } from "vitest/config";
import { configDefaults } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    // Git worktrees live under .claude/worktrees/ INSIDE this repo, so the default globs pick up a
    // second copy of every test file. That double-counts the suite and lets stale worktree code fail
    // a run of the main checkout. Only ever test the files in this working tree.
    exclude: [...configDefaults.exclude, "**/.claude/**"],
    // a jsdom that lets go of the pages a test made (see the file)
    setupFiles: ["./vitest.setup.ts"],
    // Many tests here generate whole worlds and every plate of them, synchronously, for 5-10 s on their
    // own and longer while the rest of the suite shares the CPU. Vitest 2 could not time such a test out
    // (its timer cannot fire while the test holds the thread), so the 5 s default never applied to them;
    // vitest 4+ fails a test after the fact when it ran past its limit (vitest-dev/vitest#2920), which
    // turned 55 of them red on the upgrade with nothing slower — measured the same file alone under both,
    // city.test.ts: 157 s on 2.1.9, 136 s on 5.1.2. The limit is set to what the suite actually does.
    testTimeout: 120_000,
  },
});
