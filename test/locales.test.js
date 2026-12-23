import "./helpers.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { resources } from "../locales/resources.js";
import config from "../config.js";

const flatten = (object, prefix = "") => Object.entries(object).flatMap(([key, value]) => {
	const path = prefix ? `${prefix}.${key}` : key;

	return value && typeof value === "object" && !Array.isArray(value) ? flatten(value, path) : [[path, value]];
});

const placeholders = (value) => JSON.stringify(value).match(/{{\s*\w+\s*}}/g)?.sort() ?? [];

const languages = Object.keys(resources);

test("the default locale is translated", () => {
	assert.ok(resources[config.defaultLocale]);
});

for (const namespace of Object.keys(resources[config.defaultLocale])) {
	const base = Object.fromEntries(flatten(resources[config.defaultLocale][namespace]));

	for (const lng of languages.filter(l => l !== config.defaultLocale)) {
		test(`${lng}/${namespace} has the same keys and placeholders as ${config.defaultLocale}`, () => {
			const other = Object.fromEntries(flatten(resources[lng][namespace]));

			assert.deepEqual(Object.keys(other).sort(), Object.keys(base).sort());

			for (const key of Object.keys(base)) {
				assert.deepEqual(placeholders(other[key]), placeholders(base[key]), `placeholders differ in ${key}`);
				assert.notEqual(other[key], "", `${key} is empty`);
			}
		});
	}
}

const collectFiles = (dir) => readdirSync(dir).flatMap((name) => {
	const path = join(dir, name);

	return statSync(path).isDirectory() ? collectFiles(path) : path.endsWith(".js") ? [path] : [];
});

test("every statically used translation key exists", () => {
	const keys = new Set();

	for (const file of collectFiles("src")) {
		for (const match of readFileSync(file, "utf8").matchAll(/["'`]((?:common|commands):[\w.-]+)["'`]/g)) keys.add(match[1]);
	}

	assert.ok(keys.size > 0);

	for (const key of keys) {
		const [namespace, path] = key.split(":");
		const flat = Object.fromEntries(flatten(resources[config.defaultLocale][namespace]));
		const exists = path in flat || Object.keys(flat).some(k => k.startsWith(`${path}.`) || k.startsWith(`${path}[`));

		assert.ok(exists, `missing translation key: ${key}`);
	}
});
