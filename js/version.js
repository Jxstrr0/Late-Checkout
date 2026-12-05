// The game's version, four numbers: Major.Minor.Patch.Build (the Longlight
// scheme). Shown in Settings and in the Passport stamp. Bump it with each
// release; when it changes on main, .github/workflows/publish-release.yml
// publishes a GitHub Release, which longlight.games reads for the version
// and "what's new" line.
export const VERSION = '1.26.0.0';
