import { AuthService, LeagueSeasonService } from "@vesa-gg/core";
import { AdminCommand } from "../../../command";
import { CustomInteraction } from "../../../interaction";
import { AlertService } from "../../../../services/alert";
import { errorMessage, sheetUrl, signupsOpenAt } from "./season-command-helper";

const SEASONS_SHOWN = 3;

export class LeagueSeasonStatusCommand extends AdminCommand {
  constructor(
    alertService: AlertService,
    authService: AuthService,
    private leagueSeasonService: LeagueSeasonService,
  ) {
    super(
      alertService,
      authService,
      "league-season-status",
      "Shows the most recent league seasons, their dates and sheets",
    );
  }

  async run(interaction: CustomInteraction) {
    let seasons;
    try {
      seasons = await this.leagueSeasonService.getSeasons();
    } catch (error) {
      await interaction.editReply(
        `Couldn't load seasons. ${errorMessage(error)}`,
      );
      return;
    }
    if (seasons.length === 0) {
      await interaction.editReply(
        "No league seasons yet. Create one with /league-season-create.",
      );
      return;
    }

    const now = new Date();
    const blocks = seasons.slice(0, SEASONS_SHOWN).map((season) => {
      const open = signupsOpenAt(season, now) ? " (signups open now)" : "";
      const links = [
        `[Signups](${sheetUrl(season.signupSheet.spreadsheetId)})`,
        `[Sub requests](${sheetUrl(season.subSheet.spreadsheetId)})`,
        `[Roster changes](${sheetUrl(season.rosterChangeSheet.spreadsheetId)})`,
        ...(season.rosterSheet
          ? [`[Rosters](${sheetUrl(season.rosterSheet.spreadsheetId)})`]
          : []),
      ].join(" · ");
      return (
        `**${season.name}**${open}\n` +
        `Signups ${this.formatDate(new Date(season.signupStartDate))} to ` +
        `${this.formatDate(new Date(season.signupEndDate))} ` +
        `(prio until ${this.formatDate(new Date(season.signupPrioEndDate))}), ` +
        `starts ${this.formatDate(new Date(season.startDate))}\n` +
        links
      );
    });
    const noneOpen = seasons.some((season) => signupsOpenAt(season, now))
      ? ""
      : "\n\nNo season has signups open right now.";

    await interaction.editReply(blocks.join("\n\n") + noneOpen);
  }
}
