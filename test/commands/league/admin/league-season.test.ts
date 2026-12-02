import {
  AuthService,
  CreatedSeason,
  LeagueSeasonRecord,
  LeagueSeasonService,
  SeasonSetupError,
} from "@vesa-gg/core";
import { CustomInteraction } from "../../../../src/commands/interaction";
import { LeagueSeasonCreateCommand } from "../../../../src/commands/league/admin/season/league-season-create";
import { LeagueSeasonStatusCommand } from "../../../../src/commands/league/admin/season/league-season-status";
import { LeagueSeasonEditCommand } from "../../../../src/commands/league/admin/season/league-season-edit";
import { AlertService } from "../../../../src/services/alert";
import { provideMagickalMock } from "../../../mocks/magickal-mock";

const OPEN = new Date("2026-12-13T05:00:00Z");
const PRIO = new Date("2026-12-27T05:00:00Z");
const CLOSE = new Date("2026-12-28T05:00:00Z");
const START = new Date("2027-01-04T05:00:00Z");
const ts = (d: Date) => `<t:${Math.floor(d.valueOf() / 1000)}:f>`;

function interaction(
  strings: Record<string, string>,
  dates: Record<string, Date | Error>,
) {
  const editReply = jest.fn();
  const fake = {
    editReply,
    options: {
      getString: (name: string) => strings[name] ?? null,
      getDateTime: (name: string) => {
        const value = dates[name];
        if (value instanceof Error) throw value;
        return value ?? null;
      },
    },
  } as unknown as CustomInteraction;
  return { fake, editReply };
}

const lastReply = (editReply: jest.Mock): string =>
  editReply.mock.calls.at(-1)[0];

const S16_RECORD: LeagueSeasonRecord = {
  id: "s16",
  name: "S16",
  signupStartDate: OPEN.toISOString(),
  signupPrioEndDate: PRIO.toISOString(),
  signupEndDate: CLOSE.toISOString(),
  startDate: START.toISOString(),
  signupSheet: {
    spreadsheetId: "sig",
    tabName: "Discord Submittals",
    rangeStart: "A1",
  },
  subSheet: { spreadsheetId: "sub", tabName: "DIV 1 Log", rangeStart: "A1" },
  rosterChangeSheet: {
    spreadsheetId: "sub",
    tabName: "Roster Change Requests",
    rangeStart: "A1",
  },
  rosterSheet: { spreadsheetId: "ros", tabName: "DIV 1", rangeStart: "A2" },
};

