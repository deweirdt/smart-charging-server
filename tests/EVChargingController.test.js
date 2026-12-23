jest.mock("../smappee", () => ({
    pauseCharging: jest.fn(),
    setChargingMode: jest.fn(),
    getAccessToken: jest.fn()
}));

describe("EVChargingController", () => {
    let controller;
    let smappee;

    beforeEach(() => {
        jest.resetModules();
        jest.clearAllMocks();
        smappee = require("../smappee");
        smappee.getAccessToken.mockResolvedValue("token");
        smappee.setChargingMode.mockResolvedValue(true);
        smappee.pauseCharging.mockResolvedValue(true);
        controller = require("../EVChargingController");
    });

    test("updates the applied percentage only after a successful charger update", async () => {
        await controller.setEVPower(40);

        expect(smappee.setChargingMode).toHaveBeenCalledWith(40);
        expect(controller.getPercentage()).toBe(40);
        expect(controller.getChargingMode()).toBe("CHARGING");
    });

    test("retries a failed charger update", async () => {
        smappee.setChargingMode.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

        await controller.setEVPower(40);
        expect(controller.getPercentage()).toBeNull();

        await controller.setEVPower(40);
        expect(smappee.setChargingMode).toHaveBeenCalledTimes(2);
        expect(controller.getPercentage()).toBe(40);
    });

    test("does not retry an unchanged successful percentage", async () => {
        await controller.setEVPower(40);
        await controller.setEVPower(40);

        expect(smappee.setChargingMode).toHaveBeenCalledTimes(1);
    });

    test("pauses charging when the recommended percentage is zero", async () => {
        await controller.setEVPower(0);

        expect(smappee.pauseCharging).toHaveBeenCalledTimes(1);
        expect(controller.getPercentage()).toBe(0);
        expect(controller.getChargingMode()).toBe("PAUSED");
    });

    test("starts charging when the previous applied percentage was zero", async () => {
        await controller.setEVPower(0);
        await controller.setEVPower(40);

        expect(smappee.pauseCharging).toHaveBeenCalledTimes(1);
        expect(smappee.setChargingMode).toHaveBeenCalledWith(40);
        expect(controller.getPercentage()).toBe(40);
    });

    test("uses the default mode when smart charging is disabled", async () => {
        await controller.setSmartCharging(false);

        expect(smappee.setChargingMode).toHaveBeenCalledWith(30);
        expect(controller.getPercentage()).toBe(30);
        expect(controller.getChargingMode()).toBe("OVERRULED");
    });
});
