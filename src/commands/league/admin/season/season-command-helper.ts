import { LeagueSeasonRecord } from "@vesa-gg/core";

export const sheetUrl = (spreadsheetId: string) =>
  `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;

/** Keeps a Google API error (which can carry a JSON body) to a readable length. */
export const errorMessage = (error: unknown, max = 400): string => {
  const message = error instanceof Error ? error.message : String(error);
  return message.length > max ? `${message.slice(0, max)}…` : message;
};

export const signupsOpenAt = (season: LeagueSeasonRecord, now: Date) =>
  new Date(season.signupStartDate) <= now &&
  now <= new Date(season.signupEndDate);

/** The four season date inputs shared by create and edit. */
export const seasonDateInputs = {
  signupsOpen: "signups-open",
  prioEnd: "prio-end",
  signupsClose: "signups-close",
  seasonStart: "season-start",
} as const;

export const DATE_HINT = "(mm/dd/yy hh:mm pm, Eastern)";
