import { describe, expect, it } from "bun:test";
import {
	DEFAULT_STT_MODEL_KEY,
	STT_MODELS,
	getDefaultSttModelKey,
	getSttModelOptions,
	resolveSttModelSpec,
} from "@oh-my-pi/pi-coding-agent/stt/models";

describe("speech-to-text platform compatibility", () => {
	it("uses Whisper-base by default on Android and preserves the desktop default", () => {
		expect(getDefaultSttModelKey("android")).toBe("whisper-base");
		expect(resolveSttModelSpec(undefined, "android").key).toBe("whisper-base");
		expect(getDefaultSttModelKey("linux")).toBe(DEFAULT_STT_MODEL_KEY);
		expect(resolveSttModelSpec(undefined, "linux").key).toBe(DEFAULT_STT_MODEL_KEY);
	});

	it("hides Sherpa models and maps stale Android selections to Whisper-base", () => {
		const sherpaModels = STT_MODELS.filter(model => model.engine === "sherpa");
		expect(getSttModelOptions("android").map(model => model.value)).toEqual(
			STT_MODELS.filter(model => model.engine !== "sherpa").map(model => model.key),
		);
		expect(getSttModelOptions("linux").map(model => model.value)).toEqual(STT_MODELS.map(model => model.key));
		for (const model of sherpaModels) {
			expect(resolveSttModelSpec(model.key, "android").key).toBe("whisper-base");
		}
	});
});
