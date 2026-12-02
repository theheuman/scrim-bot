import {
  AuthService,
  LeagueSeasonDates,
  LeagueSeasonService,
} from "@vesa-gg/core";
import { AdminCommand } from "../../../command";
import { CustomInteraction } from "../../../interaction";
import { AlertService } from "../../../../services/alert";
import {
  DATE_HINT,
  errorMessage,
  seasonDateInputs,
} from "./season-command-helper";

export class LeagueSeasonEditCommand extends AdminCommand {
  inputNames = { name: "name", ...seasonDateInputs };

  constructor(
    alertService: AlertService,
    authService: AuthService,
    private leagueSeasonService: LeagueSeasonService,
  ) {
    super(
      alertService,
      authService,
      "league-season-edit",
      "Changes a league season's dates. Only the dates you fill in change",
    );
    this.addStringInput(this.inputNames.name, "Season name, e.g. S16", {
      isRequired: true,
      minLength: 1,
      maxLength: 20,
    });
    this.addDateInput(
      this.inputNames.signupsOpen,
      `When signups open ${DATE_HINT}`,
    );
    this.addDateInput(
      this.inputNames.prioEnd,
      `When prio signups end ${DATE_HINT}`,
    );
    this.addDateInput(
      this.inputNames.signupsClose,
      `When signups close ${DATE_HINT}`,
    );
    this.addDateInput(
      this.inputNames.seasonStart,
      `When the season starts ${DATE_HINT}`,
    );
  }

  async run(interaction: CustomInteraction) {
    const name = interaction.options.getString(this.inputNames.name, true);
    const date = (input: string) =>
      interaction.options.getDateTime(input) ?? undefined;
    const dates: Partial<LeagueSeasonDates> = {};
    try {
      dates.signupStartDate = date(this.inputNames.signupsOpen);
      dates.signupPrioEndDate = date(this.inputNames.prioEnd);
      dates.signupEndDate = date(this.inputNames.signupsClose);
      dates.startDate = date(this.inputNames.seasonStart);
    } catch (error) {
      await interaction.editReply(`Season not changed. ${errorMessage(error)}`);
      return;
    }
    if (!Object.values(dates).some(Boolean)) {
      await interaction.editReply(
        "Season not changed. Give at least one date to change.",
      );
      return;
    }

    let season;
    try {
      season = await this.leagueSeasonService.updateSeasonDates(name, dates);
    } catch (error) {
      await interaction.editReply(`Season not changed. ${errorMessage(error)}`);
      return;
    }

    await interaction.editReply(
      `**${season.name}** updated. ` +
        `Signups open ${this.formatDate(new Date(season.signupStartDate))}, ` +
        `prio ends ${this.formatDate(new Date(season.signupPrioEndDate))}, ` +
        `signups close ${this.formatDate(new Date(season.signupEndDate))}, ` +
        `season starts ${this.formatDate(new Date(season.startDate))}.`,
    );
  }
}
