import { GetCommits, GetLatestRelease } from "../utils/Github.js";
import { BLEEDINGEDGE_REPOSITORYAUTHOR, BLEEDINGEDGE_REPOSITORYNAME, YARG_DEVBRANCH, YARG_GAMEREPOSITORY, YARG_ORGANIZATIONNAME } from "../utils/const.js";
import * as core from '@actions/core';

const latestRelease = await GetLatestRelease(BLEEDINGEDGE_REPOSITORYAUTHOR, BLEEDINGEDGE_REPOSITORYNAME);
const devCommits = await GetCommits(YARG_ORGANIZATIONNAME, YARG_GAMEREPOSITORY, YARG_DEVBRANCH, latestRelease.published_at);
const latestSHA = devCommits.latestSHA;
const nightlyVersionName = `b${devCommits?.branchCommitCount}`;

function checkReleasePlatformBuild(release, platform = process.env.PLATFORM) {
    const assetName = `YARG_${nightlyVersionName}-${platform}`;

    const index = release.assets.findIndex(asset =>
        asset.name
        .toLowerCase()
        .startsWith(assetName.toLowerCase())
    );

    return index >= 0;
}

core.setOutput("macBuild", !checkReleasePlatformBuild(latestRelease, "MacOS"));
core.setOutput("windowsBuild", !checkReleasePlatformBuild(latestRelease, "Windows"));
core.setOutput("linuxBuild", !checkReleasePlatformBuild(latestRelease, "Linux"));

/**
 * Takes all messages from commits and format them to the release message body;
 * @param {Object[]} devCommits
 */
function formatMessages(devCommits) {
    return devCommits
      .map((commit) => {
        const login = commit.author?.user?.login;
        const name = commit.author?.name;

        return `\n* ${commit.messageHeadline} (${login ? `@${login}` : name ? name : "unknown author"})\n`;
      })
    .join("");
};

const messageBody =
`Built using the commit https://github.com/${YARG_ORGANIZATIONNAME}/${YARG_GAMEREPOSITORY}/commit/${latestSHA}


### ⚠️ This build is an extremely early beta, so bugs are expected. ⚠️

If you want the most stable version, [click here](https://github.com/YARC-Official/YARG/releases).
Downloads are below.


## 📋 Commits

${formatMessages(devCommits.commits)}
`;

core.setOutput("messageBody", latestRelease.tag_name === nightlyVersionName ? latestRelease.body : messageBody);
core.setOutput("latestSHA", latestSHA);
core.setOutput("tagName", nightlyVersionName);
