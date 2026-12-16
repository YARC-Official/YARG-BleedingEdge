# YARG-BleedingEdge
Automatic bleeding-edge builds for [YARG](https://github.com/YARC-Official/YARG).

## ⚠️ These builds are in an extremely early beta, so bugs are expected. ⚠️

These builds are used to test the newest of features, and release every 12 hours. They are based off of the [`dev` branch on the YARG repository](https://github.com/YARC-Official/YARG/tree/dev). If you want the most stable version of YARG, [click here](https://github.com/YARC-Official/YARG/releases).

In order to download the newest build, click here on the right:

![image](https://github.com/YARC-Official/YARG-BleedingEdge/assets/29520859/a26c879a-56c1-4108-b3fb-4d0dbc89bd5c)

Then, select your platform of choice at the bottom:

![image](https://github.com/YARC-Official/YARG-BleedingEdge/assets/29520859/f41e4d3c-b89b-4ca0-918a-b35a9a997398)

Extract the zip, and run. You're good to go!

## YARG.Core nightly packages

After the game release succeeds, the nightly workflow builds and tests
the NuGet package from the same YARG commit as all three game builds.
The package uses the next patch after the latest stable YARG release and
the nightly build number. For example, with stable `v0.15.0`, build `b4491`
produces `0.15.1-nightly.4491`. Checks that skip the game release also skip
NuGet. If packaging fails, the game release remains available. Re-run the
failed jobs in the original run to retry.

Before enabling this workflow, merge the Core migration and the packaging
scripts into YARG's `dev` branch. Configure a [NuGet Trusted Publishing policy](https://learn.microsoft.com/en-us/nuget/nuget-org/trusted-publishing)
for `YARC-Official/YARG-BleedingEdge`, workflow `nightly-builder.yml` and
environment `nuget`. Restrict that GitHub environment to `main` and set its
`NUGET_USER` secret to the NuGet username. Stable releases use a separate
policy and workflow in YARG.
