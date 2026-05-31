import path from "node:path";
import fs from "node:fs";
import { createCanvas, loadImage, type Image } from "@napi-rs/canvas";

const userAvatarsPath = path.join("./", "assets", "user_avatars");
const EXTENSION = ".png";
const EXTRA_EXT = ".avatar";
const avatars = await loadAvatars();
export namespace Avatars {
	export function retrieve(userId: string) {
		return avatars[userId];
	}
	export async function store(userId: string, avatar: Image) {
		avatars[userId] = avatar;
		const canvas = createCanvas(avatar.width, avatar.height);
		const ctx = canvas.getContext("2d");
		ctx.drawImage(avatar, 0, 0);
		const png = await canvas.encode("png");
		const fileName = `${userId}${EXTRA_EXT}.${EXTENSION}`;
		fs.writeFileSync(path.join(userAvatarsPath, fileName), png);
	}
}

async function loadAvatars() {
	const fileNames = fs.readdirSync(userAvatarsPath);
	const avatars: Record<string, Image> = {};
	for (const name of fileNames) {
		const filePath = path.join(userAvatarsPath, name);
		const stats = fs.statSync(filePath);
		const msDiff = Date.now() - stats.mtime.getTime();
		const daysDiff = msDiff / 1000 / 60 / 60 / 24;
		const ONE_WEEK = 7;
		if (daysDiff > ONE_WEEK) continue;
		const pathInfo = path.parse(filePath);
		if (pathInfo.ext !== EXTENSION) continue;
		const image = await loadImage(filePath);
		const userId = pathInfo.name.slice(0, -EXTRA_EXT.length);
		avatars[userId] = image;
	}
	return avatars;
}