describe("League season commands", () => {
  let service: jest.Mocked<LeagueSeasonService>;

  beforeEach(() => {
    service = provideMagickalMock(LeagueSeasonService);
  });

  describe("league-season-create", () => {
    const allDates = {
      "signups-open": OPEN,
      "prio-end": PRIO,
      "signups-close": CLOSE,
      "season-start": START,
    };
    let command: LeagueSeasonCreateCommand;
    beforeEach(() => {
      command = new LeagueSeasonCreateCommand(
        provideMagickalMock(AlertService),
        provideMagickalMock(AuthService),
        service,
      );
    });

    it("creates the season and replies with the dates, sheets and manual steps", async () => {
      const created: CreatedSeason = {
        seasonId: "s16",
        name: "S16",
        dates: {
          signupStartDate: OPEN,
          signupPrioEndDate: PRIO,
          signupEndDate: CLOSE,
          startDate: START,
        },
        spreadsheets: {
          signups: {
            id: "a",
            name: "S16 Signups & Placement Matches",
            mimeType: "x",
            webViewLink: "https://sheet/a",
          },
          subLog: {
            id: "b",
            name: "S16 Sub Input Log (Responses)",
            mimeType: "x",
            webViewLink: "https://sheet/b",
          },
          rosters: {
            id: "c",
            name: "S16 Rosters",
            mimeType: "x",
            webViewLink: "https://sheet/c",
          },
        },
        manualTemplates: [
          { id: "f", name: "S## League Available Sub Form", mimeType: "form" },
        ],
      };
      service.createSeason.mockResolvedValue(created);
      const { fake, editReply } = interaction({ name: "S16" }, allDates);

      await command.run(fake);

      expect(service.createSeason).toHaveBeenCalledWith({
        name: "S16",
        signupStartDate: OPEN,
        signupPrioEndDate: PRIO,
        signupEndDate: CLOSE,
        startDate: START,
      });
      expect(editReply.mock.calls[0][0]).toBe(
        "Setting up S16: copying the sheet templates…",
      );
      const reply = lastReply(editReply);
      expect(reply).toContain("**S16** is set up.");
      expect(reply).toContain(`Signups open ${ts(OPEN)}`);
      expect(reply).toContain(`season starts ${ts(START)}`);
      expect(reply).toContain("- [S16 Rosters](https://sheet/c)");
      expect(reply).toContain(
        'Still to do by hand: copy "S## League Available Sub Form"',
      );
    });

    it("reports an unparseable date without calling the service", async () => {
      const { fake, editReply } = interaction(
        { name: "S16" },
        { ...allDates, "prio-end": new Error('Can\'t parse "prio-end"') },
      );
      await command.run(fake);
      expect(service.createSeason).not.toHaveBeenCalled();
      expect(lastReply(editReply)).toBe(
        'Season not created. Can\'t parse "prio-end"',
      );
    });

    it("passes the service's explanation back to the admin", async () => {
      service.createSeason.mockRejectedValue(
        new SeasonSetupError("A season named S16 already exists."),
      );
      const { fake, editReply } = interaction({ name: "S16" }, allDates);
      await command.run(fake);
      expect(lastReply(editReply)).toBe(
        "Season not created. A season named S16 already exists.",
      );
    });

    it("shortens long Google error bodies", async () => {
      service.createSeason.mockRejectedValue(new Error("x".repeat(1000)));
      const { fake, editReply } = interaction({ name: "S16" }, allDates);
      await command.run(fake);
      expect(lastReply(editReply).length).toBeLessThan(450);
    });
  });

  describe("league-season-status", () => {
    let command: LeagueSeasonStatusCommand;
    beforeEach(() => {
      command = new LeagueSeasonStatusCommand(
        provideMagickalMock(AlertService),
        provideMagickalMock(AuthService),
        service,
      );
    });

    it("lists seasons with sheet links and marks open signups", async () => {
      jest.useFakeTimers().setSystemTime(new Date("2026-12-20T00:00:00Z"));
      service.getSeasons.mockResolvedValue([S16_RECORD]);
      const { fake, editReply } = interaction({}, {});

      await command.run(fake);

      const reply = lastReply(editReply);
      expect(reply).toContain("**S16** (signups open now)");
      expect(reply).toContain(
        "[Signups](https://docs.google.com/spreadsheets/d/sig)",
      );
      expect(reply).toContain(
        "[Rosters](https://docs.google.com/spreadsheets/d/ros)",
      );
      expect(reply).not.toContain("No season has signups open");
      jest.useRealTimers();
    });

    it("says when no season has signups open", async () => {
      jest.useFakeTimers().setSystemTime(new Date("2027-02-01T00:00:00Z"));
      service.getSeasons.mockResolvedValue([S16_RECORD]);
      const { fake, editReply } = interaction({}, {});
      await command.run(fake);
      expect(lastReply(editReply)).toContain(
        "No season has signups open right now.",
      );
      jest.useRealTimers();
    });

    it("points to create when there are no seasons", async () => {
      service.getSeasons.mockResolvedValue([]);
      const { fake, editReply } = interaction({}, {});
      await command.run(fake);
      expect(lastReply(editReply)).toBe(
        "No league seasons yet. Create one with /league-season-create.",
      );
    });
  });

  describe("league-season-edit", () => {
    let command: LeagueSeasonEditCommand;
    beforeEach(() => {
      command = new LeagueSeasonEditCommand(
        provideMagickalMock(AlertService),
        provideMagickalMock(AuthService),
        service,
      );
    });

    it("changes only the dates given", async () => {
      const newClose = new Date("2027-03-13T05:00:00Z");
      service.updateSeasonDates.mockResolvedValue({
        ...S16_RECORD,
        signupEndDate: newClose.toISOString(),
      });
      const { fake, editReply } = interaction(
        { name: "S16" },
        { "signups-close": newClose },
      );

      await command.run(fake);

      expect(service.updateSeasonDates).toHaveBeenCalledWith("S16", {
        signupStartDate: undefined,
        signupPrioEndDate: undefined,
        signupEndDate: newClose,
        startDate: undefined,
      });
      expect(lastReply(editReply)).toContain(`signups close ${ts(newClose)}`);
    });

    it("requires at least one date", async () => {
      const { fake, editReply } = interaction({ name: "S16" }, {});
      await command.run(fake);
      expect(service.updateSeasonDates).not.toHaveBeenCalled();
      expect(lastReply(editReply)).toBe(
        "Season not changed. Give at least one date to change.",
      );
    });

    it("passes the service's explanation back to the admin", async () => {
      service.updateSeasonDates.mockRejectedValue(
        new SeasonSetupError("No season named S99."),
      );
      const { fake, editReply } = interaction(
        { name: "S99" },
        { "season-start": START },
      );
      await command.run(fake);
      expect(lastReply(editReply)).toBe(
        "Season not changed. No season named S99.",
      );
    });
  });
});
