import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const tip = "a".repeat(40);
const published = "2026-12-14T00:00:00Z";

async function runCheck(t, { count, commits = [], platforms = ["MacOS", "Linux", "Windows"] }) {
    const dir = mkdtempSync(join(tmpdir(), "nightly-"));
    const previous = process.env.GITHUB_OUTPUT;
    t.after(() => {
        if (previous === undefined) delete process.env.GITHUB_OUTPUT;
        else process.env.GITHUB_OUTPUT = previous;
        rmSync(dir, { recursive: true, force: true });
    });
    const output = join(dir, "output");
    writeFileSync(output, "");
    process.env.GITHUB_OUTPUT = output;

    t.mock.method(globalThis, "fetch", async (url, options) => {
        if (url.endsWith("/releases/latest")) {
            return Response.json({
                tag_name: "b4490", published_at: published, body: "Existing notes",
                assets: platforms.map(platform => ({ name: `YARG_b4490-${platform}.zip` }))
            });
        }

        assert.equal(url, "https://api.github.com/graphql");
        const { query, variables } = JSON.parse(options.body);
        assert.match(query, /on Commit\s*\{\s*oid/);
        assert.equal(variables.branch, "dev");
        assert.equal(variables.since, published);
        const target = {
            oid: tip,
            branchCommitCount: { totalCount: count },
            history: { nodes: commits }
        };
        return Response.json({ data: { repository: { ref: { target } } } });
    });

    // Run the entry point again for each fixture and read the actual Actions outputs.
    await import(`../methods/CheckLatestRelease.js?case=${encodeURIComponent(t.name)}`);
    const fields = {};
    for (const [, key, , value] of readFileSync(output, "utf8").matchAll(/^(\w+)<<([^\r\n]+)\r?\n([\s\S]*?)\r?\n\2\r?$/gm)) {
        fields[key] = value;
    }
    return fields;
}

test("the branch tip and total history count determine the nightly", async t => {
    const result = await runCheck(t, {
        count: 4491,
        commits: [{ oid: "b".repeat(40), messageHeadline: "Fix scoring" }]
    });
    assert.equal(result.latestSHA, tip);
    assert.equal(result.tagName, "b4491");
    assert.ok(result.messageBody.includes("/commit/" + tip));
    assert.ok(result.messageBody.includes("Fix scoring"));
    for (const platform of ["macBuild", "linuxBuild", "windowsBuild"]) {
        assert.equal(result[platform], "true");
    }
});

test("a new tip remains buildable with an empty timestamp window", async t => {
    const result = await runCheck(t, { count: 4492 });
    assert.equal(result.latestSHA, tip);
    assert.equal(result.tagName, "b4492");
    assert.ok(result.messageBody.includes("/commit/" + tip));
});

test("a completed nightly skips every platform", async t => {
    const result = await runCheck(t, { count: 4490 });
    assert.deepEqual(result, {
        latestSHA: tip, tagName: "b4490", messageBody: "Existing notes",
        macBuild: "false", linuxBuild: "false", windowsBuild: "false"
    });
});

test("a missing platform keeps the same build number and revision", async t => {
    const result = await runCheck(t, { count: 4490, platforms: ["Linux", "Windows"] });
    assert.equal(result.latestSHA, tip);
    assert.equal(result.tagName, "b4490");
    assert.equal(result.macBuild, "true");
    assert.equal(result.linuxBuild, "false");
    assert.equal(result.windowsBuild, "false");
});
