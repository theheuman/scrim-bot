import { Channel, ForumChannel, GuildMember } from "discord.js";
import type { APIInteractionGuildMember } from "../../node_modules/discord-api-types/payloads/v10/_interactions/base.d.ts";
import { ChannelType } from "discord-api-types/v10";
import { Actor } from "@vesa-gg/core";

// NOTE: omitKey, OVERSTAT_LINK_CHANNEL_URL, buildOverstatWarningMessage, and
// isJson moved to @vesa-gg/core (they had no discord.js coupling). Import
// them from "@vesa-gg/core" instead of from here. isGuildMember,
// isForumChannel, and replaceScrimVariables stay here because they're
// either discord.js-Client-coupled or (in replaceScrimVariables's case)
// only used by DiscordService, which itself stays in this repo.

export function isGuildMember(
  value: GuildMember | APIInteractionGuildMember | null,
): value is GuildMember {
  return (value as GuildMember)?.roles !== undefined;
}

export function isForumChannel(value: Channel): value is ForumChannel {
  return (value as ForumChannel)?.type === ChannelType.GuildForum;
}

export function replaceScrimVariables(
  text: string,
  replacements: {
    scrimTime: string;
    scrimDate: string;
    draftTime: string;
    lobbyPostTime: string;
    lowPrioTime: string;
    signupCount: string;
    rosterLockTime: string;
  },
) {
  return text
    .replace("${scrimTime}", replacements.scrimTime)
    .replace("${scrimDate}", replacements.scrimDate)
    .replace("${draftTime}", replacements.draftTime)
    .replace("${lobbyPostTime}", replacements.lobbyPostTime)
    .replace("${lowPrioTime}", replacements.lowPrioTime)
    .replace("${signupCount}", replacements.signupCount)
    .replace("${rosterLockTime}", replacements.rosterLockTime)
    .replace(/\\n/g, "\n");
}

export function memberRoleIds(member: GuildMember): string[] {
  return member.roles.cache.map((role) => role.id);
}

// Builds the transport-agnostic Actor that @vesa-gg/core services expect
// from the GuildMember discord.js hands us.
export function toActor(member: GuildMember): Actor {
  return {
    id: member.id,
    displayName: member.displayName,
    roleIds: memberRoleIds(member),
  };
}
