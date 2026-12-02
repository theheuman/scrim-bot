import { AuthService, LeagueSeasonService } from "@vesa-gg/core";
import { AdminCommand } from "../../../command";
import { CustomInteraction } from "../../../interaction";
import { AlertService } from "../../../../services/alert";
import {
  DATE_HINT,
  errorMessage,
  seasonDateInputs,
} from "./season-command-helper";

export class LeagueSeasonCreateCommand extends AdminCommand {
  inputNames = { name: "name", ...seasonDateInputs };

  constructor(
    alertService: AlertService,
    authService: AuthService,
    private leagueSeasonService: LeagueSeasonService,
  ) {
    super(
      alertService,
      authService,
      "league-season-create",
      "Sets up a league season: copies the sheet templates and opens signups on the dates given",
    );
    this.addStringInput(this.inputNames.name, "Season name, e.g. S16", {
      isRequired: true,
      minLength: 1,
      maxLength: 20,
    });
    this.addDateInput(
      this.inputNames.signupsOpen,
      `When signups open ${DATE_HINT}`,
      true,
    );
    this.addDateInput(
      this.inputNames.prioEnd,
      `When prio signups end ${DATE_HINT}`,
      true,
    );
    this.addDateInput(
      this.inputNames.signupsClose,
      `When signups close ${DATE_HINT}`,
      true,
    );
    this.addDateInput(
      this.inputNames.seasonStart,
      `When the season starts ${DATE_HINT}`,
      true,
    );
  }

  async run(interaction: CustomInteraction) {
    const name = interaction.options.getString(this.inputNames.name, true);
    const date = (input: string) =>
      interaction.options.getDateTime(input, true);
    let dates;
    try {
      dates = {
        signupStartDate: date(this.inputNames.signupsOpen),
        signupPrioEndDate: date(this.inputNames.prioEnd),
        signupEndDate: date(this.inputNames.signupsClose),
        startDate: date(this.inputNames.seasonStart),
      };
    } catch (error) {
      await interaction.editReply(`Season not created. ${errorMessage(error)}`);
      return;
    }

    await interaction.editReply(
      `Setting up ${name}: copying the sheet templates…`,
    );

    let season;
    try {
      season = await this.leagueSeasonService.createSeason({ name, ...dates });
    } catch (error) {
      await interaction.editReply(`Season not created. ${errorMessage(error)}`);
      return;
    }

    const sheets = Object.values(season.spreadsheets)
      .map((file) => `- [${file.name}](${file.webViewLink})`)
      .join("\n");
    const manual = season.manualTemplates.length
      ? "\n\nStill to do by hand: copy " +
        season.manualTemplates.map((file) => `"${file.name}"`).join(", ") +
        " and link each form to its new response sheet (Responses → Link to Sheets)."
      : "";

    await interaction.editReply(
      `**${season.name}** is set up.\n` +
        `Signups open ${this.formatDate(season.dates.signupStartDate)}, ` +
        `prio ends ${this.formatDate(season.dates.signupPrioEndDate)}, ` +
        `signups close ${this.formatDate(season.dates.signupEndDate)}, ` +
        `season starts ${this.formatDate(season.dates.startDate)}.\n\n` +
        `Sheets:\n${sheets}` +
        manual,
    );
  }
}
