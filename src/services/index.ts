import {
  NhostDb,
  RosterService,
  SignupService,
  ScrimService,
  OverstatService,
  PrioService,
  AuthService,
  StaticValueService,
  BanService,
  HuggingFaceService,
  LeagueService,
  LeagueSeasonService,
  GoogleSheetsClient,
  GoogleDriveClient,
  OAuthUserTokenProvider,
  LeagueSheetRepository,
  LeagueDbRepository,
  MirrorLeagueRepository,
  MmrService,
} from "@vesa-gg/core";
import { readFile } from "node:fs/promises";
import { DiscordService } from "./discord";
import { client } from "../Client";
import { AlertService } from "./alert";
import { appConfig } from "../config";

// This file creates all the singleton services.
//
// @vesa-gg/core no longer exports a side-effecting `nhostDb` singleton (a
// library shouldn't reach into global config on import), so we instantiate
// it explicitly here with this app's own config.
const nhostDb = new NhostDb(
  appConfig.nhost.adminSecret,
  appConfig.nhost.region,
  appConfig.nhost.subdomain,
);

export const huggingFaceService = new HuggingFaceService(
  appConfig.huggingFaceToken,
);
export const overstatService = new OverstatService(nhostDb);
export const staticValueService = new StaticValueService(nhostDb);

export const discordService = new DiscordService(client, staticValueService);
export const alertService = new AlertService(client, staticValueService);

export const authService = new AuthService(nhostDb);
export const banService = new BanService(nhostDb);
export const scrimService = new ScrimService(
  nhostDb,
  overstatService,
  huggingFaceService,
  alertService,
);
// Written at build time by scripts/create-config.sh; read on the first
// Sheets call, same as the google-auth-library keyFile it replaces.
const sheetsClient = new GoogleSheetsClient(async () =>
  JSON.parse(await readFile("service-account-key.json", "utf-8")),
);
const leagueSheetRepository = new LeagueSheetRepository(nhostDb, sheetsClient);
const leagueDbRepository = new LeagueDbRepository(nhostDb, overstatService);
const mirrorLeagueRepository = new MirrorLeagueRepository(
  leagueSheetRepository,
  leagueDbRepository,
  alertService,
);
export const leagueService = new LeagueService(mirrorLeagueRepository);

// create-config.sh fills unset env vars with "default_..." placeholders.
const isConfigured = (value: string) =>
  !!value && !value.startsWith("default_");

// Season templates are copied as the staff Google account (OAuth refresh
// token); sheet rows are still written by the service account above.
const googleDriveClient = new GoogleDriveClient(
  new OAuthUserTokenProvider(async () => {
    const { oauthClientId, oauthClientSecret, oauthRefreshToken } =
      appConfig.google;
    if (
      ![oauthClientId, oauthClientSecret, oauthRefreshToken].every(isConfigured)
    ) {
      throw new Error(
        "Google Drive access isn't set up for the bot yet: set GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET and GOOGLE_OAUTH_REFRESH_TOKEN.",
      );
    }
    return {
      clientId: oauthClientId,
      clientSecret: oauthClientSecret,
      refreshToken: oauthRefreshToken,
    };
  }),
);
export const leagueSeasonService = new LeagueSeasonService(
  nhostDb,
  googleDriveClient,
  sheetsClient,
  { templateFolderId: appConfig.google.seasonTemplateFolderId },
);
export const prioService = new PrioService(
  nhostDb,
  leagueService,
  alertService,
);
export const signupsService = new SignupService(
  nhostDb,
  prioService,
  authService,
  discordService,
  banService,
  scrimService,
  alertService,
  staticValueService,
  appConfig.lobbySize,
);
export const rosterService = new RosterService(
  nhostDb,
  authService,
  discordService,
  banService,
  staticValueService,
  scrimService,
  signupsService,
  alertService,
);
export const mmrService = new MmrService(nhostDb);
