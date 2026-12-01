import { describe, expect, it } from "bun:test";
import {
	normalizeTinyModelDevice,
	resolveTinyModelDevicePreference,
	TINY_MODEL_DEVICE_DEFAULT,
	tinyMlxSupported,
	tinyModelDeviceLoadOrder,
	tinyModelDeviceSettingToEnv,
} from "@oh-my-pi/pi-coding-agent/tiny/device";

const loadOrder = (device: string | undefined, platform = process.platform) =>
	tinyModelDeviceLoadOrder(resolveTinyModelDevicePreference(device), platform);

describe("tiny model device selection", () => {
	it("defaults to the platform's CPU-compatible backend, as an explicit CPU run does", () => {
		for (const device of [undefined, " cpu "]) {
			expect(resolveTinyModelDevicePreference(device).device).toBe("cpu");
			expect(loadOrder(device)).toEqual(process.platform === "android" ? ["wasm"] : ["cpu"]);
		}
	});

	it("selects WASM only on Android for every device preference", () => {
		for (const device of [undefined, "cpu", "auto", "webgpu", "cuda", "mlx"]) {
			expect(loadOrder(device, "android")).toEqual(["wasm"]);
		}
	});

	it("routes mlx and its metal alias to the MLX backend while ONNX workers stay CPU-only", () => {
		expect(normalizeTinyModelDevice("metal")).toBe("mlx");
		expect(normalizeTinyModelDevice("MLX")).toBe("mlx");
		// STT/TTS only speak ONNX: `mlx` must never reach transformers.js as a device.
		expect(loadOrder("mlx")).toEqual(["cpu"]);
		expect(loadOrder("metal")).toEqual(["cpu"]);
	});

	it("keeps webgpu off the macOS worker but usable elsewhere", () => {
		expect(loadOrder("webgpu")).toEqual(process.platform === "darwin" ? ["cpu"] : ["webgpu", "cpu"]);
	});

	it("only offers MLX on Apple silicon", () => {
		expect(tinyMlxSupported("darwin", "arm64")).toBe(true);
		expect(tinyMlxSupported("darwin", "x64")).toBe(false);
		expect(tinyMlxSupported("linux", "arm64")).toBe(false);
	});

	it("rejects unknown ONNX execution providers", () => {
		expect(() => resolveTinyModelDevicePreference("neural-magic")).toThrow("Unsupported PI_TINY_DEVICE");
	});

	it("maps the default setting sentinel to no PI_TINY_DEVICE so the worker keeps its CPU default", () => {
		for (const setting of [TINY_MODEL_DEVICE_DEFAULT, undefined, ""])
			expect(tinyModelDeviceSettingToEnv(setting)).toBeUndefined();
	});
});
