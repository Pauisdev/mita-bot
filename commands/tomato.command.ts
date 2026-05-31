import { createCanvas, type Image, loadImage } from "@napi-rs/canvas";

import {
	ApplicationCommandOptionType,
	AttachmentBuilder,
	type User,
} from "discord.js";
import type { Command } from "./types";
import path from "node:path";
import fs from "node:fs";

export default {
	description: "Throw tomatoes to someone!",
	environment: "guild",
	permissions: [],
	options: [
		{
			name: "user",
			description: "User to throw tomatoes to",
			type: ApplicationCommandOptionType.User,
			required: true,
		},
	],
	run: async (interaction) => {
		await interaction.deferReply();
		console.time("get user");
		const user = interaction.options.getUser("user", true);
		console.timeEnd("get user");
		if (user.id === interaction.client.user.id) {
			await interaction.editReply("WHAT?! What did I do?!");
			return;
		}
		console.time("generate tomato image");
		const image = await generateTomatoImage(user);
		console.timeEnd("generate tomato image");
		console.time("reply");
		await interaction.editReply({
			content: `${interaction.user} threw tomatoes at ${user}!`,
			files: [image],
		});
		console.timeEnd("reply");
		console.log("Replied!");
	},
} satisfies Command<"guild">;

const backgroundImage = await loadImage("./assets/tomato.jpg");

export async function generateTomatoImage(user: User) {
	console.time("get avatar url");
	const avatar = await (async () => {
		const cachedAvatar = retrieveAvatar(user.id);
		if (cachedAvatar) return cachedAvatar;
		const avatarUrl = user.displayAvatarURL({
			extension: "jpg",
			size: 256,
		});
		const avatar = await loadImage(avatarUrl);
		storeAvatar(user.id, avatar);
		return avatar;
	})();

	console.timeEnd("get avatar url");
	const width = 1344;
	const height = 1005;

	const canvas = createCanvas(width, height);
	const ctx = canvas.getContext("2d");

	ctx.drawImage(backgroundImage, 0, 0);
	const avatarSize = 350;
	const dx = 270;
	const dy = 370;

	ctx.save();
	ctx.globalAlpha = 0.75;
	ctx.beginPath();
	ctx.arc(
		dx + avatarSize / 2,
		dy + avatarSize / 2,
		avatarSize / 2,
		0,
		Math.PI * 2,
	);
	ctx.closePath();
	ctx.clip();

	ctx.drawImage(avatar, dx, dy, avatarSize, avatarSize);
	ctx.restore();
	const buffer = await canvas.encode("jpeg");
	console.log("Image size in MB:", buffer.length / 1024 / 1024);
	return new AttachmentBuilder(buffer, { name: "image.png" });
}

const userAvatarsPath = path.join("./", "assets", "user_avatars");

const avatars = await loadAvatars();

function retrieveAvatar(userId: string) {
	return avatars[userId];
}

async function loadAvatars() {
	const fileNames = fs.readdirSync(userAvatarsPath);
	const avatars: Record<string, Image> = {};
	for (const name of fileNames) {
		const image = await loadImage(path.join(userAvatarsPath, name));
		avatars[name] = image;
	}
	return avatars;
}

async function storeAvatar(userId: string, avatar: Image) {
	avatars[userId] = avatar;
	const canvas = createCanvas(avatar.width, avatar.height);
	const ctx = canvas.getContext("2d");
	ctx.drawImage(avatar, 0, 0);
	const png = await canvas.encode("png");
	fs.writeFileSync(path.join(userAvatarsPath, userId), png);
}
