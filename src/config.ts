import configJson from "../config.json";

export interface AppConfig {
  lobbySize: number;
  discord: {
    token: string;
    clientId: string;
    guildId: {
      scrim: string;
      league: string;
    };
  };
  nhost: { adminSecret: string; subdomain: string; region: string };
  huggingFaceToken: string;
  google: {
    // OAuth client + refresh token for the staff Google account. The bot
    // copies season templates as that account: service accounts can't own
    // new files in a personal Drive.
    oauthClientId: string;
    oauthClientSecret: string;
    oauthRefreshToken: string;
    // League Ops > "COPY THESE FOR NEW SEASON"
    seasonTemplateFolderId: string;
  };
}

export interface ConfigFile {
  prod: AppConfig;
  dev: AppConfig;
}

const configFile = configJson as ConfigFile;
export const appConfig: AppConfig =
  process.env.NODE_ENV === "prod" ? configFile.prod : configFile.dev;
